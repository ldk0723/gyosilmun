'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { MAX_TOUR_ITEMS, type TourItem } from '@/lib/tour-store';
import { useTourStore } from './useTourStore';

export type TourItemSeed = Omit<
  TourItem,
  | 'status'
  | 'quotedTuitionKrw'
  | 'quotedExtraKrw'
  | 'visitDate'
  | 'visitTime'
  | 'checkedQuestions'
  | 'memo'
>;

interface SaveToTourButtonProps {
  item: TourItemSeed;
  compact?: boolean;
  className?: string;
}

export function SaveToTourButton({
  item,
  compact = false,
  className = '',
}: SaveToTourButtonProps) {
  const { ready, state, hasSlug, addOrUpdate, removeItem } = useTourStore();
  const [limitNotice, setLimitNotice] = useState(false);

  const saved = ready && hasSlug(item.academySlug);

  const handleToggle = () => {
    if (saved) {
      removeItem(item.academySlug);
      setLimitNotice(false);
      return;
    }

    const ok = addOrUpdate({
      ...item,
      status: 'planned',
      quotedTuitionKrw: null,
      quotedExtraKrw: null,
      visitDate: '',
      visitTime: '',
      checkedQuestions: [],
      memo: '',
    });

    if (!ok && state.items.length >= MAX_TOUR_ITEMS) {
      setLimitNotice(true);
    } else {
      setLimitNotice(false);
    }
  };

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={saved}
        className={`touch-target min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-2.5 text-[13px]' : 'px-3.5 text-[14px]'
        } ${
          saved
            ? 'bg-[var(--accent)] text-[#faf9f6] hover:bg-[var(--accent-hover)]'
            : 'border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--surface-subtle)]'
        }`}
      >
        {saved ? (
          <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{saved ? '투어에 담김' : '상담 투어 담기'}</span>
      </button>
      {limitNotice && (
        <span role="status" className="text-[12px] text-[var(--caution)] leading-snug">
          최대 {MAX_TOUR_ITEMS}곳까지 저장됩니다.{' '}
          <Link href="/tour" className="underline underline-offset-2 text-[var(--accent)]">
            투어 정리
          </Link>
        </span>
      )}
    </span>
  );
}
