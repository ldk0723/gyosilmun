import { getSnapshot } from '@/lib/snapshot-store';
import { renderOgCard } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();

  return renderOgCard({
    kicker: 'WORKSPACE & CALENDAR',
    title: 'Consultation Tour',
    subtitle: 'Compare up to 5 Academies | Quote vs NEIS | ICS Calendar & Share Link',
    weekLabel: snap.weekStart,
    metrics: [
      { label: 'Candidate Limit', value: '5', tone: 'ink' },
      { label: 'Calendar Export', value: '.ICS', tone: 'accent' },
      { label: 'AI Models Synced', value: `${snap.models.length}`, tone: 'ink' },
    ],
  });
}
