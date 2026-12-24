'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { formatKrwMan } from '@/lib/accessibility';
import { filterAndSortRegions, type ReportSortKey } from '@/lib/report-table';
import type { RegionSummary } from '@/lib/types';
import { StateNotice } from './StateNotice';

interface ReportTableClientProps {
  regions: RegionSummary[];
}

export function ReportTableClient({ regions }: ReportTableClientProps) {
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<ReportSortKey>('default');

  const rows = useMemo(
    () => filterAndSortRegions(regions, query, sortKey),
    [regions, query, sortKey],
  );

  return (
    <section className="space-y-4">
      <div className="no-print flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3 flex-1 min-w-[260px]">
          <label className="block space-y-1 flex-1 min-w-[200px] max-w-sm">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">학군·교육청 검색</span>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="예: 강남, 수성, 부산"
                className="touch-target w-full rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--surface)] pl-9 pr-3 text-[15px]"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">정렬 기준</span>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as ReportSortKey)}
              className="touch-target rounded-md border border-[var(--hairline)] focus:border-[var(--accent)] bg-[var(--surface)] px-3 text-[14px]"
            >
              <option value="default">기본 순서</option>
              <option value="matchRate">나이스 일치율 높은 순</option>
              <option value="medianTuition">공시 중앙값 높은 순</option>
              <option value="priceMentionRate">AI 수강료 언급률 높은 순</option>
              <option value="academyCount">분석 학원 수 많은 순</option>
            </select>
          </label>
        </div>

        <p aria-live="polite" className="text-[13px] text-[var(--ink-secondary)] tabular-nums pb-2.5">
          전체 {regions.length}개 학군 중 <strong className="text-[var(--ink)]">{rows.length}개</strong> 표시
        </p>
      </div>

      {rows.length === 0 ? (
        <StateNotice
          kind="empty"
          title="일치하는 학군이 없습니다"
          description="다른 지역명이나 교육청 이름으로 검색해 보세요."
          actionLabel="검색 초기화"
          onReset={() => {
            setQuery('');
            setSortKey('default');
          }}
        />
      ) : (
        <div className="overflow-x-auto border border-[var(--hairline)] rounded-lg bg-[var(--surface)]">
          <table className="w-full text-left border-collapse min-w-[760px] text-[14px] tabular-nums">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)] whitespace-nowrap">
                <th className="sticky left-0 z-10 bg-[#f6f4ee] border-r border-[var(--hairline)] py-3 px-4 font-semibold">학군</th>
                <th className="py-3 px-3 font-semibold text-right">과목</th>
                <th className="py-3 px-3 font-semibold text-right">분석 학원</th>
                <th className="py-3 px-3 font-semibold text-right">나이스 일치율</th>
                <th className="py-3 px-3 font-semibold text-right">교습비 공개</th>
                <th className="py-3 px-3 font-semibold text-right">AI 수강료 언급</th>
                <th className="py-3 px-3 font-semibold text-right">공시 중앙값</th>
                <th className="py-3 px-4 font-semibold text-right">원문</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {rows.map((r) => {
                const matchPct =
                  r.academyCount > 0 ? Math.round((r.neisMatchedCount / r.academyCount) * 100) : 0;
                const disclosedPct =
                  r.neisMatchedCount > 0
                    ? Math.round((r.tuitionDisclosedCount / r.neisMatchedCount) * 100)
                    : 0;
                const deepLink = r.leaves[0]
                  ? `https://www.genrank.com/ko-kr/c/${encodeURIComponent(r.leaves[0])}/r/${encodeURIComponent(r.slug)}`
                  : 'https://www.genrank.com/ko-kr';
                return (
                  <tr key={r.slug} className="group hover:bg-[var(--bg)] transition-colors">
                    <td className="sticky left-0 z-10 bg-[var(--surface)] group-hover:bg-[var(--bg)] border-r border-[var(--hairline)] py-3 px-4 font-semibold whitespace-nowrap">
                      <Link
                        href={`/r/${r.slug}`}
                        className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline underline-offset-4"
                      >
                        {r.nameKo}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                      {r.questionCount}
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                      {r.academyCount}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <span className="w-12 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden inline-block">
                          <span
                            className="block h-full bg-[var(--accent)] rounded-full"
                            style={{ width: `${matchPct}%` }}
                          />
                        </span>
                        <span className="w-[74px] text-right">
                          {r.neisMatchedCount} ({matchPct}%)
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                      {r.tuitionDisclosedCount} ({disclosedPct}%)
                    </td>
                    <td className="py-3 px-3 text-right text-[var(--warn)] font-medium">
                      {r.priceMentionCount}/{r.validResponseCount}건
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[var(--ink)]">
                      {formatKrwMan(r.medianTuitionKrw)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <a
                        href={deepLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 whitespace-nowrap hover:text-[var(--ink)]"
                      >
                        GenRank ↗
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
