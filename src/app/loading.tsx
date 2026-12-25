export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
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

      <div className="space-y-4" aria-hidden="true">
        <div className="h-9 w-2/3 max-w-md rounded-md bg-[var(--surface-subtle)] animate-pulse" />
        <div className="h-5 w-full max-w-2xl rounded-md bg-[var(--surface-subtle)] animate-pulse" />
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
        aria-hidden="true"
      >
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-3"
          >
            <div className="h-4 w-24 rounded bg-[var(--surface-subtle)] animate-pulse" />
            <div className="h-7 w-32 rounded bg-[var(--surface-subtle)] animate-pulse" />
            <div className="h-4 w-full rounded bg-[var(--surface-subtle)] animate-pulse" />
          </div>
        ))}
      </div>

      <div
        className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-6 space-y-4"
        aria-hidden="true"
      >
        <div className="h-5 w-44 rounded bg-[var(--surface-subtle)] animate-pulse" />
        <div className="space-y-2.5 pt-2 border-t border-[var(--hairline)]">
          <div className="h-4 w-full rounded bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-4 w-5/6 rounded bg-[var(--surface-subtle)] animate-pulse" />
          <div className="h-4 w-2/3 rounded bg-[var(--surface-subtle)] animate-pulse" />
        </div>
      </div>
    </div>
  );
}
