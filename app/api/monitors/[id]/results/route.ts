import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const searchParams = request.nextUrl.searchParams;

    // Default to take 50 if not specified
    const take = parseInt(searchParams.get('take') || '50');
    const skip = parseInt(searchParams.get('skip') || '0');

    // Validate to avoid abuse or heavy load
    const limit = Math.min(Math.max(take, 1), 1000);

    const [data, total] = await prisma.$transaction([
        prisma.checkResult.findMany({
            where: { monitorId: id },
            orderBy: { createdAt: 'desc' },
            take: limit,
            skip: skip
        }),
        prisma.checkResult.count({ where: { monitorId: id } })
    ]);

    return NextResponse.json({
        data,
        total,
        page: Math.floor(skip / limit) + 1,
        limit
    });
}
