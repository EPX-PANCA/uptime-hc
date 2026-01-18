import { prisma } from '@/app/lib/prisma';
import { Monitor } from '@/app/types';

export async function getMonitors(): Promise<Monitor[]> {
    const monitors = await prisma.monitor.findMany({
        orderBy: { createdAt: 'asc' }
    });
    return monitors.map(mapToType);
}

export async function getMonitor(id: string): Promise<Monitor | null> {
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    return monitor ? mapToType(monitor) : null;
}

export async function createMonitor(name: string, url: string, interval: number, type: string = 'http', port?: number): Promise<Monitor> {
    const monitor = await prisma.monitor.create({
        data: {
            name,
            url,
            interval,
            type,
            port,
            status: 'unknown',
            responseTime: 0
        }
    });
    return mapToType(monitor);
}

export async function updateMonitor(id: string, data: any): Promise<Monitor> {
    const monitor = await prisma.monitor.update({
        where: { id },
        data
    });
    return mapToType(monitor);
}

export async function deleteMonitor(id: string) {
    await prisma.monitor.delete({ where: { id } });
}

export async function updateMonitorStatus(id: string, status: 'up' | 'down', responseTime: number, certExpiry?: Date | null) {
    // Transaction: update monitor AND create check result
    const [monitor] = await prisma.$transaction([
        prisma.monitor.update({
            where: { id },
            data: {
                status,
                responseTime,
                lastChecked: new Date(),
                certExpiry: certExpiry
            }
        }),
        prisma.checkResult.create({
            data: {
                monitorId: id,
                status,
                responseTime
            }
        })
    ]);
    return mapToType(monitor);
}

function mapToType(p: any): Monitor {
    return {
        id: p.id,
        name: p.name,
        url: p.url,
        type: p.type || 'http', // Default for legacy
        port: p.port,
        interval: p.interval,
        status: p.status as any,
        lastChecked: p.lastChecked ? p.lastChecked.toISOString() : null,
        responseTime: p.responseTime,
        certExpiry: p.certExpiry ? p.certExpiry.toISOString() : null
    };
}
