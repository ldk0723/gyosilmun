import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getCategoryDetail, getSnapshot } from '@/lib/snapshot-store';
import { SUBJECT_LEAVES, isAcademyLeaf } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ leaf: string }>;
}): Promise<Metadata> {
  const { leaf } = await params;
  if (!isAcademyLeaf(leaf)) return { title: '과목을 찾을 수 없습니다' };
  const detail = getCategoryDetail(leaf);
  if (!detail?.subject) return { title: '과목을 찾을 수 없습니다' };
  return {
    title: `전국 ${detail.subject.label} 지역별 공시 교습비·AI 추천 비교`,
    description: `전국 ${detail.questions.length}개 지역의 ${detail.subject.label} AI 추천 현황과 교육부 나이스(NEIS) 공시 교습비 중앙값을 비교합니다. 출처: GenRank.com`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ leaf: string }>;
}) {
  const { leaf } = await params;
  if (!isAcademyLeaf(leaf)) notFound();
  const detail = getCategoryDetail(leaf);
  if (!detail || !detail.subject) notFound();
  const snap = getSnapshot();

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="space-y-2 border-b-2 border-[var(--ink)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[13px] text-[var(--muted)] tabular-nums">
            측정 주 {snap.weekStart} · 출처: GenRank.com
          </p>
          <a
            href={`https://www.genrank.com/ko-kr/c/${leaf}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-semibold text-[var(--chalk)] underline underline-offset-4 inline-flex items-center gap-1"
          >
            <span>GenRank 전국 순위</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
        <h1 className="font-serif-ledger font-bold text-[28px] sm:text-[34px] text-[var(--ink)]">
          전국 {detail.subject.label} 비교 ({detail.questions.length}개 지역)
        </h1>
        <p className="text-[15px] text-[var(--muted)]">{detail.subject.description}</p>

        <div className="flex flex-wrap gap-1.5 pt-2">
          {Object.values(SUBJECT_LEAVES).map((s) => (
            <Link
              key={s.key}
              href={`/c/${s.key}`}
              className={`touch-target px-3 text-[14px] font-medium inline-flex items-center border ${
                s.key === leaf
                  ? 'border-[var(--chalk)] bg-[var(--chalk)] text-[#f6f3ec]'
                  : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]'
              }`}
            >
              {s.shortLabel}
            </Link>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border-2 border-[var(--ink)] bg-[var(--surface)]">
        <table className="w-full text-left border-collapse min-w-[600px] text-[14px] tabular-nums">
          <thead>
            <tr className="border-b-2 border-[var(--ink)] bg-[var(--paper)]">
              <th className="py-3 px-3 font-bold">지역</th>
              <th className="py-3 px-3 font-bold text-right">등록 일치</th>
              <th className="py-3 px-3 font-bold text-right">공시 교습비 중앙값</th>
              <th className="py-3 px-3 font-bold text-right">수강료 언급</th>
              <th className="py-3 px-3 font-bold text-right">블로그·지도 출처</th>
              <th className="py-3 px-3 font-bold text-right">출처</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--rule)]">
            {detail.questions.map((q) => {
              const matched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
              return (
                <tr key={q.slug} className="hover:bg-[var(--paper)]/70">
                  <td className="py-3 px-3 font-semibold">
                    <Link
                      href={`/q/${q.slug}`}
                      className="text-[var(--ink)] underline underline-offset-4 hover:text-[var(--chalk)]"
                    >
                      {q.regionName}
                    </Link>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {matched}/{q.academies.length}곳
                  </td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatKrwMan(q.benchmark.medianKrw)}
                  </td>
                  <td className="py-3 px-3 text-right text-[var(--warn)]">
                    {q.priceMentionCount}/{q.validResponseCount}건
                  </td>
                  <td className="py-3 px-3 text-right">
                    {Math.round(q.citations.blogDirectoryRate * 100)}%
                  </td>
                  <td className="py-3 px-3 text-right">
                    <a
                      href={q.links.categoryRegionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--chalk)] underline underline-offset-2 text-[13px]"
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
    </div>
  );
}
