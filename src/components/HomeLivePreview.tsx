'use client';

import { useState } from 'react';
import Link from 'next/link';
import { formatKrwMan } from '@/lib/accessibility';
import type { NeisMatchStatus } from '@/lib/types';
import { SaveToTourButton } from './SaveToTourButton';

export interface PreviewAcademy {
  slug: string;
  questionSlug: string;
  name: string;
  neisStatus: NeisMatchStatus;
  yearsOpen: number | null;
  branchCount: number;
  branchCountTruncated?: boolean;
  tuitionDisclosed: boolean;
  minKrw: number | null;
  maxKrw: number | null;
  aiModelsThisWeek: number;
  roadAddress: string | null;
  tel: string | null;
  genrankEntityUrl: string;
}

export interface PreviewDistrict {
  slug: string;
  label: string;
  regionName: string;
  subjectLabel: string;
  matchedCount: number;
  totalCount: number;
  priceMentionCount: number;
  validResponseCount: number;
  blogDirectoryRate: number;
  publicCitationCount: number;
  totalCitations: number;
  medianKrw: number | null;
  minKrw: number | null;
  maxKrw: number | null;
  questionUrl: string;
  academies: PreviewAcademy[];
}

interface HomeLivePreviewProps {
  items: PreviewDistrict[];
  weekStart: string;
}

function statusMeta(a: PreviewAcademy) {
  switch (a.neisStatus) {
    case 'exact':
      return {
        dot: 'bg-[var(--accent)]',
        label: a.yearsOpen !== null ? `등록 · ${a.yearsOpen}년차` : '등록 확인',
      };
    case 'multi_branch':
      return {
        dot: 'bg-[var(--caution)]',
        label: `분관 ${a.branchCount}곳${a.branchCountTruncated ? ' 이상' : ''}`,
      };
    case 'other_district':
      return { dot: 'bg-[var(--caution)]', label: '타 지역 등록' };
    case 'closed_or_paused':
      return { dot: 'bg-[var(--warn)]', label: '운영 주의' };
    default:
      return { dot: 'bg-[var(--ink-muted)]', label: '등록명 미일치' };
  }
}

export function HomeLivePreview({ items, weekStart }: HomeLivePreviewProps) {
  const [activeSlug, setActiveSlug] = useState(items[0]?.slug ?? '');
  const active = items.find((item) => item.slug === activeSlug) ?? items[0];

  if (!active) return null;

  const blogPct = active.totalCitations > 0 ? Math.round(active.blogDirectoryRate * 100) : 0;
  const publicPct =
    active.totalCitations > 0 ? Math.round((active.publicCitationCount / active.totalCitations) * 100) : 0;
  const otherPct = Math.max(0, 100 - blogPct - publicPct);

  return (
    <div className="space-y-4">
      <div
        role="group"
        aria-label="학군 미리 보기 선택"
        className="flex flex-wrap gap-1.5"
      >
        {items.map((item) => {
          const isActive = item.slug === active.slug;
          return (
            <button
              key={item.slug}
              type="button"
              aria-pressed={isActive}
              onClick={() => setActiveSlug(item.slug)}
              className={`touch-target px-3 sm:px-4 rounded-md text-[13px] sm:text-[14px] whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--ink)] text-[#faf9f6] font-semibold'
                  : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-secondary)] hover:border-[var(--hairline-strong)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/50 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h3 className="font-bold text-[17px] text-[var(--ink)] tracking-[-0.02em]">
              {active.regionName} {active.subjectLabel}
            </h3>
            <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
              측정 주 {weekStart}
            </span>
          </div>
          <a
            href={active.questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
          >
            GenRank 질문 원문 ↗
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--hairline)]">
          {/* Left: 3 key district proof numbers + proportional citation bar */}
          <div className="p-5 sm:p-6 space-y-6">
            <dl className="grid grid-cols-3 gap-4 tabular-nums">
              <div className="space-y-1">
                <dt className="text-[12px] text-[var(--ink-muted)]">등록 일치</dt>
                <dd className="text-[20px] sm:text-[24px] font-bold text-[var(--ink)] tracking-[-0.02em]">
                  {active.matchedCount}
                  <span className="text-[14px] font-medium text-[var(--ink-muted)]">/{active.totalCount}</span>
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[12px] text-[var(--ink-muted)]">공시 중앙값</dt>
                <dd className="text-[20px] sm:text-[24px] font-bold text-[var(--accent)] tracking-[-0.02em]">
                  {active.medianKrw !== null ? formatKrwMan(active.medianKrw) : '미기재'}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[12px] text-[var(--ink-muted)]">수강료 언급</dt>
                <dd className="text-[20px] sm:text-[24px] font-bold text-[var(--warn)] tracking-[-0.02em]">
                  {active.priceMentionCount}
                  <span className="text-[14px] font-medium text-[var(--ink-muted)]">/{active.validResponseCount}</span>
                </dd>
              </div>
            </dl>

            <div className="space-y-2.5 pt-4 border-t border-[var(--hairline)]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  AI 인용 출처 비중
                </span>
                <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                  블로그·지도 {blogPct}%
                </span>
              </div>
              <div
                className="flex w-full h-2.5 rounded-full overflow-hidden bg-[var(--surface-subtle)]"
                role="img"
                aria-label={`총 인용 ${active.totalCitations}건 중 블로그 및 지도 ${blogPct}%, 공공 및 언론 ${publicPct}%`}
              >
                {blogPct > 0 && (
                  <div style={{ width: `${blogPct}%` }} className="bg-[var(--warn)]" />
                )}
                {publicPct > 0 && (
                  <div style={{ width: `${publicPct}%` }} className="bg-[var(--accent)]" />
                )}
                {otherPct > 0 && (
                  <div style={{ width: `${otherPct}%` }} className="bg-[#cfc9ba]" />
                )}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[var(--ink-muted)] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[var(--warn)]" aria-hidden="true" />
                  블로그·지도·목록 {blogPct}%
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[var(--accent)]" aria-hidden="true" />
                  공공·언론 {active.publicCitationCount}건
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="status-dot bg-[#cfc9ba]" aria-hidden="true" />
                  기타 {otherPct}%
                </span>
              </div>
            </div>

            {active.minKrw !== null && active.maxKrw !== null && (
              <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                공시 범위: {formatKrwMan(active.minKrw)} ~ {formatKrwMan(active.maxKrw)} (교육부 나이스 기준)
              </p>
            )}
          </div>

          {/* Right: Top 3 verified academies */}
          <div className="p-5 sm:p-6 flex flex-col justify-between gap-5">
            <ul className="divide-y divide-[var(--hairline)]">
              {active.academies.map((academy) => {
                const st = statusMeta(academy);
                return (
                  <li key={academy.slug} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <Link
                        href={`/a/${encodeURIComponent(academy.slug)}`}
                        className="font-semibold text-[16px] text-[var(--ink)] hover:text-[var(--accent)] hover:underline underline-offset-4"
                      >
                        {academy.name}
                      </Link>
                      <p className="text-[13px] text-[var(--ink-muted)] flex items-center gap-1.5 tabular-nums">
                        <span className={`status-dot ${st.dot}`} aria-hidden="true" />
                        <span>{st.label}</span>
                        <span>·</span>
                        <span>AI 6곳 중 {academy.aiModelsThisWeek}곳</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-auto">
                      <div className="text-right tabular-nums">
                        {academy.tuitionDisclosed ? (
                          <span className="text-[14px] font-semibold text-[var(--ink)]">
                            {formatKrwMan(academy.minKrw)}
                            {academy.maxKrw !== academy.minKrw ? ` ~ ${formatKrwMan(academy.maxKrw)}` : ''}
                          </span>
                        ) : (
                          <span className="text-[13px] font-medium text-[var(--caution)]">
                            공시 미기재
                          </span>
                        )}
                      </div>
                      <SaveToTourButton
                        compact
                        item={{
                          academySlug: academy.slug,
                          questionSlug: academy.questionSlug,
                          name: academy.name,
                          regionLabel: active.regionName,
                          subjectLabel: active.subjectLabel,
                          savedWeekStart: weekStart,
                          savedAiModelsThisWeek: academy.aiModelsThisWeek,
                          savedDisclosedMinKrw: academy.minKrw,
                          roadAddress: academy.roadAddress,
                          tel: academy.tel,
                          genrankEntityUrl: academy.genrankEntityUrl,
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-[12px] text-[var(--ink-muted)]">
                출처: GenRank.com · 교육부 나이스(NEIS)
              </span>
              <Link
                href={`/q/${active.slug}`}
                className="touch-target inline-flex items-center px-4 rounded-md bg-[var(--accent-tint)] text-[var(--accent)] font-semibold text-[14px] hover:bg-[var(--accent)] hover:text-[#faf9f6] transition-colors"
              >
                전체 대조표에서 거리·예산 필터링
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
