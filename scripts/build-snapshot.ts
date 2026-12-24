import fs from 'node:fs/promises';
import path from 'node:path';
import { REGION_META, SUBJECT_LEAVES, isAcademyLeaf } from '../src/lib/regions-map.ts';
import { computeRegionBenchmark, parseTuitionCourses } from '../src/lib/tuition-parser.ts';
import { extractCoreStem, matchAcademyToNeis } from '../src/lib/neis-matcher.ts';
import { analyzeQuestionResponses, buildGenRankLinks, hasConcretePriceMention } from '../src/lib/citation-analyzer.ts';
import { queryNeisAcademies } from '../src/lib/neis-client.ts';
import { cleanKoreanRoadAddress, extractRoadStreetPrefix, geocodeKoreanAddress } from '../src/lib/geocode-client.ts';
import type {
  AcademyEntry,
  AiModelInfo,
  GenRankRawResponse,
  ModelCell4w,
  NationwideFindings,
  NeisAcademyRow,
  QuestionRecord,
  RegionSummary,
  ResponseExcerpt,
  SnapshotData,
  SubjectLeafKey,
} from '../src/lib/types.ts';

const GENRANK_BASE = 'https://www.genrank.com/api/v2';
const DATA_DIR = path.resolve(process.cwd(), 'data');
const NEIS_CACHE_PATH = path.join(DATA_DIR, 'neis-cache.json');
const GEOCODE_CACHE_PATH = path.join(DATA_DIR, 'geocode-cache.json');
const SNAPSHOT_PATH = path.join(DATA_DIR, 'snapshot.json');

interface RunsApiResponse {
  runs: Array<{ week_start: string; status: string }>;
}

interface ModelsApiResponse {
  models: Array<{
    model_id: string;
    name: string;
    provider: string;
    weight: number;
    collection: 'api' | 'serp';
  }>;
}

interface RegionsApiResponse {
  regions: Array<{
    slug: string;
    name_ko: string;
    leaves: Array<{ key: string; published?: boolean }>;
  }>;
}

interface BulkResultItem {
  question: {
    slug: string;
    text: string;
    categories?: string[];
  };
  week_start: string;
  methodology_version: string;
  responses: GenRankRawResponse[];
  cells_4w?: {
    cells?: Array<{
      entity_id: string;
      model_id: string;
      trials: number;
      mentions: number;
      mean_rank: number | null;
    }>;
  };
  entities?: Array<{ id: string; slug: string; name: string }>;
}

interface BulkResultsResponse {
  results: BulkResultItem[];
}

function getApiKey(): string {
  const key = process.env.GENRANK_API_KEY?.trim();
  if (!key) {
    throw new Error('GENRANK_API_KEY environment variable is required to build snapshot.');
  }
  return key;
}

async function fetchGenRank<T>(endpoint: string, apiKey: string): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(`${GENRANK_BASE}${endpoint}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok) {
      return (await res.json()) as T;
    }
    if ((res.status === 429 || res.status === 503) && attempt < 3) {
      const retryAfter = Number.parseInt(res.headers.get('retry-after') ?? '', 10);
      if (Number.isFinite(retryAfter) && retryAfter > 120) {
        throw new Error(`GenRank API quota exhausted (HTTP ${res.status}, retry-after ${retryAfter}s)`);
      }
      const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : (attempt + 1) * 5000;
      console.log(`[snapshot]   HTTP ${res.status} on GenRank, waiting ${Math.round(waitMs / 1000)}s before retry ${attempt + 1}/3...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    throw new Error(`GenRank API ${endpoint.slice(0, 80)} failed with HTTP ${res.status}`);
  }
  throw new Error('GenRank API retry exhausted');
}

async function readJsonCache<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function runPool<T>(items: T[], concurrency: number, worker: (item: T, idx: number) => Promise<void>) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= items.length) break;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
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
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

async function main() {
  const apiKey = getApiKey();
  await fs.mkdir(DATA_DIR, { recursive: true });

  console.log('[snapshot] 1/5 Fetching GenRank metadata (runs, models, regions)...');
  const [runsData, modelsData, regionsData] = await Promise.all([
    fetchGenRank<RunsApiResponse>('/runs?language=ko&scope=regional&weeks=4', apiKey),
    fetchGenRank<ModelsApiResponse>('/models?language=ko&scope=regional', apiKey),
    fetchGenRank<RegionsApiResponse>('/regions?language=ko', apiKey),
  ]);

  const completedRun = runsData.runs.find((r) => r.status === 'completed') ?? runsData.runs[0];
  if (!completedRun) throw new Error('No completed regional run found.');
  const targetWeek = completedRun.week_start;

  const models: AiModelInfo[] = modelsData.models.map((m) => ({
    modelId: m.model_id,
    name: m.name,
    provider: m.provider,
    weight: m.weight,
    collection: m.collection,
  }));
  const modelNameById = new Map(models.map((m) => [m.modelId, m.name]));

  const targets: Array<{ slug: string; leafKey: SubjectLeafKey; regionSlug: string }> = [];
  for (const reg of regionsData.regions) {
    if (!REGION_META[reg.slug]) continue;
    for (const leaf of reg.leaves) {
      if (isAcademyLeaf(leaf.key)) {
        targets.push({
          slug: `${leaf.key}--${reg.slug}`,
          leafKey: leaf.key,
          regionSlug: reg.slug,
        });
      }
    }
  }
  console.log(`[snapshot] Found ${targets.length} academy (leaf × region) pairs for week ${targetWeek}.`);

  console.log('[snapshot] 2/5 Fetching GenRank bulk question results...');
  const bulkCachePath = path.join(DATA_DIR, `genrank-bulk-${targetWeek}.json`);
  const bulkArray = await readJsonCache<BulkResultItem[]>(bulkCachePath, []);
  const bulkItems = new Map<string, BulkResultItem>(bulkArray.map((item) => [item.question.slug, item]));

  const missingTargets = targets.filter((t) => !bulkItems.has(t.slug));
  const batchSize = 40;
  for (let i = 0; i < missingTargets.length; i += batchSize) {
    if (i > 0) await new Promise((r) => setTimeout(r, 3000));
    const chunk = missingTargets.slice(i, i + batchSize).map((t) => t.slug);
    const resp = await fetchGenRank<BulkResultsResponse>(
      `/questions/results?slugs=${chunk.map(encodeURIComponent).join(',')}&language=ko`,
      apiKey,
    );
    for (const item of resp.results ?? []) {
      bulkItems.set(item.question.slug, item);
    }
    await fs.writeFile(bulkCachePath, JSON.stringify([...bulkItems.values()]));
    console.log(`[snapshot]   batch ${Math.floor(i / batchSize) + 1}: total collected ${bulkItems.size}/${targets.length}`);
  }

  // Load disk caches
  const neisCache = await readJsonCache<Record<string, NeisAcademyRow[]>>(NEIS_CACHE_PATH, {});
  const geocodeCache = await readJsonCache<
    Record<string, { lat: number; lng: number; label: string; source: 'photon' | 'nominatim' } | null>
  >(GEOCODE_CACHE_PATH, {});

  let neisErrorCount = 0;
  const fetchNeisCached = async (
    officeCode: string,
    admstZoneNm: string | null,
    acaNm: string,
  ): Promise<NeisAcademyRow[]> => {
    const cacheKey = `${officeCode}|${admstZoneNm ?? ''}|${acaNm}`;
    if (Object.prototype.hasOwnProperty.call(neisCache, cacheKey)) {
      return neisCache[cacheKey];
    }
    try {
      const rows = await queryNeisAcademies({ officeCode, admstZoneNm, acaNm, timeoutMs: 5000 });
      neisCache[cacheKey] = rows;
      return rows;
    } catch {
      neisErrorCount += 1;
      return [];
    }
  };

  // Prepare top academy candidates & unique NEIS lookup tasks
  interface PreparedQuestion {
    target: { slug: string; leafKey: SubjectLeafKey; regionSlug: string };
    raw: BulkResultItem;
    topCandidates: Array<{
      entityId: string;
      entitySlug: string;
      name: string;
      stem: string;
      aiModelsThisWeek: number;
      aiModelIds: string[];
      mentions4w: number;
      trials4w: number;
      inclusionRate4w: number;
      meanRank4w: number | null;
      modelCells4w: ModelCell4w[];
      responseExcerpts: ResponseExcerpt[];
    }>;
  }

  const prepared: PreparedQuestion[] = [];
  const neisTasks = new Map<string, { officeCode: string; admstZoneNm: string | null; acaNm: string }>();

  for (const target of targets) {
    const raw = bulkItems.get(target.slug);
    if (!raw) continue;
    const regionMeta = REGION_META[target.regionSlug];
    const entityById = new Map((raw.entities ?? []).map((e) => [e.id, e]));
    const entityByName = new Map((raw.entities ?? []).map((e) => [e.name, e]));

    // Count this-week mentions & excerpts per entity name
    const thisWeekModels = new Map<string, Set<string>>();
    const excerptsByName = new Map<string, ResponseExcerpt[]>();

    for (const r of raw.responses ?? []) {
      const mId = r.model_id ?? 'unknown';
      const mName = modelNameById.get(mId) ?? mId;
      const text = r.response_text ?? '';
      const hasPrice = hasConcretePriceMention(text);
      const citCount = (r.citations ?? []).length;

      for (const e of r.entities ?? []) {
        const name = (e.name ?? '').trim();
        if (!name) continue;
        if (!thisWeekModels.has(name)) thisWeekModels.set(name, new Set());
        thisWeekModels.get(name)!.add(mId);
        if (!excerptsByName.has(name)) excerptsByName.set(name, []);
        const list = excerptsByName.get(name)!;
        if (list.length < 3 && text.length > 0 && !list.some((x) => x.modelId === mId)) {
          list.push({
            modelId: mId,
            modelName: mName,
            excerpt: buildExcerpt(text, name),
            hasPriceMention: hasPrice,
            citationCount: citCount,
          });
        }
      }
    }

    // Aggregate 4-week stats per entity id
    const stats4w = new Map<
      string,
      { trials: number; mentions: number; rankSum: number; rankCount: number; cells: ModelCell4w[] }
    >();
    for (const cell of raw.cells_4w?.cells ?? []) {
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

    // Build combined candidate list sorted by this-week model consensus then 4-week mentions
    const candidateNames = new Set<string>([
      ...thisWeekModels.keys(),
      ...[...stats4w.entries()]
        .filter(([, st]) => st.mentions > 0)
        .map(([id]) => entityById.get(id)?.name ?? '')
        .filter(Boolean),
    ]);

    const rankedCandidates = [...candidateNames]
      .map((name) => {
        const entity = entityByName.get(name);
        const entityId = entity?.id ?? name;
        const st = stats4w.get(entityId) ?? { trials: 0, mentions: 0, rankSum: 0, rankCount: 0, cells: [] };
        const modelSet = thisWeekModels.get(name) ?? new Set<string>();
        return {
          entityId,
          entitySlug: entity?.slug ?? name,
          name,
          stem: extractCoreStem(name),
          aiModelsThisWeek: modelSet.size,
          aiModelIds: [...modelSet],
          mentions4w: st.mentions,
          trials4w: st.trials,
          inclusionRate4w: st.trials > 0 ? Number((st.mentions / st.trials).toFixed(4)) : 0,
          meanRank4w: st.rankCount > 0 ? Number((st.rankSum / st.rankCount).toFixed(2)) : null,
          modelCells4w: st.cells,
          responseExcerpts: excerptsByName.get(name) ?? [],
        };
      })
      .sort((a, b) => {
        if (b.aiModelsThisWeek !== a.aiModelsThisWeek) return b.aiModelsThisWeek - a.aiModelsThisWeek;
        if (b.mentions4w !== a.mentions4w) return b.mentions4w - a.mentions4w;
        return (a.meanRank4w ?? 99) - (b.meanRank4w ?? 99);
      })
      .slice(0, 12);

    prepared.push({ target, raw, topCandidates: rankedCandidates });

    for (const c of rankedCandidates) {
      if (c.stem.length >= 2) {
        const k = `${regionMeta.officeCode}|${regionMeta.admstZoneNm ?? ''}|${c.stem}`;
        neisTasks.set(k, {
          officeCode: regionMeta.officeCode,
          admstZoneNm: regionMeta.admstZoneNm,
          acaNm: c.stem,
        });
      }
    }
    const subjectMeta = SUBJECT_LEAVES[target.leafKey];
    for (const kw of subjectMeta.neisBenchmarkKeywords.slice(0, 2)) {
      const k = `${regionMeta.officeCode}|${regionMeta.admstZoneNm ?? ''}|${kw}`;
      neisTasks.set(k, {
        officeCode: regionMeta.officeCode,
        admstZoneNm: regionMeta.admstZoneNm,
        acaNm: kw,
      });
    }
  }

  console.log(`[snapshot] 3/5 Querying NEIS API (${neisTasks.size} unique keys, cached where available)...`);
  const taskList = [...neisTasks.values()];
  let neisDone = 0;
  await runPool(taskList, 6, async (task) => {
    await fetchNeisCached(task.officeCode, task.admstZoneNm, task.acaNm);
    neisDone += 1;
    if (neisDone % 200 === 0 || neisDone === taskList.length) {
      console.log(`[snapshot]   NEIS progress ${neisDone}/${taskList.length} (errors: ${neisErrorCount}, cached: ${Object.keys(neisCache).length})`);
    }
    if (neisDone % 400 === 0) {
      await fs.writeFile(NEIS_CACHE_PATH, JSON.stringify(neisCache));
    }
  });
  await fs.writeFile(NEIS_CACHE_PATH, JSON.stringify(neisCache));
  if (neisErrorCount > 100) {
    console.warn(`[snapshot] WARNING: High NEIS error count (${neisErrorCount}). Results may be incomplete.`);
  }

  // Match academies
  const pageCap = process.env.NEIS_API_KEY?.trim() ? 100 : 5;
  const questions: Record<string, QuestionRecord> = {};
  const refDate = new Date(`${targetWeek}T00:00:00Z`);

  for (const p of prepared) {
    const regionMeta = REGION_META[p.target.regionSlug];
    const subjectMeta = SUBJECT_LEAVES[p.target.leafKey];
    const analysis = analyzeQuestionResponses(p.raw.responses ?? []);

    // Choose a realistic sample AI answer (prefer one that mentions at least 2 entities)
    const bestSample = [...(p.raw.responses ?? [])]
      .filter((r) => r.status === 'ok' && (r.response_text ?? '').length > 80)
      .sort((a, b) => (b.entities?.length ?? 0) - (a.entities?.length ?? 0))[0];

    const usedSlugs = new Set<string>();
    const academies: AcademyEntry[] = p.topCandidates.map((c, idx) => {
      const kDistrict = `${regionMeta.officeCode}|${regionMeta.admstZoneNm ?? ''}|${c.stem}`;
      const rows = neisCache[kDistrict] ?? [];
      const neis = matchAcademyToNeis(c.name, rows, {
        admstZoneNm: regionMeta.admstZoneNm,
        addressHint: regionMeta.addressHint,
        leafKey: p.target.leafKey,
        referenceDate: refDate,
        pageCap,
      });

      let aSlug = makeAcademySlug(p.target.slug, c.name, idx);
      while (usedSlugs.has(aSlug)) {
        aSlug = `${aSlug}-${idx + 1}`;
      }
      usedSlugs.add(aSlug);

      const links = buildGenRankLinks({
        questionSlug: p.target.slug,
        leafKey: p.target.leafKey,
        regionSlug: p.target.regionSlug,
        entitySlug: c.entitySlug,
      });

      return {
        slug: aSlug,
        entityId: c.entityId,
        entitySlug: c.entitySlug,
        name: c.name,
        regionSlug: p.target.regionSlug,
        leafKey: p.target.leafKey,
        questionSlug: p.target.slug,
        aiModelsThisWeek: c.aiModelsThisWeek,
        aiModelIds: c.aiModelIds,
        mentions4w: c.mentions4w,
        trials4w: c.trials4w,
        inclusionRate4w: c.inclusionRate4w,
        meanRank4w: c.meanRank4w,
        modelCells4w: c.modelCells4w,
        responseExcerpts: c.responseExcerpts,
        neis,
        genrankEntityUrl: links.entityUrl ?? links.questionUrl,
      };
    });

    // Build benchmark samples from matched academies + subject NEIS keyword queries
    const sampleCourses = academies
      .filter((a) => a.neis.status !== 'unmatched')
      .map((a) => a.neis.tuition.courses);
    for (const kw of subjectMeta.neisBenchmarkKeywords.slice(0, 2)) {
      const k = `${regionMeta.officeCode}|${regionMeta.admstZoneNm ?? ''}|${kw}`;
      for (const row of neisCache[k] ?? []) {
        sampleCourses.push(parseTuitionCourses(row.PSNBY_THCC_CNTNT));
      }
    }
    const benchmark = computeRegionBenchmark(sampleCourses);

    const links = buildGenRankLinks({
      questionSlug: p.target.slug,
      leafKey: p.target.leafKey,
      regionSlug: p.target.regionSlug,
    });

    questions[p.target.slug] = {
      slug: p.target.slug,
      text: p.raw.question.text,
      leafKey: p.target.leafKey,
      regionSlug: p.target.regionSlug,
      weekStart: p.raw.week_start || targetWeek,
      methodologyVersion: p.raw.methodology_version || '7.2',
      validResponseCount: analysis.validResponseCount,
      priceMentionCount: analysis.priceMentionCount,
      citations: analysis.citations,
      benchmark,
      academies,
      sampleAiAnswer: bestSample?.response_text ? bestSample.response_text.slice(0, 900) : null,
      sampleAiModelName: bestSample?.model_id ? modelNameById.get(bestSample.model_id) ?? bestSample.model_id : null,
      links: {
        questionUrl: links.questionUrl,
        categoryRegionUrl: links.categoryRegionUrl,
        categoryUrl: links.categoryUrl,
      },
    };
  }

  // Geocode unique street prefixes prioritized by featured school districts & frequency (Nominatim 1 req/sec policy)
  const featuredRegions = new Set([
    'seoul-gangnam', 'seoul-seocho', 'seoul-songpa', 'seoul-yangcheon', 'seoul-nowon',
    'gg-bundang', 'gg-anyang', 'gg-ilsan', 'busan-haeundae', 'daegu-suseong', 'incheon-songdo',
    'busan', 'daegu', 'daejeon', 'gwangju', 'incheon',
  ]);
  const streetWeights = new Map<string, number>();
  for (const q of Object.values(questions)) {
    for (const a of q.academies) {
      if (!a.neis.roadAddress) continue;
      const st = extractRoadStreetPrefix(a.neis.roadAddress);
      if (st.length < 4) continue;
      streetWeights.set(st, (streetWeights.get(st) ?? 0) + (featuredRegions.has(q.regionSlug) ? 10 : 1));
    }
  }
  const pinnedStreets = [
    '서울특별시 강남구 선릉로64길',
    '서울특별시 강남구 남부순환로',
    '서울특별시 강남구 도곡로63길',
    '서울특별시 강남구 도곡로77길',
    '서울특별시 강남구 역삼로',
    '서울특별시 강남구 테헤란로4길',
  ];
  const maxGeo = Number.parseInt(process.env.MAX_GEOCODE ?? '180', 10);
  const weightedStreets = [...streetWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([st]) => st);
  const streetsToFetch = [...new Set([...pinnedStreets, ...weightedStreets])]
    .filter((st) => !Object.prototype.hasOwnProperty.call(geocodeCache, st))
    .slice(0, maxGeo);

  console.log(
    `[snapshot] 4/5 Geocoding ${streetsToFetch.length} priority streets via Nominatim (${streetWeights.size} total unique streets)...`,
  );
  for (let i = 0; i < streetsToFetch.length; i += 1) {
    const st = streetsToFetch[i];
    if (i > 0) await new Promise((r) => setTimeout(r, 1050));
    const res = await geocodeKoreanAddress(st, { timeoutMs: 4500, skipPhoton: true });
    geocodeCache[st] = res;
    if ((i + 1) % 30 === 0 || i + 1 === streetsToFetch.length) {
      const hitCount = Object.values(geocodeCache).filter(Boolean).length;
      console.log(`[snapshot]   geocode progress ${i + 1}/${streetsToFetch.length} (cached hits: ${hitCount})`);
      await fs.writeFile(GEOCODE_CACHE_PATH, JSON.stringify(geocodeCache));
    }
  }
  await fs.writeFile(GEOCODE_CACHE_PATH, JSON.stringify(geocodeCache));

  // Attach geocoded coordinates to matched academies (full address or street prefix match)
  for (const q of Object.values(questions)) {
    for (const a of q.academies) {
      if (!a.neis.roadAddress) continue;
      const fullKey = cleanKoreanRoadAddress(a.neis.roadAddress);
      const streetKey = extractRoadStreetPrefix(a.neis.roadAddress);
      const geo = geocodeCache[fullKey] ?? geocodeCache[streetKey];
      if (geo) {
        a.neis.lat = geo.lat;
        a.neis.lng = geo.lng;
        a.neis.geocodeSource = geo.source;
      }
    }
  }

  console.log('[snapshot] 5/5 Computing regional summaries and nationwide findings...');
  const regionMap = new Map<string, RegionSummary>();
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

  const regionMedians = new Map<string, number[]>();

  for (const q of Object.values(questions)) {
    const meta = REGION_META[q.regionSlug];
    if (!regionMap.has(q.regionSlug)) {
      regionMap.set(q.regionSlug, {
        slug: meta.slug,
        nameKo: meta.nameKo,
        shortName: meta.shortName,
        level: meta.level,
        officeCode: meta.officeCode,
        officeName: meta.officeName,
        admstZoneNm: meta.admstZoneNm,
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
            regionName: meta.nameKo,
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
    priceMentionRate: totalAiResponses > 0 ? Number((priceMentionCount / totalAiResponses).toFixed(4)) : 0,
    totalAcademies,
    neisMatchedCount,
    neisMatchRate: totalAcademies > 0 ? Number((neisMatchedCount / totalAcademies).toFixed(4)) : 0,
    tuitionDisclosedCount,
    tuitionDisclosedRate: neisMatchedCount > 0 ? Number((tuitionDisclosedCount / neisMatchedCount).toFixed(4)) : 0,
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

  const snapshot: SnapshotData = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    weekStart: targetWeek,
    methodologyVersion: Object.values(questions)[0]?.methodologyVersion ?? '7.2',
    models,
    regions,
    questions,
    findings,
  };

  const serialized = JSON.stringify(snapshot);
  await fs.writeFile(SNAPSHOT_PATH, serialized, 'utf8');
  const sizeMb = (Buffer.byteLength(serialized, 'utf8') / (1024 * 1024)).toFixed(2);
  console.log('[snapshot] Done!', {
    weekStart: snapshot.weekStart,
    regions: snapshot.regions.length,
    questions: findings.totalQuestions,
    sizeMb: `${sizeMb} MB`,
    findings,
  });
}

main().catch((err) => {
  console.error('[snapshot] FAILED:', err instanceof Error ? err.message : 'unknown error');
  process.exit(1);
});
