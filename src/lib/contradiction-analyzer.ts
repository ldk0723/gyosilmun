import { extractCoreStem } from './neis-matcher.ts';
import type {
  AcademyEntry,
  NeisMatchResult,
  NeisMatchStatus,
  ResponseExcerpt,
  SnapshotData,
  SubjectLeafKey,
} from './types.ts';

export type ContradictionKind = 'scale_gap' | 'age_gap';

export interface InlineClaimGap {
  kind: ContradictionKind;
  claimKeyword: string;
  neisFactLabel: string;
  advice: string;
}

export interface ExcerptClaimGap extends InlineClaimGap {
  modelId: string;
  modelName: string;
  excerptSentence: string;
}

export interface ClaimContradiction extends ExcerptClaimGap {
  questionSlug: string;
  academySlug: string;
  academyName: string;
  regionSlug: string;
  leafKey: SubjectLeafKey;
  dailyCapacity: number | null;
  yearsOpen: number | null;
  estblYmd: string | null;
  genrankQuestionUrl: string;
  genrankEntityUrl: string;
}

export interface ConsensusBlindspotSummary {
  thresholdModels: number;
  totalHighConsensus: number;
  undisclosedCount: number;
  undisclosedRate: number;
  unmatchedCount: number;
  unmatchedRate: number;
  examples: Array<{
    academySlug: string;
    academyName: string;
    questionSlug: string;
    aiModelsThisWeek: number;
    neisStatus: NeisMatchStatus;
    genrankEntityUrl: string;
  }>;
}

export interface TuitionSpreadItem {
  questionSlug: string;
  academySlug: string;
  academyName: string;
  regionSlug: string;
  minKrw: number;
  maxKrw: number;
  ratio: number;
  genrankEntityUrl: string;
}

export interface ModelBiasRow {
  modelId: string;
  modelName: string;
  totalMentions: number;
  neisMatchRate: number;
  priceMentionExcerptRate: number;
  largeScaleRate: number;
}

export interface SnapshotDiscoveries {
  contradictions: ClaimContradiction[];
  consensusBlindspot: ConsensusBlindspotSummary;
  tuitionSpreads: TuitionSpreadItem[];
  modelBiases: ModelBiasRow[];
}

const SEGMENT_SPLIT_RE = /(?<=[.!?\n])\s+|\s*[-*•]\s+\*\*|\|\s*\||\n+/;
const DISCLAIMER_RE = /홍보|어렵습니다|확인해야|주의/;
const SCALE_CLAIM_RE = /소수\s*정예|소규모\s*수업|소수\s*반|1:1\s*맞춤|일대일/;
const AGE_CLAIM_RE =
  /(?:오랜\s*전통|전통\s*있는|수십\s*년|(?:19|20)\d{2}년(?:에\s*문을|부터|\s*개원)|(?:10|15|20|30)년\s*(?:이상|넘게|경력))/g;
const CLAIMED_YEAR_RE = /((?:19|20)\d{2})/;

const SCALE_ADVICE =
  '대형 학원 안의 소수 정원 반인지, 실제 한 반 평균 인원과 담임 강사 비율을 상담에서 확인해 보세요.';
const AGE_ADVICE =
  '사업자·법인 변경이나 이전 재등록 여부와 현재 강사진 평균 재직 기간을 확인해 보세요.';

function formatEstblYmd(ymd: string): string {
  const clean = ymd.trim();
  if (/^\d{8}$/.test(clean)) {
    return `${clean.slice(0, 4)}.${clean.slice(4, 6)}.${clean.slice(6, 8)}`;
  }
  return clean;
}

interface MatchedGap {
  gap: InlineClaimGap;
  segment: string;
}

function findTextClaimsWithSegments(
  text: string,
  academyName: string,
  neis: NeisMatchResult,
): MatchedGap[] {
  if (!text || !academyName || neis.status !== 'exact') return [];
  const nameLower = academyName.trim().toLowerCase();
  const stem = extractCoreStem(academyName);
  const canMatchScale = neis.dailyCapacity !== null && neis.dailyCapacity >= 100;
  const canMatchAge =
    neis.yearsOpen !== null && neis.yearsOpen <= 3 && Boolean(neis.estblYmd?.trim());
  const estblYearMatch = /^(\d{4})/.exec(neis.estblYmd?.trim() ?? '');
  const estblYear = estblYearMatch ? Number.parseInt(estblYearMatch[1], 10) : null;

  if (!canMatchScale && !canMatchAge) return [];

  const segments = text
    .split(SEGMENT_SPLIT_RE)
    .map((s) => s.replace(/\*+/g, '').trim())
    .filter((s) => s.length > 0);

  const seenKinds = new Set<ContradictionKind>();
  const matches: MatchedGap[] = [];

  for (const segment of segments) {
    if (DISCLAIMER_RE.test(segment)) continue;
    const segLower = segment.toLowerCase();
    const mentionsAcademy =
      (nameLower.length > 0 && segLower.includes(nameLower)) ||
      (stem.length >= 2 && segLower.includes(stem));
    if (!mentionsAcademy) continue;

    if (canMatchScale && !seenKinds.has('scale_gap')) {
      const m = SCALE_CLAIM_RE.exec(segment);
      if (m) {
        seenKinds.add('scale_gap');
        matches.push({
          segment,
          gap: {
            kind: 'scale_gap',
            claimKeyword: m[0],
            neisFactLabel: `교육청 일시수용정원 ${neis.dailyCapacity}명 (대형)`,
            advice: SCALE_ADVICE,
          },
        });
      }
    }

    if (canMatchAge && !seenKinds.has('age_gap')) {
      for (const m of segment.matchAll(AGE_CLAIM_RE)) {
        const keyword = m[0];
        const yearMatch = CLAIMED_YEAR_RE.exec(keyword);
        if (yearMatch) {
          const claimedYear = Number.parseInt(yearMatch[1], 10);
          if (estblYear === null || claimedYear > estblYear - 3) {
            continue;
          }
        }
        seenKinds.add('age_gap');
        const fmt = formatEstblYmd(neis.estblYmd!);
        matches.push({
          segment,
          gap: {
            kind: 'age_gap',
            claimKeyword: keyword,
            neisFactLabel: `나이스 등록 설립일 ${fmt} (${neis.yearsOpen}년차)`,
            advice: AGE_ADVICE,
          },
        });
        break;
      }
    }
  }

  return matches;
}

export function detectTextClaimsAgainstNeis(
  text: string,
  academyName: string,
  neis: NeisMatchResult,
): InlineClaimGap[] {
  return findTextClaimsWithSegments(text, academyName, neis).map((m) => m.gap);
}

export function detectExcerptClaimsAgainstNeis(
  excerpts: ResponseExcerpt[],
  academyName: string,
  neis: NeisMatchResult,
): ExcerptClaimGap[] {
  const seenKinds = new Set<ContradictionKind>();
  const out: ExcerptClaimGap[] = [];

  for (const ex of excerpts) {
    const hits = findTextClaimsWithSegments(ex.excerpt, academyName, neis);
    for (const hit of hits) {
      if (seenKinds.has(hit.gap.kind)) continue;
      seenKinds.add(hit.gap.kind);
      out.push({
        ...hit.gap,
        modelId: ex.modelId,
        modelName: ex.modelName,
        excerptSentence: hit.segment,
      });
    }
  }

  return out;
}

function selectDiverseBlindspotExamples(
  highConsensus: AcademyEntry[],
): ConsensusBlindspotSummary['examples'] {
  const candidates = [...highConsensus]
    .filter((a) => a.neis.status === 'unmatched' || !a.neis.tuition.disclosed)
    .sort((a, b) => {
      if (b.aiModelsThisWeek !== a.aiModelsThisWeek) {
        return b.aiModelsThisWeek - a.aiModelsThisWeek;
      }
      if (b.mentions4w !== a.mentions4w) return b.mentions4w - a.mentions4w;
      return a.slug.localeCompare(b.slug);
    });

  const picked: AcademyEntry[] = [];
  const usedSlugs = new Set<string>();
  const usedRegions = new Set<string>();

  const tryPick = (
    predicate: (a: AcademyEntry) => boolean,
    requireNewRegion: boolean,
    maxTotal = 6,
  ) => {
    for (const a of candidates) {
      if (picked.length >= maxTotal) return;
      if (usedSlugs.has(a.slug)) continue;
      if (!predicate(a)) continue;
      if (requireNewRegion && usedRegions.has(a.regionSlug)) continue;
      usedSlugs.add(a.slug);
      usedRegions.add(a.regionSlug);
      picked.push(a);
    }
  };

  // Pick up to 2 unmatched examples first, then undisclosed matched examples across distinct regions.
  tryPick((a) => a.neis.status === 'unmatched', true, 2);
  tryPick((a) => a.neis.status !== 'unmatched' && !a.neis.tuition.disclosed, true, 6);
  tryPick(() => true, true, 6);
  tryPick(() => true, false, 6);

  return picked.slice(0, 6).map((a) => ({
    academySlug: a.slug,
    academyName: a.name,
    questionSlug: a.questionSlug,
    aiModelsThisWeek: a.aiModelsThisWeek,
    neisStatus: a.neis.status,
    genrankEntityUrl: a.genrankEntityUrl,
  }));
}

export function analyzeSnapshotDiscoveries(snap: SnapshotData): SnapshotDiscoveries {
  const thresholdModels = 4;
  const allAcademies: AcademyEntry[] = [];
  const contradictions: ClaimContradiction[] = [];
  const seenContradictions = new Set<string>();
  const tuitionSpreads: TuitionSpreadItem[] = [];

  for (const q of Object.values(snap.questions)) {
    for (const a of q.academies) {
      allAcademies.push(a);

      const excerptGaps = detectExcerptClaimsAgainstNeis(a.responseExcerpts, a.name, a.neis);
      for (const gap of excerptGaps) {
        const dedupeKey = `${a.slug}:${gap.kind}`;
        if (seenContradictions.has(dedupeKey)) continue;
        seenContradictions.add(dedupeKey);
        contradictions.push({
          ...gap,
          questionSlug: q.slug,
          academySlug: a.slug,
          academyName: a.name,
          regionSlug: a.regionSlug,
          leafKey: a.leafKey,
          dailyCapacity: a.neis.dailyCapacity,
          yearsOpen: a.neis.yearsOpen,
          estblYmd: a.neis.estblYmd,
          genrankQuestionUrl: q.links.questionUrl,
          genrankEntityUrl: a.genrankEntityUrl,
        });
      }

      if (
        a.neis.tuition.disclosed &&
        a.neis.tuition.minKrw !== null &&
        a.neis.tuition.maxKrw !== null &&
        a.neis.tuition.minKrw > 0 &&
        a.neis.tuition.maxKrw >= a.neis.tuition.minKrw * 3
      ) {
        tuitionSpreads.push({
          questionSlug: q.slug,
          academySlug: a.slug,
          academyName: a.name,
          regionSlug: a.regionSlug,
          minKrw: a.neis.tuition.minKrw,
          maxKrw: a.neis.tuition.maxKrw,
          ratio: Number((a.neis.tuition.maxKrw / a.neis.tuition.minKrw).toFixed(1)),
          genrankEntityUrl: a.genrankEntityUrl,
        });
      }
    }
  }

  contradictions.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'age_gap' ? -1 : 1;
    const capDiff = (b.dailyCapacity ?? 0) - (a.dailyCapacity ?? 0);
    if (capDiff !== 0) return capDiff;
    return a.academyName.localeCompare(b.academyName, 'ko');
  });

  tuitionSpreads.sort((a, b) => {
    if (b.ratio !== a.ratio) return b.ratio - a.ratio;
    const gapDiff = b.maxKrw - b.minKrw - (a.maxKrw - a.minKrw);
    if (gapDiff !== 0) return gapDiff;
    return a.academySlug.localeCompare(b.academySlug);
  });

  const highConsensus = allAcademies.filter((a) => a.aiModelsThisWeek >= thresholdModels);
  const totalHighConsensus = highConsensus.length;
  const undisclosedCount = highConsensus.filter((a) => !a.neis.tuition.disclosed).length;
  const unmatchedCount = highConsensus.filter((a) => a.neis.status === 'unmatched').length;

  const consensusBlindspot: ConsensusBlindspotSummary = {
    thresholdModels,
    totalHighConsensus,
    undisclosedCount,
    undisclosedRate: totalHighConsensus > 0 ? undisclosedCount / totalHighConsensus : 0,
    unmatchedCount,
    unmatchedRate: totalHighConsensus > 0 ? unmatchedCount / totalHighConsensus : 0,
    examples: selectDiverseBlindspotExamples(highConsensus),
  };

  const modelBiases: ModelBiasRow[] = snap.models.map((model) => {
    const mentioned = allAcademies.filter((a) => a.aiModelIds.includes(model.modelId));
    const totalMentions = mentioned.length;
    const matchedCount = mentioned.filter((a) => a.neis.status !== 'unmatched').length;
    const largeCount = mentioned.filter((a) => a.neis.scaleLabel === '대형').length;

    let excerptTotal = 0;
    let priceExcerptCount = 0;
    for (const a of allAcademies) {
      for (const ex of a.responseExcerpts) {
        if (ex.modelId === model.modelId) {
          excerptTotal += 1;
          if (ex.hasPriceMention) priceExcerptCount += 1;
        }
      }
    }

    return {
      modelId: model.modelId,
      modelName: model.name,
      totalMentions,
      neisMatchRate: totalMentions > 0 ? matchedCount / totalMentions : 0,
      priceMentionExcerptRate: excerptTotal > 0 ? priceExcerptCount / excerptTotal : 0,
      largeScaleRate: totalMentions > 0 ? largeCount / totalMentions : 0,
    };
  });

  return {
    contradictions,
    consensusBlindspot,
    tuitionSpreads,
    modelBiases,
  };
}
