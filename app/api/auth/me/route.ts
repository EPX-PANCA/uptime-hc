import { NextResponse } from 'next/server';
import { verifyToken } from '@/app/lib/auth';
import { cookies } from 'next/headers';

export async function GET() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;
    const session = token ? await verifyToken(token) : null;
    return NextResponse.json({ isLoggedIn: !!session });
}
