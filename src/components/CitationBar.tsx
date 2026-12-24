import type { CitationCategoryKey, CitationSummary } from '@/lib/types';

const BUCKET_META: Array<{ key: CitationCategoryKey; label: string; color: string }> = [
  { key: 'blogPortal', label: '블로그·포털', color: '#a83222' },
  { key: 'mapDirectory', label: '지도·학원목록', color: '#8a5209' },
  { key: 'videoSocial', label: '영상·SNS', color: '#5b5344' },
  { key: 'community', label: '커뮤니티', color: '#7a7265' },
  { key: 'officialOrMedia', label: '공공·언론', color: '#164234' },
  { key: 'other', label: '공식웹·기타', color: '#b8b0a0' },
];

interface CitationBarProps {
  citations: CitationSummary;
  weekStart: string;
  questionUrl: string;
  priceMentionCount: number;
  validResponseCount: number;
}

export function CitationBar({
  citations,
  weekStart,
  questionUrl,
  priceMentionCount,
  validResponseCount,
}: CitationBarProps) {
  const total = citations.totalCitations;
  const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return (
    <section className="border border-[var(--rule)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
        <h2 className="font-serif-ledger font-bold text-[18px] text-[var(--ink)]">
          AI 추천 근거 성분표
        </h2>
        <span className="text-[13px] text-[var(--muted)] tabular-nums">
          측정 주 {weekStart} · 출처:{' '}
          <a
            href={questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 text-[var(--chalk)] font-medium"
          >
            GenRank.com ↗
          </a>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[15px]">
        <div className="border border-[var(--rule)] bg-[var(--paper)] p-3">
          <p className="text-[13px] text-[var(--muted)]">AI 답변 중 수강료 금액 언급</p>
          <p className="font-bold text-[20px] tabular-nums mt-0.5 text-[var(--warn)]">
            {validResponseCount > 0 ? `${priceMentionCount} / ${validResponseCount}건` : '측정 답변 없음'}
          </p>
        </div>
        <div className="border border-[var(--rule)] bg-[var(--paper)] p-3">
          <p className="text-[13px] text-[var(--muted)]">블로그·지도·목록 의존 비율</p>
          <p className="font-bold text-[20px] tabular-nums mt-0.5 text-[var(--ink)]">
            {total > 0 ? `${Math.round(citations.blogDirectoryRate * 100)}%` : '인용 없음'}
            <span className="text-[13px] font-normal text-[var(--muted)] ml-1.5">
              (공공 출처 {citations.publicCitationCount}건)
            </span>
          </p>
        </div>
      </div>

      {total > 0 ? (
        <>
          <div
            className="flex w-full h-5 overflow-hidden border border-[var(--ink)]"
            role="img"
            aria-label={`인용 출처 총 ${total}건 중 블로그 및 지도 목록 ${Math.round(citations.blogDirectoryRate * 100)}%`}
          >
            {BUCKET_META.map((b) => {
              const count = citations.buckets[b.key];
              if (count === 0) return null;
              const width = (count / total) * 100;
              return (
                <div
                  key={b.key}
                  style={{ width: `${width}%`, backgroundColor: b.color }}
                  title={`${b.label}: ${count}건 (${pct(count)}%)`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[var(--ink)]">
            {BUCKET_META.map((b) => {
              const count = citations.buckets[b.key];
              if (count === 0) return null;
              return (
                <span key={b.key} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className="inline-block w-3 h-3 border border-[var(--ink)]/30"
                    style={{ backgroundColor: b.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {b.label} <strong>{count}건</strong> ({pct(count)}%)
                  </span>
                </span>
              );
            })}
          </div>

          {citations.topDomains.length > 0 && (
            <div className="pt-2 border-t border-[var(--rule)]">
              <p className="text-[13px] text-[var(--muted)] mb-2">자주 인용된 상위 도메인</p>
              <div className="flex flex-wrap gap-2">
                {citations.topDomains.slice(0, 6).map((d) => (
                  <span
                    key={d.domain}
                    className="inline-flex items-center gap-1.5 border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1 text-[13px] tabular-nums"
                  >
                    <span className="font-medium text-[var(--ink)]">{d.domain}</span>
                    <span className="text-[var(--muted)]">{d.count}건</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <p className="text-[14px] text-[var(--muted)]">
          이번 주 측정 응답에 외부 인용 링크가 기록되지 않았습니다.
        </p>
      )}
    </section>
  );
}
