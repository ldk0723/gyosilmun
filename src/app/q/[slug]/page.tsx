import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getQuestionBySlug, getRegionDetail } from '@/lib/snapshot-store';
import { getRegionMeta, getSubjectMeta } from '@/lib/regions-map';
import { formatKrwMan } from '@/lib/accessibility';
import { QuestionFilterClient } from '@/components/QuestionFilterClient';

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

  return {
    title: `${region?.nameKo ?? q.regionSlug} ${subject?.label ?? q.leafKey} AI 추천 검증`,
    description: `${q.weekStart} 기준 AI 6곳이 추천한 ${region?.nameKo ?? ''} ${subject?.label ?? ''} ${q.academies.length}곳 중 교육청 등록 확인 ${matched}곳, 공시 교습비 중앙값 ${formatKrwMan(q.benchmark.medianKrw)}. 출처: GenRank.com`,
    openGraph: {
      title: `${region?.nameKo ?? q.regionSlug} ${subject?.label ?? q.leafKey} — 등록증·교습비·거리 검증`,
      description: `AI 답변 수강료 언급 ${q.priceMentionCount}/${q.validResponseCount}건 · 블로그·지도 출처 ${Math.round(q.citations.blogDirectoryRate * 100)}%.`,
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
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Breadcrumb & headline */}
      <div className="space-y-2">
        <nav aria-label="경로" className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
          <Link href="/" className="hover:underline">
            홈
          </Link>
          <span>/</span>
          <Link href={`/r/${question.regionSlug}`} className="hover:underline">
            {regionMeta?.nameKo ?? question.regionSlug}
          </Link>
          <span>/</span>
          <Link href={`/c/${question.leafKey}`} className="hover:underline">
            {subjectMeta?.label ?? question.leafKey}
          </Link>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-serif-ledger font-bold text-[25px] sm:text-[32px] leading-tight text-[var(--ink)]">
            {regionMeta?.nameKo ?? question.regionSlug} {subjectMeta?.label ?? question.leafKey}
          </h1>
          <div className="flex flex-wrap gap-3 text-[13px]">
            <a
              href={question.links.questionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--chalk)] font-semibold underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>GenRank 질문 원문</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href={question.links.categoryRegionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--chalk)] font-medium underline underline-offset-4 inline-flex items-center gap-1"
            >
              <span>지역 순위 ↗</span>
            </a>
          </div>
        </div>

        <p className="text-[15px] text-[var(--muted)]">
          측정 질문: &ldquo;{question.text}&rdquo; · 측정 주 {question.weekStart} · 방법론 v{question.methodologyVersion}
        </p>

        {/* Sibling subject tabs in same region */}
        {regionDetail && regionDetail.questions.length > 1 && (
          <div className="no-print flex flex-wrap gap-1.5 pt-1">
            {regionDetail.questions.map((sibling) => {
              const sLabel = getSubjectMeta(sibling.leafKey)?.shortLabel ?? sibling.leafKey;
              const active = sibling.slug === question.slug;
              return (
                <Link
                  key={sibling.slug}
                  href={`/q/${sibling.slug}`}
                  className={`touch-target px-3 text-[14px] font-medium inline-flex items-center border ${
                    active
                      ? 'border-[var(--chalk)] bg-[var(--chalk)] text-[#f6f3ec]'
                      : 'border-[var(--rule)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]'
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

      {/* Link to live paste check */}
      <section className="no-print border border-[var(--rule)] bg-[var(--paper)] p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[var(--ink)]">
          직접 받은 ChatGPT·네이버 AI 추천 목록에 다른 학원이 있나요? 붙여 넣어 실시간으로 대조해 보세요.
        </p>
        <Link
          href={`/check?region=${question.regionSlug}`}
          className="touch-target px-4 py-2 border-2 border-[var(--ink)] bg-[var(--surface)] font-semibold text-[14px] hover:bg-[var(--chalk-soft)] inline-flex items-center"
        >
          내 답변 복붙 검증 →
        </Link>
      </section>
    </div>
  );
}
