import Link from 'next/link';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getAcademyBySlug, getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { buildConsultationChecklist } from '@/lib/accessibility';
import { detectExcerptClaimsAgainstNeis } from '@/lib/contradiction-analyzer';
import { decodeTourSharePayload, type TourItem } from '@/lib/tour-store';
import type { AcademyEntry } from '@/lib/types';
import {
  TourWorkbenchClient,
  type TourAcademyLookup,
} from '@/components/TourWorkbenchClient';
import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const snap = getSnapshot();
  const title = '상담 투어 워크스페이스 — 후보 비교표·일정·질문지';
  const description = `${snap.weekStart} 측정 주 기준 담아 둔 학원 후보 최대 5곳의 상담 견적, 동네 공시 교습비 비교표, 방문 일정(.ics), 체크리스트를 로그인 없이 이 기기에서 관리합니다. 출처: GenRank.com`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/tour`,
    },
    openGraph: buildRouteOpenGraph({
      title,
      description,
      url: `${SITE_URL}/tour`,
      images: ['/tour/opengraph-image'],
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/tour/opengraph-image'],
    },
  };
}

function toSampleTourItem(
  academy: AcademyEntry,
  regionLabel: string,
  subjectLabel: string,
  weekStart: string,
): TourItem {
  return {
    academySlug: academy.slug,
    questionSlug: academy.questionSlug,
    name: academy.name,
    regionLabel,
    subjectLabel,
    savedWeekStart: weekStart,
    savedAiModelsThisWeek: academy.aiModelsThisWeek,
    savedDisclosedMinKrw: academy.neis.tuition.minKrw,
    status: 'planned',
    quotedTuitionKrw: null,
    quotedExtraKrw: null,
    visitDate: '',
    visitTime: '',
    checkedQuestions: [],
    memo: '',
    roadAddress: academy.neis.roadAddress,
    tel: academy.neis.tel,
    genrankEntityUrl: academy.genrankEntityUrl,
  };
}

function buildLookup(slug: string): TourAcademyLookup | null {
  const found = getAcademyBySlug(slug);
  if (!found) return null;
  const { academy, question } = found;
  const checklist = buildConsultationChecklist([academy], academy.leafKey, question.benchmark);
  const contradictions = detectExcerptClaimsAgainstNeis(
    academy.responseExcerpts,
    academy.name,
    academy.neis,
  );
  return {
    academy,
    benchmark: question.benchmark,
    checklistItems: checklist.perAcademy[0]?.items ?? [],
    contradictions,
  };
}

export default async function TourPage({
  searchParams,
}: {
  searchParams: Promise<{ share?: string }>;
}) {
  const sp = await searchParams;
  const initialShare = typeof sp.share === 'string' ? sp.share : null;
  const snap = getSnapshot();

  const gangnamMath = snap.questions['services-education-math--seoul-gangnam'];
  const sampleAcademies = gangnamMath
    ? [...gangnamMath.academies]
        .sort((a, b) => {
          const aExact = a.neis.status === 'exact' ? 0 : 1;
          const bExact = b.neis.status === 'exact' ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          return b.aiModelsThisWeek - a.aiModelsThisWeek;
        })
        .slice(0, 2)
    : [];

  const sampleRegionLabel = gangnamMath
    ? (getRegionMeta(gangnamMath.regionSlug)?.shortName ?? '강남')
    : '강남';
  const sampleSubjectLabel = gangnamMath
    ? (getSubjectMeta(gangnamMath.leafKey)?.label ?? '수학학원')
    : '수학학원';

  const sampleItems: TourItem[] = sampleAcademies.map((a) =>
    toSampleTourItem(a, sampleRegionLabel, sampleSubjectLabel, snap.weekStart),
  );

  const initialLookups: Record<string, TourAcademyLookup> = {};
  for (const item of sampleItems) {
    const lk = buildLookup(item.academySlug);
    if (lk) initialLookups[item.academySlug] = lk;
  }
  if (initialShare) {
    const sharedEntries = decodeTourSharePayload(initialShare);
    for (const entry of sharedEntries) {
      if (!initialLookups[entry.academySlug]) {
        const lk = buildLookup(entry.academySlug);
        if (lk) initialLookups[entry.academySlug] = lk;
      }
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-2.5">
        <nav aria-label="경로" className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-muted)]">
          <Link href="/" className="hover:text-[var(--ink)] hover:underline underline-offset-4">
            홈
          </Link>
          <span>/</span>
          <span className="text-[var(--ink-secondary)]">상담 투어</span>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
            내 상담 투어 워크스페이스
          </h1>
          <a
            href="https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1 hover:text-[var(--ink)]"
          >
            <span>GenRank 질문 원문</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed max-w-3xl">
          담아 둔 후보 학원 최대 5곳의 상담 견적, 동네 공시 교습비 비교, 방문 일정(.ics), 맞춤 질문 체크리스트,
          메모를 한 화면에서 정리합니다. 모든 기록은 이 기기 브라우저에만 저장되며 별도 서버에 보관되지 않습니다.
        </p>
        <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
          측정 주 {snap.weekStart} · 출처: GenRank.com · 교육부 나이스(NEIS) 학원교습소정보
        </p>
      </div>

      <TourWorkbenchClient
        weekStart={snap.weekStart}
        sampleItems={sampleItems}
        initialShare={initialShare}
        initialLookups={initialLookups}
      />
    </div>
  );
}
