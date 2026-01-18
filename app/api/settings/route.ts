import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/prisma';
import { verifyToken } from '@/app/lib/auth';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET() {
    const settings = await prisma.settings.findUnique({
        where: { id: 'global' }
    });

    // Default if not set
    if (!settings) {
        return NextResponse.json({ retentionDays: 30, logoUrl: null, timezone: 'UTC', timeFormat: '24h' });
    }

    // Don't leak the password in GET
    const { adminPassword, ...safeSettings } = settings;
    return NextResponse.json(safeSettings);
}

export async function POST(request: Request) {
    // Basic Auth Check
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;
    if (!token || await verifyToken(token) === null) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { retentionDays, logoUrl, adminPassword, timezone, timeFormat } = body;

    const settings = await prisma.settings.upsert({
        where: { id: 'global' },
        update: {
            retentionDays: retentionDays ? Number(retentionDays) : undefined,
            logoUrl: logoUrl !== undefined ? logoUrl : undefined,
            adminPassword: adminPassword ? adminPassword : undefined,
            timezone: timezone || undefined,
            timeFormat: timeFormat || undefined
        },
        create: {
            id: 'global',
            retentionDays: Number(retentionDays) || 30,
            logoUrl: logoUrl || null,
            adminPassword: adminPassword || null,
            timezone: timezone || 'UTC',
            timeFormat: timeFormat || '24h'
        }
    });

    return NextResponse.json({ success: true });
}
