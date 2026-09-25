import { NextResponse } from 'next/server';
import { runDueChecks } from '@/app/lib/check';

export const dynamic = 'force-dynamic';

export async function POST() {
    const result = await runDueChecks();
    return NextResponse.json(result);
}
