import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getRegionDetail, getSnapshot } from '@/lib/snapshot-store';
import { getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';

import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ region: string }>;
}): Promise<Metadata> {
  const { region } = await params;
  const detail = getRegionDetail(region);
  if (!detail) return { title: '지역을 찾을 수 없습니다' };
  const routeUrl = `${SITE_URL}/r/${region}`;
  const ogImage = `/r/${region}/opengraph-image`;
  const title = `${detail.region.nameKo} 학원 AI 추천 검증`;
  const description = `${detail.region.nameKo}의 AI 추천 과목 ${detail.questions.length}개(${detail.region.academyCount}개 학원) 교육청 등록·공시 교습비·출처 검증 목록. 출처: GenRank.com`;

  return {
    title,
    description,
    alternates: {
      canonical: routeUrl,
    },
    openGraph: buildRouteOpenGraph({
      title: `${detail.region.nameKo} AI 추천 학원 검증표`,
      description,
      url: routeUrl,
      images: [ogImage],
    }),
    twitter: {
      card: 'summary_large_image',
      title: `${detail.region.nameKo} AI 추천 학원 검증표`,
      description,
      images: [ogImage],
    },
  };
}

export default async function RegionPage({
  params,
}: {
  params: Promise<{ region: string }>;
}) {
  const { region } = await params;
  const detail = getRegionDetail(region);
  if (!detail) notFound();
  const snap = getSnapshot();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="space-y-2 pb-6 border-b border-[var(--hairline)]">
        <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
          {detail.region.nameKo} AI 추천 학원 검증표
        </h1>
        <p className="text-[14px] text-[var(--ink-secondary)] tabular-nums">
          {detail.region.officeName} · 측정 주 {snap.weekStart} · 출처: GenRank.com
        </p>
      </div>

      {/* 4-cell summary strip */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-[var(--hairline)] tabular-nums">
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">측정 과목</dt>
          <dd className="text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]">
            {detail.questions.length}개
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">분석 학원</dt>
          <dd className="text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]">
            {detail.region.academyCount}곳
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">등록 일치</dt>
          <dd className="text-[26px] font-bold tracking-[-0.02em] text-[var(--accent)]">
            {detail.region.neisMatchedCount}곳
          </dd>
        </div>
        <div className="space-y-1">
          <dt className="text-[12px] text-[var(--ink-muted)]">공시 공개</dt>
          <dd className="text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)]">
            {detail.region.tuitionDisclosedCount}곳
          </dd>
        </div>
      </dl>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {detail.questions.map((q) => {
          const subject = getSubjectMeta(q.leafKey);
          const matched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
          return (
            <article
              key={q.slug}
              className="bg-[var(--surface)] border border-[var(--hairline)] hover:border-[var(--hairline-strong)] rounded-lg p-5 space-y-4 transition-colors"
            >
              <Link href={`/q/${q.slug}`} className="block group">
                <h2 className="font-bold text-[19px] text-[var(--ink)] tracking-[-0.02em] group-hover:text-[var(--accent)] group-hover:underline underline-offset-4">
                  {subject?.label ?? q.leafKey}
                </h2>
              </Link>
              <dl className="grid grid-cols-2 gap-3 text-[14px] tabular-nums border-y border-[var(--hairline)] py-3">
                <div className="space-y-0.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">등록 일치</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {matched} / {q.academies.length}곳
                  </dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">공시 중앙값</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {formatKrwMan(q.benchmark.medianKrw)}
                  </dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">수강료 언급</dt>
                  <dd className="font-semibold text-[var(--warn)]">
                    {q.priceMentionCount} / {q.validResponseCount}건
                  </dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-[12px] text-[var(--ink-muted)]">블로그·지도 출처</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {Math.round(q.citations.blogDirectoryRate * 100)}%
                  </dd>
                </div>
              </dl>
              <div className="flex items-center justify-between text-[13px]">
                <Link
                  href={`/q/${q.slug}`}
                  className="font-semibold text-[var(--accent)] underline underline-offset-4 hover:text-[var(--ink)]"
                >
                  검증표 열기
                </Link>
                <a
                  href={q.links.categoryRegionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--ink-muted)] hover:text-[var(--accent)] underline underline-offset-4"
                >
                  GenRank 지역 순위 ↗
                </a>
              </div>
            </article>
          );
        })}
      </section>

      <section className="border-t border-[var(--hairline)] pt-6 space-y-3">
        <h2 className="font-bold text-[17px] text-[var(--ink)]">다른 학군 둘러보기</h2>
        <div className="flex flex-wrap gap-1.5">
          {snap.regions.map((r) => (
            <Link
              key={r.slug}
              href={`/r/${r.slug}`}
              aria-current={r.slug === region ? 'page' : undefined}
              className={`touch-target px-3 rounded-md text-[13px] inline-flex items-center transition-colors ${
                r.slug === region
                  ? 'bg-[var(--accent)] text-[#faf9f6] font-semibold'
                  : 'border border-[var(--hairline)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:border-[var(--hairline-strong)]'
              }`}
            >
              {r.shortName}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
