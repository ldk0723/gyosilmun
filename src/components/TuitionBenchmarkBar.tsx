import { formatKrwMan } from '@/lib/accessibility';
import type { RegionBenchmark } from '@/lib/types';

interface TuitionBenchmarkBarProps {
  benchmark: RegionBenchmark;
  budgetKrw: number | null;
  regionLabel: string;
  subjectLabel: string;
}

export function TuitionBenchmarkBar({
  benchmark,
  budgetKrw,
  regionLabel,
  subjectLabel,
}: TuitionBenchmarkBarProps) {
  if (
    benchmark.disclosedCount === 0 ||
    benchmark.minKrw === null ||
    benchmark.medianKrw === null ||
    benchmark.maxKrw === null
  ) {
    return (
      <section className="border border-[var(--rule)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif-ledger font-bold text-[18px] text-[var(--ink)]">
            {regionLabel} {subjectLabel} 교육청 공시 교습비 기준선
          </h2>
          <span className="text-[13px] text-[var(--muted)]">출처: 교육부 나이스(NEIS)</span>
        </div>
        <p className="text-[15px] text-[var(--muted)] mt-2">
          현재 표본 {benchmark.sampleCount}곳 중 공개 응답에 교습비가 기재된 곳이 없습니다.
          미기재 학원은 0원이 아니며, 상담 시 교습비 게시표를 직접 확인해야 합니다.
        </p>
      </section>
    );
  }

  const rangeMin = Math.min(benchmark.minKrw, budgetKrw ?? benchmark.minKrw);
  const rangeMax = Math.max(benchmark.maxKrw, budgetKrw ?? benchmark.maxKrw);
  const span = Math.max(1, rangeMax - rangeMin);
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - rangeMin) / span) * 100))}%`;

  return (
    <section className="border border-[var(--rule)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
        <h2 className="font-serif-ledger font-bold text-[18px] text-[var(--ink)]">
          {regionLabel} {subjectLabel} 공시 교습비 기준선
        </h2>
        <span className="text-[13px] text-[var(--muted)] tabular-nums">
          표본 {benchmark.sampleCount}곳 중 공개 {benchmark.disclosedCount}곳 · 교육부 나이스
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
        <div className="border border-[var(--rule)] bg-[var(--paper)] py-2 px-1">
          <div className="text-[12px] text-[var(--muted)]">최저</div>
          <div className="font-bold text-[15px] sm:text-[17px]">{formatKrwMan(benchmark.minKrw)}</div>
        </div>
        <div className="border-2 border-[var(--chalk)] bg-[var(--chalk-soft)] py-2 px-1">
          <div className="text-[12px] text-[var(--chalk)] font-semibold">중앙값</div>
          <div className="font-bold text-[15px] sm:text-[17px] text-[var(--chalk)]">
            {formatKrwMan(benchmark.medianKrw)}
          </div>
        </div>
        <div className="border border-[var(--rule)] bg-[var(--paper)] py-2 px-1">
          <div className="text-[12px] text-[var(--muted)]">최고</div>
          <div className="font-bold text-[15px] sm:text-[17px]">{formatKrwMan(benchmark.maxKrw)}</div>
        </div>
      </div>

      <div className="pt-4 pb-2 relative">
        <div className="h-2.5 w-full bg-[var(--paper)] border border-[var(--rule)] relative">
          <div
            className="absolute top-0 bottom-0 bg-[var(--chalk)]/30"
            style={{
              left: pos(benchmark.minKrw),
              right: `${100 - Math.max(0, Math.min(100, ((benchmark.maxKrw - rangeMin) / span) * 100))}%`,
            }}
          />
          <div
            className="absolute -top-1.5 w-1 h-5 bg-[var(--chalk)]"
            style={{ left: pos(benchmark.medianKrw) }}
            title={`중앙값 ${formatKrwMan(benchmark.medianKrw)}`}
          />
          {budgetKrw !== null && (
            <div
              className="absolute -top-3 w-0.5 h-8 bg-[var(--warn)]"
              style={{ left: pos(budgetKrw) }}
              title={`내 예산 ${formatKrwMan(budgetKrw)}`}
            >
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[11px] font-bold text-[var(--warn)] whitespace-nowrap">
                내 예산 {formatKrwMan(budgetKrw)}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
