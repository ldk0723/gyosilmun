import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import { getRegionDetail, getSnapshot } from '@/lib/snapshot-store';
import { getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ region: string }>;
}): Promise<Metadata> {
  const { region } = await params;
  const detail = getRegionDetail(region);
  if (!detail) return { title: '지역을 찾을 수 없습니다' };
  return {
    title: `${detail.region.nameKo} 학원 AI 추천 검증`,
    description: `${detail.region.nameKo}의 AI 추천 과목 ${detail.questions.length}개(${detail.region.academyCount}개 학원) 교육청 등록·공시 교습비·출처 검증 목록. 출처: GenRank.com`,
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
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="space-y-2 border-b-2 border-[var(--ink)] pb-4">
        <p className="text-[13px] text-[var(--muted)] tabular-nums">
          {detail.region.officeName} · 측정 주 {snap.weekStart} · 출처: GenRank.com
        </p>
        <h1 className="font-serif-ledger font-bold text-[28px] sm:text-[34px] text-[var(--ink)]">
          {detail.region.nameKo} AI 추천 학원 검증표
        </h1>
        <p className="text-[15px] text-[var(--muted)] tabular-nums">
          측정 과목 {detail.questions.length}개 · 분석 학원 {detail.region.academyCount}곳 · 교육청 등록 일치{' '}
          {detail.region.neisMatchedCount}곳 · 공시 교습비 공개 {detail.region.tuitionDisclosedCount}곳
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {detail.questions.map((q) => {
          const subject = getSubjectMeta(q.leafKey);
          const matched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
          return (
            <article
              key={q.slug}
              className="border-2 border-[var(--ink)]/25 hover:border-[var(--chalk)] bg-[var(--surface)] p-5 space-y-3 transition-colors"
            >
              <Link href={`/q/${q.slug}`} className="flex items-center justify-between gap-2 group">
                <h2 className="font-bold text-[19px] text-[var(--ink)] group-hover:underline underline-offset-4">
                  {subject?.label ?? q.leafKey}
                </h2>
                <ArrowRight className="w-5 h-5 text-[var(--chalk)]" aria-hidden="true" />
              </Link>
              <dl className="grid grid-cols-2 gap-2 text-[14px] tabular-nums border-t border-[var(--rule)] pt-2.5">
                <div>
                  <dt className="text-[12px] text-[var(--muted)]">등록 일치</dt>
                  <dd className="font-bold">
                    {matched} / {q.academies.length}곳
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--muted)]">공시 중앙값</dt>
                  <dd className="font-bold">{formatKrwMan(q.benchmark.medianKrw)}</dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--muted)]">수강료 언급</dt>
                  <dd className="font-bold text-[var(--warn)]">
                    {q.priceMentionCount} / {q.validResponseCount}건
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] text-[var(--muted)]">블로그·지도 출처</dt>
                  <dd className="font-bold">{Math.round(q.citations.blogDirectoryRate * 100)}%</dd>
                </div>
              </dl>
              <div className="pt-2 border-t border-[var(--rule)] flex items-center justify-between text-[13px]">
                <Link href={`/q/${q.slug}`} className="font-semibold text-[var(--chalk)] underline underline-offset-2">
                  검증표 열기
                </Link>
                <a
                  href={q.links.categoryRegionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--muted)] hover:text-[var(--chalk)] underline underline-offset-2"
                >
                  GenRank 지역 순위 ↗
                </a>
              </div>
            </article>
          );
        })}
      </section>

      <section className="border-t border-[var(--rule)] pt-5 space-y-3">
        <h2 className="font-serif-ledger font-bold text-[18px]">다른 학군 둘러보기</h2>
        <div className="flex flex-wrap gap-1.5">
          {snap.regions.map((r) => (
            <Link
              key={r.slug}
              href={`/r/${r.slug}`}
              className={`touch-target px-3 text-[14px] inline-flex items-center border ${
                r.slug === region
                  ? 'border-[var(--chalk)] bg-[var(--chalk)] text-[#f6f3ec]'
                  : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]'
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
