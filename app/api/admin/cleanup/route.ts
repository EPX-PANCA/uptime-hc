import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';

export async function POST() {
    const settings = await prisma.settings.findUnique({ where: { id: 'global' } });
    if (!settings) return NextResponse.json({ message: 'No settings found' });

    const days = settings.retentionDays;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const deleted = await prisma.checkResult.deleteMany({
        where: {
            createdAt: {
                lt: cutoffDate
            }
        }
    });

    return NextResponse.json({ deletedCount: deleted.count, retentionDays: days });
}
