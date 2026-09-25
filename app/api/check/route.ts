import { NextResponse } from 'next/server';
import { runSingleCheck } from '@/app/lib/check';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    let id: string | undefined;
    try {
        const body = await request.json();
        id = body?.id;
    } catch {
        return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    if (!id) {
        return NextResponse.json({ error: 'Monitor id is required' }, { status: 400 });
    }

    const updated = await runSingleCheck(id);
    if (!updated) {
        return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });
    }

    return NextResponse.json(updated);
}
