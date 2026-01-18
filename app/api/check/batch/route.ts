import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { updateMonitorStatus } from '@/app/lib/monitors';
import tls from 'tls';
import net from 'net';
import { exec } from 'child_process';
import util from 'util';

const execPromise = util.promisify(exec);

// Helper for HTTPS Cert
function getCertExpiry(hostname: string): Promise<Date | null> {
    return new Promise((resolve) => {
        const socket = tls.connect(443, hostname, { servername: hostname }, () => {
            const cert = socket.getPeerCertificate();
            if (cert && cert.valid_to) {
                resolve(new Date(cert.valid_to));
            } else {
                resolve(null);
            }
            socket.end();
        });
        socket.on('error', () => resolve(null));
        socket.setTimeout(3000, () => {
            socket.destroy();
            resolve(null);
        });
    });
}

// Check TCP
function checkTcp(host: string, port: number): Promise<boolean> {
    return new Promise((resolve) => {
        const socket = new net.Socket();
        socket.setTimeout(5000);

        socket.on('connect', () => {
            socket.destroy();
            resolve(true);
        });

        socket.on('timeout', () => {
            socket.destroy();
            resolve(false);
        });

        socket.on('error', () => {
            socket.destroy();
            resolve(false);
        });

        socket.connect(port, host);
    });
}

// Check Ping
async function checkPing(host: string): Promise<boolean> {
    try {
        // -c 1 = count 1, -W 1 = wait 1 sec (Linux/Mac)
        const { stdout } = await execPromise(`ping -c 1 -W 1 ${host}`);
        return true;
    } catch {
        return false;
    }
}

async function checkSingleMonitor(monitor: any) {
    const start = Date.now();
    let status: 'up' | 'down' = 'down';
    let certExpiry: Date | null | undefined = undefined;

    try {
        if (monitor.type === 'http') {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);

            let url = monitor.url;
            if (!url.startsWith('http')) {
                url = 'http://' + url;
            }

            const res = await fetch(url, {
                method: 'GET',
                signal: controller.signal,
                cache: 'no-store',
                headers: { 'User-Agent': 'Uptime-Check-Bot/1.0' }
            });
            clearTimeout(timeoutId);

            if (res.ok) {
                status = 'up';
                try {
                    const u = new URL(url);
                    if (u.protocol === 'https:') {
                        certExpiry = await getCertExpiry(u.hostname);
                    }
                } catch { }
            }
        } else if (monitor.type === 'tcp') {
            // TCP Check
            const port = monitor.port || 80;
            const isUp = await checkTcp(monitor.url, port);
            status = isUp ? 'up' : 'down';
        } else if (monitor.type === 'ping') {
            // Ping Check
            const isUp = await checkPing(monitor.url);
            status = isUp ? 'up' : 'down';
        } else {
            // Fallback (e.g. unknown or generic)
            // Treat as HTTP?
            status = 'down';
        }

    } catch (error) {
        status = 'down';
    }

    const responseTime = Date.now() - start;
    return updateMonitorStatus(monitor.id, status, responseTime, certExpiry);
}

export async function POST() {
    // 1. Get all monitors
    const monitors = await prisma.monitor.findMany({
        select: { id: true, url: true, type: true, port: true }
    });

    // 2. Run checks in parallel (batched if necessary, but Promise.all is okay for hundreds in Node usually)
    // To be safe, let's limit concurrency to 20 at a time.
    const results = [];
    const batchSize = 20;

    for (let i = 0; i < monitors.length; i += batchSize) {
        const batch = monitors.slice(i, i + batchSize);
        const batchResults = await Promise.all(batch.map(m => checkSingleMonitor(m)));
        results.push(...batchResults);
    }

    return NextResponse.json({ processed: results.length });
}
