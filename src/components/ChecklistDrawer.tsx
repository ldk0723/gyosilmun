'use client';

import { useState } from 'react';
import { ClipboardCheck, Copy, Printer, X } from 'lucide-react';
import type { ConsultationChecklist } from '@/lib/types';

interface ChecklistDrawerProps {
  checklist: ConsultationChecklist;
  open: boolean;
  onClose: () => void;
  onClear: () => void;
}

export function ChecklistDrawer({ checklist, open, onClose, onClear }: ChecklistDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!open || checklist.perAcademy.length === 0) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(checklist.plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="상담 전 확인 질문지"
        className="print-only-checklist w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface)] border-2 border-[var(--ink)] p-5 space-y-5"
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-[var(--ink)] pb-3">
          <div>
            <h2 className="font-serif-ledger font-bold text-[20px] text-[var(--chalk)]">
              상담 전 확인 질문지 ({checklist.perAcademy.length}곳)
            </h2>
            <p className="text-[13px] text-[var(--muted)] mt-0.5">
              공시 정보와 AI 답변에 빠져 있는 항목을 자동으로 추렸습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="질문지 닫기"
            className="no-print touch-target w-11 inline-flex items-center justify-center border border-[var(--rule)] hover:border-[var(--ink)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5">
          {checklist.perAcademy.map((entry) => (
            <section key={entry.slug} className="border border-[var(--rule)] p-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rule)] pb-1.5">
                <h3 className="font-bold text-[17px] text-[var(--ink)]">{entry.name}</h3>
                <a
                  href={entry.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-[var(--chalk)] underline underline-offset-2"
                >
                  GenRank 기록 ↗
                </a>
              </div>
              <ol className="space-y-2 text-[14px] text-[var(--ink)]">
                {entry.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="inline-block shrink-0 px-1.5 py-0.5 text-[11px] font-bold border border-[var(--chalk)] text-[var(--chalk)] mt-0.5">
                      {item.tag}
                    </span>
                    <span>{item.question}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <section className="border border-[var(--rule)] bg-[var(--paper)] p-4 space-y-2">
          <h3 className="font-bold text-[14px] text-[var(--ink)]">
            학원법 시행령 기준 교습비 반환 기준 (1개월 이내 교습)
          </h3>
          <ul className="text-[13px] text-[var(--muted)] space-y-1">
            {checklist.refundRules.map((r) => (
              <li key={r.period} className="flex justify-between gap-3">
                <span>{r.period}</span>
                <strong className="text-[var(--ink)] text-right">{r.refund}</strong>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-[var(--muted)] pt-1">
            출처: GenRank.com · 교육부 나이스(NEIS) 학원교습소정보
          </p>
        </section>

        <div className="no-print flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="touch-target px-4 py-2.5 bg-[var(--chalk)] text-[#f6f3ec] font-bold text-[15px] inline-flex items-center gap-2 cursor-pointer"
          >
            {copied ? <ClipboardCheck className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? '복사 완료' : '질문지 복사'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="touch-target px-4 py-2.5 border-2 border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[15px] inline-flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>인쇄·PDF 저장</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="touch-target ml-auto px-3 py-2 text-[14px] text-[var(--muted)] underline underline-offset-4 cursor-pointer"
          >
            선택 비우기
          </button>
        </div>
      </div>
    </div>
  );
}
