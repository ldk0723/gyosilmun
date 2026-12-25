import { NextRequest, NextResponse } from 'next/server';
import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { buildConsultationChecklist } from '@/lib/accessibility';
import { detectTextClaimsAgainstNeis } from '@/lib/contradiction-analyzer';
import { MAX_TOUR_ITEMS } from '@/lib/tour-store';
import type {
  AcademyEntry,
  ConsultationChecklistItem,
  RegionBenchmark,
} from '@/lib/types';
import type { InlineClaimGap } from '@/lib/contradiction-analyzer';

export const dynamic = 'force-dynamic';

interface AcademyLookupItem {
  academy: AcademyEntry;
  benchmark: RegionBenchmark;
  checklistItems: ConsultationChecklistItem[];
  contradictions: InlineClaimGap[];
}

function safeDecodeSlug(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const snap = getSnapshot();
  const rawSlugs = req.nextUrl.searchParams.get('slugs') ?? '';
  const uniqueSlugs: string[] = [];
  const seen = new Set<string>();

  for (const part of rawSlugs.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const decoded = safeDecodeSlug(trimmed)?.trim();
    if (!decoded || seen.has(decoded)) continue;
    seen.add(decoded);
    uniqueSlugs.push(decoded);
    if (uniqueSlugs.length >= MAX_TOUR_ITEMS) break;
  }

  const items: Record<string, AcademyLookupItem> = {};
  for (const slug of uniqueSlugs) {
    const found = getAcademyBySlug(slug);
    if (!found) continue;
    const { academy, question } = found;
    const checklist = buildConsultationChecklist(
      [academy],
      academy.leafKey,
      question.benchmark,
    );
    const contradictions = detectTextClaimsAgainstNeis(
      academy.responseExcerpts.map((ex) => ex.excerpt).join('\n'),
      academy.name,
      academy.neis,
    );
    items[slug] = {
      academy,
      benchmark: question.benchmark,
      checklistItems: checklist.perAcademy[0]?.items ?? [],
      contradictions,
    };
  }

  return NextResponse.json(
    { weekStart: snap.weekStart, items },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
