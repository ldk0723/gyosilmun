import Link from 'next/link';
import type { Metadata } from 'next';
import { Download } from 'lucide-react';
import { getSnapshot } from '@/lib/snapshot-store';
import { formatKrwMan } from '@/lib/accessibility';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const snap = getSnapshot();
  return {
    title: `전국 ${snap.findings.totalRegions}개 학군 AI 학원 추천 팩트표`,
    description: `${snap.weekStart} 기준 전국 ${snap.findings.totalRegions}개 학군·${snap.findings.totalQuestions}개 질문의 수강료 언급률, 공시 교습비 공개율, 블로그·지도 출처 의존도를 비교합니다. 출처: GenRank.com`,
  };
}

export default function ReportPage() {
  const snap = getSnapshot();
  const { findings, regions } = snap;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="space-y-3 border-b-2 border-[var(--ink)] pb-4">
        <p className="text-[13px] text-[var(--muted)] tabular-nums">
          측정 주 {snap.weekStart} · 방법론 v{snap.methodologyVersion} · 출처: GenRank.com
        </p>
        <h1 className="font-serif-ledger font-bold text-[28px] sm:text-[34px] text-[var(--ink)]">
          전국 {findings.totalRegions}개 학군 AI 학원 추천 팩트표
        </h1>
        <p className="text-[15px] text-[var(--muted)]">
          AI 6곳 답변 {findings.totalAiResponses.toLocaleString('ko-KR')}건과 교육부 나이스(NEIS) 학원교습소정보를
          대조한 주간 집계입니다. 원자료는 CSV·JSON으로 바로 내려받을 수 있습니다.
        </p>
        <div className="no-print flex flex-wrap gap-2 pt-1">
          <a
            href="/api/export?format=csv"
            className="touch-target px-4 bg-[var(--chalk)] text-[#f6f3ec] font-semibold text-[14px] inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>CSV 내려받기</span>
          </a>
          <a
            href="/api/export?format=json"
            className="touch-target px-4 border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>JSON 내려받기</span>
          </a>
        </div>
      </div>

      {/* Nationwide table */}
      <div className="overflow-x-auto border-2 border-[var(--ink)] bg-[var(--surface)]">
        <table className="w-full text-left border-collapse min-w-[740px] text-[14px] tabular-nums">
          <thead>
            <tr className="border-b-2 border-[var(--ink)] bg-[var(--paper)]">
              <th className="py-3 px-3 font-bold">학군</th>
              <th className="py-3 px-3 font-bold text-right">과목 수</th>
              <th className="py-3 px-3 font-bold text-right">분석 학원</th>
              <th className="py-3 px-3 font-bold text-right">나이스 일치</th>
              <th className="py-3 px-3 font-bold text-right">교습비 공개</th>
              <th className="py-3 px-3 font-bold text-right">AI 수강료 언급</th>
              <th className="py-3 px-3 font-bold text-right">공시 중앙값</th>
              <th className="py-3 px-3 font-bold text-right">원문</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {regions.map((r) => {
              const deepLink = r.leaves[0]
                ? `https://www.genrank.com/ko-kr/c/${encodeURIComponent(r.leaves[0])}/r/${encodeURIComponent(r.slug)}`
                : 'https://www.genrank.com/ko-kr';
              return (
                <tr key={r.slug} className="hover:bg-[var(--paper)]/70">
                  <td className="py-2.5 px-3 font-semibold">
                    <Link
                      href={`/r/${r.slug}`}
                      className="underline underline-offset-4 hover:text-[var(--chalk)]"
                    >
                      {r.nameKo}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-right">{r.questionCount}</td>
                  <td className="py-2.5 px-3 text-right">{r.academyCount}</td>
                  <td className="py-2.5 px-3 text-right">
                    {r.neisMatchedCount} ({r.academyCount > 0 ? Math.round((r.neisMatchedCount / r.academyCount) * 100) : 0}%)
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {r.tuitionDisclosedCount} ({r.neisMatchedCount > 0 ? Math.round((r.tuitionDisclosedCount / r.neisMatchedCount) * 100) : 0}%)
                  </td>
                  <td className="py-2.5 px-3 text-right text-[var(--warn)]">
                    {r.priceMentionCount}/{r.validResponseCount}건
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold">
                    {formatKrwMan(r.medianTuitionKrw)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <a
                      href={deepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[13px] text-[var(--chalk)] underline underline-offset-2 whitespace-nowrap"
                    >
                      GenRank ↗
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Methodology & Limits */}
      <section className="border border-[var(--rule)] bg-[var(--surface)] p-5 space-y-3 text-[14px] text-[var(--ink)]">
        <h2 className="font-serif-ledger font-bold text-[19px]">측정 방법과 데이터 한계</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[var(--muted)]">
          <li>
            <strong className="text-[var(--ink)]">GenRank 추천 데이터:</strong> 매주 일요일 AI {snap.models.length}곳에 개인화 없이
            동일 질문을 던진 결과를 집계한 지표입니다. 추천 빈도가 교육 품질이나 합격률을 뜻하지 않습니다.
          </li>
          <li>
            <strong className="text-[var(--ink)]">교육부 나이스(NEIS) 매칭:</strong> AI 추천 상호에서 지역·분관·접미사를
            제거한 어간으로 시도교육청 학원교습소정보를 대조합니다. 본사 법인명이나 별칭으로 등록된 학원은 &lsquo;등록명
            미일치&rsquo;로 남으며, 이는 불법·미등록 학원 판정이 아닙니다.
          </li>
          <li>
            <strong className="text-[var(--ink)]">공시 교습비 미기재:</strong> 교육청 공개 자료의 교습비 칸이 비어 있는
            곳은 &lsquo;공시 미기재&rsquo;로만 표시하며 0원이나 추정 금액으로 채우지 않습니다. 대형 입시학원 다수는
            오프라인 게시표·교육청 원문 조회로 확인해야 합니다.
          </li>
          <li>
            <strong className="text-[var(--ink)]">거리 산출:</strong> 도로명 대표 위치 기준 직선거리를 바탕으로
            도보(약 4km/h)·대중교통 이동시간을 근사합니다. 좌표가 확인되지 않은 주소는 임의 좌표를 쓰지 않고
            &lsquo;좌표 미확인&rsquo;으로 표기합니다.
          </li>
        </ul>
      </section>
    </div>
  );
}
