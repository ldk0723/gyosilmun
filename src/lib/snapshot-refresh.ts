import {
  analyzeQuestionResponses,
  buildGenRankLinks,
  hasConcretePriceMention,
} from './citation-analyzer.ts';
import { getRegionMeta } from './regions-map.ts';
import type {
  AcademyEntry,
  ModelCell4w,
  NationwideFindings,
  NeisMatchResult,
  QuestionRecord,
  RegionSummary,
  ResponseExcerpt,
  SnapshotData,
} from './types.ts';

const GENRANK_BASE = 'https://www.genrank.com/api/v2';
const RESULTS_BATCH_SIZE = 40;
const REQUEST_TIMEOUT_MS = 10_000;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface GenRankQuestionBatchItem {
  question: { slug: string; text?: string };
  week_start?: string;
  methodology_version?: string;
  responses?: Array<{
    model_id?: string;
    status?: string;
    response_text?: string;
    entities?: Array<{ id?: string; slug?: string; name?: string }>;
    citations?: Array<{ domain?: string; type?: string; url?: string }>;
  }>;
  cells_4w?: {
    cells?: Array<{
      entity_id: string;
      model_id: string;
      trials: number;
      mentions: number;
      mean_rank: number | null;
    }>;
  };
  entities?: Array<{ id?: string; slug?: string; name?: string }>;
}

interface RunsApiResponse {
  runs?: Array<{ week_start?: string; status?: string }>;
}

interface ResultsApiResponse {
  results?: GenRankQuestionBatchItem[];
}

export type RefreshSnapshotOutcome = 'updated' | 'up_to_date' | 'error';

export interface RefreshSnapshotResult {
  checked: boolean;
  updated: boolean;
  outcome: RefreshSnapshotOutcome;
  currentWeek: string;
  latestWeek: string;
  refreshedQuestions: number;
  message: string;
}

function isStaleItem(item: GenRankQuestionBatchItem, latestWeek: string): boolean {
  const weekStart = item.week_start?.trim();
  return Boolean(weekStart && ISO_DATE_RE.test(weekStart) && weekStart < latestWeek);
}

function normalizeNameKey(name: string): string {
  return name.replace(/\s+/g, '').toLowerCase();
}

function makeAcademySlug(questionSlug: string, entityName: string, index: number): string {
  const safeBase = entityName
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${questionSlug}--${safeBase || `item-${index + 1}`}`;
}

function buildExcerpt(text: string, entityName: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  const idx = cleaned.indexOf(entityName);
  if (idx >= 0) {
    const start = Math.max(0, idx - 35);
    const end = Math.min(cleaned.length, idx + 150);
    return `${start > 0 ? '…' : ''}${cleaned.slice(start, end)}${end < cleaned.length ? '…' : ''}`;
  }
  return cleaned.length > 180 ? `${cleaned.slice(0, 180)}…` : cleaned;
}

function medianOf(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function makeUnmatchedNeis(): NeisMatchResult {
  return {
    status: 'unmatched',
    officialName: null,
    asnum: null,
    institutionType: null,
    regStatus: null,
    estblYmd: null,
    yearsOpen: null,
    isNewUnder2yr: false,
    dailyCapacity: null,
    totalCapacity: null,
    scaleLabel: '미기재',
    realmName: null,
    courseList: null,
    roadAddress: null,
    detailAddress: null,
    tel: null,
    admstZoneNm: null,
    loadDtm: null,
    branchCount: 0,
    branches: [],
    tuition: {
      disclosed: false,
      minKrw: null,
      medianKrw: null,
      maxKrw: null,
      courses: [],
    },
    lat: null,
    lng: null,
    geocodeSource: null,
  };
}

function refreshQuestionRecord(
  existing: QuestionRecord,
  item: GenRankQuestionBatchItem,
  latestWeek: string,
  modelNameById: Map<string, string>,
): QuestionRecord {
  if (isStaleItem(item, latestWeek)) {
    return existing;
  }

  const responses = Array.isArray(item.responses) ? item.responses : [];
  const analysis = analyzeQuestionResponses(responses);

  if (analysis.validResponseCount === 0) {
    return existing;
  }

  const existingByName = new Map<string, AcademyEntry>();
  const existingByEntityId = new Map<string, AcademyEntry>();
  const existingByNorm = new Map<string, AcademyEntry>();
  for (const academy of existing.academies) {
    existingByName.set(academy.name, academy);
    if (academy.entityId) existingByEntityId.set(academy.entityId, academy);
    existingByNorm.set(normalizeNameKey(academy.name), academy);
  }

  const entityMetaByName = new Map<string, { id?: string; slug?: string; name: string }>();
  for (const ent of item.entities ?? []) {
    const name = (ent.name ?? '').trim();
    if (!name) continue;
    entityMetaByName.set(name, { id: ent.id, slug: ent.slug, name });
  }

  const thisWeekModels = new Map<string, Set<string>>();
  const excerptsByName = new Map<string, ResponseExcerpt[]>();

  for (const r of responses) {
    const text = r.response_text ?? '';
    if (r.status !== 'ok' && !text.trim()) continue;
    const modelId = r.model_id ?? 'unknown';
    const modelName = modelNameById.get(modelId) ?? modelId;
    const hasPrice = hasConcretePriceMention(text);
    const citationCount = (r.citations ?? []).length;

    for (const ent of r.entities ?? []) {
      const name = (ent.name ?? '').trim();
      if (!name) continue;
      if (!entityMetaByName.has(name)) {
        entityMetaByName.set(name, { id: ent.id, slug: ent.slug, name });
      }
      if (!thisWeekModels.has(name)) thisWeekModels.set(name, new Set());
      thisWeekModels.get(name)!.add(modelId);

      if (!excerptsByName.has(name)) excerptsByName.set(name, []);
      const list = excerptsByName.get(name)!;
      if (list.length < 3 && text.trim().length > 0 && !list.some((x) => x.modelId === modelId)) {
        list.push({
          modelId,
          modelName,
          excerpt: buildExcerpt(text, name),
          hasPriceMention: hasPrice,
          citationCount,
        });
      }
    }
  }

  const hasCells4w = Array.isArray(item.cells_4w?.cells) && item.cells_4w.cells.length > 0;
  const stats4w = new Map<
    string,
    { trials: number; mentions: number; rankSum: number; rankCount: number; cells: ModelCell4w[] }
  >();
  if (hasCells4w) {
    for (const cell of item.cells_4w!.cells!) {
      if (!stats4w.has(cell.entity_id)) {
        stats4w.set(cell.entity_id, { trials: 0, mentions: 0, rankSum: 0, rankCount: 0, cells: [] });
      }
      const st = stats4w.get(cell.entity_id)!;
      st.trials += cell.trials ?? 0;
      st.mentions += cell.mentions ?? 0;
      if (cell.mentions > 0 && cell.mean_rank !== null) {
        st.rankSum += cell.mean_rank * cell.mentions;
        st.rankCount += cell.mentions;
      }
      st.cells.push({
        modelId: cell.model_id,
        trials: cell.trials ?? 0,
        mentions: cell.mentions ?? 0,
        meanRank: cell.mean_rank ?? null,
      });
    }
  }

  const mergedByKey = new Map<string, AcademyEntry>();
  const usedSlugs = new Set<string>();
  const reserveUniqueSlug = (preferred: string, fallbackName: string, index: number): string => {
    let candidate = preferred || makeAcademySlug(existing.slug, fallbackName, index);
    let suffix = index + 1;
    while (usedSlugs.has(candidate)) {
      candidate = `${preferred || makeAcademySlug(existing.slug, fallbackName, index)}-${suffix}`;
      suffix += 1;
    }
    usedSlugs.add(candidate);
    return candidate;
  };

  // Start by preserving all existing enriched academies with refreshed weekly presence.
  for (const prev of existing.academies) {
    const key = normalizeNameKey(prev.name);
    usedSlugs.add(prev.slug);
    const cellStats = hasCells4w ? stats4w.get(prev.entityId) : undefined;
    mergedByKey.set(key, {
      ...prev,
      aiModelsThisWeek: 0,
      aiModelIds: [],
      responseExcerpts: [],
      ...(cellStats
        ? {
            mentions4w: cellStats.mentions,
            trials4w: cellStats.trials,
            inclusionRate4w:
              cellStats.trials > 0 ? Number((cellStats.mentions / cellStats.trials).toFixed(4)) : 0,
            meanRank4w:
              cellStats.rankCount > 0
                ? Number((cellStats.rankSum / cellStats.rankCount).toFixed(2))
                : null,
            modelCells4w: cellStats.cells,
          }
        : {}),
    });
  }

  // Apply fresh mentions & excerpts for academies appearing in the new week's responses.
  let newIdx = existing.academies.length;
  for (const [name, modelSet] of thisWeekModels.entries()) {
    const normKey = normalizeNameKey(name);
    const meta = entityMetaByName.get(name);
    const prev =
      existingByName.get(name) ??
      (meta?.id ? existingByEntityId.get(meta.id) : undefined) ??
      existingByNorm.get(normKey);

    if (prev) {
      const prevNormKey = normalizeNameKey(prev.name);
      const cellStats =
        hasCells4w ? (stats4w.get(meta?.id ?? '') ?? stats4w.get(prev.entityId)) : undefined;
      const base = mergedByKey.get(prevNormKey) ?? prev;
      mergedByKey.set(prevNormKey, {
        ...base,
        aiModelsThisWeek: modelSet.size,
        aiModelIds: [...modelSet],
        responseExcerpts: excerptsByName.get(name) ?? [],
        ...(cellStats
          ? {
              mentions4w: cellStats.mentions,
              trials4w: cellStats.trials,
              inclusionRate4w:
                cellStats.trials > 0
                  ? Number((cellStats.mentions / cellStats.trials).toFixed(4))
                  : 0,
              meanRank4w:
                cellStats.rankCount > 0
                  ? Number((cellStats.rankSum / cellStats.rankCount).toFixed(2))
                  : null,
              modelCells4w: cellStats.cells,
            }
          : {}),
      });
      continue;
    }

    const entityId = meta?.id ?? name;
    const entitySlug = meta?.slug ?? name;
    const cellStats = hasCells4w ? stats4w.get(entityId) : undefined;
    const links = buildGenRankLinks({
      questionSlug: existing.slug,
      leafKey: existing.leafKey,
      regionSlug: existing.regionSlug,
      entitySlug,
    });
    const slug = reserveUniqueSlug(makeAcademySlug(existing.slug, name, newIdx), name, newIdx);
    newIdx += 1;

    mergedByKey.set(normKey, {
      slug,
      entityId,
      entitySlug,
      name,
      regionSlug: existing.regionSlug,
      leafKey: existing.leafKey,
      questionSlug: existing.slug,
      aiModelsThisWeek: modelSet.size,
      aiModelIds: [...modelSet],
      mentions4w: cellStats?.mentions ?? 0,
      trials4w: cellStats?.trials ?? 0,
      inclusionRate4w:
        cellStats && cellStats.trials > 0
          ? Number((cellStats.mentions / cellStats.trials).toFixed(4))
          : 0,
      meanRank4w:
        cellStats && cellStats.rankCount > 0
          ? Number((cellStats.rankSum / cellStats.rankCount).toFixed(2))
          : null,
      modelCells4w: cellStats?.cells ?? [],
      responseExcerpts: excerptsByName.get(name) ?? [],
      neis: makeUnmatchedNeis(),
      genrankEntityUrl: links.entityUrl ?? links.questionUrl,
    });
  }

  const academies = [...mergedByKey.values()]
    .sort((a, b) => {
      if (b.aiModelsThisWeek !== a.aiModelsThisWeek) {
        return b.aiModelsThisWeek - a.aiModelsThisWeek;
      }
      if (b.mentions4w !== a.mentions4w) return b.mentions4w - a.mentions4w;
      return (a.meanRank4w ?? 99) - (b.meanRank4w ?? 99);
    })
    .slice(0, 12);

  const validResponsesWithText = responses.filter(
    (r) => r.status === 'ok' && (r.response_text ?? '').trim().length > 0,
  );
  const longSamples = validResponsesWithText.filter((r) => (r.response_text ?? '').length > 80);
  const sampleCandidates = longSamples.length > 0 ? longSamples : validResponsesWithText;
  const bestSample = [...sampleCandidates].sort(
    (a, b) => (b.entities?.length ?? 0) - (a.entities?.length ?? 0),
  )[0];

  return {
    ...existing,
    text: item.question.text?.trim() || existing.text,
    weekStart: latestWeek,
    methodologyVersion: item.methodology_version || existing.methodologyVersion,
    validResponseCount: analysis.validResponseCount,
    priceMentionCount: analysis.priceMentionCount,
    citations: analysis.citations,
    academies,
    sampleAiAnswer: bestSample?.response_text
      ? bestSample.response_text.slice(0, 900)
      : existing.sampleAiAnswer,
    sampleAiModelName: bestSample?.model_id
      ? (modelNameById.get(bestSample.model_id) ?? bestSample.model_id)
      : existing.sampleAiModelName,
  };
}

function recomputeRegionsAndFindings(
  current: SnapshotData,
  questions: Record<string, QuestionRecord>,
): { regions: RegionSummary[]; findings: NationwideFindings } {
  const existingRegionBySlug = new Map(current.regions.map((r) => [r.slug, r]));
  const regionMap = new Map<string, RegionSummary>();
  const regionMedians = new Map<string, number[]>();

  let totalAiResponses = 0;
  let priceMentionCount = 0;
  let totalAcademies = 0;
  let neisMatchedCount = 0;
  let tuitionDisclosedCount = 0;
  let totalCitations = 0;
  let blogDirectoryCitations = 0;
  let publicCitationCount = 0;
  let newUnder2yrCount = 0;
  let multiBranchCount = 0;
  let totalBenchmarkDisclosed = 0;
  const allBenchmarkMedians: number[] = [];
  let topMultiBranchExample: NationwideFindings['topMultiBranchExample'] = null;

  for (const q of Object.values(questions)) {
    const existingRegion = existingRegionBySlug.get(q.regionSlug);
    const meta = getRegionMeta(q.regionSlug);
    const regionName = meta?.nameKo ?? existingRegion?.nameKo ?? q.regionSlug;

    if (!regionMap.has(q.regionSlug)) {
      regionMap.set(q.regionSlug, {
        slug: q.regionSlug,
        nameKo: regionName,
        shortName: meta?.shortName ?? existingRegion?.shortName ?? q.regionSlug,
        level: meta?.level ?? existingRegion?.level ?? 'sigungu',
        officeCode: meta?.officeCode ?? existingRegion?.officeCode ?? '',
        officeName: meta?.officeName ?? existingRegion?.officeName ?? '',
        admstZoneNm: meta?.admstZoneNm ?? existingRegion?.admstZoneNm ?? null,
        leaves: [],
        questionCount: 0,
        academyCount: 0,
        neisMatchedCount: 0,
        tuitionDisclosedCount: 0,
        priceMentionCount: 0,
        validResponseCount: 0,
        medianTuitionKrw: null,
      });
      regionMedians.set(q.regionSlug, []);
    }

    const rs = regionMap.get(q.regionSlug)!;
    if (!rs.leaves.includes(q.leafKey)) rs.leaves.push(q.leafKey);
    rs.questionCount += 1;
    rs.priceMentionCount += q.priceMentionCount;
    rs.validResponseCount += q.validResponseCount;

    totalAiResponses += q.validResponseCount;
    priceMentionCount += q.priceMentionCount;
    totalCitations += q.citations.totalCitations;
    blogDirectoryCitations += q.citations.buckets.blogPortal + q.citations.buckets.mapDirectory;
    publicCitationCount += q.citations.publicCitationCount;

    if (q.benchmark.medianKrw !== null) {
      allBenchmarkMedians.push(q.benchmark.medianKrw);
      regionMedians.get(q.regionSlug)!.push(q.benchmark.medianKrw);
      totalBenchmarkDisclosed += q.benchmark.disclosedCount;
    }

    for (const a of q.academies) {
      rs.academyCount += 1;
      totalAcademies += 1;
      if (a.neis.status !== 'unmatched') {
        rs.neisMatchedCount += 1;
        neisMatchedCount += 1;
      }
      if (a.neis.tuition.disclosed) {
        rs.tuitionDisclosedCount += 1;
        tuitionDisclosedCount += 1;
      }
      if (a.neis.isNewUnder2yr) newUnder2yrCount += 1;
      if (a.neis.status === 'multi_branch') {
        multiBranchCount += 1;
        if (!topMultiBranchExample || a.neis.branchCount > topMultiBranchExample.branchCount) {
          topMultiBranchExample = {
            name: a.name,
            regionSlug: q.regionSlug,
            regionName,
            branchCount: a.neis.branchCount,
            branchCountTruncated: a.neis.branchCountTruncated,
            questionSlug: q.slug,
          };
        }
      }
    }
  }

  for (const rs of regionMap.values()) {
    rs.leaves.sort();
    rs.medianTuitionKrw = medianOf(regionMedians.get(rs.slug) ?? []);
  }

  const regions = [...regionMap.values()].sort((a, b) => a.nameKo.localeCompare(b.nameKo, 'ko'));

  const findings: NationwideFindings = {
    totalRegions: regions.length,
    totalQuestions: Object.keys(questions).length,
    totalAiResponses,
    priceMentionCount,
    priceMentionRate:
      totalAiResponses > 0 ? Number((priceMentionCount / totalAiResponses).toFixed(4)) : 0,
    totalAcademies,
    neisMatchedCount,
    neisMatchRate:
      totalAcademies > 0 ? Number((neisMatchedCount / totalAcademies).toFixed(4)) : 0,
    tuitionDisclosedCount,
    tuitionDisclosedRate:
      neisMatchedCount > 0 ? Number((tuitionDisclosedCount / neisMatchedCount).toFixed(4)) : 0,
    totalCitations,
    blogDirectoryCitationRate:
      totalCitations > 0 ? Number((blogDirectoryCitations / totalCitations).toFixed(4)) : 0,
    publicCitationCount,
    newUnder2yrCount,
    multiBranchCount,
    topMultiBranchExample,
    nationalMedianTuitionKrw: medianOf(allBenchmarkMedians),
    totalBenchmarkDisclosed,
  };

  return { regions, findings };
}

export function mergeFreshGenRankWeek(
  current: SnapshotData,
  latestWeek: string,
  freshItems: GenRankQuestionBatchItem[],
): SnapshotData {
  const nextQuestions: Record<string, QuestionRecord> = { ...current.questions };
  const modelNameById = new Map(current.models.map((m) => [m.modelId, m.name]));

  for (const item of freshItems) {
    const slug = item?.question?.slug;
    if (!slug || !Object.prototype.hasOwnProperty.call(nextQuestions, slug)) continue;
    if (isStaleItem(item, latestWeek)) continue;
    nextQuestions[slug] = refreshQuestionRecord(nextQuestions[slug], item, latestWeek, modelNameById);
  }

  const { regions, findings } = recomputeRegionsAndFindings(current, nextQuestions);

  return {
    ...current,
    generatedAt: new Date().toISOString(),
    weekStart: latestWeek,
    regions,
    questions: nextQuestions,
    findings,
  };
}

export async function refreshSnapshotIfNewerWeek(opts: {
  current: SnapshotData;
  apiKey: string;
  fetchImpl?: typeof fetch;
  persistFn?: (next: SnapshotData) => Promise<void>;
}): Promise<RefreshSnapshotResult> {
  const apiKey = opts.apiKey.trim();
  if (!apiKey) {
    return {
      checked: false,
      updated: false,
      outcome: 'error',
      currentWeek: opts.current.weekStart,
      latestWeek: opts.current.weekStart,
      refreshedQuestions: 0,
      message: '주간 자동 갱신은 매주 일요일 05:30 KST 기준으로 반영됩니다.',
    };
  }

  const fetchFn = opts.fetchImpl ?? fetch;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };

  let latestWeek = opts.current.weekStart;
  try {
    const runsRes = await fetchFn(
      `${GENRANK_BASE}/runs?language=ko&scope=regional&weeks=2`,
      {
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: 'no-store',
      },
    );
    if (!runsRes.ok) {
      return {
        checked: true,
        updated: false,
        outcome: 'error',
        currentWeek: opts.current.weekStart,
        latestWeek: opts.current.weekStart,
        refreshedQuestions: 0,
        message: `측정 주 확인 응답 지연(HTTP ${runsRes.status}) — 기존 캐시를 유지합니다.`,
      };
    }

    const runsData = (await runsRes.json()) as RunsApiResponse;
    if (!runsData || !Array.isArray(runsData.runs)) {
      return {
        checked: true,
        updated: false,
        outcome: 'error',
        currentWeek: opts.current.weekStart,
        latestWeek: opts.current.weekStart,
        refreshedQuestions: 0,
        message: '측정 주 응답 형식이 올바르지 않아 기존 캐시를 유지합니다.',
      };
    }

    const completedWeeks = runsData.runs
      .filter(
        (r): r is { week_start: string; status: string } =>
          r?.status === 'completed' &&
          typeof r.week_start === 'string' &&
          ISO_DATE_RE.test(r.week_start),
      )
      .map((r) => r.week_start)
      .sort();

    latestWeek = completedWeeks.at(-1) ?? opts.current.weekStart;
  } catch {
    return {
      checked: true,
      updated: false,
      outcome: 'error',
      currentWeek: opts.current.weekStart,
      latestWeek: opts.current.weekStart,
      refreshedQuestions: 0,
      message: '외부 API 응답 지연으로 기존 스냅샷을 유지합니다.',
    };
  }

  if (latestWeek <= opts.current.weekStart) {
    return {
      checked: true,
      updated: false,
      outcome: 'up_to_date',
      currentWeek: opts.current.weekStart,
      latestWeek,
      refreshedQuestions: 0,
      message: `현재 최신 측정 주(${opts.current.weekStart}) 데이터를 사용 중입니다.`,
    };
  }

  const slugs = Object.keys(opts.current.questions);
  const freshItems: GenRankQuestionBatchItem[] = [];

  for (let i = 0; i < slugs.length; i += RESULTS_BATCH_SIZE) {
    const chunk = slugs.slice(i, i + RESULTS_BATCH_SIZE);
    const url = `${GENRANK_BASE}/questions/results?slugs=${chunk.map(encodeURIComponent).join(',')}&language=ko`;
    try {
      const batchRes = await fetchFn(url, {
        headers,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        cache: 'no-store',
      });
      if (!batchRes.ok) {
        return {
          checked: true,
          updated: false,
          outcome: 'error',
          currentWeek: opts.current.weekStart,
          latestWeek,
          refreshedQuestions: 0,
          message: `새 측정 주(${latestWeek}) 재조회 실패(HTTP ${batchRes.status}) — 기존 캐시를 유지합니다.`,
        };
      }
      const batchData = (await batchRes.json()) as ResultsApiResponse;
      if (!batchData || !Array.isArray(batchData.results)) {
        return {
          checked: true,
          updated: false,
          outcome: 'error',
          currentWeek: opts.current.weekStart,
          latestWeek,
          refreshedQuestions: 0,
          message: `새 측정 주(${latestWeek}) 응답 형식이 올바르지 않아 기존 캐시를 유지합니다.`,
        };
      }
      for (const item of batchData.results) {
        if (item?.question?.slug) {
          freshItems.push(item);
        }
      }
    } catch {
      return {
        checked: true,
        updated: false,
        outcome: 'error',
        currentWeek: opts.current.weekStart,
        latestWeek,
        refreshedQuestions: 0,
        message: `새 측정 주(${latestWeek}) 재조회 중 응답이 지연되어 기존 캐시를 유지합니다.`,
      };
    }
  }

  const freshValidItems = freshItems.filter((item) => {
    const slug = item.question.slug;
    if (!Object.prototype.hasOwnProperty.call(opts.current.questions, slug)) return false;
    if (isStaleItem(item, latestWeek)) return false;
    const responses = Array.isArray(item.responses) ? item.responses : [];
    return analyzeQuestionResponses(responses).validResponseCount > 0;
  });
  const matchedSlugs = new Set(freshValidItems.map((item) => item.question.slug));
  if (matchedSlugs.size === 0) {
    return {
      checked: true,
      updated: false,
      outcome: 'error',
      currentWeek: opts.current.weekStart,
      latestWeek,
      refreshedQuestions: 0,
      message: `새 측정 주(${latestWeek})의 유효한 응답 결과가 아직 준비되지 않아 기존 캐시를 유지합니다. 잠시 후 다시 시도해 주세요.`,
    };
  }

  const nextSnapshot = mergeFreshGenRankWeek(opts.current, latestWeek, freshValidItems);

  if (opts.persistFn) {
    try {
      await opts.persistFn(nextSnapshot);
    } catch {
      return {
        checked: true,
        updated: false,
        outcome: 'error',
        currentWeek: opts.current.weekStart,
        latestWeek,
        refreshedQuestions: 0,
        message: `새 측정 주(${latestWeek}) 저장 중 오류가 발생해 기존 캐시를 유지합니다.`,
      };
    }
  }

  return {
    checked: true,
    updated: true,
    outcome: 'updated',
    currentWeek: nextSnapshot.weekStart,
    latestWeek,
    refreshedQuestions: matchedSlugs.size,
    message: `새 측정 주(${nextSnapshot.weekStart}) 데이터로 ${matchedSlugs.size}개 질문을 갱신했습니다.`,
  };
}
