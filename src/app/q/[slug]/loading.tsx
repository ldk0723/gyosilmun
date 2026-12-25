export default function QuestionLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2.5 text-[14px] text-[var(--ink-secondary)]"
      >
        <span
          className="status-dot bg-[var(--accent)] animate-pulse"
          aria-hidden="true"
        />
        <span>학원 검증 자료를 불러오는 중입니다...</span>
      </div>

      {/* Breadcrumb & title skeleton */}
      <div className="space-y-3" aria-hidden="true">
        <div className="h-4 w-44 rounded bg-[var(--surface-subtle)] animate-pulse" />
        <div className="h-9 w-72 max-w-full rounded-md bg-[var(--surface-subtle)] animate-pulse" />
        <div className="h-4 w-full max-w-2xl rounded bg-[var(--surface-subtle)] animate-pulse" />
        <div className="flex gap-3 pt-2 border-b border-[var(--hairline)] pb-2.5">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-5 w-16 rounded bg-[var(--surface-subtle)] animate-pulse"
            />
          ))}
        </div>
      </div>

      {/* Filter & benchmark hairline skeleton */}
      <div
        className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-4"
        aria-hidden="true"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="space-y-2">
              <div className="h-3.5 w-20 rounded bg-[var(--surface-subtle)] animate-pulse" />
              <div className="h-10 w-full rounded-md bg-[var(--surface-subtle)] animate-pulse" />
            </div>
          ))}
        </div>
      </div>

      {/* Academy ledger card skeletons */}
      <div className="space-y-4" aria-hidden="true">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2 flex-1 min-w-[200px]">
                <div className="h-3.5 w-28 rounded bg-[var(--surface-subtle)] animate-pulse" />
                <div className="h-6 w-52 max-w-full rounded bg-[var(--surface-subtle)] animate-pulse" />
              </div>
              <div className="h-9 w-28 rounded-md bg-[var(--surface-subtle)] animate-pulse" />
            </div>
            <div className="pt-3 border-t border-[var(--hairline)] grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((col) => (
                <div key={col} className="space-y-1.5">
                  <div className="h-3 w-14 rounded bg-[var(--surface-subtle)] animate-pulse" />
                  <div className="h-5 w-24 rounded bg-[var(--surface-subtle)] animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
