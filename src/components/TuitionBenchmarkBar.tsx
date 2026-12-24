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
      <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-bold text-[16px] text-[var(--ink)] tracking-[-0.015em]">
            {regionLabel} {subjectLabel} 공시 교습비 기준선
          </h2>
          <span className="text-[12px] text-[var(--ink-muted)]">교육부 나이스(NEIS)</span>
        </div>
        <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
          표본 {benchmark.sampleCount}곳 중 공개 응답에 교습비가 기재된 곳이 없습니다.
          미기재 학원은 0원이 아니며, 상담 시 교습비 게시표를 직접 확인해야 합니다.
        </p>
      </section>
    );
  }

  const rangeMin = Math.min(benchmark.minKrw, budgetKrw ?? benchmark.minKrw);
  const rangeMax = Math.max(benchmark.maxKrw, budgetKrw ?? benchmark.maxKrw);
  const span = Math.max(1, rangeMax - rangeMin);
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - rangeMin) / span) * 100));
  const minPct = pct(benchmark.minKrw);
  const medianPct = pct(benchmark.medianKrw);
  const maxPct = pct(benchmark.maxKrw);
  const budgetPct = budgetKrw !== null ? pct(budgetKrw) : null;

  const budgetLabelAlign =
    budgetPct !== null
      ? budgetPct < 20
        ? 'left-0 translate-x-0'
        : budgetPct > 80
          ? 'right-0 translate-x-0'
          : 'left-1/2 -translate-x-1/2'
      : '';

  return (
    <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold text-[16px] text-[var(--ink)] tracking-[-0.015em]">
          공시 교습비 기준선
        </h2>
        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
          표본 {benchmark.sampleCount}곳 중 공개 {benchmark.disclosedCount}곳 · 나이스
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-3 tabular-nums">
        <div className="space-y-0.5">
          <dt className="text-[12px] text-[var(--ink-muted)]">최저</dt>
          <dd className="font-bold text-[16px] sm:text-[18px] text-[var(--ink)]">
            {formatKrwMan(benchmark.minKrw)}
          </dd>
        </div>
        <div className="space-y-0.5 border-x border-[var(--hairline)] px-3">
          <dt className="text-[12px] text-[var(--accent)] font-medium">중앙값</dt>
          <dd className="font-bold text-[16px] sm:text-[18px] text-[var(--accent)]">
            {formatKrwMan(benchmark.medianKrw)}
          </dd>
        </div>
        <div className="space-y-0.5 text-right">
          <dt className="text-[12px] text-[var(--ink-muted)]">최고</dt>
          <dd className="font-bold text-[16px] sm:text-[18px] text-[var(--ink)]">
            {formatKrwMan(benchmark.maxKrw)}
          </dd>
        </div>
      </dl>

      <div className="pt-6 pb-1 relative">
        {budgetKrw !== null && budgetPct !== null && (
          <div className="relative h-4 mb-1">
            <span
              className={`absolute top-0 text-[11px] font-semibold text-[var(--warn)] whitespace-nowrap tabular-nums ${budgetLabelAlign}`}
              style={
                budgetPct < 20
                  ? { left: 0 }
                  : budgetPct > 80
                    ? { right: 0 }
                    : { left: `${budgetPct}%`, transform: 'translateX(-50%)' }
              }
            >
              내 예산 {formatKrwMan(budgetKrw)}
            </span>
          </div>
        )}
        <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] relative">
          <div
            className="absolute top-0 bottom-0 rounded-full bg-[var(--accent)]/25"
            style={{
              left: `${minPct}%`,
              width: `${Math.max(2, maxPct - minPct)}%`,
            }}
          />
          <div
            className="absolute -top-1 w-1 h-4.5 rounded-full bg-[var(--accent)] -translate-x-1/2"
            style={{ left: `${medianPct}%` }}
            title={`중앙값 ${formatKrwMan(benchmark.medianKrw)}`}
          />
          {budgetKrw !== null && budgetPct !== null && (
            <div
              className="absolute -top-1.5 w-0.5 h-5.5 bg-[var(--warn)] -translate-x-1/2"
              style={{ left: `${budgetPct}%` }}
              title={`내 예산 ${formatKrwMan(budgetKrw)}`}
            />
          )}
        </div>
      </div>
    </section>
  );
}
