'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, BookmarkCheck, ClipboardCheck, Copy, ExternalLink, Minus, Plus } from 'lucide-react';
import { formatKrwMan } from '@/lib/accessibility';
import { evaluateConsultationQuote } from '@/lib/quote-receipt';
import { MAX_TOUR_ITEMS, type TourItem } from '@/lib/tour-store';
import type { RegionSummary } from '@/lib/types';
import { useTourStore } from './useTourStore';

export interface QuoteReceiptPreset {
  slug: string;
  label: string;
  regionLabel: string;
  subjectLabel: string;
  defaultTuitionKrw: number;
  benchmarkMedianKrw: number | null;
  benchmarkMinKrw: number | null;
  benchmarkMaxKrw: number | null;
  topAcademy: TourItem | null;
  questionUrl: string;
}

interface HomeQuoteReceiptProps {
  presets: QuoteReceiptPreset[];
  regions: RegionSummary[];
  weekStart: string;
}

const TUITION_PRESETS_MAN = [25, 35, 45, 60];
const EXTRA_PRESETS_MAN = [0, 5, 10];
const TOTAL_SESSIONS = 12;

function formatWonOrZero(amountKrw: number): string {
  const rounded = Math.round(amountKrw);
  return rounded === 0 ? '0원' : formatKrwMan(rounded);
}

function formatSignedMan(amountKrw: number): string {
  const rounded = Math.round(amountKrw);
  if (rounded === 0) return '0원';
  const sign = rounded > 0 ? '+' : '-';
  return `${sign}${formatKrwMan(Math.abs(rounded))}`;
}

function tierBadgeLabel(tier: 'before_start' | 'under_one_third' | 'under_one_half' | 'over_one_half'): string {
  switch (tier) {
    case 'before_start':
      return '시작 전 · 전액 반환';
    case 'under_one_third':
      return '1/3 경과 전 · 2/3 반환';
    case 'under_one_half':
      return '1/2 경과 전 · 1/2 반환';
    case 'over_one_half':
      return '1/2 이상 경과 · 반환 불가';
  }
}

export function HomeQuoteReceipt({ presets, regions, weekStart }: HomeQuoteReceiptProps) {
  const initialTuitionKrw = presets[0]?.defaultTuitionKrw ?? 450000;
  const [presetSlug, setPresetSlug] = useState(presets[0]?.slug ?? '');
  const [monthlyTuitionKrw, setMonthlyTuitionKrw] = useState(initialTuitionKrw);
  const [tuitionDraft, setTuitionDraft] = useState(String(Math.round(initialTuitionKrw / 10000)));
  const [extraMonthlyKrw, setExtraMonthlyKrw] = useState(50000);
  const [extraDraft, setExtraDraft] = useState('5');
  const [attendedSessions, setAttendedSessions] = useState(3);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: 'saved' | 'limit'; text: string } | null>(null);

  const { ready, state, hasSlug, addOrUpdate } = useTourStore();

  const activePreset = presets.find((p) => p.slug === presetSlug) ?? presets[0];

  const receipt = useMemo(() => {
    if (!activePreset) return null;
    return evaluateConsultationQuote({
      academyOrDistrictLabel: activePreset.label,
      monthlyTuitionKrw,
      extraMonthlyKrw,
      totalSessions: TOTAL_SESSIONS,
      attendedSessions,
      benchmarkMedianKrw: activePreset.benchmarkMedianKrw,
      benchmarkMinKrw: activePreset.benchmarkMinKrw,
      benchmarkMaxKrw: activePreset.benchmarkMaxKrw,
    });
  }, [activePreset, monthlyTuitionKrw, extraMonthlyKrw, attendedSessions]);

  if (!activePreset || !receipt) return null;

  const twoThirdsKrw = Math.round((monthlyTuitionKrw * 2) / 3);
  const halfKrw = Math.round(monthlyTuitionKrw / 2);
  const oneThirdCut = receipt.refund.oneThirdCutoffSession;
  const oneHalfCut = receipt.refund.oneHalfCutoffSession;
  const topAcademySaved =
    ready && activePreset.topAcademy ? hasSlug(activePreset.topAcademy.academySlug) : false;

  const resetCopied = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
  };

  const scheduleCopiedReset = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopied(false);
    }, 2000);
  };

  const handleSelectPreset = (preset: QuoteReceiptPreset) => {
    setPresetSlug(preset.slug);
    setMonthlyTuitionKrw(preset.defaultTuitionKrw);
    setTuitionDraft(String(Math.round(preset.defaultTuitionKrw / 10000)));
    setSaveFeedback(null);
    resetCopied();
  };

  const handleTuitionInput = (rawValue: string) => {
    setTuitionDraft(rawValue);
    setSaveFeedback(null);
    resetCopied();
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setMonthlyTuitionKrw(0);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setMonthlyTuitionKrw(0);
      return;
    }
    const clamped = Math.min(10000, parsed);
    if (clamped !== parsed) setTuitionDraft(String(clamped));
    setMonthlyTuitionKrw(clamped * 10000);
  };

  const handleExtraInput = (rawValue: string) => {
    setExtraDraft(rawValue);
    setSaveFeedback(null);
    resetCopied();
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setExtraMonthlyKrw(0);
      return;
    }
    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setExtraMonthlyKrw(0);
      return;
    }
    const clamped = Math.min(10000, parsed);
    if (clamped !== parsed) setExtraDraft(String(clamped));
    setExtraMonthlyKrw(clamped * 10000);
  };

  const handleCopyReceipt = async () => {
    // Only read receiptPlainText in the click handler (uses wall-clock KST date).
    const textToCopy = receipt.receiptPlainText;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      scheduleCopiedReset();
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = textToCopy;
        el.setAttribute('readonly', 'true');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopied(true);
        scheduleCopiedReset();
      } catch {
        resetCopied();
      }
    }
  };

  const handleSaveTopAcademy = () => {
    if (!activePreset.topAcademy) return;
    const existing = state.items.find(
      (entry) => entry.academySlug === activePreset.topAcademy!.academySlug,
    );
    const ok = addOrUpdate({
      ...activePreset.topAcademy,
      status: existing?.status ?? 'planned',
      quotedTuitionKrw: monthlyTuitionKrw,
      quotedExtraKrw: extraMonthlyKrw,
      visitDate: existing?.visitDate ?? '',
      visitTime: existing?.visitTime ?? '',
      checkedQuestions: existing?.checkedQuestions ?? [],
      memo: existing?.memo ?? '',
    });

    if (ok) {
      setSaveFeedback({
        kind: 'saved',
        text: `${activePreset.topAcademy.name} 견적(${formatWonOrZero(receipt.totalMonthlyKrw)})을 투어에 저장했습니다.`,
      });
    } else if (state.items.length >= MAX_TOUR_ITEMS) {
      setSaveFeedback({
        kind: 'limit',
        text: `투어는 최대 ${MAX_TOUR_ITEMS}곳까지 담을 수 있습니다.`,
      });
    }
  };

  const verdictColor =
    receipt.verdict === 'above_median'
      ? 'text-[var(--warn)]'
      : receipt.verdict === 'below_median'
        ? 'text-[var(--accent)]'
        : 'text-[var(--ink)]';

  const refundBarActive1 = receipt.refund.tier === 'under_one_third';
  const refundBarActive2 = receipt.refund.tier === 'under_one_half';
  const refundBarActive3 = receipt.refund.tier === 'over_one_half';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] gap-5 lg:gap-6 items-stretch">
      {/* Left: Interactive Controls */}
      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-6">
        <div className="space-y-5">
          {/* 1-tap district presets */}
          <div className="space-y-2">
            <span className="block text-[13px] font-semibold text-[var(--ink-secondary)]">
              학군 기준선 선택
            </span>
            <div role="group" aria-label="학군 프리셋 선택" className="flex flex-wrap gap-2">
              {presets.map((preset) => {
                const isActive = preset.slug === activePreset.slug;
                return (
                  <button
                    key={preset.slug}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => handleSelectPreset(preset)}
                    className={`touch-target px-3.5 rounded-md text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--ink)] text-[#faf9f6] font-semibold'
                        : 'bg-[var(--bg)] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Monthly tuition input & presets */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="home-quote-tuition"
                className="text-[13px] font-semibold text-[var(--ink-secondary)]"
              >
                상담실 월 수강료 견적
              </label>
              <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                {formatWonOrZero(monthlyTuitionKrw)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {TUITION_PRESETS_MAN.map((man) => {
                const active = tuitionDraft !== '' && monthlyTuitionKrw === man * 10000;
                return (
                  <button
                    key={man}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setMonthlyTuitionKrw(man * 10000);
                      setTuitionDraft(String(man));
                      setSaveFeedback(null);
                      resetCopied();
                    }}
                    className={`touch-target px-3 rounded-md text-[13px] tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent-tint)] border border-[var(--accent)] text-[var(--accent)] font-semibold'
                        : 'bg-[var(--bg)] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] font-medium'
                    }`}
                  >
                    {man}만
                  </button>
                );
              })}
              <div className="flex items-center gap-1.5 flex-1 min-w-[116px]">
                <input
                  id="home-quote-tuition"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={10000}
                  step={1}
                  placeholder="0"
                  value={tuitionDraft}
                  onChange={(e) => handleTuitionInput(e.target.value)}
                  className="touch-target w-full rounded-md border border-[var(--hairline-strong)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[16px] sm:text-[15px] text-[var(--ink)] text-right tabular-nums"
                />
                <span className="text-[13px] text-[var(--ink-muted)] shrink-0">만원</span>
              </div>
            </div>
          </div>

          {/* Extra monthly fee input & presets */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <label
                htmlFor="home-quote-extra"
                className="text-[13px] font-semibold text-[var(--ink-secondary)]"
              >
                교재·특강·모의고사 추가비 (월)
              </label>
              <span className="text-[13px] font-medium text-[var(--ink-secondary)] tabular-nums">
                {formatWonOrZero(extraMonthlyKrw)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {EXTRA_PRESETS_MAN.map((man) => {
                const active = extraDraft !== '' && extraMonthlyKrw === man * 10000;
                return (
                  <button
                    key={man}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setExtraMonthlyKrw(man * 10000);
                      setExtraDraft(String(man));
                      setSaveFeedback(null);
                      resetCopied();
                    }}
                    className={`touch-target px-3 rounded-md text-[13px] tabular-nums transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--caution-tint)] border border-[var(--caution)] text-[var(--caution)] font-semibold'
                        : 'bg-[var(--bg)] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] font-medium'
                    }`}
                  >
                    {man === 0 ? '0원' : `${man}만`}
                  </button>
                );
              })}
              <div className="flex items-center gap-1.5 flex-1 min-w-[116px]">
                <input
                  id="home-quote-extra"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={10000}
                  step={1}
                  placeholder="0"
                  value={extraDraft}
                  onChange={(e) => handleExtraInput(e.target.value)}
                  className="touch-target w-full rounded-md border border-[var(--hairline-strong)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[16px] sm:text-[15px] text-[var(--ink)] text-right tabular-nums"
                />
                <span className="text-[13px] text-[var(--ink-muted)] shrink-0">만원</span>
              </div>
            </div>
          </div>

          {/* Statutory refund session simulator */}
          <div className="space-y-2.5 pt-4 border-t border-[var(--hairline)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="home-quote-sessions"
                className="text-[13px] font-semibold text-[var(--ink-secondary)]"
              >
                중도 해지 시뮬레이터
              </label>
              <span className="text-[14px] font-semibold text-[var(--ink)] tabular-nums">
                월 {TOTAL_SESSIONS}회 중 {attendedSessions}회 수강 시
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="수강 회차 줄이기"
                onClick={() => {
                  setAttendedSessions((prev) => Math.max(0, prev - 1));
                  resetCopied();
                }}
                disabled={attendedSessions <= 0}
                className="touch-target w-11 shrink-0 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg)] text-[var(--ink)] inline-flex items-center justify-center hover:bg-[var(--surface-subtle)] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <input
                id="home-quote-sessions"
                type="range"
                min={0}
                max={TOTAL_SESSIONS}
                step={1}
                value={attendedSessions}
                onChange={(e) => {
                  setAttendedSessions(Number(e.target.value));
                  resetCopied();
                }}
                className="flex-1 min-w-0 h-11 accent-[var(--accent)] cursor-pointer"
              />
              <button
                type="button"
                aria-label="수강 회차 늘리기"
                onClick={() => {
                  setAttendedSessions((prev) => Math.min(TOTAL_SESSIONS, prev + 1));
                  resetCopied();
                }}
                disabled={attendedSessions >= TOTAL_SESSIONS}
                className="touch-target w-11 shrink-0 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg)] text-[var(--ink)] inline-flex items-center justify-center hover:bg-[var(--surface-subtle)] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span>0회 (시작 전)</span>
              <span>{oneThirdCut}회 (1/3 전)</span>
              <span>{oneHalfCut}회 (1/2 전)</span>
              <span>{TOTAL_SESSIONS}회</span>
            </div>
          </div>
        </div>

        <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed pt-2 border-t border-[var(--hairline)]">
          전국 {regions.length}개 학군 교육부 나이스 공시 중앙값과 학원법 시행령 제18조 별표4(1개월 이내 교습) 반환 기준을 즉시 계산합니다.
        </p>
      </div>

      {/* Right: Tactile Paper Receipt Panel */}
      <div className="bg-[var(--surface)] border border-[var(--hairline-strong)] rounded-lg p-5 sm:p-6 flex flex-col justify-between gap-5 tabular-nums">
        <div className="space-y-4">
          {/* Receipt header */}
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-dashed border-[var(--hairline-strong)]">
            <div>
              <p className="text-[12px] font-semibold text-[var(--ink-muted)] tracking-[0.02em]">
                상담실 견적 영수증
              </p>
              <h2 className="text-[20px] font-bold text-[var(--ink)] tracking-[-0.02em]">
                {activePreset.regionLabel} {activePreset.subjectLabel}
              </h2>
            </div>
            <span className="text-[12px] text-[var(--ink-muted)]">
              월 실부담 판독
            </span>
          </div>

          {/* Primary total */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[14px] font-medium text-[var(--ink-secondary)]">
                실제 총월액
              </span>
              <span className="text-[30px] sm:text-[34px] font-bold tracking-[-0.03em] leading-none text-[var(--ink)]">
                {formatWonOrZero(receipt.totalMonthlyKrw)}
              </span>
            </div>
            <div className="space-y-1 text-[14px] text-[var(--ink-secondary)]">
              <div className="flex justify-between gap-2">
                <span>정규 수강료</span>
                <span className="font-medium text-[var(--ink)]">{formatWonOrZero(monthlyTuitionKrw)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>
                  교재·특강·기타경비
                  {extraMonthlyKrw > 0 ? ` (비중 ${receipt.extraSharePct}%)` : ''}
                </span>
                <span className="font-medium text-[var(--ink)]">{formatWonOrZero(extraMonthlyKrw)}</span>
              </div>
              <div className="flex justify-between gap-2 pt-1.5 border-t border-[var(--hairline)]">
                <span>연간 누적액 (12개월)</span>
                <span className="font-bold text-[var(--ink)]">{formatWonOrZero(receipt.annualTotalKrw)}</span>
              </div>
            </div>
          </div>

          {/* Hidden fee warning */}
          {receipt.hiddenFeeWarning && (
            <div
              role="status"
              className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] px-3.5 py-2.5 text-[13px] text-[var(--ink)] leading-snug flex items-start gap-2"
            >
              <span className="status-dot bg-[var(--caution)] mt-1.5" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[var(--caution)]">숨은 부대비용 점검: </strong>
                {receipt.hiddenFeeWarning}
              </span>
            </div>
          )}

          {/* Benchmark comparison */}
          <div className="pt-4 border-t border-dashed border-[var(--hairline-strong)] space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[14px]">
              <span className="text-[var(--ink-secondary)]">
                동네 나이스 공시 중앙값
                {activePreset.benchmarkMedianKrw !== null
                  ? ` (${formatKrwMan(activePreset.benchmarkMedianKrw)})`
                  : ''}
              </span>
              {receipt.diffFromMedianKrw !== null && receipt.diffFromMedianPct !== null ? (
                <span className={`font-bold ${verdictColor}`}>
                  {formatSignedMan(receipt.diffFromMedianKrw)} (
                  {receipt.diffFromMedianPct > 0 ? `+${receipt.diffFromMedianPct}` : receipt.diffFromMedianPct}%)
                </span>
              ) : (
                <span className="font-medium text-[var(--ink-muted)]">기준선 미기재</span>
              )}
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
              <span className={`font-semibold ${verdictColor}`}>{receipt.verdictLabel}</span>
              {activePreset.benchmarkMinKrw !== null && activePreset.benchmarkMaxKrw !== null && (
                <span className="text-[var(--ink-muted)]">
                  공시 범위 {formatKrwMan(activePreset.benchmarkMinKrw)}~{formatKrwMan(activePreset.benchmarkMaxKrw)}
                </span>
              )}
            </div>
          </div>

          {/* Statutory refund breakdown */}
          <div className="pt-4 border-t border-dashed border-[var(--hairline-strong)] space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                법정 환불액 (정규 교습비 기준)
              </span>
              <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                {tierBadgeLabel(receipt.refund.tier)}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-[24px] font-bold tracking-[-0.02em] text-[var(--accent)]">
                {formatWonOrZero(receipt.refund.statutoryRefundKrw)}
              </span>
              <span className="text-[12px] text-[var(--ink-muted)]">
                {attendedSessions}/{TOTAL_SESSIONS}회차 수강 시
              </span>
            </div>

            {receipt.refund.tier === 'before_start' && (
              <p className="text-[12px] font-semibold text-[var(--accent)]">
                시작 전: 전액 반환 (1개월 이내 교습 기준)
              </p>
            )}

            {/* 3-tier horizontal refund bar */}
            <div
              className="grid grid-cols-3 gap-1"
              role="img"
              aria-label={`환불 구간: 시작 전 전액 반환, ${oneThirdCut}회차 이하 2/3 반환, ${oneHalfCut}회차 이하 1/2 반환, ${oneHalfCut + 1}회차 이상 반환 불가`}
            >
              <div className="space-y-1">
                <div
                  className={`h-2.5 rounded-sm transition-colors ${
                    refundBarActive1 ? 'bg-[var(--accent)]' : 'bg-[var(--surface-subtle)]'
                  }`}
                />
                <p
                  className={`text-[11px] leading-tight ${
                    refundBarActive1 ? 'font-semibold text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {oneThirdCut}회 이하 (2/3)
                </p>
              </div>
              <div className="space-y-1">
                <div
                  className={`h-2.5 rounded-sm transition-colors ${
                    refundBarActive2 ? 'bg-[var(--caution)]' : 'bg-[var(--surface-subtle)]'
                  }`}
                />
                <p
                  className={`text-[11px] leading-tight ${
                    refundBarActive2 ? 'font-semibold text-[var(--caution)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {oneThirdCut + 1}~{oneHalfCut}회 (1/2)
                </p>
              </div>
              <div className="space-y-1">
                <div
                  className={`h-2.5 rounded-sm transition-colors ${
                    refundBarActive3 ? 'bg-[var(--warn)]' : 'bg-[var(--surface-subtle)]'
                  }`}
                />
                <p
                  className={`text-[11px] leading-tight ${
                    refundBarActive3 ? 'font-semibold text-[var(--warn)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {oneHalfCut + 1}회 이상 (0원)
                </p>
              </div>
            </div>

            <p className="text-[12px] text-[var(--ink-secondary)] leading-snug">
              {oneThirdCut}회차(1/3 전) 취소 시 {formatWonOrZero(twoThirdsKrw)} /{' '}
              {oneHalfCut + 1}회차(1/2 이상)부터 0원 (1/2 전 취소 시 {formatWonOrZero(halfKrw)})
            </p>
            <p className="text-[12px] text-[var(--ink-muted)] leading-snug">
              {receipt.refund.nextDropWarning}
            </p>
          </div>
        </div>

        {/* Receipt CTAs & Footer */}
        <div className="pt-4 border-t border-dashed border-[var(--hairline-strong)] space-y-3">
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/q/${activePreset.slug}?budget=${receipt.totalMonthlyKrw}`}
              className="touch-target flex-1 min-w-[180px] inline-flex items-center justify-center px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] text-[14px] font-semibold transition-colors whitespace-nowrap"
            >
              이 예산으로 동네 대조표 열기
            </Link>
            <button
              type="button"
              onClick={handleCopyReceipt}
              className="touch-target inline-flex items-center justify-center gap-1.5 px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <ClipboardCheck className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copied ? '복사됨' : '영수증 복사'}</span>
            </button>
            {activePreset.topAcademy && (
              <button
                type="button"
                onClick={handleSaveTopAcademy}
                className="touch-target inline-flex items-center justify-center gap-1.5 px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--bg)] hover:border-[var(--accent)] text-[var(--ink)] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {topAcademySaved ? (
                  <BookmarkCheck className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                ) : (
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                )}
                <span>대표 학원 투어에 저장</span>
              </button>
            )}
          </div>

          {saveFeedback && (
            <p
              role="status"
              className={`text-[12px] leading-snug ${
                saveFeedback.kind === 'saved' ? 'text-[var(--accent)] font-medium' : 'text-[var(--caution)] font-medium'
              }`}
            >
              {saveFeedback.text}{' '}
              <Link href="/tour" className="underline underline-offset-2">
                상담 투어 열기
              </Link>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
            <span>측정 주 {weekStart} · 출처: GenRank.com · 교육부 나이스(NEIS)</span>
            <a
              href={activePreset.questionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>질문 원문</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
