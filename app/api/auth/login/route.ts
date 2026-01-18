import { NextResponse } from 'next/server';
import { signToken } from '@/app/lib/auth';
import { cookies } from 'next/headers';
import { prisma } from '@/app/lib/prisma';

export async function POST(request: Request) {
    const { password } = await request.json();

    // Check DB for custom password
    const settings = await prisma.settings.findUnique({ where: { id: 'global' } });
    const currentPassword = settings?.adminPassword || process.env.ADMIN_PASSWORD;

    if (password === currentPassword) {
        const token = await signToken({ role: 'admin' });

        const cookieStore = await cookies();
        cookieStore.set('auth_token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 60 * 60 * 24 // 24 hours
        });

        return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
}
