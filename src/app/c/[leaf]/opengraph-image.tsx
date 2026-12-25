import { getCategoryDetail, getSnapshot } from '@/lib/snapshot-store';
import { isAcademyLeaf } from '@/lib/regions-map';
import {
  formatKrwAscii,
  formatLeafAscii,
  formatLeafTitleAscii,
  renderOgCard,
  toAsciiCode,
} from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1] + sorted[mid]) / 2) : sorted[mid];
}

export default async function Image({
  params,
}: {
  params: Promise<{ leaf: string }>;
}) {
  const { leaf } = await params;
  const snap = getSnapshot();

  if (!isAcademyLeaf(leaf)) {
    return renderOgCard({
      kicker: `SUBJECT / ${toAsciiCode(leaf.replace(/^services-education-/, ''), 'CATEGORY')}`,
      title: 'Subject Benchmark Ledger',
      subtitle: 'Nationwide NEIS Registration & Tuition Comparison',
      weekLabel: snap.weekStart,
      metrics: [
        { label: 'Regions Tracked', value: '0', tone: 'ink' },
        { label: 'NEIS Matched', value: '0/0', tone: 'accent' },
        { label: 'AI Price Listed', value: '0/0', tone: 'warn' },
        { label: 'Median Tuition', value: 'N/A', tone: 'ink' },
      ],
    });
  }

  const detail = getCategoryDetail(leaf);
  const questions = detail?.questions ?? [];
  const totalAcademies = questions.reduce((acc, q) => acc + q.academies.length, 0);
  const totalMatched = questions.reduce(
    (acc, q) => acc + q.academies.filter((a) => a.neis.status !== 'unmatched').length,
    0,
  );
  const priceMentions = questions.reduce((acc, q) => acc + q.priceMentionCount, 0);
  const validResponses = questions.reduce((acc, q) => acc + q.validResponseCount, 0);
  const medianKrw = computeMedian(
    questions.map((q) => q.benchmark.medianKrw).filter((v): v is number => v !== null),
  );

  return renderOgCard({
    kicker: `SUBJECT / ${formatLeafAscii(leaf)}`,
    title: `${formatLeafTitleAscii(leaf)} Benchmark`,
    subtitle: `${questions.length} Regions | NEIS Registration & Tuition Comparison`,
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'Regions Tracked', value: `${questions.length}`, tone: 'ink' },
      { label: 'NEIS Matched', value: `${totalMatched}/${totalAcademies}`, tone: 'accent' },
      { label: 'AI Price Listed', value: `${priceMentions}/${validResponses}`, tone: 'warn' },
      { label: 'Median Tuition', value: formatKrwAscii(medianKrw), tone: 'ink' },
    ],
  });
}
