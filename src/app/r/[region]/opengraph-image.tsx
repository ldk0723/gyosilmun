import { getRegionDetail, getSnapshot } from '@/lib/snapshot-store';
import { formatKrwAscii, renderOgCard, toAsciiCode } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ region: string }>;
}) {
  const { region } = await params;
  const detail = getRegionDetail(region);
  const snap = getSnapshot();

  if (!detail) {
    return renderOgCard({
      kicker: toAsciiCode(region, 'REGION'),
      title: 'Regional Verification Ledger',
      subtitle: `${snap.findings.totalRegions} Regions | GenRank x NEIS Verification`,
      weekLabel: snap.weekStart,
      metrics: [
        { label: 'Subjects', value: '0', tone: 'ink' },
        { label: 'NEIS Matched', value: '0/0', tone: 'accent' },
        { label: 'AI Price Listed', value: '0/0', tone: 'warn' },
        { label: 'Median Tuition', value: 'N/A', tone: 'ink' },
      ],
    });
  }

  const { region: reg, questions } = detail;
  const regionCode = toAsciiCode(reg.slug, 'REGION');
  const officeCode = toAsciiCode(reg.officeCode, 'NEIS');

  return renderOgCard({
    kicker: `${regionCode} | OFFICE ${officeCode}`,
    title: 'Regional Academy Ledger',
    subtitle: `${questions.length} Subjects | ${reg.academyCount} Academies Checked vs NEIS`,
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'Subjects Tracked', value: `${questions.length}`, tone: 'ink' },
      { label: 'NEIS Matched', value: `${reg.neisMatchedCount}/${reg.academyCount}`, tone: 'accent' },
      { label: 'AI Price Listed', value: `${reg.priceMentionCount}/${reg.validResponseCount}`, tone: 'warn' },
      { label: 'Median Tuition', value: formatKrwAscii(reg.medianTuitionKrw), tone: 'ink' },
    ],
  });
}
