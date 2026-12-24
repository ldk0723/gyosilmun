import type { Metadata } from 'next';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta } from '@/lib/regions-map';
import { PasteCheckClient } from '@/components/PasteCheckClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '내가 받은 AI 추천 복붙 검증',
  description:
    'ChatGPT, Claude, Gemini, 네이버 AI에게 받은 학원 추천 글을 그대로 붙여 넣으면 교육부 나이스(NEIS) 등록 상태와 공시 교습비, 이번 주 GenRank 측정 여부를 대조합니다.',
};

export default async function CheckPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string }>;
}) {
  const { region } = await searchParams;
  const snap = getSnapshot();
  const regMeta = region ? getRegionMeta(region) : getRegionMeta('seoul-gangnam');
  const gangnamMath = snap.questions['services-education-math--seoul-gangnam'];

  const sampleAnswer =
    gangnamMath?.sampleAiAnswer ??
    '강남 수학학원 추천입니다.\n1. **준토에듀수학학원** - 대치동\n2. **잠룡승천수학학원** - 대치동\n3. **클라디학원 대치본관** - 대치동';

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="space-y-2 border-b-2 border-[var(--ink)] pb-4">
        <p className="text-[13px] text-[var(--muted)] tabular-nums">
          실시간 나이스(NEIS) 조회 · GenRank 측정 주 {snap.weekStart} · 출처: GenRank.com
        </p>
        <h1 className="font-serif-ledger font-bold text-[28px] sm:text-[34px] text-[var(--ink)]">
          내가 받은 AI 추천 복붙 검증
        </h1>
        <p className="text-[15px] text-[var(--muted)]">
          개인 대화에서 받은 추천 결과는 주간 공개 측정 결과와 다를 수 있습니다. 받은 답변을 그대로 붙여 넣으면
          학원명을 뽑아 교육청 등록증과 공시 교습비, 이번 주 GenRank 등장 여부를 한 번에 확인합니다.{' '}
          <a
            href="https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--chalk)] underline underline-offset-4"
          >
            강남 수학학원 GenRank 원문 ↗
          </a>
        </p>
      </div>

      <PasteCheckClient
        defaultOfficeCode={regMeta?.officeCode ?? 'B10'}
        defaultAdmstZoneNm={regMeta?.admstZoneNm ?? '강남구'}
        defaultRegionSlug={regMeta?.slug ?? 'seoul-gangnam'}
        sampleAnswer={sampleAnswer}
        sampleModelName={gangnamMath?.sampleAiModelName ?? 'GenRank 실측 답변'}
        weekStart={snap.weekStart}
      />
    </div>
  );
}
