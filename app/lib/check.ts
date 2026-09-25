import net from 'net';
import tls from 'tls';
import { spawn } from 'child_process';
import { prisma } from '@/app/lib/prisma';
import { persistCheck } from '@/app/lib/monitors';
import type { Monitor } from '@/app/types';

type Probe = {
    status: 'up' | 'down';
    responseTime: number;
    certExpiry?: Date | null;
    error?: string;
    attempts: number;
};

type MonitorProbeSource = {
    type: string;
    url: string;
    port?: number | null;
    timeoutMs?: number | null;
    expectedStatus?: number | null;
    retries?: number | null;
};

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isDue(lastChecked: Date | null, interval: number): boolean {
    if (!lastChecked) return true;
    return Date.now() - lastChecked.getTime() >= interval * 1000;
}

export function normalizeHost(raw: string): string {
    try {
        if (raw.includes('://')) return new URL(raw).hostname;
    } catch {
        /* keep raw */
    }
    return raw.replace(/\/.*$/, '').split(':')[0];
}

export function isSafeHost(host: string): boolean {
    if (!host || host.length > 253) return false;
    if (/[\s;|&`$<>\\]/.test(host)) return false;
    return /^[A-Za-z0-9.:-]+$/.test(host);
}

export function getCertExpiry(hostname: string): Promise<Date | null> {
    return new Promise((resolve) => {
        const socket = tls.connect(443, hostname, { servername: hostname, timeout: 4000 }, () => {
            const cert = socket.getPeerCertificate();
            resolve(cert?.valid_to ? new Date(cert.valid_to) : null);
            socket.end();
        });
        socket.on('error', () => resolve(null));
        socket.on('timeout', () => {
            socket.destroy();
            resolve(null);
        });
    });
}

function checkTcp(host: string, port: number, timeoutMs: number): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
        if (!isSafeHost(host)) {
            resolve({ ok: false, error: 'Invalid host' });
            return;
        }
        const socket = new net.Socket();
        socket.setTimeout(timeoutMs);
        socket.once('connect', () => {
            socket.destroy();
            resolve({ ok: true });
        });
        socket.once('timeout', () => {
            socket.destroy();
            resolve({ ok: false, error: `TCP timeout :${port}` });
        });
        socket.once('error', (err) => {
            socket.destroy();
            resolve({ ok: false, error: err.message || 'TCP refused' });
        });
        socket.connect(port, host);
    });
}

function checkPing(host: string): Promise<{ ok: boolean; error?: string }> {
    return new Promise((resolve) => {
        if (!isSafeHost(host)) {
            resolve({ ok: false, error: 'Invalid host' });
            return;
        }
        const proc = spawn('ping', ['-c', '1', '-W', '1', host], { timeout: 4000 });
        proc.on('close', (code) => {
            resolve(code === 0 ? { ok: true } : { ok: false, error: 'Host unreachable' });
        });
        proc.on('error', () => resolve({ ok: false, error: 'Ping failed' }));
    });
}

async function checkHttp(
    url: string,
    timeoutMs: number,
    expectedStatus?: number | null
): Promise<{ ok: boolean; error?: string; cert?: Date | null }> {
    let target = url;
    if (!/^https?:\/\//i.test(target)) {
        target = 'https://' + target;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch(target, {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-store',
            redirect: 'follow',
            headers: { 'User-Agent': 'Uptime-HC/2.0 (+https://github.com/EPX-PANCA/uptime-hc)' },
        });

        const ok = expectedStatus ? res.status === expectedStatus : res.ok;
        let cert: Date | null | undefined;
        try {
            const parsed = new URL(target);
            if (parsed.protocol === 'https:') {
                cert = await getCertExpiry(parsed.hostname);
            }
        } catch {
            /* ignore cert errors */
        }

        if (!ok) {
            return { ok: false, error: `HTTP ${res.status}`, cert };
        }
        return { ok: true, cert };
    } catch (error: unknown) {
        const err = error as { name?: string; message?: string };
        const message = err?.name === 'AbortError' ? 'Request timeout' : err?.message || 'Request failed';
        return { ok: false, error: message };
    } finally {
        clearTimeout(timeoutId);
    }
}

export async function probeMonitor(monitor: MonitorProbeSource): Promise<Probe> {
    const timeoutMs = monitor.timeoutMs ?? 10000;
    const retries = Math.max(0, Math.min(monitor.retries ?? 2, 5));
    let lastError = 'Unknown error';
    let certExpiry: Date | null | undefined;
    const start = Date.now();

    for (let attempt = 0; attempt <= retries; attempt++) {
        let result: { ok: boolean; error?: string; cert?: Date | null };

        if (monitor.type === 'tcp') {
            result = await checkTcp(normalizeHost(monitor.url), monitor.port || 80, timeoutMs);
        } else if (monitor.type === 'ping') {
            result = await checkPing(normalizeHost(monitor.url));
        } else {
            result = await checkHttp(monitor.url, timeoutMs, monitor.expectedStatus);
            if (result.cert !== undefined) certExpiry = result.cert;
        }

        if (result.ok) {
            return {
                status: 'up',
                responseTime: Date.now() - start,
                certExpiry,
                attempts: attempt + 1,
            };
        }

        lastError = result.error || 'Check failed';
        if (attempt < retries) {
            await sleep(250 * (attempt + 1));
        }
    }

    return {
        status: 'down',
        responseTime: Date.now() - start,
        certExpiry,
        error: lastError,
        attempts: retries + 1,
    };
}

let batchLock = false;

export async function runDueChecks(): Promise<{ processed: number; skipped: number; locked?: boolean }> {
    if (batchLock) {
        return { processed: 0, skipped: 0, locked: true };
    }

    batchLock = true;
    try {
        const monitors = await prisma.monitor.findMany();
        const due = monitors.filter((m) => isDue(m.lastChecked, m.interval));
        const skipped = monitors.length - due.length;
        const processed = [];
        const batchSize = 8;

        for (let i = 0; i < due.length; i += batchSize) {
            const batch = due.slice(i, i + batchSize);
            const batchResults = await Promise.all(
                batch.map(async (monitor) => {
                    const probe = await probeMonitor(monitor);
                    return persistCheck(monitor.id, probe);
                })
            );
            processed.push(...batchResults);
        }

        return { processed: processed.length, skipped };
    } finally {
        batchLock = false;
    }
}

export async function runSingleCheck(id: string): Promise<Monitor | null> {
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (!monitor) return null;
    const probe = await probeMonitor(monitor);
    return persistCheck(id, probe);
}
