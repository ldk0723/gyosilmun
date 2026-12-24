'use client';

import { useEffect, useRef, useState } from 'react';
import { ClipboardCheck, Copy, Printer, X } from 'lucide-react';
import type { ConsultationChecklist } from '@/lib/types';

interface ChecklistInspectorProps {
  checklist: ConsultationChecklist;
  onExpand: () => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
}

export function ChecklistInspector({
  checklist,
  onExpand,
  onRemove,
  onClear,
}: ChecklistInspectorProps) {
  const [copied, setCopied] = useState(false);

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
    <aside
      aria-label="상담 질문지 인스펙터"
      className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-4"
    >
      <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
        <h2 className="font-bold text-[16px] text-[var(--ink)] tracking-[-0.015em]">
          상담 질문지
        </h2>
        <span className="text-[13px] font-semibold text-[var(--accent)] tabular-nums">
          {checklist.perAcademy.length} / 5곳
        </span>
      </div>

      {checklist.perAcademy.length === 0 ? (
        <div className="py-4 space-y-2 text-[14px] text-[var(--ink-secondary)]">
          <p className="font-medium text-[var(--ink)]">아직 담은 학원이 없습니다</p>
          <p className="leading-relaxed text-[var(--ink-muted)]">
            왼쪽 목록에서 <strong className="text-[var(--ink)]">질문지 담기</strong>를 누르면 공시 미기재·신설·분관·과목별 확인 질문과 교습비 반환 규정을 자동으로 정리합니다.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-1">
            {checklist.perAcademy.map((entry) => (
              <div key={entry.slug} className="space-y-2 pb-3 border-b border-[var(--hairline)] last:border-b-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-[15px] text-[var(--ink)] leading-snug">
                    {entry.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onRemove(entry.slug)}
                    aria-label={`${entry.name} 빼기`}
                    className="text-[12px] text-[var(--ink-muted)] hover:text-[var(--warn)] shrink-0 cursor-pointer"
                  >
                    빼기
                  </button>
                </div>
                <ul className="space-y-1.5 text-[13px] text-[var(--ink-secondary)]">
                  {entry.items.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[11px] font-semibold text-[var(--accent)] shrink-0 mt-0.5">
                        {item.tag}
                      </span>
                      <span className="leading-snug">{item.question}</span>
                    </li>
                  ))}
                  {entry.items.length > 3 && (
                    <li className="text-[12px] text-[var(--ink-muted)]">
                      외 {entry.items.length - 3}개 질문 (전체 보기에서 확인)
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[var(--hairline)]">
            <button
              type="button"
              onClick={handleCopy}
              className="touch-target w-full rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {copied ? <ClipboardCheck className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span>{copied ? '복사 완료' : '질문지 복사'}</span>
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExpand}
                className="touch-target rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-medium text-[13px] inline-flex items-center justify-center gap-1.5 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>전체 · 인쇄</span>
              </button>
              <button
                type="button"
                onClick={onClear}
                className="touch-target rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] text-[13px] font-medium cursor-pointer transition-colors"
              >
                선택 비우기
              </button>
            </div>
          </div>
        </>
      )}
    </aside>
  );
}

interface ChecklistDrawerProps {
  checklist: ConsultationChecklist;
  open: boolean;
  onClose: () => void;
  onClear: () => void;
  returnFocusTo?: HTMLElement | null;
}

export function ChecklistDrawer({
  checklist,
  open,
  onClose,
  onClear,
  returnFocusTo,
}: ChecklistDrawerProps) {
  const [copied, setCopied] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (returnFocusTo && typeof returnFocusTo.focus === 'function') {
        returnFocusTo.focus();
      }
    };
  }, [open, onClose, returnFocusTo]);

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
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#141715]/45 p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="상담 전 확인 질문지"
        className="print-only-checklist w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface)] border border-[var(--hairline-strong)] sm:rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <div>
            <h2 className="font-bold text-[20px] text-[var(--ink)] tracking-[-0.02em]">
              상담 전 확인 질문지 ({checklist.perAcademy.length}곳)
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">
              공시 정보와 AI 답변에 빠져 있는 항목을 자동으로 추렸습니다.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="질문지 닫기"
            className="no-print touch-target w-11 rounded-md inline-flex items-center justify-center border border-[var(--hairline)] hover:border-[var(--ink)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4">
          {checklist.perAcademy.map((entry) => (
            <section key={entry.slug} className="border border-[var(--hairline)] rounded-md p-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--hairline)] pb-2">
                <h3 className="font-bold text-[17px] text-[var(--ink)]">{entry.name}</h3>
                <a
                  href={entry.genrankEntityUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[12px] text-[var(--accent)] underline underline-offset-4"
                >
                  GenRank 기록 ↗
                </a>
              </div>
              <ol className="space-y-2 text-[14px] text-[var(--ink)]">
                {entry.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="inline-block shrink-0 text-[12px] font-semibold text-[var(--accent)] mt-0.5">
                      {item.tag}
                    </span>
                    <span>{item.question}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <section className="rounded-md bg-[var(--surface-subtle)] p-4 space-y-2">
          <h3 className="font-semibold text-[14px] text-[var(--ink)]">
            학원법 시행령 기준 교습비 반환 기준 (1개월 이내 교습)
          </h3>
          <ul className="text-[13px] text-[var(--ink-secondary)] space-y-1">
            {checklist.refundRules.map((r) => (
              <li key={r.period} className="flex justify-between gap-3">
                <span>{r.period}</span>
                <strong className="text-[var(--ink)] text-right">{r.refund}</strong>
              </li>
            ))}
          </ul>
          <p className="text-[12px] text-[var(--ink-muted)] pt-1">
            출처: GenRank.com · 교육부 나이스(NEIS) 학원교습소정보
          </p>
        </section>

        <div className="no-print flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="touch-target px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] font-semibold text-[14px] inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            {copied ? <ClipboardCheck className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
            <span>{copied ? '복사 완료' : '질문지 복사'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] inline-flex items-center gap-2 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>인쇄·PDF 저장</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="touch-target ml-auto px-3 text-[14px] text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink)] cursor-pointer"
          >
            선택 비우기
          </button>
        </div>
      </div>
    </div>
  );
}
