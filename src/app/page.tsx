import Link from 'next/link';
import type { Metadata } from 'next';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { HomeFinderForm } from '@/components/HomeFinderForm';
import { HomeLivePreview, type PreviewDistrict } from '@/components/HomeLivePreview';
import { StateNotice } from '@/components/StateNotice';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const snap = getSnapshot();
  return {
    title: `교실문 앞 — AI가 추천한 동네 학원 ${snap.findings.totalQuestions}곳 교육청 대조표`,
    description: `${snap.weekStart} 측정 주 기준 AI ${snap.models.length}곳 답변 ${snap.findings.totalAiResponses}건과 교육부 나이스(NEIS) 공시 교습비·등록·업력·거리 데이터를 대조합니다. 출처: GenRank.com`,
    openGraph: {
      title: '교실문 앞 — AI가 추천한 우리 동네 학원 검증표',
      description: `AI 답변 중 수강료 금액 언급 ${Math.round(snap.findings.priceMentionRate * 100)}%, 블로그·지도 출처 의존 ${Math.round(snap.findings.blogDirectoryCitationRate * 100)}% (${snap.weekStart} 기준).`,
      images: ['/opengraph-image'],
    },
  };
}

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

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  const { state } = await searchParams;
  const snap = getSnapshot();
  const { findings } = snap;
  const modelCount = snap.models.length;
  const pricePct = Math.round(findings.priceMentionRate * 1000) / 10;
  const blogPct = Math.round(findings.blogDirectoryCitationRate * 100);
  const matchPct = Math.round(findings.neisMatchRate * 100);
  const disclosedPct = Math.round(findings.tuitionDisclosedRate * 100);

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
        name: a.name,
        neisStatus: a.neis.status,
        yearsOpen: a.neis.yearsOpen,
        branchCount: a.neis.branchCount,
        branchCountTruncated: a.neis.branchCountTruncated,
        tuitionDisclosed: a.neis.tuition.disclosed,
        minKrw: a.neis.tuition.minKrw,
        maxKrw: a.neis.tuition.maxKrw,
        aiModelsThisWeek: a.aiModelsThisWeek,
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
      {/* Band 1: 3-Second Public Opening */}
      <section className="pt-12 sm:pt-18 pb-12 space-y-6">
        <div className="space-y-4 max-w-3xl">
          <h1 className="display-heading text-[24px] sm:text-[46px] text-[var(--ink)]">
            AI가 추천한 우리 동네 학원,
            <br />
            교습비와 등록증부터 확인합니다
          </h1>
          <p className="text-[17px] text-[var(--ink-secondary)] max-w-2xl leading-relaxed">
            주요 AI {modelCount}곳의 지역 학원 추천 결과를 교육부 나이스(NEIS) 공식 등록 상태,
            공시 교습비, 정원, 업력, 출발지 거리, 인용 출처와 나란히 대조합니다.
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

        <div className="pt-2">
          <HomeFinderForm regions={snap.regions} questionCount={findings.totalQuestions} />
          <p className="text-[13px] text-[var(--ink-muted)] mt-3 tabular-nums">
            측정 주 {snap.weekStart} · 전국 {findings.totalRegions}개 학군 · AI {modelCount}곳 답변{' '}
            {findings.totalAiResponses.toLocaleString('ko-KR')}건 · 출처: GenRank.com
          </p>
        </div>
      </section>

      {/* Band 2: Nationwide Evidence Strip (Scale Shift) */}
      <section aria-label="이번 주 전국 실측 요약" className="border-y border-[var(--hairline)] py-10">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none text-[var(--warn)] tabular-nums">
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
            <p className="text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none text-[var(--ink)] tabular-nums">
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
            <p className="text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none text-[var(--accent)] tabular-nums">
              {matchPct}%
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              교육부 나이스 등록 일치율
            </p>
            <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
              교습비 공개 {disclosedPct}%
              {findings.nationalMedianTuitionKrw !== null && (
                <> · 중앙 {formatKrwMan(findings.nationalMedianTuitionKrw)}</>
              )}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[34px] sm:text-[42px] font-bold tracking-[-0.03em] leading-none text-[var(--caution)] tabular-nums">
              {findings.multiBranchCount}곳
            </p>
            <p className="text-[14px] font-medium text-[var(--ink)] pt-1">
              다수 분관(3곳 이상) 브랜드
            </p>
            <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
              신설 2년 미만 {findings.newUnder2yrCount}곳
              {findings.topMultiBranchExample && (
                <>
                  {' '}·{' '}
                  <Link
                    href={`/q/${findings.topMultiBranchExample.questionSlug}`}
                    className="text-[var(--accent)] underline underline-offset-4"
                  >
                    {findings.topMultiBranchExample.name} {findings.topMultiBranchExample.branchCount}관
                    {findings.topMultiBranchExample.branchCountTruncated ? ' 이상' : ''}
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Band 3: Interactive Live District Preview */}
      <section className="py-14 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--ink)]">
              실제 대조표 미리 보기
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)]">
              주요 학군 4곳의 이번 주 실측 결과를 바로 전환해 확인하세요.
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

      {/* Band 5: Two-Track Tool Band */}
      <section className="border-t border-[var(--hairline)] py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 md:divide-x divide-[var(--hairline)]">
          <div className="space-y-3">
            <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--ink)]">
              내가 받은 AI 답변 복붙 검증
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed max-w-md">
              ChatGPT, Claude, Gemini, 네이버 AI에게 받은 학원 추천 글을 붙여 넣으면 상호를 추출해
              교육청 등록 상태와 공시 교습비를 실시간으로 대조합니다. 입력 글은 저장하지 않습니다.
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

          <div className="space-y-3 md:pl-12">
            <h2 className="text-[22px] font-bold tracking-[-0.025em] text-[var(--ink)]">
              전국 {findings.totalRegions}개 학군 데이터 리포트
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed max-w-md">
              지역별 등록 일치율, 교습비 공개율, AI 수강료 언급률을 비교하고 검색·정렬할 수 있습니다.
              전체 원자료는 CSV와 JSON 형식으로 바로 내려받을 수 있습니다.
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
