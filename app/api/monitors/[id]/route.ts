import { NextResponse } from 'next/server';
import { deleteMonitor, getMonitor } from '@/app/lib/monitors';
import { prisma } from '@/app/lib/prisma';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const monitor = await getMonitor(id);
    if (!monitor) return new NextResponse('Not Found', { status: 404 });
    return NextResponse.json(monitor);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    await deleteMonitor(id);
    return NextResponse.json({ success: true });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const body = await request.json();

    const updated = await prisma.monitor.update({
        where: { id },
        data: {
            name: body.name,
            url: body.url,
            interval: body.interval,
            type: body.type,
            port: body.port ? Number(body.port) : null,
        }
    });

    return NextResponse.json(updated);
}
