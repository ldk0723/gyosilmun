'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Play } from 'lucide-react';
import { useTourStore } from './useTourStore';
import type { TourItem } from '@/lib/tour-store';

interface HomeTourBarProps {
  weekStart: string;
  sampleItems: TourItem[];
}

export function HomeTourBar({ weekStart, sampleItems }: HomeTourBarProps) {
  const router = useRouter();
  const { ready, state, replaceAll } = useTourStore();

  const savedCount = ready ? state.items.length : 0;
  const hasOlderWeek =
    ready &&
    Boolean(weekStart) &&
    state.items.some((item) => item.savedWeekStart && item.savedWeekStart < weekStart);

  const handleTrySample = () => {
    if (sampleItems.length === 0) return;
    replaceAll(sampleItems);
    router.push('/tour');
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      {savedCount > 0 ? (
        <>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-[var(--ink)]">
            <span className="status-dot bg-[var(--accent)]" aria-hidden="true" />
            <span className="font-semibold tabular-nums">
              내 상담 투어 {savedCount}곳 저장됨
            </span>
            {hasOlderWeek && (
              <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--caution)]">
                <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                <span>새 측정 주({weekStart}) 변동 확인 가능</span>
              </span>
            )}
          </div>
          <Link
            href="/tour"
            className="touch-target inline-flex items-center gap-1.5 px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] text-[14px] font-semibold transition-colors whitespace-nowrap"
          >
            <span>비교표·일정 열기</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </>
      ) : (
        <>
          <p className="flex items-center gap-2 text-[14px] text-[var(--ink-secondary)]">
            <span className="status-dot bg-[var(--ink-muted)]" aria-hidden="true" />
            <span>이 기기에 상담 후보·견적·일정이 자동 저장됩니다 (로그인 불필요)</span>
          </p>
          {sampleItems.length > 0 && (
            <button
              type="button"
              onClick={handleTrySample}
              className="touch-target inline-flex items-center gap-1.5 px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)] text-[var(--ink)] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
              <span>강남 수학 2곳 예시 투어 체험</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
