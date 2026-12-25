import Link from 'next/link';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { analyzeSnapshotDiscoveries } from '@/lib/contradiction-analyzer';
import type { AcademyEntry } from '@/lib/types';
import type { TourItem } from '@/lib/tour-store';
import { HomeTourBar } from '@/components/HomeTourBar';
import { HomeQuoteReceipt, type QuoteReceiptPreset } from '@/components/HomeQuoteReceipt';
import { HomeFinderForm } from '@/components/HomeFinderForm';
import { HomeLivePreview, type PreviewDistrict } from '@/components/HomeLivePreview';
import { StateNotice } from '@/components/StateNotice';

import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const snap = getSnapshot();
  const ogTitle = '교실문 앞 — AI가 추천한 우리 동네 학원 검증표';
  const ogDescription = `AI 답변 중 수강료 금액 언급 ${Math.round(snap.findings.priceMentionRate * 1000) / 10}%, 블로그·지도 출처 의존 ${Math.round(snap.findings.blogDirectoryCitationRate * 100)}% (${snap.weekStart} 기준).`;

  return {
    title: `교실문 앞 — AI가 추천한 동네 학원 ${snap.findings.totalQuestions}곳 교육청 대조표`,
    description: `${snap.weekStart} 측정 주 기준 AI ${snap.models.length}곳 답변 ${snap.findings.totalAiResponses}건과 교육부 나이스(NEIS) 공시 교습비·등록·업력·거리 데이터를 대조합니다. 출처: GenRank.com`,
    alternates: {
      canonical: `${SITE_URL}/`,
    },
    openGraph: buildRouteOpenGraph({
      title: ogTitle,
      description: ogDescription,
      url: `${SITE_URL}/`,
      images: ['/opengraph-image'],
    }),
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: ['/opengraph-image'],
    },
  };
}

const RECEIPT_PRESET_SLUGS = [
  { slug: 'services-education-math--seoul-gangnam', label: '강남 수학', fallbackTuitionKrw: 540000 },
  { slug: 'services-education-english--gg-bundang', label: '분당 영어', fallbackTuitionKrw: 280000 },
  { slug: 'services-education-math--daegu-suseong', label: '수성 수학', fallbackTuitionKrw: 250000 },
  { slug: 'services-education-art--incheon', label: '인천 미술', fallbackTuitionKrw: 180000 },
];

const PREVIEW_SLUGS = [
  { slug: 'services-education-math--seoul-gangnam', label: '강남 수학' },
  { slug: 'services-education-english--gg-bundang', label: '분당 영어' },
  { slug: 'services-education-math--daegu-suseong', label: '수성 수학' },
  { slug: 'services-education-math--seoul-yangcheon', label: '목동 수학' },
];

const FEATURED_SLUGS = [
  { slug: 'services-education-math--seoul-gangnam', note: '강남 수학학원' },
  { slug: 'services-education-english--gg-bundang', note: '분당 영어학원' },
  { slug: 'services-education-math--daegu-suseong', note: '수성 수학학원' },
  { slug: 'services-education-math--busan-haeundae', note: '해운대 수학학원' },
  { slug: 'services-education-english--seoul-songpa', note: '송파 영어학원' },
  { slug: 'services-education-math--seoul-yangcheon', note: '목동 수학학원' },
];

function toTourItem(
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

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const snap = getSnapshot();
  const { findings } = snap;
  const discoveries = analyzeSnapshotDiscoveries(snap);
  const { consensusBlindspot } = discoveries;
  const matchedUndisclosedCount = Math.max(
    0,
    consensusBlindspot.undisclosedCount - consensusBlindspot.unmatchedCount,
  );
  const blindspotPct = Math.round(consensusBlindspot.undisclosedRate * 1000) / 10;
  const topSpread = discoveries.tuitionSpreads[0] ?? null;
  const topContradictions = discoveries.contradictions.slice(0, 3);

  const modelCount = snap.models.length;
  const pricePct = Math.round(findings.priceMentionRate * 1000) / 10;
  const blogPct = Math.round(findings.blogDirectoryCitationRate * 100);

  const gangnamMath = snap.questions['services-education-math--seoul-gangnam'];
  const sampleItems: TourItem[] = gangnamMath
    ? [...gangnamMath.academies]
        .sort((a, b) => {
          const aExact = a.neis.status === 'exact' ? 0 : 1;
          const bExact = b.neis.status === 'exact' ? 0 : 1;
          if (aExact !== bExact) return aExact - bExact;
          return b.aiModelsThisWeek - a.aiModelsThisWeek;
        })
        .slice(0, 2)
        .map((a) =>
          toTourItem(
            a,
            getRegionMeta(gangnamMath.regionSlug)?.shortName ?? '강남',
            getSubjectMeta(gangnamMath.leafKey)?.label ?? '수학학원',
            snap.weekStart,
          ),
        )
    : [];

  const receiptPresets: QuoteReceiptPreset[] = RECEIPT_PRESET_SLUGS.map((item) => {
    const q = snap.questions[item.slug];
    if (!q) return null;
    const regionLabel = getRegionMeta(q.regionSlug)?.shortName ?? q.regionSlug;
    const subjectLabel = getSubjectMeta(q.leafKey)?.label ?? q.leafKey;
    const topAcad =
      [...q.academies].sort((a, b) => {
        const aExact = a.neis.status === 'exact' ? 0 : 1;
        const bExact = b.neis.status === 'exact' ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        return b.aiModelsThisWeek - a.aiModelsThisWeek;
      })[0] ?? null;

    const defaultTuitionKrw =
      q.benchmark.medianKrw !== null
        ? Math.max(100000, Math.round(q.benchmark.medianKrw / 10000) * 10000)
        : item.fallbackTuitionKrw;

    return {
      slug: item.slug,
      label: item.label,
      regionLabel,
      subjectLabel,
      defaultTuitionKrw,
      benchmarkMedianKrw: q.benchmark.medianKrw,
      benchmarkMinKrw: q.benchmark.minKrw,
      benchmarkMaxKrw: q.benchmark.maxKrw,
      topAcademy: topAcad ? toTourItem(topAcad, regionLabel, subjectLabel, snap.weekStart) : null,
      questionUrl: q.links.questionUrl,
    };
  }).filter((x): x is QuoteReceiptPreset => x !== null);

  const previewItems: PreviewDistrict[] = PREVIEW_SLUGS.map((item): PreviewDistrict | null => {
    const q = snap.questions[item.slug];
    if (!q) return null;
    const regionName = getRegionMeta(q.regionSlug)?.shortName ?? q.regionSlug;
    const subjectLabel = getSubjectMeta(q.leafKey)?.label ?? q.leafKey;
    const topAcademies = [...q.academies]
      .sort((a, b) => {
        const aMatched = a.neis.status === 'unmatched' ? 1 : 0;
        const bMatched = b.neis.status === 'unmatched' ? 1 : 0;
        if (aMatched !== bMatched) return aMatched - bMatched;
        return b.aiModelsThisWeek - a.aiModelsThisWeek;
      })
      .slice(0, 3)
      .map((a) => ({
        slug: a.slug,
        questionSlug: a.questionSlug,
        name: a.name,
        neisStatus: a.neis.status,
        yearsOpen: a.neis.yearsOpen,
        branchCount: a.neis.branchCount,
        branchCountTruncated: a.neis.branchCountTruncated,
        tuitionDisclosed: a.neis.tuition.disclosed,
        minKrw: a.neis.tuition.minKrw,
        maxKrw: a.neis.tuition.maxKrw,
        aiModelsThisWeek: a.aiModelsThisWeek,
        roadAddress: a.neis.roadAddress,
        tel: a.neis.tel,
        genrankEntityUrl: a.genrankEntityUrl,
      }));

    return {
      slug: item.slug,
      label: item.label,
      regionName,
      subjectLabel,
      matchedCount: q.academies.filter((a) => a.neis.status !== 'unmatched').length,
      totalCount: q.academies.length,
      priceMentionCount: q.priceMentionCount,
      validResponseCount: q.validResponseCount,
      blogDirectoryRate: q.citations.blogDirectoryRate,
      publicCitationCount: q.citations.publicCitationCount,
      totalCitations: q.citations.totalCitations,
      medianKrw: q.benchmark.medianKrw,
      minKrw: q.benchmark.minKrw,
      maxKrw: q.benchmark.maxKrw,
      questionUrl: q.links.questionUrl,
      academies: topAcademies,
    };
  }).filter((x): x is PreviewDistrict => x !== null);

  const featured = FEATURED_SLUGS.map((item) => {
    const q = snap.questions[item.slug];
    if (!q) return null;
    return {
      ...item,
      regionName: getRegionMeta(q.regionSlug)?.shortName ?? q.regionSlug,
      subjectLabel: getSubjectMeta(q.leafKey)?.label ?? q.leafKey,
      academyCount: q.academies.length,
      matchedCount: q.academies.filter((a) => a.neis.status !== 'unmatched').length,
      medianTuition: q.benchmark.medianKrw,
      priceMentionCount: q.priceMentionCount,
      validResponseCount: q.validResponseCount,
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6">
      {/* Band 0: Persistent Consultation Tour Resume / 1-click Sample */}
      <div className="pt-5">
        <HomeTourBar weekStart={snap.weekStart} sampleItems={sampleItems} />
      </div>

      {/* Band 1: Immediate Interactive Quote Receipt + District Finder */}
      <section className="pt-8 sm:pt-12 pb-12 space-y-6">
        <div className="space-y-2.5 max-w-3xl">
          <h1 className="display-heading text-[26px] sm:text-[42px] text-[var(--ink)]">
            AI가 추천한 우리 동네 학원, 견적·환불·등록증부터 확인합니다
          </h1>
          <p className="text-[16px] text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
            상담실 견적을 누르면 교육부 나이스(NEIS) 동네 공시 중앙값과 학원법 법정 환불액을 바로 대조합니다.
          </p>
        </div>

        {state === 'empty' && (
          <StateNotice
            kind="empty"
            title="선택한 학군에 측정된 과목이 없습니다"
            description={`다른 지역이나 과목을 고르시거나 전국 ${findings.totalRegions}개 학군 리포트에서 전체 목록을 확인하세요.`}
            actionHref="/report"
            actionLabel="전국 팩트표 보기"
          />
        )}
        {state === 'error' && (
          <StateNotice
            kind="error"
            title="외부 공공데이터 응답이 지연되었습니다"
            description="이미 저장된 주간 스냅샷 데이터는 정상 열람할 수 있습니다."
            actionHref="/"
            actionLabel="기본 화면으로 돌아가기"
          />
        )}

        <HomeQuoteReceipt
          presets={receiptPresets}
          regions={snap.regions}
          weekStart={snap.weekStart}
        />

        <div className="pt-2 space-y-2">
          <p className="text-[13px] font-semibold text-[var(--ink-secondary)]">
            전국 {findings.totalRegions}개 학군 × 8과목 대조표 직접 찾기
          </p>
          <HomeFinderForm regions={snap.regions} questionCount={findings.totalQuestions} />
          <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
            측정 주 {snap.weekStart} · 전국 {findings.totalRegions}개 학군 · AI {modelCount}곳 답변{' '}
            {findings.totalAiResponses.toLocaleString('ko-KR')}건 · 출처: GenRank.com
          </p>
        </div>
      </section>

      {/* Band 2: Upgraded Nationwide Proof Strip + Contradiction Evidence Cards */}
      <section aria-label="이번 주 전국 실측 요약" className="border-y border-[var(--hairline)] py-12 space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[40px] font-bold tracking-[-0.03em] leading-none text-[var(--warn)] tabular-nums">
              {blindspotPct}%
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              {consensusBlindspot.thresholdModels}곳+ AI 추천 중 공시 교습비 미확인
            </p>
            <p className="text-[13px] text-[var(--ink-muted)] leading-snug tabular-nums">
              {consensusBlindspot.totalHighConsensus}곳 중 등록명 미일치{' '}
              {consensusBlindspot.unmatchedCount}곳 + 등록 확인 후 공시 미기재{' '}
              {matchedUndisclosedCount}곳
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[40px] font-bold tracking-[-0.03em] leading-none text-[var(--ink)] tabular-nums">
              {pricePct}%
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              AI 답변 중 수강료 금액 언급
            </p>
            <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
              {findings.priceMentionCount} / {findings.totalAiResponses.toLocaleString('ko-KR')}건 ·{' '}
              <a
                href="https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] underline underline-offset-4"
              >
                원문 ↗
              </a>
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[40px] font-bold tracking-[-0.03em] leading-none text-[var(--accent)] tabular-nums">
              {blogPct}%
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              블로그·지도·목록 출처 비중
            </p>
            <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
              인용 {findings.totalCitations.toLocaleString('ko-KR')}건 중 공공 {findings.publicCitationCount}건 ·{' '}
              <a
                href="https://www.genrank.com/ko-kr/c/services-education-english"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--accent)] underline underline-offset-4"
              >
                출처 ↗
              </a>
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[40px] font-bold tracking-[-0.03em] leading-none text-[var(--caution)] tabular-nums">
              {topSpread ? `최대 ${topSpread.ratio}배` : '-'}
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              한 학원 내 공시 교습비 격차
            </p>
            {topSpread ? (
              <p className="text-[13px] text-[var(--ink-muted)] leading-snug tabular-nums">
                <Link
                  href={`/a/${encodeURIComponent(topSpread.academySlug)}`}
                  className="text-[var(--accent)] underline underline-offset-4"
                >
                  {topSpread.academyName}
                </Link>{' '}
                ({formatKrwMan(topSpread.minKrw)}~{formatKrwMan(topSpread.maxKrw)})
              </p>
            ) : (
              <p className="text-[13px] text-[var(--ink-muted)]">비교 가능한 복수 과정 없음</p>
            )}
          </div>
        </div>

        {/* AI Recommendation Claims vs NEIS Official Ledger Differences */}
        {topContradictions.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-[var(--hairline)]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h2 className="text-[20px] sm:text-[24px] font-bold tracking-[-0.025em] text-[var(--ink)]">
                  AI 추천 표현 vs 교육청 원부 차이 실측
                </h2>
                <p className="text-[14px] text-[var(--ink-secondary)]">
                  AI 답변 문구와 교육부 나이스 등록 원부 기록이 다른 사례입니다. 상담에서 사실 여부를 확인해 보세요.
                </p>
              </div>
              <Link
                href="/report"
                className="text-[14px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
              >
                전국 실측 사례 더 보기
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {topContradictions.map((c) => {
                const regionName = getRegionMeta(c.regionSlug)?.shortName ?? c.regionSlug;
                const subjectName = getSubjectMeta(c.leafKey)?.shortLabel ?? c.leafKey;
                return (
                  <article
                    key={`${c.academySlug}:${c.kind}`}
                    className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--caution)]">
                          <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                          <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
                        </span>
                      </div>

                      <div>
                        <h3 className="text-[17px] font-bold text-[var(--ink)]">
                          <Link
                            href={`/a/${encodeURIComponent(c.academySlug)}`}
                            className="hover:text-[var(--accent)] hover:underline underline-offset-4"
                          >
                            {c.academyName}
                          </Link>
                        </h3>
                        <p className="text-[12px] text-[var(--ink-muted)]">
                          {regionName} {subjectName} · {c.modelName}
                        </p>
                      </div>

                      <div className="text-[13px] space-y-1 text-[var(--ink)] pt-2 border-t border-[var(--hairline)]">
                        <p>
                          <span className="text-[var(--ink-muted)]">AI 표현:</span>{' '}
                          <strong>&ldquo;{c.claimKeyword}&rdquo;</strong>
                        </p>
                        <p>
                          <span className="text-[var(--ink-muted)]">교육청 원부:</span>{' '}
                          <strong>{c.neisFactLabel}</strong>
                        </p>
                      </div>

                      <blockquote className="rounded-md bg-[var(--bg)] border border-[var(--hairline)] px-3 py-2 text-[13px] text-[var(--ink-secondary)] leading-snug">
                        &ldquo;{c.excerptSentence}&rdquo;
                      </blockquote>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--hairline)] text-[12px]">
                      <Link
                        href={`/a/${encodeURIComponent(c.academySlug)}`}
                        className="font-semibold text-[var(--ink)] hover:text-[var(--accent)] underline underline-offset-4"
                      >
                        등록 원부·질문지 열기
                      </Link>
                      <a
                        href={c.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1"
                      >
                        <span>질문 원문</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Band 3: Interactive Live District Preview with Tour Save */}
      <section className="py-14 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--ink)]">
              실제 대조표 미리 보기
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)]">
              주요 학군 4곳의 이번 주 실측 결과를 바로 전환하고 관심 학원을 상담 투어에 담아 보세요.
            </p>
          </div>
          <Link
            href="/report"
            className="text-[14px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            전국 {findings.totalRegions}개 학군 전체 팩트표
          </Link>
        </div>

        <HomeLivePreview items={previewItems} weekStart={snap.weekStart} />
      </section>

      {/* Band 4: Editorial Regional Index */}
      <section className="border-t border-[var(--hairline)] py-14 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--ink)]">
            주요 학군 바로 보기
          </h2>
          <Link
            href="/c/services-education-math"
            className="text-[14px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            과목별 전국 비교
          </Link>
        </div>

        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
          {featured.map((f) => (
            <Link
              key={f.slug}
              href={`/q/${f.slug}`}
              className="group py-4 px-2 sm:px-3 grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr] gap-2 sm:gap-4 items-baseline hover:bg-[var(--surface)] transition-colors"
            >
              <span className="font-semibold text-[17px] text-[var(--ink)] group-hover:text-[var(--accent)] group-hover:underline underline-offset-4">
                {f.note}
              </span>
              <span className="text-[14px] text-[var(--ink-secondary)] tabular-nums">
                등록 일치 <strong className="text-[var(--ink)]">{f.matchedCount}/{f.academyCount}곳</strong>
              </span>
              <span className="text-[14px] text-[var(--ink-secondary)] tabular-nums">
                공시 중앙{' '}
                <strong className="text-[var(--ink)]">
                  {f.medianTuition ? formatKrwMan(f.medianTuition) : '미기재'}
                </strong>
              </span>
              <span className="text-[14px] text-[var(--ink-secondary)] sm:text-right tabular-nums">
                수강료 언급{' '}
                <strong className="text-[var(--warn)]">
                  {f.priceMentionCount}/{f.validResponseCount}건
                </strong>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Band 5: 3-Track Tool Strip */}
      <section className="border-t border-[var(--hairline)] py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-0 md:divide-x divide-[var(--hairline)]">
          <div className="space-y-3 md:pr-8">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
              상담 투어 워크스페이스
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed">
              후보 학원 최대 5곳의 견적, 공시 교습비 비교표, 방문 일정(.ics), 체크리스트를 이 기기에 저장하고 가족과 링크로 공유합니다.
            </p>
            <div className="pt-1">
              <Link
                href="/tour"
                className="touch-target inline-flex items-center px-5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] hover:border-[var(--ink)] transition-colors"
              >
                상담 투어 열기
              </Link>
            </div>
          </div>

          <div className="space-y-3 md:px-8">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
              내가 받은 AI 답변 복붙 검증
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed">
              ChatGPT, Claude, Gemini, 네이버 AI 답변을 붙여 넣으면 상호 추출과 원부 대조, 표현 모순 확인을 즉시 수행합니다.
            </p>
            <div className="pt-1">
              <Link
                href="/check"
                className="touch-target inline-flex items-center px-5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] hover:border-[var(--ink)] transition-colors"
              >
                답변 붙여 넣어 검증하기
              </Link>
            </div>
          </div>

          <div className="space-y-3 md:pl-8">
            <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
              전국 {findings.totalRegions}개 학군 데이터 리포트
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed">
              지역별 등록 일치율, 교습비 공개율, AI 수강료 언급률을 비교하고 CSV·JSON 원자료를 내려받을 수 있습니다.
            </p>
            <div className="pt-1">
              <Link
                href="/report"
                className="touch-target inline-flex items-center px-5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] hover:border-[var(--ink)] transition-colors"
              >
                전국 팩트표·원자료 열기
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
