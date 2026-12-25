import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getCategoryDetail, getSnapshot } from '@/lib/snapshot-store';
import { SUBJECT_LEAVES, isAcademyLeaf } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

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
  const routeUrl = `${SITE_URL}/c/${leaf}`;
  const ogImage = `/c/${leaf}/opengraph-image`;
  const title = `전국 ${detail.subject.label} 지역별 공시 교습비·AI 추천 비교`;
  const description = `전국 ${detail.questions.length}개 지역의 ${detail.subject.label} AI 추천 현황과 교육부 나이스(NEIS) 공시 교습비 중앙값을 비교합니다. 출처: GenRank.com`;

  return {
    title,
    description,
    alternates: {
      canonical: routeUrl,
    },
    openGraph: buildRouteOpenGraph({
      title,
      description,
      url: routeUrl,
      images: [ogImage],
    }),
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
            전국 {detail.subject.label} 비교 ({detail.questions.length}개 지역)
          </h1>
          <a
            href={`https://www.genrank.com/ko-kr/c/${leaf}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] font-medium text-[var(--accent)] underline underline-offset-4 inline-flex items-center gap-1 hover:text-[var(--ink)]"
          >
            <span>GenRank 전국 순위</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
        <p className="text-[15px] text-[var(--ink-secondary)]">
          {detail.subject.description} · 측정 주 {snap.weekStart} · 출처: GenRank.com
        </p>

        <nav
          aria-label="과목 선택"
          className="flex items-center gap-1 overflow-x-auto border-b border-[var(--hairline)] pt-1"
        >
          {Object.values(SUBJECT_LEAVES).map((s) => {
            const active = s.key === leaf;
            return (
              <Link
                key={s.key}
                href={`/c/${s.key}`}
                aria-current={active ? 'page' : undefined}
                className={`touch-target px-3.5 text-[14px] whitespace-nowrap inline-flex items-center border-b-2 transition-colors ${
                  active
                    ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                    : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                {s.shortLabel}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="overflow-x-auto border border-[var(--hairline)] rounded-lg bg-[var(--surface)]">
        <table className="w-full text-left border-collapse min-w-[620px] text-[14px] tabular-nums">
          <thead>
            <tr className="border-b border-[var(--hairline)] bg-[var(--surface-subtle)]/60 text-[var(--ink-secondary)]">
              <th className="py-3 px-4 font-semibold">지역</th>
              <th className="py-3 px-3 font-semibold text-right">등록 일치</th>
              <th className="py-3 px-3 font-semibold text-right">공시 교습비 중앙값</th>
              <th className="py-3 px-3 font-semibold text-right">수강료 언급</th>
              <th className="py-3 px-3 font-semibold text-right">블로그·지도 출처</th>
              <th className="py-3 px-4 font-semibold text-right">출처</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {detail.questions.map((q) => {
              const matched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
              return (
                <tr key={q.slug} className="hover:bg-[var(--bg)] transition-colors">
                  <td className="py-3 px-4 font-semibold">
                    <Link
                      href={`/q/${q.slug}`}
                      className="text-[var(--ink)] hover:text-[var(--accent)] hover:underline underline-offset-4"
                    >
                      {q.regionName}
                    </Link>
                  </td>
                  <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                    {matched}/{q.academies.length}곳
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-[var(--ink)]">
                    {formatKrwMan(q.benchmark.medianKrw)}
                  </td>
                  <td className="py-3 px-3 text-right text-[var(--warn)] font-medium">
                    {q.priceMentionCount}/{q.validResponseCount}건
                  </td>
                  <td className="py-3 px-3 text-right text-[var(--ink-secondary)]">
                    {Math.round(q.citations.blogDirectoryRate * 100)}%
                  </td>
                  <td className="py-3 px-4 text-right">
                    <a
                      href={q.links.categoryRegionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--accent)] font-medium underline underline-offset-4 text-[13px]"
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
