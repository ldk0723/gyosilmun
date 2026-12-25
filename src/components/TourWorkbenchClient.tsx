'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CalendarPlus,
  ClipboardCheck,
  ExternalLink,
  Play,
  Printer,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-react';
import { formatKrwMan } from '@/lib/accessibility';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { evaluateConsultationQuote } from '@/lib/quote-receipt';
import type { ExcerptClaimGap } from '@/lib/contradiction-analyzer';
import {
  MAX_TOUR_ITEMS,
  buildConsultationIcs,
  computeTourWeeklyDiffs,
  decodeTourSharePayload,
  encodeTourSharePayload,
  type TourItem,
  type TourStatus,
} from '@/lib/tour-store';
import type {
  AcademyEntry,
  ConsultationChecklistItem,
  RegionBenchmark,
} from '@/lib/types';
import { useTourStore } from './useTourStore';
import { StateNotice } from './StateNotice';

export interface TourAcademyLookup {
  academy: AcademyEntry;
  benchmark: RegionBenchmark;
  checklistItems: ConsultationChecklistItem[];
  contradictions: ExcerptClaimGap[];
}

interface TourWorkbenchClientProps {
  weekStart: string;
  sampleItems: TourItem[];
  initialShare: string | null;
  initialLookups: Record<string, TourAcademyLookup>;
}

const MAX_SHARE_LENGTH = 4000;

const STATUS_OPTIONS: Array<{ value: TourStatus; label: string }> = [
  { value: 'planned', label: '방문 예정' },
  { value: 'visited', label: '상담 완료' },
  { value: 'shortlist', label: '최종 후보' },
  { value: 'dropped', label: '보류·제외' },
];

function statusLabel(status: TourStatus): string {
  return STATUS_OPTIONS.find((opt) => opt.value === status)?.label ?? '방문 예정';
}

function neisDotClass(academy: AcademyEntry): { dot: string; label: string } {
  switch (academy.neis.status) {
    case 'exact':
      return {
        dot: 'bg-[var(--accent)]',
        label: academy.neis.yearsOpen !== null ? `등록 · ${academy.neis.yearsOpen}년차` : '등록 확인',
      };
    case 'multi_branch':
      return {
        dot: 'bg-[var(--caution)]',
        label: `다수 분관 ${academy.neis.branchCount}곳${academy.neis.branchCountTruncated ? ' 이상' : ''}`,
      };
    case 'other_district':
      return {
        dot: 'bg-[var(--caution)]',
        label: `타 지역 등록 (${academy.neis.admstZoneNm ?? '인근'})`,
      };
    case 'closed_or_paused':
      return {
        dot: 'bg-[var(--warn)]',
        label: `운영 주의 (${academy.neis.regStatus ?? '휴·폐원'})`,
      };
    default:
      return { dot: 'bg-[var(--ink-muted)]', label: '교육청 등록명 미일치' };
  }
}

function formatWonOrZero(value: number): string {
  const rounded = Math.round(value);
  return rounded === 0 ? '0원' : formatKrwMan(rounded);
}

function formatDisclosedTuition(academy: AcademyEntry | undefined, fallbackMin: number | null): string {
  if (academy) {
    if (!academy.neis.tuition.disclosed || academy.neis.tuition.minKrw === null) {
      return '공시 미기재';
    }
    const minText = formatKrwMan(academy.neis.tuition.minKrw);
    const maxText =
      academy.neis.tuition.maxKrw !== null && academy.neis.tuition.maxKrw !== academy.neis.tuition.minKrw
        ? `~${formatKrwMan(academy.neis.tuition.maxKrw)}`
        : '';
    return `${minText}${maxText}`;
  }
  return fallbackMin !== null ? formatKrwMan(fallbackMin) : '공시 미기재';
}

function formatSignedMan(amountKrw: number): string {
  const rounded = Math.round(amountKrw);
  if (rounded === 0) return '0원';
  return `${rounded > 0 ? '+' : '-'}${formatKrwMan(Math.abs(rounded))}`;
}

function safeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned || 'academy';
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', 'true');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch {
      return false;
    }
  }
}

export function TourWorkbenchClient({
  weekStart,
  sampleItems,
  initialShare,
  initialLookups,
}: TourWorkbenchClientProps) {
  const router = useRouter();
  const { ready, state, storageWarning, patchItem, removeItem, replaceAll, clearAll } =
    useTourStore();

  const [lookups, setLookups] = useState<Record<string, TourAcademyLookup>>(initialLookups);
  const resolvedSlugsRef = useRef<Set<string>>(new Set(Object.keys(initialLookups)));
  const inFlightSlugsRef = useRef<Set<string>>(new Set());
  const [failedSlugs, setFailedSlugs] = useState<string[]>([]);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupRetryTick, setLookupRetryTick] = useState(0);
  const [lookupLoading, setLookupLoading] = useState(false);

  const [shareFeedback, setShareFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(
    null,
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [icsNotice, setIcsNotice] = useState<string | null>(null);
  const [refreshStatus, setRefreshStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [refreshMessage, setRefreshMessage] = useState<string | null>(null);
  const [dismissedShare, setDismissedShare] = useState(false);

  const sharedEntries = useMemo(
    () => (initialShare ? decodeTourSharePayload(initialShare) : []),
    [initialShare],
  );
  const invalidShare = Boolean(initialShare && sharedEntries.length === 0 && !dismissedShare);
  const showingSharePreview = Boolean(initialShare && sharedEntries.length > 0 && !dismissedShare);

  const handleRetryLookup = () => {
    setFailedSlugs([]);
    setLookupError(null);
    setLookupRetryTick((tick) => tick + 1);
  };

  // Fetch missing academy metadata for locally saved or shared slugs in batches of up to 5.
  // Aborted requests (including React StrictMode double-invoke) clear in-flight tracking so they retry cleanly.
  useEffect(() => {
    const allSlugs = Array.from(
      new Set([
        ...state.items.map((item) => item.academySlug),
        ...sharedEntries.map((entry) => entry.academySlug),
      ]),
    );
    const failedSet = new Set(failedSlugs);
    const missing = allSlugs.filter(
      (slug) =>
        !resolvedSlugsRef.current.has(slug) &&
        !inFlightSlugsRef.current.has(slug) &&
        !failedSet.has(slug),
    );
    if (missing.length === 0) return;

    const batches: string[][] = [];
    for (let i = 0; i < missing.length; i += MAX_TOUR_ITEMS) {
      batches.push(missing.slice(i, i + MAX_TOUR_ITEMS));
    }

    const controller = new AbortController();
    let cancelled = false;
    for (const slug of missing) {
      inFlightSlugsRef.current.add(slug);
    }

    const run = async () => {
      setLookupLoading(true);
      const nextFailed: string[] = [];

      for (const batch of batches) {
        if (controller.signal.aborted || cancelled) break;
        const qs = batch.map((s) => encodeURIComponent(s)).join(',');
        try {
          const res = await fetch(`/api/academy-lookup?slugs=${qs}`, {
            signal: controller.signal,
            cache: 'no-store',
          });
          if (!res.ok) {
            nextFailed.push(...batch);
            for (const slug of batch) inFlightSlugsRef.current.delete(slug);
            continue;
          }
          const data = (await res.json()) as {
            weekStart: string;
            items: Record<string, TourAcademyLookup>;
          };
          if (controller.signal.aborted || cancelled) break;
          for (const slug of batch) {
            inFlightSlugsRef.current.delete(slug);
            resolvedSlugsRef.current.add(slug);
          }
          if (data && data.items) {
            setLookups((prev) => ({ ...prev, ...data.items }));
          }
        } catch (err) {
          if (
            controller.signal.aborted ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            break;
          }
          nextFailed.push(...batch);
          for (const slug of batch) inFlightSlugsRef.current.delete(slug);
        }
      }

      if (!controller.signal.aborted && !cancelled) {
        setLookupLoading(false);
        if (nextFailed.length > 0) {
          setFailedSlugs((prev) => Array.from(new Set([...prev, ...nextFailed])));
          setLookupError(
            `일부 학원(${nextFailed.length}곳)의 교육청 정보를 불러오지 못했습니다. 다시 시도해 주세요.`,
          );
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      controller.abort();
      for (const slug of missing) {
        inFlightSlugsRef.current.delete(slug);
      }
    };
  }, [state.items, sharedEntries, failedSlugs, lookupRetryTick]);

  const weeklyDiffs = useMemo(
    () => computeTourWeeklyDiffs(state.items, weekStart, (slug) => lookups[slug]?.academy ?? null),
    [state.items, weekStart, lookups],
  );
  const changedDiffs = weeklyDiffs.filter(
    (d) => d.weekChanged || d.tuitionChanged || d.aiModelsDelta !== 0,
  );

  const handleSyncWeek = () => {
    for (const item of state.items) {
      const academy = lookups[item.academySlug]?.academy;
      if (!academy) continue;
      patchItem(item.academySlug, {
        savedWeekStart: weekStart,
        savedAiModelsThisWeek: academy.aiModelsThisWeek,
        savedDisclosedMinKrw: academy.neis.tuition.minKrw,
      });
    }
  };

  const handleCheckLatestWeek = async () => {
    setRefreshStatus('loading');
    setRefreshMessage(null);
    try {
      const res = await fetch('/api/refresh', { method: 'POST', cache: 'no-store' });
      if (!res.ok) {
        setRefreshStatus('error');
        setRefreshMessage(`최신 측정 주 확인 실패 (HTTP ${res.status})`);
        return;
      }
      const data = (await res.json()) as { message?: string; updated?: boolean };
      setRefreshStatus('done');
      setRefreshMessage(data.message ?? `현재 측정 주(${weekStart})를 사용 중입니다.`);
    } catch {
      setRefreshStatus('error');
      setRefreshMessage('네트워크 응답 지연으로 최신 측정 주를 확인하지 못했습니다.');
    }
  };

  const handleImportShared = () => {
    const nextItems: TourItem[] = sharedEntries.map((entry) => {
      const lookup = lookups[entry.academySlug];
      const academy = lookup?.academy;
      const regionLabel = academy
        ? (getRegionMeta(academy.regionSlug)?.shortName ?? academy.regionSlug)
        : '';
      const subjectLabel = academy
        ? (getSubjectMeta(academy.leafKey)?.label ?? academy.leafKey)
        : '';
      return {
        academySlug: entry.academySlug,
        questionSlug: academy?.questionSlug ?? '',
        name: academy?.name ?? entry.academySlug.split('--').pop() ?? entry.academySlug,
        regionLabel,
        subjectLabel,
        savedWeekStart: weekStart,
        savedAiModelsThisWeek: academy?.aiModelsThisWeek ?? 0,
        savedDisclosedMinKrw: academy?.neis.tuition.minKrw ?? null,
        status: entry.status,
        quotedTuitionKrw: entry.quotedTuitionKrw,
        quotedExtraKrw: entry.quotedExtraKrw,
        visitDate: entry.visitDate,
        visitTime: entry.visitTime,
        checkedQuestions: [],
        memo: entry.memo,
        roadAddress: academy?.neis.roadAddress ?? null,
        tel: academy?.neis.tel ?? null,
        genrankEntityUrl: academy?.genrankEntityUrl ?? '',
      };
    });
    replaceAll(nextItems);
    setDismissedShare(true);
    router.replace('/tour');
  };

  const handleCopyShareLink = async () => {
    const encoded = encodeTourSharePayload(state.items);
    if (encoded.length > MAX_SHARE_LENGTH) {
      setShareFeedback({
        kind: 'warn',
        text: `공유 링크 길이가 한도(${MAX_SHARE_LENGTH.toLocaleString('ko-KR')}자)를 초과했습니다(${encoded.length.toLocaleString('ko-KR')}자). 메모를 줄인 뒤 다시 시도해 주세요.`,
      });
      return;
    }
    const shareUrl = `${window.location.origin}/tour?share=${encoded}`;
    const ok = await copyText(shareUrl);
    if (ok) {
      setShareFeedback({
        kind: 'ok',
        text: '가족·배우자 공유 링크를 복사했습니다. 링크를 열면 견적과 방문 메모를 읽기 전용으로 볼 수 있습니다.',
      });
    } else {
      setShareFeedback({
        kind: 'warn',
        text: '클립보드 복사를 지원하지 않는 환경입니다. 주소창 권한을 확인해 주세요.',
      });
    }
  };

  const handleDownloadIcs = (item: TourItem) => {
    const lookup = lookups[item.academySlug];
    const questions = (lookup?.checklistItems ?? []).map((q) => `[${q.tag}] ${q.question}`);
    const pageUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/tour` : 'https://gyosilmun.cloud.run/tour';
    const ics = buildConsultationIcs({
      academyName: item.name,
      visitDate: item.visitDate,
      visitTime: item.visitTime,
      roadAddress: lookup?.academy.neis.roadAddress ?? item.roadAddress,
      questions,
      pageUrl,
    });
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeFileName(item.name)}-상담일정.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setIcsNotice(`${item.name} 상담 일정(.ics) 파일을 내려받았습니다.`);
    window.setTimeout(() => setIcsNotice(null), 3500);
  };

  const handleToggleQuestion = (item: TourItem, index: number) => {
    const exists = item.checkedQuestions.includes(index);
    const next = exists
      ? item.checkedQuestions.filter((i) => i !== index)
      : [...item.checkedQuestions, index].sort((a, b) => a - b);
    patchItem(item.academySlug, { checkedQuestions: next });
  };

  return (
    <div className="space-y-6">
      {storageWarning && (
        <StateNotice
          kind="slow"
          title="브라우저 저장소 제한"
          description={storageWarning}
        />
      )}

      {invalidShare && (
        <StateNotice
          kind="error"
          title="공유 링크를 읽을 수 없습니다"
          description="링크가 손상되었거나 길이 한도(4,000자)를 초과했습니다. 원래 보낸 분께 메모를 줄여 새 링크를 요청해 주세요."
          actionHref="/tour"
          actionLabel="내 투어로 돌아가기"
        />
      )}

      {/* Read-only shared tour preview banner */}
      {showingSharePreview && (
        <section
          aria-label="공유받은 상담 투어 미리 보기"
          className="bg-[var(--accent-tint)]/55 border border-[var(--hairline-strong)] rounded-lg p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--accent)]">
                <span className="status-dot bg-[var(--accent)]" aria-hidden="true" />
                <span>공유받은 상담 투어 미리 보기 ({sharedEntries.length}곳 · 읽기 전용)</span>
              </p>
              <p className="text-[14px] text-[var(--ink-secondary)]">
                이 기기의 기존 투어 목록을 덮어쓰지 않고 먼저 내용을 확인할 수 있습니다.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleImportShared}
                className="touch-target px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] text-[14px] font-semibold transition-colors cursor-pointer"
              >
                내 기기에 저장해 이어서 편집하기
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedShare(true);
                  router.replace('/tour');
                }}
                className="touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] text-[14px] font-medium cursor-pointer hover:bg-[var(--surface-subtle)]"
              >
                닫기
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sharedEntries.map((entry) => {
              const lookup = lookups[entry.academySlug];
              const name = lookup?.academy.name ?? entry.academySlug.split('--').pop() ?? entry.academySlug;
              const totalQuote =
                entry.quotedTuitionKrw !== null || entry.quotedExtraKrw !== null
                  ? (entry.quotedTuitionKrw ?? 0) + (entry.quotedExtraKrw ?? 0)
                  : null;
              return (
                <div
                  key={entry.academySlug}
                  className="bg-[var(--surface)] border border-[var(--hairline)] rounded-md p-3.5 space-y-1.5 text-[14px]"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <strong className="font-bold text-[var(--ink)]">{name}</strong>
                    <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                      {statusLabel(entry.status)}
                    </span>
                  </div>
                  <p className="text-[13px] text-[var(--ink-secondary)] tabular-nums">
                    견적: {totalQuote !== null ? `월 ${formatWonOrZero(totalQuote)}` : '미입력'}
                    {entry.visitDate ? ` · 방문 ${entry.visitDate} ${entry.visitTime || ''}`.trimEnd() : ''}
                  </p>
                  {entry.memo && (
                    <p className="text-[13px] text-[var(--ink-muted)] leading-snug">
                      메모: {entry.memo}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Weekly diff banner + refresh control */}
      <section className="no-print bg-[var(--surface)] border border-[var(--hairline)] rounded-lg px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 text-[13px]">
          <div className="flex flex-wrap items-center gap-2 text-[var(--ink-secondary)] tabular-nums">
            <span
              className={`status-dot ${changedDiffs.length > 0 ? 'bg-[var(--caution)]' : 'bg-[var(--accent)]'}`}
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--ink)]">
              기준 측정 주 {weekStart}
            </span>
            {changedDiffs.length > 0 ? (
              <span className="text-[var(--caution)] font-medium">
                · 저장 시점과 변동 {changedDiffs.length}곳 확인됨
              </span>
            ) : (
              <span>· {ready && state.items.length > 0 ? '저장 시점과 동일' : '매주 일요일 자동 갱신'}</span>
            )}
          </div>
          {refreshMessage && (
            <p
              role={refreshStatus === 'error' ? 'alert' : 'status'}
              className={`text-[12px] ${
                refreshStatus === 'error' ? 'text-[var(--warn)]' : 'text-[var(--accent)]'
              }`}
            >
              {refreshMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {changedDiffs.length > 0 && (
            <button
              type="button"
              onClick={handleSyncWeek}
              className="touch-target px-3 rounded-md bg-[var(--caution-tint)] border border-[var(--caution)]/40 text-[var(--caution)] text-[13px] font-semibold cursor-pointer hover:bg-[var(--caution)] hover:text-[#faf9f6] transition-colors"
            >
              최신 주차로 동기화
            </button>
          )}
          <button
            type="button"
            onClick={handleCheckLatestWeek}
            disabled={refreshStatus === 'loading'}
            className="touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshStatus === 'loading' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{refreshStatus === 'loading' ? '확인 중...' : '최신 측정 주 확인'}</span>
          </button>
        </div>
      </section>

      {changedDiffs.length > 0 && (
        <ul className="bg-[var(--caution-tint)] border border-[var(--hairline-strong)] rounded-lg px-4 py-3 space-y-1 text-[13px] text-[var(--ink)]">
          {changedDiffs.map((diff) => (
            <li key={diff.academySlug} className="flex flex-wrap items-baseline gap-2">
              <strong className="font-semibold">{diff.name}</strong>
              <span className="text-[var(--ink-secondary)]">{diff.summary}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Main workspace content */}
      {!ready ? (
        <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-6 text-[14px] text-[var(--ink-muted)]">
          저장된 상담 투어 목록을 불러오는 중입니다...
        </div>
      ) : state.items.length === 0 ? (
        <div className="space-y-4">
          <StateNotice
            kind="empty"
            title="담아 둔 상담 후보가 없습니다"
            description="첫 화면 견적 영수증이나 학군 대조표에서 '상담 투어 담기'를 누르거나, 예시 투어로 비교표·일정·질문지를 바로 체험해 보세요."
            actionHref="/"
            actionLabel="첫 화면으로 이동"
          />
          {sampleItems.length > 0 && (
            <button
              type="button"
              onClick={() => replaceAll(sampleItems)}
              className="touch-target px-4 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>강남 수학 2곳 예시 투어 불러오기</span>
            </button>
          )}
        </div>
      ) : (
        <div className="print-only-checklist space-y-6">
          {/* Action toolbar */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <p className="text-[14px] font-semibold text-[var(--ink)] tabular-nums">
              저장된 후보 {state.items.length} / {MAX_TOUR_ITEMS}곳
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="touch-target px-3.5 rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#faf9f6] text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>가족·배우자 공유 링크 복사</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>상담 노트 인쇄</span>
              </button>
              {confirmClear ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearAll();
                      setConfirmClear(false);
                      setShareFeedback(null);
                    }}
                    className="touch-target px-3 rounded-md bg-[var(--warn)] text-[#faf9f6] text-[13px] font-semibold cursor-pointer"
                  >
                    전체 삭제 확인
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="touch-target px-3 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] text-[13px] cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="touch-target px-3 text-[13px] font-medium text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--warn)] cursor-pointer"
                >
                  목록 비우기
                </button>
              )}
            </div>
          </div>

          {shareFeedback && (
            <p
              role="status"
              className={`no-print rounded-md border px-3.5 py-2.5 text-[13px] flex items-center gap-2 ${
                shareFeedback.kind === 'ok'
                  ? 'border-[var(--accent)]/40 bg-[var(--accent-tint)] text-[var(--accent)] font-medium'
                  : 'border-[var(--caution)]/40 bg-[var(--caution-tint)] text-[var(--caution)] font-medium'
              }`}
            >
              {shareFeedback.kind === 'ok' && <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{shareFeedback.text}</span>
            </p>
          )}

          {icsNotice && (
            <p
              role="status"
              className="no-print rounded-md border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3.5 py-2 text-[13px] text-[var(--accent)] font-medium"
            >
              {icsNotice}
            </p>
          )}

          {lookupError && (
            <div
              role="alert"
              className="no-print rounded-md border border-[var(--warn)]/40 bg-[var(--warn-tint)] px-4 py-3 text-[13px] text-[var(--warn)] flex flex-wrap items-center justify-between gap-2"
            >
              <span>{lookupError}</span>
              <button
                type="button"
                onClick={handleRetryLookup}
                disabled={lookupLoading}
                className="touch-target px-3 rounded-md border border-[var(--warn)]/50 bg-[var(--surface)] text-[var(--warn)] font-semibold text-[13px] hover:bg-[var(--warn)] hover:text-[#faf9f6] transition-colors cursor-pointer disabled:opacity-60"
              >
                다시 불러오기
              </button>
            </div>
          )}

          {/* Side-by-side comparison table when 2+ items */}
          {state.items.length >= 2 && (
            <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/50 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold text-[18px] text-[var(--ink)] tracking-[-0.02em]">
                  후보 학원 나란히 최종 비교표
                </h2>
                <span className="text-[12px] text-[var(--ink-muted)]">
                  좌우로 밀어 모든 항목을 비교할 수 있습니다
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left border-collapse text-[14px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] text-[var(--ink-muted)] text-[12px]">
                      <th className="py-3 px-4 font-semibold">학원명</th>
                      <th className="py-3 px-3 font-semibold text-right">실제 총월액</th>
                      <th className="py-3 px-3 font-semibold text-right">연간 비용</th>
                      <th className="py-3 px-3 font-semibold text-right">공시 교습비</th>
                      <th className="py-3 px-3 font-semibold">업력·규모</th>
                      <th className="py-3 px-3 font-semibold text-right">AI 추천 수</th>
                      <th className="py-3 px-3 font-semibold">상담 상태</th>
                      <th className="py-3 px-4 font-semibold">메모</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--hairline)]">
                    {state.items.map((item) => {
                      const lookup = lookups[item.academySlug];
                      const academy = lookup?.academy;
                      const hasQuote =
                        item.quotedTuitionKrw !== null || item.quotedExtraKrw !== null;
                      const totalMonthly = hasQuote
                        ? (item.quotedTuitionKrw ?? 0) + (item.quotedExtraKrw ?? 0)
                        : null;
                      return (
                        <tr key={item.academySlug}>
                          <td className="py-3 px-4 font-semibold text-[var(--ink)]">
                            <Link
                              href={`/a/${encodeURIComponent(item.academySlug)}`}
                              className="hover:text-[var(--accent)] hover:underline underline-offset-4"
                            >
                              {item.name}
                            </Link>
                          </td>
                          <td className="py-3 px-3 text-right font-semibold text-[var(--ink)]">
                            {totalMonthly !== null ? formatWonOrZero(totalMonthly) : '미입력'}
                          </td>
                          <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                            {totalMonthly !== null ? formatWonOrZero(totalMonthly * 12) : '미입력'}
                          </td>
                          <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                            {formatDisclosedTuition(academy, item.savedDisclosedMinKrw)}
                          </td>
                          <td className="py-3 px-3 text-[var(--ink-secondary)] whitespace-nowrap">
                            {academy
                              ? `${academy.neis.yearsOpen !== null ? `${academy.neis.yearsOpen}년차` : '미기재'} · ${academy.neis.scaleLabel}`
                              : '조회 중'}
                          </td>
                          <td className="py-3 px-3 text-right text-[var(--accent)] font-semibold">
                            {academy ? `${academy.aiModelsThisWeek}곳` : `${item.savedAiModelsThisWeek}곳`}
                          </td>
                          <td className="py-3 px-3 text-[var(--ink)] whitespace-nowrap">
                            {statusLabel(item.status)}
                          </td>
                          <td className="py-3 px-4 text-[var(--ink-secondary)] max-w-[180px] truncate" title={item.memo}>
                            {item.memo || '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Per-academy consultation cards */}
          <div className="space-y-5">
            {state.items.map((item) => {
              const lookup = lookups[item.academySlug];
              const academy = lookup?.academy;
              const isFailed = failedSlugs.includes(item.academySlug);
              const statusInfo = academy
                ? neisDotClass(academy)
                : isFailed
                  ? { dot: 'bg-[var(--warn)]', label: '교육청 정보 조회 실패' }
                  : resolvedSlugsRef.current.has(item.academySlug) && !lookupLoading
                    ? { dot: 'bg-[var(--ink-muted)]', label: '현재 스냅샷에서 미확인' }
                    : { dot: 'bg-[var(--ink-muted)]', label: '교육청 정보 확인 중' };

              const quote =
                item.quotedTuitionKrw !== null || item.quotedExtraKrw !== null
                  ? evaluateConsultationQuote({
                      academyOrDistrictLabel: item.name,
                      monthlyTuitionKrw: item.quotedTuitionKrw ?? 0,
                      extraMonthlyKrw: item.quotedExtraKrw ?? 0,
                      totalSessions: 12,
                      attendedSessions: 3,
                      benchmarkMedianKrw: lookup?.benchmark.medianKrw ?? null,
                      benchmarkMinKrw: lookup?.benchmark.minKrw ?? null,
                      benchmarkMaxKrw: lookup?.benchmark.maxKrw ?? null,
                      disclosedMinKrw: academy?.neis.tuition.minKrw ?? null,
                      disclosedMaxKrw: academy?.neis.tuition.maxKrw ?? null,
                    })
                  : null;

              const baseTuitionForRefund = item.quotedTuitionKrw ?? 0;
              const twoThirdsRefund = Math.round((baseTuitionForRefund * 2) / 3);
              const tuitionManValue =
                item.quotedTuitionKrw === null ? '' : String(Math.round(item.quotedTuitionKrw / 10000));
              const extraManValue =
                item.quotedExtraKrw === null ? '' : String(Math.round(item.quotedExtraKrw / 10000));

              return (
                <article
                  key={item.academySlug}
                  className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg overflow-hidden"
                >
                  {/* Card header */}
                  <div className="px-5 py-4 border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/40 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[var(--ink-secondary)]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <span className={`status-dot ${statusInfo.dot}`} aria-hidden="true" />
                          <span>{statusInfo.label}</span>
                        </span>
                        {(item.regionLabel || item.subjectLabel) && (
                          <span className="text-[var(--ink-muted)]">
                            {item.regionLabel} {item.subjectLabel}
                          </span>
                        )}
                      </div>
                      <h3 className="text-[20px] font-bold text-[var(--ink)] tracking-[-0.02em]">
                        <Link
                          href={`/a/${encodeURIComponent(item.academySlug)}`}
                          className="hover:text-[var(--accent)] hover:underline underline-offset-4"
                        >
                          {item.name}
                        </Link>
                      </h3>
                      <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                        공시 교습비:{' '}
                        <strong className="font-semibold text-[var(--ink)]">
                          {formatDisclosedTuition(academy, item.savedDisclosedMinKrw)}
                        </strong>
                        {academy?.neis.roadAddress ? ` · ${academy.neis.roadAddress}` : ''}
                      </p>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      <label className="sr-only" htmlFor={`status-${item.academySlug}`}>
                        {item.name} 상담 상태
                      </label>
                      <select
                        id={`status-${item.academySlug}`}
                        value={item.status}
                        onChange={(e) =>
                          patchItem(item.academySlug, { status: e.target.value as TourStatus })
                        }
                        className="touch-target rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] px-3 text-[14px] font-medium text-[var(--ink)]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      {(item.genrankEntityUrl || academy?.genrankEntityUrl) && (
                        <a
                          href={academy?.genrankEntityUrl || item.genrankEntityUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="touch-target px-3 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--accent)] text-[13px] font-medium inline-flex items-center gap-1 hover:border-[var(--accent)]"
                        >
                          <span>GenRank</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => removeItem(item.academySlug)}
                        aria-label={`${item.name} 투어에서 삭제`}
                        className="touch-target px-2.5 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--warn)] hover:border-[var(--warn)]/50 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="p-5 space-y-5">
                    {/* AI-NEIS contradiction callout */}
                    {lookup && lookup.contradictions.length > 0 && (
                      <div className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] p-3.5 space-y-2 text-[13px]">
                        <p className="inline-flex items-center gap-2 font-semibold text-[var(--caution)]">
                          <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                          <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
                        </p>
                        {lookup.contradictions.map((gap, idx) => (
                          <div key={idx} className="space-y-1 text-[var(--ink)]">
                            <p>
                              AI 표현 <strong>&ldquo;{gap.claimKeyword}&rdquo;</strong> vs{' '}
                              <strong>{gap.neisFactLabel}</strong>
                            </p>
                            <p className="text-[12px] text-[var(--ink-secondary)] bg-[var(--surface)]/80 border border-[var(--hairline)] rounded px-2.5 py-1.5 leading-snug">
                              <span className="font-semibold text-[var(--ink-muted)] mr-1.5">
                                {gap.modelName}:
                              </span>
                              &ldquo;{gap.excerptSentence}&rdquo;
                            </p>
                            <p className="text-[var(--ink-secondary)]">{gap.advice}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quote input & live receipt summary */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <p className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                          실제 받은 상담 견적 입력 (만원)
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          <label className="block space-y-1">
                            <span className="text-[12px] text-[var(--ink-muted)]">월 정규 수강료</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={10000}
                                step={1}
                                placeholder="예: 45"
                                value={tuitionManValue}
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  if (!raw) {
                                    patchItem(item.academySlug, { quotedTuitionKrw: null });
                                    return;
                                  }
                                  const parsed = Number.parseInt(raw, 10);
                                  if (Number.isFinite(parsed) && parsed >= 0) {
                                    patchItem(item.academySlug, {
                                      quotedTuitionKrw: Math.min(10000, parsed) * 10000,
                                    });
                                  }
                                }}
                                className="touch-target w-full rounded-md border border-[var(--hairline-strong)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px] text-right tabular-nums"
                              />
                              <span className="text-[12px] text-[var(--ink-muted)] shrink-0">만</span>
                            </div>
                          </label>
                          <label className="block space-y-1">
                            <span className="text-[12px] text-[var(--ink-muted)]">월 기타경비</span>
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={10000}
                                step={1}
                                placeholder="예: 5"
                                value={extraManValue}
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  if (!raw) {
                                    patchItem(item.academySlug, { quotedExtraKrw: null });
                                    return;
                                  }
                                  const parsed = Number.parseInt(raw, 10);
                                  if (Number.isFinite(parsed) && parsed >= 0) {
                                    patchItem(item.academySlug, {
                                      quotedExtraKrw: Math.min(10000, parsed) * 10000,
                                    });
                                  }
                                }}
                                className="touch-target w-full rounded-md border border-[var(--hairline-strong)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[15px] text-right tabular-nums"
                              />
                              <span className="text-[12px] text-[var(--ink-muted)] shrink-0">만</span>
                            </div>
                          </label>
                        </div>

                        {/* Visit date/time + ICS download */}
                        <div className="pt-2 border-t border-[var(--hairline)] space-y-2">
                          <p className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                            상담 방문 일정 · 캘린더 알람
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="date"
                              aria-label={`${item.name} 방문 날짜`}
                              value={item.visitDate}
                              onChange={(e) =>
                                patchItem(item.academySlug, { visitDate: e.target.value })
                              }
                              className="touch-target flex-1 min-w-[140px] rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] tabular-nums"
                            />
                            <input
                              type="time"
                              aria-label={`${item.name} 방문 시간`}
                              value={item.visitTime}
                              onChange={(e) =>
                                patchItem(item.academySlug, { visitTime: e.target.value })
                              }
                              className="touch-target w-[124px] rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() => handleDownloadIcs(item)}
                              className="no-print touch-target px-3 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--accent)] text-[var(--accent)] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                              <span>.ics 캘린더</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Live quote receipt summary */}
                      <div className="rounded-md border border-dashed border-[var(--hairline-strong)] bg-[var(--bg)] p-4 space-y-2 text-[13px] tabular-nums">
                        {quote ? (
                          <>
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[var(--ink-secondary)]">실제 총월액 / 연간</span>
                              <span className="font-bold text-[15px] text-[var(--ink)]">
                                {formatWonOrZero(quote.totalMonthlyKrw)} · 연{' '}
                                {formatWonOrZero(quote.annualTotalKrw)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span className="text-[var(--ink-secondary)]">동네 중앙값 대비</span>
                              {quote.diffFromMedianKrw !== null && quote.diffFromMedianPct !== null ? (
                                <span
                                  className={`font-semibold ${
                                    quote.verdict === 'above_median'
                                      ? 'text-[var(--warn)]'
                                      : quote.verdict === 'below_median'
                                        ? 'text-[var(--accent)]'
                                        : 'text-[var(--ink)]'
                                  }`}
                                >
                                  {formatSignedMan(quote.diffFromMedianKrw)} (
                                  {quote.diffFromMedianPct > 0
                                    ? `+${quote.diffFromMedianPct}`
                                    : quote.diffFromMedianPct}
                                  %)
                                </span>
                              ) : (
                                <span className="text-[var(--ink-muted)]">기준선 미기재</span>
                              )}
                            </div>
                            <p className="text-[12px] text-[var(--ink-secondary)] pt-1 border-t border-dashed border-[var(--hairline-strong)]">
                              법정 환불(월 12회·정규 기준): {quote.refund.oneThirdCutoffSession}회차(1/3 전){' '}
                              {formatWonOrZero(twoThirdsRefund)} ·{' '}
                              {quote.refund.oneHalfCutoffSession + 1}회차(1/2 이상) 0원
                            </p>
                            {quote.hiddenFeeWarning && (
                              <p className="text-[12px] text-[var(--caution)] leading-snug">
                                {quote.hiddenFeeWarning}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-[var(--ink-muted)] leading-relaxed">
                            상담에서 안내받은 월 수강료와 기타경비를 입력하면 동네 공시 중앙값과의 차액,
                            연간 비용, 학원법 법정 환불 컷오프를 바로 계산합니다.
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Interactive checklist questions */}
                    {lookup && lookup.checklistItems.length > 0 && (
                      <div className="pt-4 border-t border-[var(--hairline)] space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-[14px] font-bold text-[var(--ink)]">
                            상담 질문 체크리스트
                          </h4>
                          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                            {item.checkedQuestions.length} / {lookup.checklistItems.length} 완료
                          </span>
                        </div>
                        <ul className="space-y-2">
                          {lookup.checklistItems.map((qItem, idx) => {
                            const checked = item.checkedQuestions.includes(idx);
                            return (
                              <li key={idx}>
                                <label className="flex items-start gap-2.5 text-[14px] cursor-pointer leading-snug">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => handleToggleQuestion(item, idx)}
                                    className="w-4.5 h-4.5 mt-0.5 shrink-0 accent-[var(--accent)]"
                                  />
                                  <span
                                    className={
                                      checked ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                                    }
                                  >
                                    <strong
                                      className={`mr-1.5 text-[12px] font-semibold ${
                                        qItem.tag === '출처' ? 'text-[var(--caution)]' : 'text-[var(--accent)]'
                                      }`}
                                    >
                                      [{qItem.tag}]
                                    </strong>
                                    {qItem.question}
                                  </span>
                                </label>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Memo */}
                    <div className="pt-4 border-t border-[var(--hairline)] space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <label
                          htmlFor={`memo-${item.academySlug}`}
                          className="text-[13px] font-semibold text-[var(--ink-secondary)]"
                        >
                          상담 메모 (이 기기에 자동 저장)
                        </label>
                        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                          {item.memo.length} / 300자
                        </span>
                      </div>
                      <textarea
                        id={`memo-${item.academySlug}`}
                        value={item.memo}
                        maxLength={300}
                        rows={2}
                        placeholder="예: 담임 강사 직강 여부, 셔틀 노선, 교재비 포함 범위 메모"
                        onChange={(e) => patchItem(item.academySlug, { memo: e.target.value })}
                        className="w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 py-2 text-[14px] leading-relaxed"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
