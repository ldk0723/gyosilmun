import { getSnapshot } from '@/lib/snapshot-store';
import { renderOgCard } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();
  const { findings } = snap;

  return renderOgCard({
    kicker: 'DATA REPORT & EXPORT',
    title: `${findings.totalRegions} Regions Report`,
    subtitle: 'Nationwide NEIS Match, Tuition Disclosure & AI Citation Rates | CSV / JSON',
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'Total Queries', value: `${findings.totalQuestions}`, tone: 'ink' },
      { label: 'NEIS Match Rate', value: `${Math.round(findings.neisMatchRate * 100)}%`, tone: 'accent' },
      { label: 'Tuition Disclosed', value: `${Math.round(findings.tuitionDisclosedRate * 1000) / 10}%`, tone: 'ink' },
      { label: 'AI Price Rate', value: `${Math.round(findings.priceMentionRate * 1000) / 10}%`, tone: 'warn' },
    ],
  });
}
