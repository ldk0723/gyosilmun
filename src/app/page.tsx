import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, ClipboardCheck, FileSpreadsheet } from 'lucide-react';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { HomeFinderForm } from '@/components/HomeFinderForm';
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
    };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-8">
      {/* Hero statement */}
      <section className="space-y-3">
        <p className="text-[13px] font-semibold text-[var(--chalk)] tabular-nums">
          측정 주 {snap.weekStart} · 전국 {findings.totalRegions}개 학군 · 출처: GenRank.com
        </p>
        <h1 className="font-serif-ledger font-bold text-[28px] sm:text-[38px] leading-[1.2] text-[var(--ink)] tracking-tight">
          AI가 추천한 우리 동네 학원,
          <br />
          상담하러 들어가기 전에
          <br className="sm:hidden" /> 교육청 등록증부터 펼쳐 봅니다.
        </h1>
        <p className="text-[16px] text-[var(--muted)] max-w-2xl">
          ChatGPT·네이버 AI·Claude·Gemini가 추천한 동네 학원을 교육부 나이스(NEIS) 공식 등록 상태, 공시 교습비,
          일시수용정원, 업력, 출발지 거리, AI 인용 출처 성분표와 맞대어 보여 드립니다.
        </p>
      </section>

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

      {/* Primary action finder */}
      <HomeFinderForm regions={snap.regions} questionCount={findings.totalQuestions} />

      {/* Real-data 4-line nationwide receipt */}
      <section className="border-2 border-[var(--ink)] bg-[var(--surface)] ledger-grid">
        <div className="px-4 sm:px-6 py-3 border-b-2 border-[var(--ink)] bg-[var(--chalk)] text-[#f6f3ec] flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif-ledger font-bold text-[18px]">
            이번 주 AI 학원 추천 팩트 영수증
          </h2>
          <span className="text-[12px] opacity-85 tabular-nums">
            {snap.weekStart} · AI {modelCount}곳 답변 {findings.totalAiResponses.toLocaleString('ko-KR')}건 전수 대조
          </span>
        </div>

        <ol className="divide-y divide-[var(--rule)] text-[15px] sm:text-[16px]">
          <li className="px-4 sm:px-6 py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <span>
              <strong className="text-[var(--warn)] tabular-nums">01.</strong> AI 답변 중 실제{' '}
              <strong>수강료 금액(원·만원)</strong>을 밝힌 비율
            </span>
            <span className="tabular-nums font-bold text-[var(--warn)]">
              {findings.priceMentionCount} / {findings.totalAiResponses}건 ({pricePct}%){' '}
              <a
                href="https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] font-normal underline text-[var(--chalk)] ml-1"
              >
                원문 ↗
              </a>
            </span>
          </li>

          <li className="px-4 sm:px-6 py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <span>
              <strong className="text-[var(--chalk)] tabular-nums">02.</strong> AI 인용 출처{' '}
              {findings.totalCitations.toLocaleString('ko-KR')}건 중 <strong>블로그·지도·목록</strong> 비중
            </span>
            <span className="tabular-nums font-bold text-[var(--ink)]">
              {blogPct}% (공공 출처 {findings.publicCitationCount}건){' '}
              <a
                href="https://www.genrank.com/ko-kr/c/services-education-english"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] font-normal underline text-[var(--chalk)] ml-1"
              >
                출처 ↗
              </a>
            </span>
          </li>

          <li className="px-4 sm:px-6 py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <span>
              <strong className="text-[var(--chalk)] tabular-nums">03.</strong> 추천 학원{' '}
              {findings.totalAcademies.toLocaleString('ko-KR')}건 중 나이스 등록 일치 · 공시 교습비 공개율
            </span>
            <span className="tabular-nums font-bold text-[var(--ink)]">
              등록 {matchPct}% · 교습비 공개 {disclosedPct}%{' '}
              {findings.nationalMedianTuitionKrw !== null && (
                <span className="text-[13px] font-normal text-[var(--muted)]">
                  (중앙 {formatKrwMan(findings.nationalMedianTuitionKrw)})
                </span>
              )}
            </span>
          </li>

          <li className="px-4 sm:px-6 py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <span>
              <strong className="text-[var(--amber)] tabular-nums">04.</strong> 설립 2년 미만 신설 학원 ·
              다수 분관(3곳 이상) 브랜드
            </span>
            <span className="tabular-nums font-bold text-[var(--ink)]">
              신설 {findings.newUnder2yrCount}곳 · 분관 {findings.multiBranchCount}곳
              {findings.topMultiBranchExample && (
                <Link
                  href={`/q/${findings.topMultiBranchExample.questionSlug}`}
                  className="text-[12px] font-normal underline text-[var(--chalk)] ml-1.5"
                >
                  ({findings.topMultiBranchExample.name} {findings.topMultiBranchExample.branchCount}관{findings.topMultiBranchExample.branchCountTruncated ? ' 이상' : ''})
                </Link>
              )}
            </span>
          </li>
        </ol>

        <div className="px-4 sm:px-6 py-2.5 border-t border-[var(--rule)] bg-[var(--paper)] text-[12px] text-[var(--muted)] flex flex-wrap justify-between gap-2">
          <span>출처: GenRank.com · 교육부 나이스(NEIS) 학원교습소정보</span>
          <Link href="/report" className="text-[var(--chalk)] font-semibold underline underline-offset-2">
            {findings.totalRegions}개 학군 전체 팩트표 보기 →
          </Link>
        </div>
      </section>

      {/* Featured districts */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--ink)] pb-2">
          <h2 className="font-serif-ledger font-bold text-[20px]">주요 학군 바로 검증하기</h2>
          <Link href="/c/services-education-math" className="text-[14px] text-[var(--chalk)] font-medium underline underline-offset-4">
            과목별 전국 비교 →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {featured.map((f) => (
            <Link
              key={f.slug}
              href={`/q/${f.slug}`}
              className="border border-[var(--ink)]/30 hover:border-[var(--chalk)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-2 transition-colors"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-[17px] text-[var(--ink)]">{f.note}</span>
                <ArrowRight className="w-4 h-4 text-[var(--chalk)] shrink-0" aria-hidden="true" />
              </div>
              <div className="text-[13px] text-[var(--muted)] tabular-nums flex flex-wrap justify-between gap-1 pt-1 border-t border-[var(--rule)]">
                <span>
                  등록 확인 {f.matchedCount}/{f.academyCount}곳
                </span>
                <span>
                  공시 중앙 {f.medianTuition ? formatKrwMan(f.medianTuition) : '미기재'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Secondary tool links */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Link
          href="/check"
          className="border-2 border-[var(--ink)] bg-[var(--surface)] hover:bg-[var(--chalk-soft)] p-5 flex items-start gap-3 transition-colors"
        >
          <ClipboardCheck className="w-6 h-6 text-[var(--chalk)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-bold text-[17px] text-[var(--ink)]">내가 받은 AI 답변 복붙 검증</h3>
            <p className="text-[14px] text-[var(--muted)]">
              ChatGPT나 네이버 AI에게 받은 학원 추천 글을 그대로 붙여 넣으면 교육청 등록 상태와 공시 교습비를
              실시간으로 대조합니다.
            </p>
          </div>
        </Link>

        <Link
          href="/report"
          className="border-2 border-[var(--ink)] bg-[var(--surface)] hover:bg-[var(--chalk-soft)] p-5 flex items-start gap-3 transition-colors"
        >
          <FileSpreadsheet className="w-6 h-6 text-[var(--chalk)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-bold text-[17px] text-[var(--ink)]">전국 {findings.totalRegions}개 학군 데이터 리포트</h3>
            <p className="text-[14px] text-[var(--muted)]">
              지역별 수강료 언급률, 공시 공개율, 블로그·지도 출처 의존도를 비교하고 CSV·JSON 원자료로 내려받을 수
              있습니다.
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
