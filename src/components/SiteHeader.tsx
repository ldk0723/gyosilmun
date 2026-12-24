import Link from 'next/link';
import { SiteNav } from './SiteNav';

export function SiteHeader() {
  return (
    <header className="no-print sticky top-0 z-40 bg-[var(--bg)]/95 backdrop-blur-sm border-b border-[var(--hairline)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-[var(--ink)] font-bold text-[18px] tracking-[-0.03em] touch-target shrink-0"
        >
          <span className="w-2 h-2 bg-[var(--accent)] shrink-0" aria-hidden="true" />
          <span>교실문 앞</span>
        </Link>

        <SiteNav />
      </div>
    </header>
  );
}
