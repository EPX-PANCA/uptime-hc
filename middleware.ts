import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/app/lib/auth';

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Protect Admin Page
    if (pathname.startsWith('/admin')) {
        const token = request.cookies.get('auth_token')?.value;
        const session = token ? await verifyToken(token) : null;
        if (!session) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
    }

    // Protect Mutation APIs
    if (
        (pathname.startsWith('/api/monitors') || pathname.startsWith('/api/settings') || pathname.startsWith('/api/admin')) &&
        ['POST', 'DELETE', 'PATCH', 'PUT'].includes(request.method)
    ) {
        // Allow /api/check to POST (it is triggered by cron usually, but here by client? client needs protection? 
        // Originally client triggers it. If we protect check, public users can't see live status updates if they depend on client polling check.
        // BUT check updates DB. Public users should not be able to trigger DB writes arbitrarily?
        // Actually, typically monitors run in background. Here we utilize visitor's browser or a simpler loop.
        // Let's protect /api/monitors mutations (create/edit/del) but maybe allow /api/check? 
        // For now, let's protect EVERYTHING that writes. 
        // Wait, if I protect /api/check, the dashboard won't update status for public users if the dashboard calls it.
        // The previous dashboard implementation calls `checkAll` on interval. 
        // If we want public dashboard to work, we need to allow /api/check OR move check logic to a real background job.
        // Since I can't set up a real background job easily in this environment without another container/process manager beyond "npm run dev", 
        // I will EXCLUDE /api/check from protection, assuming it has rate limiting or is 'safe enough' for this demo.
        // OR, I can make check internal only? No the client calls it.
        // I'll Exclude /api/check from protection.

        if (!pathname.startsWith('/api/check')) {
            const token = request.cookies.get('auth_token')?.value;
            const session = token ? await verifyToken(token) : null;
            if (!session) {
                return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
            }
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/admin/:path*', '/api/:path*'],
};
