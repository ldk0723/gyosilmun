import type {
  CitationCategoryKey,
  CitationDomainStat,
  CitationSummary,
  GenRankRawResponse,
  QuestionLinks,
} from './types.ts';

const PRICE_MENTION_RE =
  /(?:월\s*)?\d{1,3}(?:,\d{3})+\s*원|(?:[1-9]\d{3,})\s*원|\d+(?:\.\d+)?\s*만\s*원|\d+\s*만\s*~\s*\d+\s*만|\d+\s*천\s*원/g;

const NON_TUITION_CONTEXT_RE = /(장학금|국비지원|내일배움카드|할인|이벤트|체험\s*수업|원데이|환급|지원금)/;

export function hasConcretePriceMention(text: string | null | undefined): boolean {
  if (!text) return false;
  PRICE_MENTION_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = PRICE_MENTION_RE.exec(text)) !== null) {
    const start = Math.max(0, m.index - 18);
    const end = Math.min(text.length, m.index + m[0].length + 18);
    const context = text.slice(start, end);
    if (NON_TUITION_CONTEXT_RE.test(context)) continue;
    return true;
  }
  return false;
}

export function classifyCitationBucket(
  domainRaw: string | null | undefined,
  apiTypeRaw: string | null | undefined,
): CitationCategoryKey {
  const domain = (domainRaw ?? '').toLowerCase();
  const apiType = (apiTypeRaw ?? '').toLowerCase();

  if (
    domain.includes('blog.naver.com') ||
    domain.includes('tistory.com') ||
    domain.includes('post.naver.com') ||
    domain.includes('brunch.co.kr') ||
    domain.includes('cafe.naver.com') ||
    apiType === 'portal'
  ) {
    return 'blogPortal';
  }
  if (
    domain.includes('map.naver.com') ||
    domain.includes('place.naver.com') ||
    domain.includes('map.kakao.com') ||
    domain.includes('prompie.com') ||
    domain.includes('hakwonsin') ||
    domain.includes('classup.io') ||
    apiType === 'directory'
  ) {
    return 'mapDirectory';
  }
  if (
    domain.includes('kin.naver.com') ||
    domain.includes('dcinside.com') ||
    domain.includes('fmkorea.com') ||
    domain.includes('clien.net') ||
    apiType === 'community'
  ) {
    return 'community';
  }
  if (
    domain.endsWith('.go.kr') ||
    domain.includes('neis.go.kr') ||
    apiType === 'public' ||
    apiType === 'media' ||
    apiType === 'reference'
  ) {
    return 'officialOrMedia';
  }
  if (
    domain.includes('youtube.com') ||
    domain.includes('youtu.be') ||
    domain.includes('instagram.com') ||
    apiType === 'social'
  ) {
    return 'videoSocial';
  }
  return 'other';
}

export function analyzeQuestionResponses(responses: GenRankRawResponse[]): {
  validResponseCount: number;
  priceMentionCount: number;
  citations: CitationSummary;
} {
  const buckets: Record<CitationCategoryKey, number> = {
    blogPortal: 0,
    mapDirectory: 0,
    community: 0,
    officialOrMedia: 0,
    videoSocial: 0,
    other: 0,
  };
  const domainCounts = new Map<string, { bucket: CitationCategoryKey; count: number }>();

  let validResponseCount = 0;
  let priceMentionCount = 0;
  let totalCitations = 0;
  let publicCitationCount = 0;

  for (const res of responses) {
    if (res.status !== 'ok' && !res.response_text?.trim()) continue;
    validResponseCount += 1;

    if (hasConcretePriceMention(res.response_text)) {
      priceMentionCount += 1;
    }

    const seenKeys = new Set<string>();
    for (const cit of res.citations ?? []) {
      const domain = (cit.domain ?? '').toLowerCase().trim();
      const url = (cit.url ?? '').trim();
      const dedupeKey = url || `${domain}|${cit.type ?? ''}`;
      if (!domain || seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const bucket = classifyCitationBucket(domain, cit.type);
      buckets[bucket] += 1;
      totalCitations += 1;
      if (domain.endsWith('.go.kr') || cit.type === 'public') {
        publicCitationCount += 1;
      }

      const prev = domainCounts.get(domain);
      if (prev) {
        prev.count += 1;
      } else {
        domainCounts.set(domain, { bucket, count: 1 });
      }
    }
  }

  const topDomains: CitationDomainStat[] = [...domainCounts.entries()]
    .map(([domain, info]) => ({ domain, bucket: info.bucket, count: info.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const blogDirectoryRate =
    totalCitations > 0 ? (buckets.blogPortal + buckets.mapDirectory) / totalCitations : 0;

  return {
    validResponseCount,
    priceMentionCount,
    citations: {
      totalCitations,
      buckets,
      blogDirectoryRate: Number(blogDirectoryRate.toFixed(4)),
      publicCitationCount,
      topDomains,
    },
  };
}

export function buildGenRankLinks(opts: {
  questionSlug?: string;
  leafKey: string;
  regionSlug: string;
  entitySlug?: string;
}): QuestionLinks & { entityUrl?: string } {
  const base = 'https://www.genrank.com/ko-kr';
  const result: QuestionLinks & { entityUrl?: string } = {
    questionUrl: opts.questionSlug
      ? `${base}/q/${encodeURIComponent(opts.questionSlug)}`
      : `${base}/c/${encodeURIComponent(opts.leafKey)}/r/${encodeURIComponent(opts.regionSlug)}`,
    categoryRegionUrl: `${base}/c/${encodeURIComponent(opts.leafKey)}/r/${encodeURIComponent(opts.regionSlug)}`,
    categoryUrl: `${base}/c/${encodeURIComponent(opts.leafKey)}`,
  };
  if (opts.entitySlug) {
    result.entityUrl = `${base}/e/${encodeURIComponent(opts.entitySlug)}`;
  }
  return result;
}
