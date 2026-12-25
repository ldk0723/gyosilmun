'use client';

import Link from 'next/link';
import { StateNotice } from '@/components/StateNotice';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: GlobalErrorProps) {
  const referenceNote = error.digest ? ` (참조 코드: ${error.digest})` : '';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-6">
      <div className="space-y-2">
        <p className="text-[13px] font-medium text-[var(--ink-muted)]">일시적 오류</p>
        <h1 className="display-heading text-[28px] sm:text-[34px] text-[var(--ink)]">
          화면을 불러오는 중 문제가 생겼습니다
        </h1>
      </div>

      <StateNotice
        kind="error"
        title="잠시 후 다시 시도해 주세요"
        description={`검증 데이터를 읽는 과정에서 예상치 못한 오류가 발생했습니다. 기존 저장된 투어 목록은 브라우저에 그대로 유지됩니다.${referenceNote}`}
        actionLabel="다시 시도"
        onReset={reset}
      />

      <div className="pt-4 border-t border-[var(--hairline)] flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px]">
        <Link
          href="/"
          className="touch-target inline-flex items-center text-[var(--accent)] font-semibold underline underline-offset-4 hover:text-[var(--ink)]"
        >
          첫 화면으로 이동
        </Link>
        <Link
          href="/tour"
          className="touch-target inline-flex items-center text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          상담 투어
        </Link>
        <Link
          href="/check"
          className="touch-target inline-flex items-center text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          AI 답변 확인
        </Link>
        <Link
          href="/report"
          className="touch-target inline-flex items-center text-[var(--ink-secondary)] underline underline-offset-4 hover:text-[var(--ink)]"
        >
          전국 리포트
        </Link>
      </div>
    </div>
  );
}
