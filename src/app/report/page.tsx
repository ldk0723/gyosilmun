import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import { getSnapshot } from '@/lib/snapshot-store';
import { formatKrwMan } from '@/lib/accessibility';
import { ReportTableClient } from '@/components/ReportTableClient';
import { SITE_URL } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const snap = getSnapshot();
  const title = `전국 ${snap.findings.totalRegions}개 학군 AI 학원 추천 팩트표`;
  const description = `${snap.weekStart} 기준 전국 ${snap.findings.totalRegions}개 학군·${snap.findings.totalQuestions}개 질문의 수강료 언급률, 공시 교습비 공개율, 블로그·지도 출처 의존도를 비교합니다. 출처: GenRank.com`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/report`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/report`,
      images: ['/report/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/report/opengraph-image'],
    },
  };
}

export default function ReportPage() {
  const snap = getSnapshot();
  const { findings, regions } = snap;
  const pricePct = Math.round(findings.priceMentionRate * 1000) / 10;
  const matchPct = Math.round(findings.neisMatchRate * 100);
  const disclosedPct = Math.round(findings.tuitionDisclosedRate * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--hairline)]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
            전국 {findings.totalRegions}개 학군 AI 학원 추천 팩트표
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)]">
            AI {snap.models.length}곳 답변 {findings.totalAiResponses.toLocaleString('ko-KR')}건과 교육부 나이스(NEIS)
            학원교습소정보를 대조한 주간 집계입니다. 측정 주 {snap.weekStart} · 방법론 v{snap.methodologyVersion} · 출처: GenRank.com
          </p>
        </div>

        <div className="no-print flex flex-wrap gap-2">
          <a
            href="/api/export?format=csv"
            className="touch-target px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[14px] inline-flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>CSV 내려받기</span>
          </a>
          <a
            href="/api/export?format=json"
            className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] inline-flex items-center gap-1.5 hover:border-[var(--ink)] transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>JSON 내려받기</span>
          </a>
        </div>
      </div>

      {/* 4-column national summary bar */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-[var(--hairline)] tabular-nums">
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">측정 질문</dt>
          <dd className="text-[28px] font-bold tracking-[-0.025em] text-[var(--ink)]">
            {findings.totalQuestions}개
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">나이스 등록 일치율</dt>
          <dd className="text-[28px] font-bold tracking-[-0.025em] text-[var(--accent)]">
            {matchPct}%
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">공시 교습비 공개율</dt>
          <dd className="text-[28px] font-bold tracking-[-0.025em] text-[var(--ink)]">
            {disclosedPct}%
            <span className="text-[13px] font-medium text-[var(--ink-muted)] ml-1.5">
              중앙 {formatKrwMan(findings.nationalMedianTuitionKrw)}
            </span>
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">AI 수강료 언급률</dt>
          <dd className="text-[28px] font-bold tracking-[-0.025em] text-[var(--warn)]">
            {pricePct}%
          </dd>
        </div>
      </dl>

      <ReportTableClient regions={regions} />

      {/* 2x2 editorial grid for methodology & limits */}
      <section className="border-t border-[var(--hairline)] pt-8 space-y-5">
        <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
          측정 방법과 데이터 한계
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[15px] text-[var(--ink)]">GenRank 추천 데이터</h3>
            <p>
              매주 일요일 AI {snap.models.length}곳에 개인화 없이 동일 질문을 던진 결과를 집계한 지표입니다.
              추천 빈도가 교육 품질이나 합격률을 뜻하지 않습니다.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[15px] text-[var(--ink)]">교육부 나이스(NEIS) 매칭</h3>
            <p>
              AI 추천 상호에서 지역·분관·접미사를 제거한 어간으로 시도교육청 학원교습소정보를 대조합니다.
              본사 법인명이나 별칭으로 등록된 학원은 &lsquo;등록명 미일치&rsquo;로 남으며, 이는 불법·미등록 학원 판정이 아닙니다.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[15px] text-[var(--ink)]">공시 교습비 미기재</h3>
            <p>
              교육청 공개 자료의 교습비 칸이 비어 있는 곳은 &lsquo;공시 미기재&rsquo;로만 표시하며 0원이나 추정 금액으로 채우지 않습니다.
              대형 입시학원 다수는 오프라인 게시표·교육청 원문 조회로 확인해야 합니다.
            </p>
          </div>
          <div className="space-y-1.5">
            <h3 className="font-semibold text-[15px] text-[var(--ink)]">거리 산출</h3>
            <p>
              도로명 대표 위치 기준 직선거리를 바탕으로 도보(약 4km/h)·대중교통 이동시간을 근사합니다.
              좌표가 확인되지 않은 주소는 임의 좌표를 쓰지 않고 &lsquo;좌표 미확인&rsquo;으로 표기합니다.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
