import { getSnapshot } from '@/lib/snapshot-store';
import { renderOgCard } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();
  const { findings } = snap;
  const pricePct = `${Math.round(findings.priceMentionRate * 1000) / 10}%`;
  const blogPct = `${Math.round(findings.blogDirectoryCitationRate * 100)}%`;
  const neisPct = `${Math.round(findings.neisMatchRate * 100)}%`;

  return renderOgCard({
    kicker: 'NATIONAL LEDGER',
    title: 'GenRank x NEIS Academy Ledger',
    subtitle: `${findings.totalRegions} Regions | ${findings.totalQuestions} Queries | ${findings.totalAcademies.toLocaleString('en-US')} Academies Verified`,
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'AI Price Mentioned', value: pricePct, tone: 'warn' },
      { label: 'Blog & Map Citations', value: blogPct, tone: 'ink' },
      { label: 'NEIS Registered', value: neisPct, tone: 'accent' },
    ],
  });
}
