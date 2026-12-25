import { getQuestionBySlug, getSnapshot } from '@/lib/snapshot-store';
import { formatKrwAscii, formatLeafAscii, renderOgCard, toAsciiCode } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
  const snap = getSnapshot();

  const matched = q ? q.academies.filter((a) => a.neis.status !== 'unmatched').length : 0;
  const total = q ? q.academies.length : 0;
  const blogText = `${q ? Math.round(q.citations.blogDirectoryRate * 100) : 0}%`;
  const priceText = q ? `${q.priceMentionCount}/${q.validResponseCount}` : '0/0';
  const medianText = formatKrwAscii(q?.benchmark.medianKrw ?? null);
  const weekLabel = q?.weekStart ?? snap.weekStart;

  const fallbackParts = slug.replace(/^services-education-/, '').split('--');
  const subjectCode = q ? formatLeafAscii(q.leafKey) : toAsciiCode(fallbackParts[0] ?? '', 'ACADEMY');
  const regionCode = q
    ? toAsciiCode(q.regionSlug, 'REGION')
    : toAsciiCode(fallbackParts[1] ?? '', 'REGION');

  return renderOgCard({
    kicker: `${regionCode} / ${subjectCode}`,
    title: q ? 'Academy Verification Report' : 'Question Record Not Found',
    subtitle: q
      ? 'NEIS Official Check | Tuition Benchmark | AI Citation Breakdown'
      : 'Check nationwide 56 regions ledger on GYOSILMUN',
    weekLabel,
    metrics: [
      { label: 'NEIS Matched', value: `${matched}/${total}`, tone: 'accent' },
      { label: 'AI Price Listed', value: priceText, tone: 'warn' },
      { label: 'Blog/Map Cited', value: blogText, tone: 'ink' },
      { label: 'Median Tuition', value: medianText, tone: 'ink' },
    ],
  });
}
