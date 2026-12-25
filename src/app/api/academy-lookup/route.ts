import { NextRequest, NextResponse } from 'next/server';
import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { buildConsultationChecklist } from '@/lib/accessibility';
import {
  detectExcerptClaimsAgainstNeis,
  type ExcerptClaimGap,
} from '@/lib/contradiction-analyzer';
import { MAX_TOUR_ITEMS } from '@/lib/tour-store';
import type {
  AcademyEntry,
  ConsultationChecklistItem,
  RegionBenchmark,
} from '@/lib/types';

export const dynamic = 'force-dynamic';

interface AcademyLookupItem {
  academy: AcademyEntry;
  benchmark: RegionBenchmark;
  checklistItems: ConsultationChecklistItem[];
  contradictions: ExcerptClaimGap[];
}

const MAX_SCANNED_SLUGS = MAX_TOUR_ITEMS * 4;

export async function GET(req: NextRequest) {
  const snap = getSnapshot();
  const rawSlugs = req.nextUrl.searchParams.get('slugs') ?? '';
  const seen = new Set<string>();
  const items: Record<string, AcademyLookupItem> = {};
  let foundCount = 0;

  for (const part of rawSlugs.split(',')) {
    const slug = part.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    if (seen.size > MAX_SCANNED_SLUGS) break;
    const found = getAcademyBySlug(slug);
    if (!found) continue;
    const { academy, question } = found;
    const checklist = buildConsultationChecklist(
      [academy],
      academy.leafKey,
      question.benchmark,
    );
    const contradictions = detectExcerptClaimsAgainstNeis(
      academy.responseExcerpts,
      academy.name,
      academy.neis,
    );
    items[slug] = {
      academy,
      benchmark: question.benchmark,
      checklistItems: checklist.perAcademy[0]?.items ?? [],
      contradictions,
    };
    foundCount += 1;
    if (foundCount >= MAX_TOUR_ITEMS) break;
  }

  return NextResponse.json(
    { weekStart: snap.weekStart, items },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
