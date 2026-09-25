import { prisma } from '@/app/lib/prisma';
import { CheckPoint, Monitor, MonitorStatus } from '@/app/types';

const HISTORY_LIMIT = 40;

type ProbeResult = {
    status: 'up' | 'down';
    responseTime: number;
    certExpiry?: Date | null;
    error?: string;
};

type MonitorRow = {
    id: string;
    name: string;
    url: string;
    type: string;
    port: number | null;
    interval: number;
    status: string;
    lastChecked: Date | null;
    responseTime: number;
    certExpiry: Date | null;
    retries: number;
    failThreshold: number;
    consecutiveFails: number;
    timeoutMs: number;
    degradedMs: number;
    lastError: string | null;
    expectedStatus: number | null;
    results?: Array<{
        status: string;
        responseTime: number;
        createdAt: Date;
        message?: string | null;
    }>;
};

export type MonitorInput = {
    name: string;
    url: string;
    interval?: number;
    type?: string;
    port?: number;
    retries?: number;
    failThreshold?: number;
    timeoutMs?: number;
    degradedMs?: number;
    expectedStatus?: number | null;
};

function clamp(n: number, min: number, max: number) {
    return Math.min(max, Math.max(min, n));
}

function sanitizeInput(data: MonitorInput) {
    return {
        name: data.name.trim(),
        url: data.url.trim(),
        interval: clamp(Number(data.interval) || 60, 10, 86400),
        type: ['http', 'tcp', 'ping'].includes(data.type || '') ? data.type! : 'http',
        port: data.port ? clamp(Number(data.port), 1, 65535) : null,
        retries: data.retries === undefined ? 2 : clamp(Number(data.retries), 0, 5),
        failThreshold: data.failThreshold === undefined ? 2 : clamp(Number(data.failThreshold), 1, 10),
        timeoutMs: data.timeoutMs === undefined ? 10000 : clamp(Number(data.timeoutMs), 1000, 30000),
        degradedMs: data.degradedMs === undefined ? 2000 : clamp(Number(data.degradedMs), 200, 60000),
        expectedStatus: data.expectedStatus ? clamp(Number(data.expectedStatus), 100, 599) : null,
    };
}

function computeUptime(points: CheckPoint[]): number {
    if (!points.length) return 100;
    const up = points.filter((p) => p.status === 'up').length;
    return Math.round((up / points.length) * 1000) / 10;
}

export function mapToType(p: MonitorRow): Monitor {
    const history: CheckPoint[] = (p.results || [])
        .slice()
        .reverse()
        .map((r) => ({
            status: r.status,
            responseTime: r.responseTime,
            createdAt: r.createdAt.toISOString(),
            message: r.message ?? null,
        }));

    return {
        id: p.id,
        name: p.name,
        url: p.url,
        type: p.type || 'http',
        port: p.port,
        interval: p.interval,
        status: p.status as MonitorStatus,
        lastChecked: p.lastChecked ? p.lastChecked.toISOString() : null,
        responseTime: p.responseTime,
        certExpiry: p.certExpiry ? p.certExpiry.toISOString() : null,
        retries: p.retries ?? 2,
        failThreshold: p.failThreshold ?? 2,
        consecutiveFails: p.consecutiveFails ?? 0,
        timeoutMs: p.timeoutMs ?? 10000,
        degradedMs: p.degradedMs ?? 2000,
        lastError: p.lastError ?? null,
        expectedStatus: p.expectedStatus ?? null,
        uptime: computeUptime(history),
        history,
    };
}

const historyInclude = {
    results: {
        orderBy: { createdAt: 'desc' as const },
        take: HISTORY_LIMIT,
        select: { status: true, responseTime: true, createdAt: true, message: true },
    },
};

export async function getMonitors(): Promise<Monitor[]> {
    const monitors = await prisma.monitor.findMany({
        orderBy: { createdAt: 'asc' },
        include: historyInclude,
    });
    return monitors.map(mapToType);
}

export async function getMonitor(id: string): Promise<Monitor | null> {
    const monitor = await prisma.monitor.findUnique({
        where: { id },
        include: historyInclude,
    });
    return monitor ? mapToType(monitor) : null;
}

export async function createMonitor(data: MonitorInput): Promise<Monitor> {
    const clean = sanitizeInput(data);
    const monitor = await prisma.monitor.create({
        data: {
            ...clean,
            status: 'unknown',
            responseTime: 0,
        },
        include: historyInclude,
    });
    return mapToType(monitor);
}

export async function updateMonitor(id: string, data: MonitorInput): Promise<Monitor> {
    const clean = sanitizeInput(data);
    const monitor = await prisma.monitor.update({
        where: { id },
        data: clean,
        include: historyInclude,
    });
    return mapToType(monitor);
}

export async function deleteMonitor(id: string) {
    await prisma.monitor.delete({ where: { id } });
}

export async function persistCheck(id: string, probe: ProbeResult): Promise<Monitor> {
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    if (!monitor) {
        throw new Error('Monitor not found');
    }

    let consecutiveFails = monitor.consecutiveFails ?? 0;
    let displayStatus: MonitorStatus = monitor.status as MonitorStatus;
    let lastError = monitor.lastError;
    const threshold = monitor.failThreshold ?? 2;
    const degradedMs = monitor.degradedMs ?? 2000;

    if (probe.status === 'down') {
        consecutiveFails += 1;
        lastError = probe.error || 'Unreachable';
        if (consecutiveFails >= threshold || displayStatus === 'unknown') {
            displayStatus = 'down';
        } else if (displayStatus !== 'down') {
            displayStatus = displayStatus === 'degraded' ? 'degraded' : 'up';
        }
    } else {
        consecutiveFails = 0;
        lastError = null;
        displayStatus = probe.responseTime >= degradedMs ? 'degraded' : 'up';
    }

    const updateData: Record<string, unknown> = {
        status: displayStatus,
        responseTime: probe.responseTime,
        lastChecked: new Date(),
        lastError,
        consecutiveFails,
    };

    if (probe.certExpiry !== undefined) {
        updateData.certExpiry = probe.certExpiry;
    }

    const [updated] = await prisma.$transaction([
        prisma.monitor.update({
            where: { id },
            data: updateData,
        }),
        prisma.checkResult.create({
            data: {
                monitorId: id,
                status: probe.status,
                responseTime: probe.responseTime,
                message: probe.error || (displayStatus === 'degraded' ? 'High latency' : null),
            },
        }),
    ]);

    return getMonitor(updated.id) as Promise<Monitor>;
}
