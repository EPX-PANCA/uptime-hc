import { NextResponse } from 'next/server';
import { getMonitor, updateMonitorStatus } from '@/app/lib/monitors';
import tls from 'tls';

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

export async function POST(request: Request) {
    const { id } = await request.json();
    const monitor = await getMonitor(id);

    if (!monitor) {
        return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });
    }

    const start = Date.now();
    let status: 'up' | 'down' = 'down';
    let certExpiry: Date | null | undefined = undefined;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);

        const res = await fetch(monitor.url, {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-store',
            headers: { 'User-Agent': 'Uptime-Check-Bot/1.0' }
        });

        clearTimeout(timeoutId);

        if (res.ok) {
            status = 'up';
            // If URL is https, check cert
            try {
                const u = new URL(monitor.url);
                if (u.protocol === 'https:') {
                    certExpiry = await getCertExpiry(u.hostname);
                }
            } catch { }
        }
    } catch (error) {
        status = 'down';
    }

    const responseTime = Date.now() - start;

    // Pass certExpiry only if we checked it using undefined logic if needed, 
    // but here we pass whatever we found or null/undefined.
    // However, if we didn't check (http), we might want to keep existing or clear it? 
    // Usually if http, clear it (null).
    // If https check failed, maybe keep old one? Or null?
    // Let's say if we checked and got a date or null, we update. 

    const updated = await updateMonitorStatus(id, status, responseTime, certExpiry);

    return NextResponse.json(updated);
}
