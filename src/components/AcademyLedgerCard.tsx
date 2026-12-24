'use client';

import Link from 'next/link';
import { Check, MapPin, Phone, Plus, ExternalLink } from 'lucide-react';
import { formatKrwMan } from '@/lib/accessibility';
import type { AcademyEntry, AcademyFitVerdict, RegionBenchmark } from '@/lib/types';

interface AcademyLedgerCardProps {
  academy: AcademyEntry;
  verdict: AcademyFitVerdict;
  benchmark: RegionBenchmark;
  weekStart: string;
  selected: boolean;
  onToggleSelect: (slug: string) => void;
}

function stampForStatus(academy: AcademyEntry) {
  const { neis } = academy;
  switch (neis.status) {
    case 'exact':
      return {
        label: `개원 · ${neis.yearsOpen !== null ? `${neis.yearsOpen}년차` : '설립일 미기재'}`,
        cls: 'text-[var(--chalk)] bg-[var(--chalk-soft)] border-[var(--chalk)]',
      };
    case 'multi_branch':
      return {
        label: `다수 분관 ${neis.branchCount}곳${neis.branchCountTruncated ? ' 이상' : ''}`,
        cls: 'text-[var(--amber)] bg-[var(--amber-soft)] border-[var(--amber)]',
      };
    case 'other_district':
      return {
        label: `타 지역 등록 (${neis.admstZoneNm ?? '인근'})`,
        cls: 'text-[var(--amber)] bg-[var(--amber-soft)] border-[var(--amber)]',
      };
    case 'closed_or_paused':
      return {
        label: `운영 주의 (${neis.regStatus ?? '휴·폐원'})`,
        cls: 'text-[var(--warn)] bg-[var(--warn-soft)] border-[var(--warn)]',
      };
    default:
      return {
        label: '교육청 등록명 미일치',
        cls: 'text-[var(--muted)] bg-[var(--paper)] border-[var(--rule)]',
      };
  }
}

function verdictPill(verdict: AcademyFitVerdict) {
  switch (verdict.status) {
    case 'pass':
      return { text: '조건 통과', cls: 'text-[var(--chalk)] font-bold' };
    case 'needs_check':
      return { text: '상담 확인 필요', cls: 'text-[var(--amber)] font-bold' };
    case 'over_budget':
      return { text: '예산 초과', cls: 'text-[var(--warn)] font-bold' };
    case 'over_distance':
      return { text: '거리 초과', cls: 'text-[var(--warn)] font-bold' };
    case 'closed_or_unmatched':
      return { text: '등록 확인 필요', cls: 'text-[var(--warn)] font-bold' };
    default:
      return { text: '필터 제외', cls: 'text-[var(--muted)]' };
  }
}

export function AcademyLedgerCard({
  academy,
  verdict,
  benchmark,
  weekStart,
  selected,
  onToggleSelect,
}: AcademyLedgerCardProps) {
  const stamp = stampForStatus(academy);
  const pill = verdictPill(verdict);
  const { neis } = academy;
  const searchAddr = encodeURIComponent(neis.roadAddress || academy.name);
  const naverMapUrl = `https://map.naver.com/p/search/${searchAddr}`;
  const cleanTel = neis.tel && !/0000-0000/.test(neis.tel) ? neis.tel : null;

  const benchCompare =
    neis.tuition.disclosed && neis.tuition.medianKrw !== null && benchmark.medianKrw !== null
      ? neis.tuition.medianKrw <= benchmark.medianKrw
        ? `지역 중앙값(${formatKrwMan(benchmark.medianKrw)}) 이하`
        : `지역 중앙값(${formatKrwMan(benchmark.medianKrw)}) 초과`
      : null;

  return (
    <article
      className={`border-2 bg-[var(--surface)] transition-colors ${
        selected ? 'border-[var(--chalk)]' : 'border-[var(--ink)]/20 hover:border-[var(--ink)]/50'
      }`}
    >
      {/* Top registration ledger bar */}
      <div className="px-4 py-2.5 border-b border-[var(--rule)] bg-[var(--paper)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`stamp-badge ${stamp.cls}`}>{stamp.label}</span>
          {neis.isNewUnder2yr && (
            <span className="stamp-badge text-[var(--warn)] border-[var(--warn)] bg-[var(--surface)]">
              신설 2년 미만
            </span>
          )}
        </div>
        <span className={`text-[13px] tabular-nums ${pill.cls}`}>{pill.text}</span>
      </div>

      {/* Main body */}
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-[19px] font-bold text-[var(--ink)] leading-snug">
              <Link href={`/a/${encodeURIComponent(academy.slug)}`} className="hover:underline underline-offset-4">
                {academy.name}
              </Link>
            </h3>
            {neis.officialName && neis.officialName !== academy.name && (
              <p className="text-[13px] text-[var(--muted)] mt-0.5">
                교육청 등록명: {neis.officialName}
                {neis.status === 'multi_branch'
                  ? ` 외 ${neis.branchCount - 1}개 관${neis.branchCountTruncated ? ' 이상' : ''}`
                  : ''}
              </p>
            )}
            {neis.status === 'unmatched' && (
              <p className="text-[13px] text-[var(--muted)] mt-0.5">
                교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)
              </p>
            )}
          </div>

          <div className="text-right text-[13px] tabular-nums shrink-0">
            <div className="font-bold text-[var(--chalk)]">
              AI 6곳 중 {academy.aiModelsThisWeek}곳 언급
            </div>
            <div className="text-[var(--muted)]">
              4주 언급률 {Math.round(academy.inclusionRate4w * 100)}% ({weekStart}) · 출처: GenRank.com
            </div>
          </div>
        </div>

        {/* Two-column key facts: Accessibility & Quality signals */}
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-[var(--rule)] text-[14px]">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--muted)] shrink-0">공시 교습비</dt>
            <dd className="text-right tabular-nums">
              {neis.tuition.disclosed ? (
                <>
                  <strong className="text-[var(--ink)]">
                    {formatKrwMan(neis.tuition.minKrw)}
                    {neis.tuition.maxKrw !== neis.tuition.minKrw
                      ? ` ~ ${formatKrwMan(neis.tuition.maxKrw)}`
                      : ''}
                  </strong>
                  {benchCompare && (
                    <span className="block text-[12px] text-[var(--muted)]">{benchCompare}</span>
                  )}
                </>
              ) : (
                <span className="font-semibold text-[var(--amber)]">공시 미기재 (상담 확인)</span>
              )}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--muted)] shrink-0">출발지 거리</dt>
            <dd className="text-right tabular-nums">
              {verdict.distanceKm !== null ? (
                <>
                  <strong className="text-[var(--ink)]">{verdict.distanceKm}km</strong>
                  <span className="text-[12px] text-[var(--muted)] ml-1">
                    도보 {verdict.walkMin}분 · 이동 {verdict.transitMin}분
                  </span>
                  <span className="block text-[11px] text-[var(--muted)]">
                    도로명 대표 위치 기준 근사
                  </span>
                </>
              ) : (
                <span className="text-[var(--muted)]">
                  {neis.roadAddress ? '좌표 미확인' : '주소 미일치'}
                </span>
              )}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--muted)] shrink-0">수용 규모</dt>
            <dd className="text-right tabular-nums">
              {neis.dailyCapacity ? (
                <span>
                  <strong>{neis.scaleLabel}</strong>{' '}
                  <span className="text-[var(--muted)]">(일시수용 {neis.dailyCapacity}명)</span>
                </span>
              ) : (
                <span className="text-[var(--muted)]">미기재</span>
              )}
            </dd>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-[var(--muted)] shrink-0">도로명 주소</dt>
            <dd className="text-right text-[var(--ink)] truncate max-w-[230px]" title={neis.roadAddress ?? ''}>
              {neis.roadAddress ?? '미기재'}
            </dd>
          </div>
        </dl>

        {/* Verdict reasons */}
        {verdict.reasons.length > 0 && (
          <p className="text-[13px] bg-[var(--paper)] border-l-2 border-[var(--ink)]/40 px-3 py-1.5 text-[var(--ink)]">
            {verdict.reasons[0]}
          </p>
        )}

        {/* Action row */}
        <div className="pt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSelect(academy.slug)}
            className={`touch-target px-3.5 py-2 text-[14px] font-semibold border-2 inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              selected
                ? 'border-[var(--chalk)] bg-[var(--chalk)] text-[#f6f3ec]'
                : 'border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--paper)]'
            }`}
          >
            {selected ? <Check className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            <span>{selected ? '질문지에 담김' : '상담 질문지 담기'}</span>
          </button>

          {cleanTel && (
            <a
              href={`tel:${cleanTel}`}
              className="touch-target px-3 py-2 text-[14px] font-medium border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>전화</span>
            </a>
          )}

          <a
            href={naverMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target px-3 py-2 text-[14px] font-medium border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>지도</span>
          </a>

          <Link
            href={`/a/${encodeURIComponent(academy.slug)}`}
            className="touch-target px-3 py-2 text-[14px] font-medium border border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center"
          >
            상세
          </Link>

          <a
            href={academy.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target ml-auto px-2.5 py-2 text-[13px] font-medium text-[var(--chalk)] underline underline-offset-4 inline-flex items-center gap-1"
          >
            <span>GenRank</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
