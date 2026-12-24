'use client';

import { useMemo, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { buildConsultationChecklist, evaluateAcademyFit, formatKrwMan } from '@/lib/accessibility';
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
import { ChecklistDrawer } from './ChecklistDrawer';
import { StateNotice } from './StateNotice';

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

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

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

  const visibleItems = evaluated.filter((item) => item.verdict.status !== 'filtered_out');
  const passCount = evaluated.filter((item) => item.verdict.status === 'pass').length;
  const checkCount = evaluated.filter((item) => item.verdict.status === 'needs_check').length;
  const matchedCount = question.academies.filter((a) => a.neis.status !== 'unmatched').length;

  const selectedAcademies: AcademyEntry[] = question.academies.filter((a) =>
    selectedSlugs.includes(a.slug),
  );
  const checklist = useMemo(
    () => buildConsultationChecklist(selectedAcademies, question.leafKey, question.benchmark),
    [selectedAcademies, question.leafKey, question.benchmark],
  );

  const handleToggleSelect = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug].slice(0, 5),
    );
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

  return (
    <div className="space-y-6">
      {/* 1-line summary verdict */}
      <div className="border-2 border-[var(--ink)] bg-[var(--chalk)] text-[#f6f3ec] p-4 sm:p-5">
        <p className="text-[13px] opacity-85 tabular-nums">
          측정 주 {question.weekStart} · AI {question.validResponseCount}곳 답변 · 출처: GenRank.com
        </p>
        <p className="font-serif-ledger text-[20px] sm:text-[22px] font-bold leading-snug mt-1 tabular-nums">
          AI가 추천한 {question.academies.length}곳 중 교육청 등록 확인 {matchedCount}곳 ·{' '}
          {budgetKrw !== null || maxKm !== null
            ? `현재 조건 통과 ${passCount}곳, 확인 필요 ${checkCount}곳`
            : `수강료 금액을 직접 밝힌 AI 답변 ${question.priceMentionCount}건`}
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

      {/* Filter panel */}
      <section className="no-print border-2 border-[var(--ink)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2">
          <h2 className="font-bold text-[16px] text-[var(--ink)]">현실 조건 필터</h2>
          <button
            type="button"
            onClick={resetFilters}
            className="text-[13px] text-[var(--muted)] underline underline-offset-4 cursor-pointer"
          >
            전체 초기화
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-[13px] font-semibold text-[var(--ink)]">
              출발지 거점 (역·동)
            </label>
            <select
              value={customOrigin ? '__custom__' : selectedOriginName}
              onChange={(e) => {
                setCustomOrigin(null);
                setSelectedOriginName(e.target.value);
              }}
              className="touch-target w-full border border-[var(--rule)] bg-[var(--paper)] px-3 text-[16px]"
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

            <form onSubmit={handleAddressSearch} className="flex gap-2">
              <input
                type="text"
                value={addrQuery}
                onChange={(e) => setAddrQuery(e.target.value)}
                placeholder="직접 검색 (예: 은마아파트, 정자역)"
                className="touch-target flex-1 min-w-0 border border-[var(--rule)] bg-[var(--surface)] px-3 text-[15px]"
              />
              <button
                type="submit"
                disabled={addrStatus === 'loading'}
                className="touch-target px-3.5 border border-[var(--ink)] bg-[var(--paper)] font-semibold text-[14px] inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
                <span>{addrStatus === 'loading' ? '검색중' : '적용'}</span>
              </button>
            </form>
            {addrMessage && (
              <p
                className={`text-[12px] ${
                  addrStatus === 'error' ? 'text-[var(--warn)]' : 'text-[var(--chalk)]'
                }`}
              >
                {addrMessage}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold text-[var(--ink)]">허용 거리</span>
              <select
                value={maxKm === null ? '' : String(maxKm)}
                onChange={(e) => setMaxKm(e.target.value ? Number(e.target.value) : null)}
                className="touch-target w-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-[15px]"
              >
                <option value="">전체 거리</option>
                <option value="1">1km 이내</option>
                <option value="2">2km 이내</option>
                <option value="5">5km 이내</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold text-[var(--ink)]">월 예산</span>
              <select
                value={budgetKrw === null ? '' : String(budgetKrw)}
                onChange={(e) => setBudgetKrw(e.target.value ? Number(e.target.value) : null)}
                className="touch-target w-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-[15px]"
              >
                <option value="">제한 없음</option>
                <option value="200000">20만원 이하</option>
                <option value="300000">30만원 이하</option>
                <option value="400000">40만원 이하</option>
                <option value="600000">60만원 이하</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold text-[var(--ink)]">수용 규모</span>
              <select
                value={scale}
                onChange={(e) => setScale(e.target.value as FilterCriteria['scale'])}
                className="touch-target w-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-[15px]"
              >
                <option value="all">전체 규모</option>
                <option value="소수정예">소수정예 (20명 이하)</option>
                <option value="중형">중형 (21~80명)</option>
                <option value="대형">대형 (81명 이상)</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[13px] font-semibold text-[var(--ink)]">업력</span>
              <select
                value={String(minYearsOpen)}
                onChange={(e) => setMinYearsOpen(Number(e.target.value))}
                className="touch-target w-full border border-[var(--rule)] bg-[var(--paper)] px-2.5 text-[15px]"
              >
                <option value="0">전체</option>
                <option value="3">3년 이상</option>
                <option value="5">5년 이상</option>
                <option value="10">10년 이상</option>
              </select>
            </label>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-[14px] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={excludeUndisclosed}
            onChange={(e) => setExcludeUndisclosed(e.target.checked)}
            className="w-5 h-5 accent-[var(--chalk)]"
          />
          <span>교육청 공시 교습비 미기재 학원 제외하고 보기</span>
        </label>
      </section>

      {/* Benchmarks and Citations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--ink)] pb-2">
          <h2 className="font-serif-ledger font-bold text-[20px]">
            추천 학원 교육청 대조표 ({visibleItems.length}곳)
          </h2>
          <span className="text-[13px] text-[var(--muted)] tabular-nums">
            {budgetKrw !== null ? `예산 기준 ${formatKrwMan(budgetKrw)} · ` : ''}
            {activeOrigin ? `출발: ${activeOrigin.name}` : ''}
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
          <div className="space-y-4">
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

      {/* Sticky consultation checklist tray */}
      {selectedSlugs.length > 0 && (
        <div className="no-print sticky bottom-3 z-30 flex justify-center">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="touch-target px-5 py-3 bg-[var(--ink)] text-[#f6f3ec] font-bold text-[15px] border-2 border-[var(--surface)] inline-flex items-center gap-2 cursor-pointer"
          >
            <ClipboardList className="w-5 h-5" aria-hidden="true" />
            <span>담은 학원 {selectedSlugs.length}곳 상담 질문지 열기</span>
          </button>
        </div>
      )}

      <ChecklistDrawer
        checklist={checklist}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onClear={() => {
          setSelectedSlugs([]);
          setDrawerOpen(false);
        }}
      />
    </div>
  );
}
