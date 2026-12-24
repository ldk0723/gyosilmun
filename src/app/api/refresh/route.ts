import { NextResponse } from 'next/server';
import { checkNewWeekIfConfigured } from '@/lib/snapshot-store';

export const dynamic = 'force-dynamic';

export async function POST() {
  const result = await checkNewWeekIfConfigured();
  return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
