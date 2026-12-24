import { NextResponse } from 'next/server';
import { getSnapshot } from '@/lib/snapshot-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const snap = getSnapshot();
    return NextResponse.json(
      {
        ok: true,
        weekStart: snap.weekStart,
        methodologyVersion: snap.methodologyVersion,
        regionCount: snap.regions.length,
        questionCount: snap.findings.totalQuestions,
        generatedAt: snap.generatedAt,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json({ ok: false, error: 'Snapshot unavailable' }, { status: 503 });
  }
}
