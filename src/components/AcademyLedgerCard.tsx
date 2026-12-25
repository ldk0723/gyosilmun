'use client';

import Link from 'next/link';
import { Check, MapPin, Phone, Plus, ExternalLink } from 'lucide-react';
import { formatKrwMan } from '@/lib/accessibility';
import { detectTextClaimsAgainstNeis } from '@/lib/contradiction-analyzer';
import type { AcademyEntry, AcademyFitVerdict, RegionBenchmark } from '@/lib/types';

interface AcademyLedgerCardProps {
  academy: AcademyEntry;
  verdict: AcademyFitVerdict;
  benchmark: RegionBenchmark;
  weekStart: string;
  selected: boolean;
  onToggleSelect: (slug: string) => void;
}

function statusMeta(academy: AcademyEntry) {
  const { neis } = academy;
  switch (neis.status) {
    case 'exact':
      return {
        label: `개원 · ${neis.yearsOpen !== null ? `${neis.yearsOpen}년차` : '설립일 미기재'}`,
        dot: 'bg-[var(--accent)]',
        stripe: 'border-l-[var(--accent)]',
        text: 'text-[var(--accent)]',
      };
    case 'multi_branch':
      return {
        label: `다수 분관 ${neis.branchCount}곳${neis.branchCountTruncated ? ' 이상' : ''}`,
        dot: 'bg-[var(--caution)]',
        stripe: 'border-l-[var(--caution)]',
        text: 'text-[var(--caution)]',
      };
    case 'other_district':
      return {
        label: `타 지역 등록 (${neis.admstZoneNm ?? '인근'})`,
        dot: 'bg-[var(--caution)]',
        stripe: 'border-l-[var(--caution)]',
        text: 'text-[var(--caution)]',
      };
    case 'closed_or_paused':
      return {
        label: `운영 주의 (${neis.regStatus ?? '휴·폐원'})`,
        dot: 'bg-[var(--warn)]',
        stripe: 'border-l-[var(--warn)]',
        text: 'text-[var(--warn)]',
      };
    default:
      return {
        label: '교육청 등록명 미일치',
        dot: 'bg-[var(--ink-muted)]',
        stripe: 'border-l-[var(--hairline-strong)]',
        text: 'text-[var(--ink-muted)]',
      };
  }
}

function verdictMeta(verdict: AcademyFitVerdict) {
  switch (verdict.status) {
    case 'pass':
      return { text: '조건 통과', cls: 'text-[var(--accent)] font-semibold' };
    case 'needs_check':
      return { text: '상담 확인 필요', cls: 'text-[var(--caution)] font-semibold' };
    case 'over_budget':
      return { text: '예산 초과', cls: 'text-[var(--warn)] font-semibold' };
    case 'over_distance':
      return { text: '거리 초과', cls: 'text-[var(--warn)] font-semibold' };
    case 'closed_or_unmatched':
      return { text: '등록 확인 필요', cls: 'text-[var(--warn)] font-semibold' };
    default:
      return { text: '필터 제외', cls: 'text-[var(--ink-muted)]' };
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
  const status = statusMeta(academy);
  const pill = verdictMeta(verdict);
  const { neis } = academy;
  const searchAddr = encodeURIComponent(neis.roadAddress || academy.name);
  const naverMapUrl = `https://map.naver.com/p/search/${searchAddr}`;
  const cleanTel = neis.tel && !/0000-0000/.test(neis.tel) ? neis.tel : null;
  const contradictions = detectTextClaimsAgainstNeis(
    academy.responseExcerpts.map((ex) => ex.excerpt).join('\n'),
    academy.name,
    neis,
  );

  const benchCompare =
    neis.tuition.disclosed && neis.tuition.medianKrw !== null && benchmark.medianKrw !== null
      ? neis.tuition.medianKrw <= benchmark.medianKrw
        ? `중앙(${formatKrwMan(benchmark.medianKrw)}) 이하`
        : `중앙(${formatKrwMan(benchmark.medianKrw)}) 초과`
      : null;

  return (
    <article
      className={`bg-[var(--surface)] border border-l-[3px] rounded-lg transition-colors ${status.stripe} ${
        selected ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
      }`}
    >
      <div className="p-4 sm:p-5 space-y-4">
        {/* Status & verdict row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className={`inline-flex items-center gap-1.5 font-medium ${status.text}`}>
              <span className={`status-dot ${status.dot}`} aria-hidden="true" />
              <span>{status.label}</span>
            </span>
            {neis.isNewUnder2yr && (
              <span className="font-semibold text-[var(--warn)]">신설 2년 미만</span>
            )}
            {contradictions.length > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--caution-tint)] border border-[var(--caution)]/40 text-[12px] font-semibold text-[var(--caution)]">
                AI-원부 차이 확인
              </span>
            )}
          </div>
          <span className={`tabular-nums ${pill.cls}`}>{pill.text}</span>
        </div>

        {/* Title & AI frequency */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
          <div className="min-w-0 flex-1 space-y-0.5">
            <h3 className="text-[19px] font-bold text-[var(--ink)] tracking-[-0.02em] leading-snug">
              <Link
                href={`/a/${encodeURIComponent(academy.slug)}`}
                className="hover:text-[var(--accent)] hover:underline underline-offset-4"
              >
                {academy.name}
              </Link>
            </h3>
            {neis.officialName && neis.officialName !== academy.name && (
              <p className="text-[13px] text-[var(--ink-secondary)]">
                교육청 등록명: {neis.officialName}
                {neis.status === 'multi_branch'
                  ? ` 외 ${neis.branchCount - 1}개 관${neis.branchCountTruncated ? ' 이상' : ''}`
                  : ''}
              </p>
            )}
            {neis.status === 'unmatched' && (
              <p className="text-[13px] text-[var(--ink-muted)]">
                교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)
              </p>
            )}
          </div>

          <div className="sm:text-right text-[12px] tabular-nums shrink-0 space-y-0.5">
            <div className="font-semibold text-[var(--accent)]">
              AI 6곳 중 {academy.aiModelsThisWeek}곳 언급
            </div>
            <div className="text-[var(--ink-muted)]">
              4주 {Math.round(academy.inclusionRate4w * 100)}% ({weekStart}) · 출처: GenRank.com
            </div>
          </div>
        </div>

        {/* 4-column grouped spec grid */}
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 py-3.5 border-y border-[var(--hairline)]">
          <div className="space-y-0.5">
            <dt className="text-[12px] text-[var(--ink-muted)]">공시 교습비</dt>
            <dd className="text-[15px] tabular-nums leading-snug">
              {neis.tuition.disclosed ? (
                <>
                  <strong className="font-semibold text-[var(--ink)] block">
                    {formatKrwMan(neis.tuition.minKrw)}
                    {neis.tuition.maxKrw !== neis.tuition.minKrw
                      ? `~${formatKrwMan(neis.tuition.maxKrw)}`
                      : ''}
                  </strong>
                  {benchCompare && (
                    <span className="text-[12px] text-[var(--ink-muted)] block">{benchCompare}</span>
                  )}
                </>
              ) : (
                <span className="text-[14px] font-medium text-[var(--caution)]">
                  공시 미기재
                  <span className="block text-[11px] font-normal text-[var(--ink-muted)]">상담 확인 필요</span>
                </span>
              )}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-[12px] text-[var(--ink-muted)]">출발지 거리</dt>
            <dd className="text-[15px] tabular-nums leading-snug">
              {verdict.distanceKm !== null ? (
                <>
                  <strong className="font-semibold text-[var(--ink)] block">
                    {verdict.distanceKm}km
                  </strong>
                  <span className="text-[12px] text-[var(--ink-muted)] block">
                    도보 {verdict.walkMin}분 · 이동 {verdict.transitMin}분
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)] block">
                    도로명 대표 위치 기준 근사
                  </span>
                </>
              ) : (
                <span className="text-[14px] text-[var(--ink-muted)]">
                  {neis.roadAddress ? '좌표 미확인' : '주소 미일치'}
                </span>
              )}
            </dd>
          </div>

          <div className="space-y-0.5">
            <dt className="text-[12px] text-[var(--ink-muted)]">수용 규모</dt>
            <dd className="text-[15px] tabular-nums leading-snug">
              {neis.dailyCapacity ? (
                <>
                  <strong className="font-semibold text-[var(--ink)] block">{neis.scaleLabel}</strong>
                  <span className="text-[12px] text-[var(--ink-muted)] block">
                    일시수용 {neis.dailyCapacity}명
                  </span>
                </>
              ) : (
                <span className="text-[14px] text-[var(--ink-muted)]">미기재</span>
              )}
            </dd>
          </div>

          <div className="space-y-0.5 min-w-0">
            <dt className="text-[12px] text-[var(--ink-muted)]">도로명 주소</dt>
            <dd
              className="text-[13px] text-[var(--ink-secondary)] leading-snug break-words"
              title={neis.roadAddress ?? ''}
            >
              {neis.roadAddress ?? '미기재'}
            </dd>
          </div>
        </dl>

        {/* AI-NEIS contradiction callout */}
        {contradictions.length > 0 && (() => {
          const topGap = contradictions[0];
          const matchingExcerpt = academy.responseExcerpts.find((ex) =>
            ex.excerpt.includes(topGap.claimKeyword),
          );
          return (
            <div className="rounded-md border border-[var(--caution)]/40 bg-[var(--caution-tint)] px-3 py-2.5 text-[13px] space-y-1.5">
              <p className="inline-flex items-center gap-1.5 font-semibold text-[var(--caution)]">
                <span className="status-dot bg-[var(--caution)]" aria-hidden="true" />
                <span>AI 설명과 교육청 원부 차이 — 상담 확인 필요</span>
              </p>
              <p className="text-[var(--ink)]">
                &ldquo;{topGap.claimKeyword}&rdquo; 표현 vs{' '}
                <strong>{topGap.neisFactLabel}</strong>
              </p>
              {matchingExcerpt && (
                <p className="text-[12px] text-[var(--ink-secondary)] bg-[var(--surface)]/80 border border-[var(--hairline)] rounded px-2.5 py-1.5 leading-snug">
                  &ldquo;{matchingExcerpt.excerpt}&rdquo;
                </p>
              )}
            </div>
          );
        })()}

        {/* Verdict reason */}
        {verdict.reasons.length > 0 && (
          <p className="text-[13px] text-[var(--ink-secondary)] bg-[var(--surface-subtle)]/70 rounded-md px-3 py-2">
            {verdict.reasons[0]}
          </p>
        )}

        {/* Action row */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSelect(academy.slug)}
            aria-pressed={selected}
            className={`touch-target px-3.5 rounded-md text-[14px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              selected
                ? 'bg-[var(--accent)] text-[#faf9f6]'
                : 'border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
            }`}
          >
            {selected ? <Check className="w-4 h-4" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
            <span>{selected ? '투어·질문지에 담김' : '투어·질문지 담기'}</span>
          </button>

          {cleanTel && (
            <a
              href={`tel:${cleanTel}`}
              className="touch-target px-3 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)] text-[14px] font-medium inline-flex items-center gap-1 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>전화</span>
            </a>
          )}

          <a
            href={naverMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target px-3 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)] text-[14px] font-medium inline-flex items-center gap-1 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>지도</span>
          </a>

          <Link
            href={`/a/${encodeURIComponent(academy.slug)}`}
            className="touch-target px-3 rounded-md border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)] text-[14px] font-medium inline-flex items-center transition-colors"
          >
            상세
          </Link>

          <a
            href={academy.genrankEntityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target ml-auto px-2 text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1"
          >
            <span>GenRank</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}
