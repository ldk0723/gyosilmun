import { getSnapshot } from '@/lib/snapshot-store';
import { renderOgCard } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();
  const modelCount = snap.models.length;

  return renderOgCard({
    kicker: 'PASTE CHECK TOOL',
    title: `AI ${modelCount}-Model Check`,
    subtitle: 'Paste Any AI Answer to Verify NEIS Registration & Tuition',
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'AI Models Tracked', value: `${modelCount}`, tone: 'ink' },
      { label: 'Regions Indexed', value: `${snap.findings.totalRegions}`, tone: 'accent' },
      { label: 'Academies Checked', value: `${snap.findings.totalAcademies.toLocaleString('en-US')}`, tone: 'ink' },
    ],
  });
}
