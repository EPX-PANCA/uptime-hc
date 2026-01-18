import { NextResponse } from 'next/server';
import { getMonitors, createMonitor } from '@/app/lib/monitors';

export const dynamic = 'force-dynamic';

export async function GET() {
    const monitors = await getMonitors();
    return NextResponse.json(monitors);
}

export async function POST(request: Request) {
    const body = await request.json();
    const monitor = await createMonitor(
        body.name,
        body.url,
        body.interval || 60,
        body.type || 'http',
        body.port ? Number(body.port) : undefined
    );
    return NextResponse.json(monitor);
}
