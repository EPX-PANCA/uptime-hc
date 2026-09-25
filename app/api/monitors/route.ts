import { NextResponse } from 'next/server';
import { getMonitors, createMonitor } from '@/app/lib/monitors';

export const dynamic = 'force-dynamic';

export async function GET() {
    const monitors = await getMonitors();
    return NextResponse.json(monitors);
}

export async function POST(request: Request) {
    const body = await request.json();
    if (!body?.name || !body?.url) {
        return NextResponse.json({ error: 'Name and URL are required' }, { status: 400 });
    }

    const monitor = await createMonitor({
        name: body.name,
        url: body.url,
        interval: body.interval,
        type: body.type,
        port: body.port ? Number(body.port) : undefined,
        retries: body.retries,
        failThreshold: body.failThreshold,
        timeoutMs: body.timeoutMs,
        degradedMs: body.degradedMs,
        expectedStatus: body.expectedStatus ? Number(body.expectedStatus) : null,
    });

    return NextResponse.json(monitor);
}
