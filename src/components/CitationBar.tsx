import type { CitationCategoryKey, CitationSummary } from '@/lib/types';

const BUCKET_META: Array<{ key: CitationCategoryKey; label: string; color: string }> = [
  { key: 'blogPortal', label: '블로그·포털', color: '#b23322' },
  { key: 'mapDirectory', label: '지도·학원목록', color: '#b06e12' },
  { key: 'videoSocial', label: '영상·SNS', color: '#5c615d' },
  { key: 'community', label: '커뮤니티', color: '#8a8f8b' },
  { key: 'officialOrMedia', label: '공공·언론', color: '#144535' },
  { key: 'other', label: '공식웹·기타', color: '#d2cec2' },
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
    <section className="bg-[var(--surface)] border border-[var(--hairline)] rounded-lg p-5 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold text-[16px] text-[var(--ink)] tracking-[-0.015em]">
          AI 추천 근거 성분표
        </h2>
        <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
          {weekStart} ·{' '}
          <a
            href={questionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 text-[var(--accent)] font-medium"
          >
            GenRank.com ↗
          </a>
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4 tabular-nums">
        <div className="space-y-0.5">
          <dt className="text-[12px] text-[var(--ink-muted)]">수강료 금액 언급</dt>
          <dd className="font-bold text-[18px] text-[var(--warn)]">
            {validResponseCount > 0 ? `${priceMentionCount} / ${validResponseCount}건` : '측정 없음'}
          </dd>
        </div>
        <div className="space-y-0.5">
          <dt className="text-[12px] text-[var(--ink-muted)]">블로그·지도·목록</dt>
          <dd className="font-bold text-[18px] text-[var(--ink)]">
            {total > 0 ? `${Math.round(citations.blogDirectoryRate * 100)}%` : '인용 없음'}
            <span className="text-[12px] font-normal text-[var(--ink-muted)] ml-1.5">
              공공 {citations.publicCitationCount}건
            </span>
          </dd>
        </div>
      </dl>

      {total > 0 ? (
        <div className="space-y-3">
          <div
            className="flex w-full h-2.5 rounded-full overflow-hidden bg-[var(--surface-subtle)]"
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

          <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[12px] text-[var(--ink-secondary)]">
            {BUCKET_META.map((b) => {
              const count = citations.buckets[b.key];
              if (count === 0) return null;
              return (
                <span key={b.key} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className="status-dot"
                    style={{ backgroundColor: b.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {b.label} <strong className="text-[var(--ink)] font-semibold">{count}</strong> ({pct(count)}%)
                  </span>
                </span>
              );
            })}
          </div>

          {citations.topDomains.length > 0 && (
            <div className="pt-2.5 border-t border-[var(--hairline)] flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span className="shrink-0">상위 도메인:</span>
              {citations.topDomains.slice(0, 5).map((d) => (
                <span key={d.domain} className="text-[var(--ink-secondary)]">
                  {d.domain} <strong className="text-[var(--ink)] font-medium">{d.count}</strong>
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="text-[13px] text-[var(--ink-muted)]">
          이번 주 측정 응답에 외부 인용 링크가 기록되지 않았습니다.
        </p>
      )}
    </section>
  );
}
