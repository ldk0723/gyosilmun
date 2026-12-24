import Link from 'next/link';
import { getSnapshot } from '@/lib/snapshot-store';

export function SiteFooter() {
  let weekStart = '2026-12-20';
  let methodology = '7.2';
  try {
    const snap = getSnapshot();
    weekStart = snap.weekStart;
    methodology = snap.methodologyVersion;
  } catch {
    // Fallback during isolated builds before snapshot exists
  }

  return (
    <footer className="no-print border-t-2 border-[var(--ink)] bg-[var(--surface)] mt-12">
      <div className="max-w-5xl mx-auto px-4 py-8 text-[14px] text-[var(--muted)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
          <p className="font-semibold text-[var(--ink)]">
            출처: GenRank.com · 측정 주 {weekStart} (방법론 v{methodology})
          </p>
          <p className="text-[13px]">
            공공 대조: 교육부 나이스(NEIS) 학원교습소정보 Open API
          </p>
        </div>

        <p>
          AI 추천 순위는 주요 AI 6곳의 답변에서 브랜드가 언급된 빈도와 위치를 집계한 지표이며,
          <strong className="text-[var(--ink)] font-semibold"> 교육 품질이나 합격률 순위가 아닙니다.</strong>{' '}
          교육청 등록명과 추천명이 다른 경우(약칭·분관·본사 상호·폐원 등) 미일치로 표시될 수 있으니 최종 등록 전
          해당 학원의 교습비 게시표와 등록증을 직접 확인해 주세요.
        </p>

        <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-[13px]">
          <a
            href="https://www.genrank.com/ko-kr"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 text-[var(--chalk)] font-medium hover:text-[var(--ink)]"
          >
            GenRank.com 한국 순위 ↗
          </a>
          <a
            href="https://open.neis.go.kr/portal/data/service/selectServicePage.do?infId=OPEN19220231012134453534385&infSeq=1"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 text-[var(--chalk)] font-medium hover:text-[var(--ink)]"
          >
            나이스 학원교습소정보 ↗
          </a>
          <Link href="/report" className="underline underline-offset-4 hover:text-[var(--ink)]">
            전국 측정 기준·한계
          </Link>
          <Link href="/check" className="underline underline-offset-4 hover:text-[var(--ink)]">
            내가 받은 AI 답변 확인
          </Link>
        </div>
      </div>
    </footer>
  );
}
