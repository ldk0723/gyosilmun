'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { SUBJECT_LEAVES } from '@/lib/regions-map';
import type { RegionSummary, SubjectLeafKey } from '@/lib/types';

interface HomeFinderFormProps {
  regions: RegionSummary[];
  questionCount?: number;
}

const BUDGET_PRESETS = [
  { label: '제한 없음', value: '' },
  { label: '20만원 이하', value: '200000' },
  { label: '30만원 이하', value: '300000' },
  { label: '40만원 이하', value: '400000' },
  { label: '60만원 이하', value: '600000' },
];

export function HomeFinderForm({ regions, questionCount }: HomeFinderFormProps) {
  const router = useRouter();
  const totalQuestions = questionCount ?? regions.reduce((sum, r) => sum + r.questionCount, 0);
  const defaultRegion =
    regions.find((r) => r.slug === 'seoul-gangnam') ?? regions[0];
  const [regionSlug, setRegionSlug] = useState(defaultRegion?.slug ?? '');
  const [leafKey, setLeafKey] = useState<SubjectLeafKey>(
    defaultRegion?.leaves.includes('services-education-math')
      ? 'services-education-math'
      : (defaultRegion?.leaves[0] ?? 'services-education-english'),
  );
  const [budget, setBudget] = useState('300000');

  const selectedRegion = regions.find((r) => r.slug === regionSlug) ?? defaultRegion;
  const availableLeaves = selectedRegion?.leaves ?? [];

  const handleRegionChange = (nextSlug: string) => {
    setRegionSlug(nextSlug);
    const nextReg = regions.find((r) => r.slug === nextSlug);
    if (nextReg && !nextReg.leaves.includes(leafKey)) {
      setLeafKey(nextReg.leaves[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regionSlug || !leafKey) return;
    const qs = budget ? `?budget=${budget}` : '';
    router.push(`/q/${leafKey}--${regionSlug}${qs}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[var(--surface)] border border-[var(--hairline-strong)] rounded-lg p-3 sm:p-4"
      aria-label="우리 동네 학원 대조표 찾기"
    >
      <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr_1fr_auto] gap-3 items-end">
        <label className="block space-y-1">
          <span className="text-[12px] font-medium text-[var(--ink-muted)] px-0.5">지역</span>
          <select
            value={regionSlug}
            onChange={(e) => handleRegionChange(e.target.value)}
            className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px] text-[var(--ink)]"
          >
            {regions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.nameKo} ({r.leaves.length}과목)
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[12px] font-medium text-[var(--ink-muted)] px-0.5">과목</span>
          <select
            value={leafKey}
            onChange={(e) => setLeafKey(e.target.value as SubjectLeafKey)}
            className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px] text-[var(--ink)]"
          >
            {availableLeaves.map((lk) => (
              <option key={lk} value={lk}>
                {SUBJECT_LEAVES[lk]?.label ?? lk}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[12px] font-medium text-[var(--ink-muted)] px-0.5">월 예산</span>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px] text-[var(--ink)]"
          >
            {BUDGET_PRESETS.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="min-h-[46px] w-full sm:w-auto px-6 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[15px] whitespace-nowrap transition-colors cursor-pointer"
        >
          대조표 열기
        </button>
      </div>
      <p className="text-[12px] text-[var(--ink-muted)] mt-2.5 px-0.5 tabular-nums">
        전국 {regions.length}개 학군 · {totalQuestions}개 과목 질문 수록
      </p>
    </form>
  );
}
