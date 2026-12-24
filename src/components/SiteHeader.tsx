import Link from 'next/link';
import { BookOpenCheck } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/r/seoul-gangnam', label: '지역별' },
  { href: '/c/services-education-math', label: '과목별' },
  { href: '/check', label: '복붙 검증' },
  { href: '/report', label: '전국 팩트표' },
];

export function SiteHeader() {
  return (
    <header className="no-print border-b-2 border-[var(--ink)] bg-[var(--surface)] sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[var(--chalk)] font-serif-ledger font-bold text-lg tracking-tight touch-target shrink-0"
        >
          <BookOpenCheck className="w-5 h-5 stroke-[1.75]" aria-hidden="true" />
          <span>교실문 앞</span>
        </Link>

        <nav aria-label="주요 메뉴" className="flex items-center gap-1 overflow-x-auto max-w-full">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="touch-target inline-flex items-center px-3 text-[15px] font-medium text-[var(--ink)] hover:bg-[var(--paper)] whitespace-nowrap rounded-sm transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
