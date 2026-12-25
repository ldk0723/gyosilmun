'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useTourStore } from './useTourStore';

const NAV_ITEMS = [
  { href: '/r/seoul-gangnam', matchPrefix: '/r/', label: '지역별' },
  { href: '/c/services-education-math', matchPrefix: '/c/', label: '과목별' },
  { href: '/check', matchPrefix: '/check', label: '복붙 검증' },
  { href: '/tour', matchPrefix: '/tour', label: '상담 투어' },
  { href: '/report', matchPrefix: '/report', label: '전국 팩트표' },
];

export function SiteNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { ready, state } = useTourStore();
  const tourCount = ready ? state.items.length : 0;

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
          const isTour = item.href === '/tour';
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`touch-target inline-flex items-center gap-1.5 px-3 text-[15px] whitespace-nowrap transition-colors border-b-2 ${
                active
                  ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                  : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)] font-medium'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <span>{item.label}</span>
              {isTour && tourCount > 0 && (
                <span
                  aria-label={`저장됨 ${tourCount}곳`}
                  className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--accent)] text-[#faf9f6] text-[11px] font-bold tabular-nums leading-none"
                >
                  {tourCount}
                </span>
              )}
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
          className="touch-target w-11 inline-flex items-center justify-center rounded-md text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer relative"
        >
          {menuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          {!menuOpen && tourCount > 0 && (
            <span
              aria-label={`저장된 상담 투어 ${tourCount}곳`}
              className="absolute top-1.5 right-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-[#faf9f6] text-[10px] font-bold tabular-nums leading-none"
            >
              {tourCount}
            </span>
          )}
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
            const isTour = item.href === '/tour';
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`touch-target flex items-center justify-between px-3 rounded-md text-[16px] transition-colors ${
                  active
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] font-semibold'
                    : 'text-[var(--ink)] hover:bg-[var(--surface-subtle)] font-medium'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span>{item.label}</span>
                {isTour && tourCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-[var(--accent)] text-[#faf9f6] text-[12px] font-bold tabular-nums">
                    {tourCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
