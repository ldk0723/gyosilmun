import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, ExternalLink } from 'lucide-react';
import { getSnapshot } from '@/lib/snapshot-store';
import { formatKrwMan } from '@/lib/accessibility';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { analyzeSnapshotDiscoveries } from '@/lib/contradiction-analyzer';
import { ReportTableClient } from '@/components/ReportTableClient';
import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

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
    openGraph: buildRouteOpenGraph({
      title,
      description,
      url: `${SITE_URL}/report`,
      images: ['/report/opengraph-image'],
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/report/opengraph-image'],
    },
  };
}

function formatPct1(rate: number): string {
  return `${(Math.round(rate * 1000) / 10).toFixed(1)}%`;
}

export default function ReportPage() {
  const snap = getSnapshot();
  const { findings, regions } = snap;
  const pricePct = Math.round(findings.priceMentionRate * 1000) / 10;
  const matchPct = Math.round(findings.neisMatchRate * 100);
  const disclosedPct = Math.round(findings.tuitionDisclosedRate * 1000) / 10;

  const discoveries = analyzeSnapshotDiscoveries(snap);
  const { consensusBlindspot, modelBiases } = discoveries;
  const totalHighConsensus = consensusBlindspot.totalHighConsensus;
  const unmatchedCount = consensusBlindspot.unmatchedCount;
  const undisclosedMatchedCount = Math.max(
    0,
    consensusBlindspot.undisclosedCount - unmatchedCount,
  );
  const disclosedMatchedCount = Math.max(
    0,
    totalHighConsensus - consensusBlindspot.undisclosedCount,
  );
  const unmatchedBarPct = totalHighConsensus > 0 ? (unmatchedCount / totalHighConsensus) * 100 : 0;
  const undisclosedMatchedBarPct =
    totalHighConsensus > 0 ? (undisclosedMatchedCount / totalHighConsensus) * 100 : 0;
  const disclosedMatchedBarPct =
    totalHighConsensus > 0 ? (disclosedMatchedCount / totalHighConsensus) * 100 : 0;

  const topContradictions = discoveries.contradictions.slice(0, 6);
  const topSpreads = discoveries.tuitionSpreads.slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--hairline)]">
        <div className="space-y-2 max-w-2xl">
          <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
            전국 {findings.totalRegions}개 학군 AI 학원 추천 팩트표
          </h1>
          <p className="text-[16px] text-[var(--ink-secondary)]">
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

      {/* 4 snapshot-derived discovery sections */}
      <div className="space-y-10">
        {/* Discovery 1: High-consensus blindspot */}
        <section aria-labelledby="discovery-blindspot-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="space-y-1">
              <h2
                id="discovery-blindspot-heading"
                className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]"
              >
                AI {consensusBlindspot.thresholdModels}곳 이상 만장일치 추천 학원의 공시 공백
              </h2>
              <p className="text-[15px] text-[var(--ink-secondary)]">
                여러 AI가 동시에 추천한 {totalHighConsensus}곳 가운데{' '}
                <strong className="text-[var(--ink)] tabular-nums">
                  {consensusBlindspot.undisclosedCount}곳({formatPct1(consensusBlindspot.undisclosedRate)})
                </strong>
                에서 공시 교습비가 확인되지 않았습니다.
              </p>
            </div>
            <a
              href="#region-table"
              className="no-print touch-target inline-flex items-center text-[14px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
            >
              학군별 전체 표로 이동 ↓
            </a>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 space-y-5">
            <div className="space-y-3">
              <div
                role="img"
                aria-label={`총 ${totalHighConsensus}곳 중 등록명 미일치 ${unmatchedCount}곳, 등록 확인 후 공시 미기재 ${undisclosedMatchedCount}곳, 교습비 공시 확인 ${disclosedMatchedCount}곳`}
                className="w-full h-3 rounded-full overflow-hidden flex bg-[var(--surface-subtle)] border border-[var(--hairline)]"
              >
                <span
                  className="block h-full bg-[var(--warn)]"
                  style={{ width: `${unmatchedBarPct}%` }}
                />
                <span
                  className="block h-full bg-[var(--caution)]"
                  style={{ width: `${undisclosedMatchedBarPct}%` }}
                />
                <span
                  className="block h-full bg-[var(--accent)]"
                  style={{ width: `${disclosedMatchedBarPct}%` }}
                />
              </div>

              <p className="text-[15px] font-semibold text-[var(--ink)] tabular-nums">
                전체 {totalHighConsensus}곳 = 등록명 미일치 {unmatchedCount}곳(
                {formatPct1(consensusBlindspot.unmatchedRate)}) + 등록 확인 후 공시 미기재{' '}
                {undisclosedMatchedCount}곳 + 교습비 공시 확인 {disclosedMatchedCount}곳
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[var(--warn)]" aria-hidden="true" />
                  <span>등록명 미일치 {unmatchedCount}곳</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                  <span>등록 확인 후 공시 미기재 {undisclosedMatchedCount}곳</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[var(--accent)]" aria-hidden="true" />
                  <span>교습비 공시 확인 {disclosedMatchedCount}곳</span>
                </span>
              </div>

              <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
                &lsquo;등록명 미일치&rsquo;는 상호 표기 차이·프랜차이즈 법인명·분관명 등으로 자동 대조되지 않은
                항목이며 불법·미등록 학원 판정이 아닙니다. 등록이 확인된 곳 중에도 공개 자료의 교습비 칸이 비어
                있는 경우가 많으므로 오프라인 게시표와 상담으로 확인해야 합니다.
              </p>
            </div>

            {consensusBlindspot.examples.length > 0 && (
              <div className="pt-4 border-t border-[var(--hairline)] space-y-3">
                <p className="text-[13px] font-semibold text-[var(--ink-muted)]">
                  공시 미확인 대표 사례 ({consensusBlindspot.examples.length}곳)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {consensusBlindspot.examples.map((ex) => {
                    const qRec = snap.questions[ex.questionSlug];
                    const regionName = qRec ? getRegionMeta(qRec.regionSlug)?.shortName ?? qRec.regionSlug : '';
                    const subjectName = qRec ? getSubjectMeta(qRec.leafKey)?.shortLabel ?? qRec.leafKey : '';
                    const isWarnTone =
                      ex.neisStatus === 'unmatched' || ex.neisStatus === 'closed_or_paused';
                    const neisStatusLabel = (() => {
                      switch (ex.neisStatus) {
                        case 'unmatched':
                          return '등록명 미일치';
                        case 'closed_or_paused':
                          return '운영 주의 · 공시 미기재';
                        case 'multi_branch':
                          return '다수 분관 · 공시 미기재';
                        case 'other_district':
                          return '타 지역 등록 · 공시 미기재';
                        case 'exact':
                        default:
                          return '등록 확인 · 공시 미기재';
                      }
                    })();
                    return (
                      <div
                        key={ex.academySlug}
                        className="border border-[var(--hairline)] bg-[var(--bg)] rounded-md p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span
                              className={`inline-flex items-center gap-1.5 font-medium ${
                                isWarnTone ? 'text-[var(--warn)]' : 'text-[var(--caution)]'
                              }`}
                            >
                              <span
                                className={`status-dot ${
                                  isWarnTone ? 'bg-[var(--warn)]' : 'bg-[var(--caution)]'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{neisStatusLabel}</span>
                            </span>
                            <span className="text-[var(--ink-muted)] tabular-nums">
                              AI {ex.aiModelsThisWeek}곳
                            </span>
                          </div>
                          <p className="text-[15px] font-bold text-[var(--ink)] leading-snug">
                            <Link
                              href={`/a/${encodeURIComponent(ex.academySlug)}`}
                              className="hover:text-[var(--accent)] hover:underline underline-offset-4"
                            >
                              {ex.academyName}
                            </Link>
                          </p>
                          {(regionName || subjectName) && (
                            <p className="text-[12px] text-[var(--ink-muted)]">
                              {regionName} {subjectName}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--hairline)] text-[12px]">
                          <Link
                            href={`/a/${encodeURIComponent(ex.academySlug)}`}
                            className="touch-target inline-flex items-center font-semibold text-[var(--ink)] hover:text-[var(--accent)] underline underline-offset-4"
                          >
                            원부 확인
                          </Link>
                          <a
                            href={ex.genrankEntityUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="touch-target inline-flex items-center gap-1 font-medium text-[var(--accent)] underline underline-offset-4"
                          >
                            <span>GenRank</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Discovery 2: AI excerpt vs NEIS official ledger differences */}
        <section aria-labelledby="discovery-contradictions-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="discovery-contradictions-heading"
              className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]"
            >
              AI 추천 표현 vs 교육청 원부 차이 실측 사례
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] tabular-nums">
              정확 일치(exact)로 등록이 확인된 학원 중 AI 발췌 문구와 교육청 원부 기록이 다른 사례{' '}
              {discoveries.contradictions.length}건 가운데 상위 {topContradictions.length}건입니다.
              허위·과장 판정이 아니라 상담 시 사실 확인이 필요한 차이입니다.
            </p>
          </div>

          {topContradictions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {topContradictions.map((c) => {
                const regionName = getRegionMeta(c.regionSlug)?.shortName ?? c.regionSlug;
                const subjectName = getSubjectMeta(c.leafKey)?.shortLabel ?? c.leafKey;
                return (
                  <article
                    key={`${c.academySlug}:${c.kind}`}
                    className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--caution)]">
                          <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                          <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
                        </span>
                        <span className="text-[var(--ink-muted)] font-medium">{c.modelName}</span>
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
                        <p className="text-[13px] text-[var(--ink-muted)]">
                          {regionName} {subjectName}
                        </p>
                      </div>

                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2.5 border-t border-[var(--hairline)] text-[13px]">
                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">AI 답변 표현</dt>
                          <dd className="font-semibold text-[var(--ink)]">&ldquo;{c.claimKeyword}&rdquo;</dd>
                        </div>
                        <div className="space-y-0.5">
                          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">교육청 원부 기록</dt>
                          <dd className="font-semibold text-[var(--ink)] tabular-nums">{c.neisFactLabel}</dd>
                        </div>
                      </dl>

                      <blockquote className="rounded-md bg-[var(--bg)] border border-[var(--hairline)] px-3.5 py-2.5 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                        &ldquo;{c.excerptSentence}&rdquo;
                      </blockquote>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--hairline)] text-[13px]">
                      <Link
                        href={`/a/${encodeURIComponent(c.academySlug)}`}
                        className="touch-target inline-flex items-center font-semibold text-[var(--ink)] hover:text-[var(--accent)] underline underline-offset-4"
                      >
                        등록 원부·질문지 보기
                      </Link>
                      <a
                        href={c.genrankQuestionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="touch-target inline-flex items-center gap-1 font-medium text-[var(--accent)] underline underline-offset-4"
                      >
                        <span>질문 원문</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="border border-[var(--hairline)] rounded-lg bg-[var(--surface)] px-5 py-4 text-[15px] text-[var(--ink-secondary)]">
              이번 주 스냅샷에서는 원부 기록과 차이가 확인된 사례가 없습니다.
            </p>
          )}
        </section>

        {/* Discovery 3: Within-academy 3x+ tuition spread */}
        <section aria-labelledby="discovery-spread-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="discovery-spread-heading"
              className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]"
            >
              같은 학원 내 공시 교습비 3배 이상 격차 사례
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)] tabular-nums">
              단일 학원의 공시 과정 최저가와 최고가 차이가 3배 이상인 곳 {discoveries.tuitionSpreads.length}곳 중
              상위 {topSpreads.length}곳입니다. 수업 시수·학년·특강 여부에 따른 정상 편차일 수 있으므로 실제 수강 반의
              교습비 게시표를 확인하세요.
            </p>
          </div>

          {topSpreads.length > 0 ? (
            <div className="overflow-x-auto border border-[var(--hairline)] rounded-lg bg-[var(--surface)]">
              <table className="w-full text-left border-collapse min-w-[640px] text-[14px] tabular-nums">
                <thead>
                  <tr className="border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)] whitespace-nowrap">
                    <th className="py-3 px-4 font-semibold">학원명</th>
                    <th className="py-3 px-3 font-semibold">학군</th>
                    <th className="py-3 px-3 font-semibold text-right">공시 최저</th>
                    <th className="py-3 px-3 font-semibold text-right">공시 최고</th>
                    <th className="py-3 px-3 font-semibold text-right">격차 배수</th>
                    <th className="py-3 px-4 font-semibold text-right">원문</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hairline)]">
                  {topSpreads.map((item) => {
                    const regionName = getRegionMeta(item.regionSlug)?.shortName ?? item.regionSlug;
                    return (
                      <tr key={item.academySlug} className="hover:bg-[var(--bg)] transition-colors">
                        <td className="py-3 px-4 font-semibold text-[var(--ink)]">
                          <Link
                            href={`/a/${encodeURIComponent(item.academySlug)}`}
                            className="hover:text-[var(--accent)] hover:underline underline-offset-4"
                          >
                            {item.academyName}
                          </Link>
                        </td>
                        <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                          {regionName}
                        </td>
                        <td className="py-3 px-3 text-right text-[var(--ink-secondary)] whitespace-nowrap">
                          {formatKrwMan(item.minKrw)}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-[var(--ink)] whitespace-nowrap">
                          {formatKrwMan(item.maxKrw)}
                        </td>
                        <td className="py-3 px-3 text-right font-bold text-[var(--caution)] whitespace-nowrap">
                          {item.ratio.toFixed(1)}배
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <a
                            href={item.genrankEntityUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)] inline-flex items-center gap-1"
                          >
                            <span>GenRank</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="border border-[var(--hairline)] rounded-lg bg-[var(--surface)] px-5 py-4 text-[15px] text-[var(--ink-secondary)]">
              이번 주 스냅샷에서는 공시 교습비 3배 이상 격차 사례가 없습니다.
            </p>
          )}
        </section>

        {/* Discovery 4: 6-model comparison table */}
        <section aria-labelledby="discovery-models-heading" className="space-y-4">
          <div className="space-y-1">
            <h2
              id="discovery-models-heading"
              className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]"
            >
              AI {modelBiases.length}개 모델별 교육청 등록 일치율 · 발췌문 수강료 언급률 비교
            </h2>
            <p className="text-[15px] text-[var(--ink-secondary)]">
              동일한 {findings.totalQuestions}개 질문에서 각 모델이 추천한 학원 목록과 저장된 응답 발췌문을
              교육부 나이스 원부와 대조한 결과입니다.
            </p>
          </div>

          <div className="overflow-x-auto border border-[var(--hairline)] rounded-lg bg-[var(--surface)]">
            <table className="w-full text-left border-collapse min-w-[700px] text-[14px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)] whitespace-nowrap">
                  <th className="py-3 px-4 font-semibold">AI 모델</th>
                  <th className="py-3 px-3 font-semibold text-right">추천 학원 수</th>
                  <th className="py-3 px-3 font-semibold text-right">나이스 등록 일치율</th>
                  <th className="py-3 px-3 font-semibold text-right">발췌문 수강료 언급률</th>
                  <th className="py-3 px-4 font-semibold text-right">전체 추천 중 대형(81명+) 확인 비중</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {modelBiases.map((row) => {
                  const matchBarPct = Math.round(row.neisMatchRate * 100);
                  return (
                    <tr key={row.modelId} className="hover:bg-[var(--bg)] transition-colors">
                      <td className="py-3 px-4 font-semibold text-[var(--ink)] whitespace-nowrap">
                        {row.modelName}
                      </td>
                      <td className="py-3 px-3 text-right text-[var(--ink-secondary)] whitespace-nowrap">
                        {row.totalMentions.toLocaleString('ko-KR')}곳
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-2">
                          <span
                            aria-hidden="true"
                            className="w-12 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden inline-block"
                          >
                            <span
                              className="block h-full bg-[var(--accent)] rounded-full"
                              style={{ width: `${matchBarPct}%` }}
                            />
                          </span>
                          <span className="w-12 text-right font-semibold text-[var(--ink)]">
                            {formatPct1(row.neisMatchRate)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-[var(--warn)] whitespace-nowrap">
                        {formatPct1(row.priceMentionExcerptRate)}
                      </td>
                      <td className="py-3 px-4 text-right text-[var(--ink-secondary)] whitespace-nowrap">
                        {formatPct1(row.largeScaleRate)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-[13px] text-[var(--ink-muted)] leading-relaxed">
            &lsquo;발췌문 수강료 언급률&rsquo;은 스냅샷에 저장된 모델별 응답 발췌문 중 수강료 금액 표현이 포함된
            비율입니다. &lsquo;전체 추천 중 대형(81명+) 확인 비중&rsquo;은 등록명 미일치 학원을 포함한 각 모델의
            전체 추천 학원 수를 분모로 계산했습니다.
          </p>
        </section>
      </div>

      {/* Regional full fact table */}
      <div id="region-table" className="border-t border-[var(--hairline)] pt-8 space-y-4">
        <h2 className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]">
          학군별 전체 집계표 ({findings.totalRegions}곳)
        </h2>
        <ReportTableClient regions={regions} />
      </div>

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
