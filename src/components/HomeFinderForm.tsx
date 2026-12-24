'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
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
      className="border-2 border-[var(--ink)] bg-[var(--surface)] p-4 sm:p-6 space-y-4"
    >
      <div className="border-b border-[var(--rule)] pb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-serif-ledger font-bold text-[19px] text-[var(--ink)]">
          우리 동네 AI 추천 학원 대조하기
        </h2>
        <span className="text-[13px] text-[var(--muted)] tabular-nums">
          {regions.length}개 학군 · {totalQuestions}개 과목
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--ink)]">지역</span>
          <select
            value={regionSlug}
            onChange={(e) => handleRegionChange(e.target.value)}
            className="touch-target w-full border-2 border-[var(--rule)] focus:border-[var(--chalk)] bg-[var(--paper)] px-3 text-[16px] text-[var(--ink)] rounded-none"
          >
            {regions.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.nameKo} ({r.leaves.length}과목)
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--ink)]">과목</span>
          <select
            value={leafKey}
            onChange={(e) => setLeafKey(e.target.value as SubjectLeafKey)}
            className="touch-target w-full border-2 border-[var(--rule)] focus:border-[var(--chalk)] bg-[var(--paper)] px-3 text-[16px] text-[var(--ink)] rounded-none"
          >
            {availableLeaves.map((lk) => (
              <option key={lk} value={lk}>
                {SUBJECT_LEAVES[lk]?.label ?? lk}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-semibold text-[var(--ink)]">월 교습비 예산</span>
          <select
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="touch-target w-full border-2 border-[var(--rule)] focus:border-[var(--chalk)] bg-[var(--paper)] px-3 text-[16px] text-[var(--ink)] rounded-none"
          >
            {BUDGET_PRESETS.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="submit"
        className="touch-target w-full sm:w-auto px-6 py-3 bg-[var(--chalk)] text-[#f6f3ec] font-bold text-[16px] inline-flex items-center justify-center gap-2 hover:bg-[#103227] transition-colors cursor-pointer"
      >
        <span>교육청 등록증·교습비 대조하기</span>
        <ArrowRight className="w-4 h-4 stroke-[2]" aria-hidden="true" />
      </button>
    </form>
  );
}
