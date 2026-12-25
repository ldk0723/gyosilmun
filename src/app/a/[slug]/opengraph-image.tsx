import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { formatKrwRangeAscii, formatLeafAscii, renderOgCard, toAsciiCode } from '@/lib/og-card';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

function safeDecodeSlug(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = safeDecodeSlug(slug);
  const found = decoded ? getAcademyBySlug(decoded) : null;
  const snap = getSnapshot();

  if (!found) {
    return renderOgCard({
      kicker: 'ACADEMY RECORD',
      title: 'NEIS Verification Dossier',
      subtitle: 'Record not found in current weekly snapshot',
      weekLabel: snap.weekStart,
      metrics: [
        { label: 'AI Mentions', value: 'N/A', tone: 'ink' },
        { label: '4w Inclusion', value: 'N/A', tone: 'ink' },
        { label: 'Capacity', value: 'N/A', tone: 'ink' },
        { label: 'Tuition', value: 'N/A', tone: 'warn' },
      ],
    });
  }

  const { academy, question } = found;
  const regionCode = toAsciiCode(academy.regionSlug, 'REGION');
  const subjectCode = formatLeafAscii(academy.leafKey);
  const hasAsciiAsnum =
    academy.neis.status !== 'unmatched' &&
    Boolean(academy.neis.asnum) &&
    /^[\x20-\x7e]+$/.test(academy.neis.asnum ?? '');
  const neisTitle =
    academy.neis.status === 'unmatched'
      ? 'NEIS Unmatched'
      : hasAsciiAsnum
        ? `NEIS #${academy.neis.asnum}`
        : 'NEIS Matched';

  const statusSubtitleMap: Record<typeof academy.neis.status, string> = {
    exact: 'Exact NEIS Registration Match',
    multi_branch: 'Multi-Branch NEIS Match',
    other_district: 'Other-District NEIS Match',
    closed_or_paused: 'Closed or Paused NEIS Status',
    unmatched: 'No Exact NEIS Registration Name Match',
  };

  const capacityValue =
    academy.neis.dailyCapacity !== null
      ? `${academy.neis.dailyCapacity.toLocaleString('en-US')}`
      : 'N/A';

  const tuitionValue = academy.neis.tuition.disclosed
    ? formatKrwRangeAscii(academy.neis.tuition.minKrw, academy.neis.tuition.maxKrw)
    : 'Undisclosed';

  return renderOgCard({
    kicker: `${regionCode} / ${subjectCode}`,
    title: neisTitle,
    subtitle: `${statusSubtitleMap[academy.neis.status]} | GenRank x NEIS Dossier`,
    weekLabel: question.weekStart,
    metrics: [
      { label: 'AI Mentions', value: `${academy.aiModelsThisWeek}/${snap.models.length}`, tone: 'accent' },
      { label: '4w Inclusion', value: `${Math.round(academy.inclusionRate4w * 100)}%`, tone: 'ink' },
      { label: 'Capacity', value: capacityValue, tone: 'ink' },
      { label: 'Tuition', value: tuitionValue, tone: tuitionValue === 'Undisclosed' ? 'warn' : 'accent' },
    ],
  });
}
