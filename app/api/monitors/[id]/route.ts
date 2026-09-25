import { NextResponse } from 'next/server';
import { deleteMonitor, getMonitor, updateMonitor } from '@/app/lib/monitors';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const monitor = await getMonitor(id);
    if (!monitor) return new NextResponse('Not Found', { status: 404 });
    return NextResponse.json(monitor);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await deleteMonitor(id);
    return NextResponse.json({ success: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const body = await request.json();

    const updated = await updateMonitor(id, {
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

    return NextResponse.json(updated);
}
