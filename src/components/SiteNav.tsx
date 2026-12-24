'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/r/seoul-gangnam', matchPrefix: '/r/', label: '지역별' },
  { href: '/c/services-education-math', matchPrefix: '/c/', label: '과목별' },
  { href: '/check', matchPrefix: '/check', label: '복붙 검증' },
  { href: '/report', matchPrefix: '/report', label: '전국 팩트표' },
];

export function SiteNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <nav aria-label="주요 메뉴" className="hidden sm:flex items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const active = pathname?.startsWith(item.matchPrefix);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`touch-target inline-flex items-center px-3 text-[15px] whitespace-nowrap transition-colors border-b-2 ${
                active
                  ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)] font-medium'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="sm:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-site-menu"
          aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
          className="touch-target w-11 inline-flex items-center justify-center rounded-md text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          {menuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-site-menu"
          aria-label="모바일 주요 메뉴"
          className="sm:hidden absolute left-0 right-0 top-full bg-[var(--bg)] border-b border-[var(--hairline)] px-4 py-3 flex flex-col gap-1 z-50"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname?.startsWith(item.matchPrefix);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`touch-target flex items-center px-3 rounded-md text-[16px] transition-colors ${
                  active
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)] font-medium'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
