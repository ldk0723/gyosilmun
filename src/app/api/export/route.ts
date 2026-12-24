import { NextRequest, NextResponse } from 'next/server';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';

export const dynamic = 'force-dynamic';

function csvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET(req: NextRequest) {
  const format = req.nextUrl.searchParams.get('format') === 'csv' ? 'csv' : 'json';
  const snap = getSnapshot();

  const rows = Object.values(snap.questions).map((q) => {
    const neisMatched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
    const tuitionDisclosed = q.academies.filter((a) => a.neis.tuition.disclosed).length;
    return {
      source: 'GenRank.com',
      weekStart: q.weekStart,
      slug: q.slug,
      region: getRegionMeta(q.regionSlug)?.nameKo ?? q.regionSlug,
      subject: getSubjectMeta(q.leafKey)?.label ?? q.leafKey,
      questionText: q.text,
      validAiResponses: q.validResponseCount,
      priceMentionCount: q.priceMentionCount,
      blogDirectoryRate: q.citations.blogDirectoryRate,
      publicCitationCount: q.citations.publicCitationCount,
      academyCount: q.academies.length,
      neisMatchedCount: neisMatched,
      tuitionDisclosedCount: tuitionDisclosed,
      benchmarkMedianKrw: q.benchmark.medianKrw ?? '',
      genrankUrl: q.links.questionUrl,
    };
  });

  if (format === 'csv') {
    const headers = Object.keys(rows[0] ?? {});
    const lines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => csvCell((r as Record<string, unknown>)[h])).join(',')),
    ];
    return new NextResponse('\uFEFF' + lines.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="gyosilmun-${snap.weekStart}.csv"`,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  return NextResponse.json(
    {
      source: 'GenRank.com',
      publicDataSource: '교육부 나이스(NEIS) 학원교습소정보',
      weekStart: snap.weekStart,
      methodologyVersion: snap.methodologyVersion,
      findings: snap.findings,
      rows,
    },
    {
      headers: {
        'Content-Disposition': `attachment; filename="gyosilmun-${snap.weekStart}.json"`,
        'Cache-Control': 'public, max-age=3600',
      },
    },
  );
}
