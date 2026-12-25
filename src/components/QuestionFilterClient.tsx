'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ClipboardList, Search, X } from 'lucide-react';
import { buildConsultationChecklist, evaluateAcademyFit, formatKrwMan } from '@/lib/accessibility';
import { summarizeEvaluation, type ActiveFilterKey } from '@/lib/filter-summary';
import { MAX_TOUR_ITEMS, type TourItem } from '@/lib/tour-store';
import type {
  AcademyEntry,
  FilterCriteria,
  FitStatus,
  Landmark,
  QuestionRecord,
} from '@/lib/types';
import { TuitionBenchmarkBar } from './TuitionBenchmarkBar';
import { CitationBar } from './CitationBar';
import { AcademyLedgerCard } from './AcademyLedgerCard';
import { ChecklistDrawer, ChecklistInspector } from './ChecklistDrawer';
import { StateNotice } from './StateNotice';
import { useTourStore } from './useTourStore';

interface QuestionFilterClientProps {
  question: QuestionRecord;
  regionLabel: string;
  subjectLabel: string;
  landmarks: Landmark[];
  initialBudgetKrw: number | null;
  forcedState?: string;
}

const FIT_ORDER: Record<FitStatus, number> = {
  pass: 0,
  needs_check: 1,
  over_budget: 2,
  over_distance: 3,
  closed_or_unmatched: 4,
  filtered_out: 5,
};

export function QuestionFilterClient({
  question,
  regionLabel,
  subjectLabel,
  landmarks,
  initialBudgetKrw,
  forcedState,
}: QuestionFilterClientProps) {
  const [selectedOriginName, setSelectedOriginName] = useState<string>(landmarks[0]?.name ?? '');
  const [customOrigin, setCustomOrigin] = useState<{ name: string; lat: number; lng: number } | null>(null);
  const [addrQuery, setAddrQuery] = useState('');
  const [addrStatus, setAddrStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [addrMessage, setAddrMessage] = useState('');

  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [budgetKrw, setBudgetKrw] = useState<number | null>(initialBudgetKrw);
  const [excludeUndisclosed, setExcludeUndisclosed] = useState(false);
  const [scale, setScale] = useState<FilterCriteria['scale']>('all');
  const [minYearsOpen, setMinYearsOpen] = useState(0);

  const {
    ready: tourReady,
    state: tourState,
    addOrUpdate: addOrUpdateTour,
    removeItem: removeTourItem,
  } = useTourStore();
  const [tourLimitNotice, setTourLimitNotice] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const selectedSlugs = useMemo(() => {
    if (!tourReady) return [];
    const currentSet = new Set(question.academies.map((a) => a.slug));
    return tourState.items
      .map((entry) => entry.academySlug)
      .filter((slug) => currentSet.has(slug));
  }, [tourReady, tourState.items, question.academies]);

  const activeOrigin = useMemo(() => {
    if (customOrigin) return customOrigin;
    const lm = landmarks.find((l) => l.name === selectedOriginName);
    return lm ? { name: lm.name, lat: lm.lat, lng: lm.lng } : null;
  }, [customOrigin, landmarks, selectedOriginName]);

  const criteria: FilterCriteria = useMemo(
    () => ({ origin: activeOrigin, maxKm, budgetKrw, excludeUndisclosed, scale, minYearsOpen }),
    [activeOrigin, maxKm, budgetKrw, excludeUndisclosed, scale, minYearsOpen],
  );

  const evaluated = useMemo(() => {
    return question.academies
      .map((academy) => ({
        academy,
        verdict: evaluateAcademyFit(academy, criteria),
      }))
      .sort((a, b) => {
        const ord = FIT_ORDER[a.verdict.status] - FIT_ORDER[b.verdict.status];
        if (ord !== 0) return ord;
        if (a.verdict.distanceKm !== null && b.verdict.distanceKm !== null) {
          return a.verdict.distanceKm - b.verdict.distanceKm;
        }
        return b.academy.aiModelsThisWeek - a.academy.aiModelsThisWeek;
      });
  }, [question.academies, criteria]);

  const summary = useMemo(() => summarizeEvaluation(evaluated, criteria), [evaluated, criteria]);
  const visibleItems = evaluated.filter((item) => item.verdict.status !== 'filtered_out');
  const matchedCount = question.academies.filter((a) => a.neis.status !== 'unmatched').length;

  const selectedAcademies: AcademyEntry[] = question.academies.filter((a) =>
    selectedSlugs.includes(a.slug),
  );
  const checklist = useMemo(
    () => buildConsultationChecklist(selectedAcademies, question.leafKey, question.benchmark),
    [selectedAcademies, question.leafKey, question.benchmark],
  );

  const handleToggleSelect = (slug: string) => {
    if (tourState.items.some((entry) => entry.academySlug === slug)) {
      removeTourItem(slug);
      setTourLimitNotice(false);
      return;
    }
    const academy = question.academies.find((a) => a.slug === slug);
    if (!academy) return;
    const item: TourItem = {
      academySlug: academy.slug,
      questionSlug: academy.questionSlug,
      name: academy.name,
      regionLabel,
      subjectLabel,
      savedWeekStart: question.weekStart,
      savedAiModelsThisWeek: academy.aiModelsThisWeek,
      savedDisclosedMinKrw: academy.neis.tuition.minKrw,
      status: 'planned',
      quotedTuitionKrw: null,
      quotedExtraKrw: null,
      visitDate: '',
      visitTime: '',
      checkedQuestions: [],
      memo: '',
      roadAddress: academy.neis.roadAddress,
      tel: academy.neis.tel,
      genrankEntityUrl: academy.genrankEntityUrl,
    };
    const ok = addOrUpdateTour(item);
    if (!ok && tourState.items.length >= MAX_TOUR_ITEMS) {
      setTourLimitNotice(true);
    } else {
      setTourLimitNotice(false);
    }
  };

  const handleClearCurrentQuestion = () => {
    for (const slug of selectedSlugs) {
      removeTourItem(slug);
    }
    setTourLimitNotice(false);
  };

  const handleRemoveFilter = (key: ActiveFilterKey) => {
    switch (key) {
      case 'maxKm':
        setMaxKm(null);
        break;
      case 'budgetKrw':
        setBudgetKrw(null);
        break;
      case 'scale':
        setScale('all');
        break;
      case 'minYearsOpen':
        setMinYearsOpen(0);
        break;
      case 'excludeUndisclosed':
        setExcludeUndisclosed(false);
        break;
    }
  };

  const handleAddressSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = addrQuery.trim();
    if (q.length < 2) return;
    setAddrStatus('loading');
    setAddrMessage('');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        setAddrStatus('error');
        setAddrMessage(`위치 검색 요청 실패 (HTTP ${res.status}). 위 거점 역을 선택해 주세요.`);
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        result?: { lat: number; lng: number; label: string };
        error?: string;
      };
      if (!data.ok || !data.result) {
        setAddrStatus('error');
        setAddrMessage(data.error ?? '주소를 찾지 못했습니다.');
        return;
      }
      setCustomOrigin({ name: q, lat: data.result.lat, lng: data.result.lng });
      setAddrStatus('idle');
      setAddrMessage(`출발지 설정됨: ${data.result.label} (도로명 대표 위치 기준 근사)`);
    } catch {
      setAddrStatus('error');
      setAddrMessage('위치 검색 연결이 지연되고 있습니다. 위 거점 역을 선택해 주세요.');
    } finally {
      window.clearTimeout(timeoutId);
    }
  };

  const resetFilters = () => {
    setCustomOrigin(null);
    setMaxKm(null);
    setBudgetKrw(null);
    setExcludeUndisclosed(false);
    setScale('all');
    setMinYearsOpen(0);
    setAddrMessage('');
  };

  const openDrawer = () => {
    lastTriggerRef.current = document.activeElement as HTMLElement | null;
    setDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* 1-line summary verdict */}
      <div className="border border-[var(--hairline)] bg-[var(--surface-subtle)] px-4 py-3.5 rounded-md flex flex-wrap items-baseline justify-between gap-2">
        <p className="flex items-start gap-2 text-[16px] font-semibold text-[var(--ink)] tabular-nums">
          <span className="status-dot bg-[var(--accent)] mt-2" aria-hidden="true" />
          <span>
            추천 {question.academies.length}곳 중 교육청 등록 확인 {matchedCount}곳 ·{' '}
            {budgetKrw !== null || maxKm !== null
              ? `현재 조건 통과 ${summary.pass}곳, 확인 필요 ${summary.needsCheck}곳`
              : `수강료 금액을 직접 밝힌 AI 답변 ${question.priceMentionCount}건`}
          </span>
        </p>
        <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
          측정 주 {question.weekStart} · AI {question.validResponseCount}곳 답변 · 출처: GenRank.com
        </p>
      </div>

      {/* Forced demo state notice (?state=empty|slow|error) */}
      {forcedState === 'empty' && (
        <StateNotice
          kind="empty"
          title="조건에 맞는 학원이 없습니다"
          description="예산이나 허용 거리를 넓히거나 '공시 미기재 제외' 옵션을 해제해 보세요."
          onReset={resetFilters}
        />
      )}
      {forcedState === 'slow' && (
        <StateNotice
          kind="slow"
          title="실시간 확인이 지연되고 있습니다"
          description="저장된 주간 스냅샷 데이터를 먼저 표시합니다."
          actionHref={`/q/${question.slug}`}
          actionLabel="기본 화면 보기"
        />
      )}
      {forcedState === 'error' && (
        <StateNotice
          kind="error"
          title="외부 공공데이터 응답 오류"
          description="잠시 후 다시 시도해 주세요. 이미 저장된 주간 검증 기록은 아래에서 계속 확인할 수 있습니다."
          actionHref={`/q/${question.slug}`}
          actionLabel="다시 열기"
        />
      )}

      {/* Compact horizontal filter toolbar */}
      <section className="no-print bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-4 space-y-3.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <label className="block space-y-1 col-span-2 sm:col-span-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">출발지 거점</span>
            <select
              value={customOrigin ? '__custom__' : selectedOriginName}
              onChange={(e) => {
                setCustomOrigin(null);
                setSelectedOriginName(e.target.value);
              }}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] text-[var(--ink)]"
            >
              {landmarks.map((lm) => (
                <option key={lm.name} value={lm.name}>
                  {lm.name}
                </option>
              ))}
              {customOrigin && (
                <option value="__custom__">검색: {customOrigin.name}</option>
              )}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">허용 거리</span>
            <select
              value={maxKm === null ? '' : String(maxKm)}
              onChange={(e) => setMaxKm(e.target.value ? Number(e.target.value) : null)}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] text-[var(--ink)]"
            >
              <option value="">전체 거리</option>
              <option value="1">1km 이내</option>
              <option value="2">2km 이내</option>
              <option value="5">5km 이내</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">월 예산</span>
            <select
              value={budgetKrw === null ? '' : String(budgetKrw)}
              onChange={(e) => setBudgetKrw(e.target.value ? Number(e.target.value) : null)}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] text-[var(--ink)]"
            >
              <option value="">제한 없음</option>
              <option value="200000">20만원 이하</option>
              <option value="300000">30만원 이하</option>
              <option value="400000">40만원 이하</option>
              <option value="600000">60만원 이하</option>
              {budgetKrw !== null &&
                ![200000, 300000, 400000, 600000].includes(budgetKrw) && (
                  <option value={String(budgetKrw)}>
                    {formatKrwMan(budgetKrw)} 이하
                  </option>
                )}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">수용 규모</span>
            <select
              value={scale}
              onChange={(e) => setScale(e.target.value as FilterCriteria['scale'])}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] text-[var(--ink)]"
            >
              <option value="all">전체 규모</option>
              <option value="소수정예">소수정예 (20명 이하)</option>
              <option value="중형">중형 (21~80명)</option>
              <option value="대형">대형 (81명 이상)</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">업력</span>
            <select
              value={String(minYearsOpen)}
              onChange={(e) => setMinYearsOpen(Number(e.target.value))}
              className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-2.5 text-[14px] text-[var(--ink)]"
            >
              <option value="0">전체</option>
              <option value="3">3년 이상</option>
              <option value="5">5년 이상</option>
              <option value="10">10년 이상</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--hairline)]">
          <form onSubmit={handleAddressSearch} className="flex gap-2 flex-1 min-w-[240px] max-w-md">
            <input
              type="text"
              value={addrQuery}
              onChange={(e) => setAddrQuery(e.target.value)}
              aria-label="출발지 주소 또는 역 직접 검색"
              placeholder="주소·역 직접 검색 (예: 은마아파트, 정자역)"
              className="touch-target flex-1 min-w-0 rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--bg)] px-3 text-[14px]"
            />
            <button
              type="submit"
              disabled={addrStatus === 'loading'}
              className="touch-target px-3.5 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] font-medium text-[14px] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{addrStatus === 'loading' ? '검색중' : '적용'}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[14px] text-[var(--ink-secondary)] cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={excludeUndisclosed}
                onChange={(e) => setExcludeUndisclosed(e.target.checked)}
                className="w-4.5 h-4.5 accent-[var(--accent)]"
              />
              <span>공시 미기재 제외</span>
            </label>

            {(summary.activeFilters.length > 0 || customOrigin) && (
              <button
                type="button"
                onClick={resetFilters}
                className="touch-target px-2 text-[13px] font-medium text-[var(--ink-muted)] underline underline-offset-4 hover:text-[var(--ink)] cursor-pointer"
              >
                초기화
              </button>
            )}
          </div>
        </div>

        {addrMessage && (
          <p
            className={`text-[12px] ${
              addrStatus === 'error' ? 'text-[var(--warn)]' : 'text-[var(--accent)]'
            }`}
          >
            {addrMessage}
          </p>
        )}
      </section>

      {/* Live filter reconciliation bar */}
      <div
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--ink-secondary)] tabular-nums"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[var(--ink)]">
            전체 {summary.total}곳 중 표시 {summary.visible}곳
          </span>
          <span className="text-[var(--ink-muted)]">
            통과 {summary.pass} · 확인 {summary.needsCheck} · 초과 {summary.overBudget + summary.overDistance}
            {summary.closedOrUnmatched > 0 ? ` · 미일치·주의 ${summary.closedOrUnmatched}` : ''}
            {summary.filteredOut > 0 ? ` · 필터 제외 ${summary.filteredOut}` : ''}
          </span>
        </div>

        {summary.activeFilters.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {summary.activeFilters.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => handleRemoveFilter(chip.key)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-tint)] text-[var(--accent)] text-[12px] font-medium hover:bg-[var(--accent)] hover:text-[#faf9f6] transition-colors cursor-pointer"
                aria-label={`${chip.label} 필터 해제`}
              >
                <span>{chip.label}</span>
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2-column desktop workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_336px] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          {/* Evidence row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TuitionBenchmarkBar
              benchmark={question.benchmark}
              budgetKrw={budgetKrw}
              regionLabel={regionLabel}
              subjectLabel={subjectLabel}
            />
            <CitationBar
              citations={question.citations}
              weekStart={question.weekStart}
              questionUrl={question.links.questionUrl}
              priceMentionCount={question.priceMentionCount}
              validResponseCount={question.validResponseCount}
            />
          </div>

          {/* Academy cards */}
          <section className="space-y-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[var(--hairline)]">
              <h2 className="font-bold text-[19px] text-[var(--ink)] tracking-[-0.02em]">
                추천 학원 교육청 대조표
              </h2>
              <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                {budgetKrw !== null ? `예산 ${formatKrwMan(budgetKrw)} · ` : ''}
                {activeOrigin ? `출발 ${activeOrigin.name}` : ''}
              </span>
            </div>

            {visibleItems.length === 0 ? (
              <StateNotice
                kind="empty"
                title="선택한 조건을 만족하는 학원이 없습니다"
                description="공시 미기재 제외 옵션을 풀거나 규모·업력 기준을 완화하면 후보를 다시 볼 수 있습니다."
                onReset={resetFilters}
              />
            ) : (
              <div className="space-y-3">
                {visibleItems.map(({ academy, verdict }) => (
                  <AcademyLedgerCard
                    key={academy.slug}
                    academy={academy}
                    verdict={verdict}
                    benchmark={question.benchmark}
                    weekStart={question.weekStart}
                    selected={selectedSlugs.includes(academy.slug)}
                    onToggleSelect={handleToggleSelect}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky desktop ChecklistInspector */}
        <div className="no-print hidden lg:block sticky top-20 space-y-3">
          <ChecklistInspector
            checklist={checklist}
            onExpand={openDrawer}
            onRemove={(slug) => removeTourItem(slug)}
            onClear={handleClearCurrentQuestion}
          />
          {tourLimitNotice && (
            <p
              role="status"
              className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] px-3 py-2 text-[12px] text-[var(--caution)] font-medium leading-snug"
            >
              상담 투어·질문지는 최대 {MAX_TOUR_ITEMS}곳까지 담을 수 있습니다.{' '}
              <Link href="/tour" className="underline underline-offset-2 text-[var(--ink)]">
                투어 정리하기
              </Link>
            </p>
          )}
          {tourReady && tourState.items.length > 0 && (
            <Link
              href="/tour"
              className="touch-target w-full rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] hover:border-[var(--accent)] text-[var(--accent)] text-[14px] font-semibold inline-flex items-center justify-center transition-colors"
            >
              상담 투어에서 비교·일정 관리 ({tourState.items.length}곳)
            </Link>
          )}
        </div>
      </div>

      {/* Mobile sticky bottom tray */}
      {(selectedSlugs.length > 0 || tourLimitNotice) && (
        <div className="no-print lg:hidden sticky bottom-3 z-30 flex flex-col items-center gap-2">
          {tourLimitNotice && (
            <p
              role="status"
              className="w-full max-w-md rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] px-3.5 py-2.5 text-[13px] text-[var(--caution)] font-medium shadow-md"
            >
              상담 투어·질문지는 최대 {MAX_TOUR_ITEMS}곳까지 담을 수 있습니다.{' '}
              <Link href="/tour" className="underline underline-offset-2 text-[var(--ink)]">
                투어 정리하기
              </Link>
            </p>
          )}
          {selectedSlugs.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={openDrawer}
                className="touch-target px-4 rounded-full bg-[var(--ink)] text-[#faf9f6] font-semibold text-[14px] shadow-md inline-flex items-center gap-2 cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" aria-hidden="true" />
                <span>질문지 {selectedSlugs.length}곳 열기</span>
              </button>
              <Link
                href="/tour"
                className="touch-target px-4 rounded-full bg-[var(--accent)] text-[#faf9f6] font-semibold text-[14px] shadow-md inline-flex items-center"
              >
                투어 ({tourState.items.length}곳)
              </Link>
            </div>
          )}
        </div>
      )}

      <ChecklistDrawer
        checklist={checklist}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onClear={() => {
          handleClearCurrentQuestion();
          setDrawerOpen(false);
        }}
        returnFocusTo={lastTriggerRef.current}
      />
    </div>
  );
}
