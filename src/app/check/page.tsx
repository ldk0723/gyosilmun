import type { Metadata } from 'next';
import { getSnapshot } from '@/lib/snapshot-store';
import { getRegionMeta } from '@/lib/regions-map';
import { PasteCheckClient } from '@/components/PasteCheckClient';
import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

const CHECK_TITLE = '내가 받은 AI 추천 복붙 검증';
const CHECK_DESCRIPTION =
  'ChatGPT, Claude, Gemini, 네이버 AI에게 받은 학원 추천 글을 그대로 붙여 넣으면 교육부 나이스(NEIS) 등록 상태와 공시 교습비, 이번 주 GenRank 측정 여부를 대조합니다.';

export const metadata: Metadata = {
  title: CHECK_TITLE,
  description: CHECK_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/check`,
  },
  openGraph: buildRouteOpenGraph({
    title: CHECK_TITLE,
    description: CHECK_DESCRIPTION,
    url: `${SITE_URL}/check`,
    images: ['/check/opengraph-image'],
  }),
  twitter: {
    card: 'summary_large_image',
    title: CHECK_TITLE,
    description: CHECK_DESCRIPTION,
    images: ['/check/opengraph-image'],
  },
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="pb-6 border-b border-[var(--hairline)]">
        <div className="space-y-2 max-w-3xl">
        <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
          내가 받은 AI 추천 복붙 검증
        </h1>
        <p className="text-[15px] text-[var(--ink-secondary)] leading-relaxed">
          개인 대화에서 받은 추천 결과는 주간 공개 측정 결과와 다를 수 있습니다. 받은 답변을 붙여 넣으면
          학원명을 추출해 교육청 등록 상태와 공시 교습비, 이번 주 GenRank 등장 여부를 실시간으로 확인합니다.{' '}
          <span className="tabular-nums text-[var(--ink-muted)]">
            (측정 주 {snap.weekStart} · 출처: GenRank.com ·{' '}
            <a
              href="https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] underline underline-offset-4"
            >
              강남 수학학원 원문 ↗
            </a>
            )
          </span>
        </p>
        </div>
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
