'use client';

import { Printer } from 'lucide-react';

export function PrintChecklistButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="no-print touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] inline-flex items-center gap-1.5 hover:border-[var(--ink)] cursor-pointer transition-colors"
    >
      <Printer className="w-4 h-4" aria-hidden="true" />
      <span>인쇄·PDF 저장</span>
    </button>
  );
}
