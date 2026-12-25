import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getQuestionBySlug, getRegionDetail } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { QuestionFilterClient } from '@/components/QuestionFilterClient';

import { SITE_URL, buildRouteOpenGraph } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);
  if (!q) return { title: '페이지를 찾을 수 없습니다' };
  const region = getRegionMeta(q.regionSlug);
  const subject = getSubjectMeta(q.leafKey);
  const matched = q.academies.filter((a) => a.neis.status !== 'unmatched').length;
  const routeUrl = `${SITE_URL}/q/${slug}`;
  const ogImage = `/q/${slug}/opengraph-image`;
  const ogTitle = `${region?.nameKo ?? q.regionSlug} ${subject?.label ?? q.leafKey} — 등록증·교습비·거리 검증`;
  const ogDescription = `AI 답변 수강료 언급 ${q.priceMentionCount}/${q.validResponseCount}건 · 블로그·지도 출처 ${Math.round(q.citations.blogDirectoryRate * 100)}%.`;

  return {
    title: `${region?.nameKo ?? q.regionSlug} ${subject?.label ?? q.leafKey} AI 추천 검증`,
    description: `${q.weekStart} 기준 AI 6곳이 추천한 ${region?.nameKo ?? ''} ${subject?.label ?? ''} ${q.academies.length}곳 중 교육청 등록 확인 ${matched}곳, 공시 교습비 중앙값 ${formatKrwMan(q.benchmark.medianKrw)}. 출처: GenRank.com`,
    alternates: {
      canonical: routeUrl,
    },
    openGraph: buildRouteOpenGraph({
      title: ogTitle,
      description: ogDescription,
      url: routeUrl,
      images: [ogImage],
    }),
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
  };
}

export default async function QuestionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ budget?: string; state?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const question = getQuestionBySlug(slug);
  if (!question) notFound();

  const regionMeta = getRegionMeta(question.regionSlug);
  const subjectMeta = getSubjectMeta(question.leafKey);
  const regionDetail = getRegionDetail(question.regionSlug);

  const rawBudget = sp.budget ? Number.parseInt(sp.budget, 10) : NaN;
  const initialBudgetKrw = Number.isFinite(rawBudget) && rawBudget > 0 ? rawBudget : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Breadcrumb & headline */}
      <div className="space-y-3">
        <nav aria-label="경로" className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--ink-muted)]">
          <Link href="/" className="hover:text-[var(--ink)] hover:underline underline-offset-4">
            홈
          </Link>
          <span>/</span>
          <Link href={`/r/${question.regionSlug}`} className="hover:text-[var(--ink)] hover:underline underline-offset-4">
            {regionMeta?.nameKo ?? question.regionSlug}
          </Link>
          <span>/</span>
          <Link href={`/c/${question.leafKey}`} className="hover:text-[var(--ink)] hover:underline underline-offset-4">
            {subjectMeta?.label ?? question.leafKey}
          </Link>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="display-heading text-[28px] sm:text-[36px] text-[var(--ink)]">
            {regionMeta?.nameKo ?? question.regionSlug} {subjectMeta?.label ?? question.leafKey}
          </h1>
          <div className="flex flex-wrap gap-4 text-[13px]">
            <a
              href={question.links.questionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] font-medium underline underline-offset-4 inline-flex items-center gap-1 hover:text-[var(--ink)]"
            >
              <span>GenRank 질문 원문</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href={question.links.categoryRegionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--accent)] font-medium underline underline-offset-4 hover:text-[var(--ink)]"
            >
              지역 순위 ↗
            </a>
          </div>
        </div>

        <p className="text-[14px] text-[var(--ink-secondary)]">
          측정 질문: &ldquo;{question.text}&rdquo; · 측정 주 {question.weekStart} · 방법론 v{question.methodologyVersion}
        </p>

        {/* Underline sibling subject tabs */}
        {regionDetail && regionDetail.questions.length > 1 && (
          <div
            className="no-print flex items-center gap-1 overflow-x-auto border-b border-[var(--hairline)] pt-1"
            role="navigation"
            aria-label="같은 학군 다른 과목"
          >
            {regionDetail.questions.map((sibling) => {
              const sLabel = getSubjectMeta(sibling.leafKey)?.shortLabel ?? sibling.leafKey;
              const active = sibling.slug === question.slug;
              return (
                <Link
                  key={sibling.slug}
                  href={`/q/${sibling.slug}`}
                  aria-current={active ? 'page' : undefined}
                  className={`touch-target px-3.5 text-[14px] whitespace-nowrap inline-flex items-center border-b-2 transition-colors ${
                    active
                      ? 'border-[var(--accent)] text-[var(--ink)] font-semibold'
                      : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {sLabel}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <QuestionFilterClient
        question={question}
        regionLabel={regionMeta?.shortName ?? question.regionSlug}
        subjectLabel={subjectMeta?.label ?? question.leafKey}
        landmarks={
          regionMeta?.landmarks ?? [
            {
              name: `${regionMeta?.shortName ?? '지역'} 중심`,
              lat: regionMeta?.centerLat ?? 37.5,
              lng: regionMeta?.centerLng ?? 127.0,
            },
          ]
        }
        initialBudgetKrw={initialBudgetKrw}
        forcedState={sp.state}
      />

      {/* Quiet CTA strip linking to live paste check */}
      <section className="no-print border-t border-[var(--hairline)] pt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[15px] text-[var(--ink-secondary)]">
          직접 받은 ChatGPT·네이버 AI 추천 목록에 다른 학원이 있나요? 붙여 넣어 실시간으로 대조해 보세요.
        </p>
        <Link
          href={`/check?region=${question.regionSlug}`}
          className="touch-target px-4 rounded-md border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--ink)] font-semibold text-[14px] hover:border-[var(--ink)] inline-flex items-center transition-colors"
        >
          내 답변 복붙 검증
        </Link>
      </section>
    </div>
  );
}
