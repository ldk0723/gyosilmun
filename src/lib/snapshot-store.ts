import fs from 'node:fs';
import path from 'node:path';
import { getRegionMeta, getSubjectMeta } from './regions-map.ts';
import type {
  AcademyEntry,
  QuestionRecord,
  RegionSummary,
  SnapshotData,
  SubjectLeafKey,
} from './types.ts';

let cachedSnapshot: SnapshotData | null = null;
let cachedMtimeMs = 0;
let nextRefreshAllowedMs = 0;

function getSnapshotFilePath(): string {
  return path.resolve(process.cwd(), 'data', 'snapshot.json');
}

export function getSnapshot(): SnapshotData {
  const filePath = getSnapshotFilePath();
  const stat = fs.statSync(filePath);
  if (!cachedSnapshot || stat.mtimeMs !== cachedMtimeMs) {
    const raw = fs.readFileSync(filePath, 'utf8');
    cachedSnapshot = JSON.parse(raw) as SnapshotData;
    cachedMtimeMs = stat.mtimeMs;
  }
  return cachedSnapshot;
}

export function getQuestionBySlug(slug: string): QuestionRecord | null {
  const snap = getSnapshot();
  return snap.questions[slug] ?? null;
}

export function getRegionDetail(regionSlug: string): {
  region: RegionSummary;
  questions: QuestionRecord[];
} | null {
  const snap = getSnapshot();
  const region = snap.regions.find((r) => r.slug === regionSlug);
  if (!region) return null;
  const questions = Object.values(snap.questions)
    .filter((q) => q.regionSlug === regionSlug)
    .sort((a, b) => a.leafKey.localeCompare(b.leafKey));
  return { region, questions };
}

export function getCategoryDetail(leafKey: SubjectLeafKey): {
  subject: ReturnType<typeof getSubjectMeta>;
  questions: Array<QuestionRecord & { regionName: string }>;
} | null {
  const subject = getSubjectMeta(leafKey);
  if (!subject) return null;
  const snap = getSnapshot();
  const questions = Object.values(snap.questions)
    .filter((q) => q.leafKey === leafKey)
    .map((q) => ({
      ...q,
      regionName: getRegionMeta(q.regionSlug)?.nameKo ?? q.regionSlug,
    }))
    .sort((a, b) => a.regionName.localeCompare(b.regionName, 'ko'));
  return { subject, questions };
}

export function getAcademyBySlug(slug: string): {
  academy: AcademyEntry;
  question: QuestionRecord;
} | null {
  const snap = getSnapshot();
  for (const q of Object.values(snap.questions)) {
    const found = q.academies.find((a) => a.slug === slug);
    if (found) return { academy: found, question: q };
  }
  return null;
}

export function getAllAcademySlugs(limit = 500): string[] {
  const snap = getSnapshot();
  const out: string[] = [];
  for (const q of Object.values(snap.questions)) {
    for (const a of q.academies) {
      out.push(a.slug);
      if (out.length >= limit) return out;
    }
  }
  return out;
}

export function findGenRankMatchesInRegion(
  regionSlug: string | null | undefined,
  stemOrName: string,
): Array<{ name: string; questionSlug: string; aiModelsThisWeek: number; inclusionRate4w: number; genrankEntityUrl: string }> {
  const snap = getSnapshot();
  const normalizedTarget = stemOrName.replace(/\s+/g, '').toLowerCase();
  if (normalizedTarget.length < 2) return [];

  const questions = regionSlug
    ? Object.values(snap.questions).filter((q) => q.regionSlug === regionSlug)
    : Object.values(snap.questions);

  const hits: Array<{
    name: string;
    questionSlug: string;
    aiModelsThisWeek: number;
    inclusionRate4w: number;
    genrankEntityUrl: string;
  }> = [];

  for (const q of questions) {
    for (const a of q.academies) {
      const n = a.name.replace(/\s+/g, '').toLowerCase();
      if (n === normalizedTarget || n.includes(normalizedTarget) || normalizedTarget.includes(n)) {
        hits.push({
          name: a.name,
          questionSlug: q.slug,
          aiModelsThisWeek: a.aiModelsThisWeek,
          inclusionRate4w: a.inclusionRate4w,
          genrankEntityUrl: a.genrankEntityUrl,
        });
      }
    }
  }

  return hits.slice(0, 3);
}

export async function checkNewWeekIfConfigured(): Promise<{
  checked: boolean;
  hasRuntimeKey: boolean;
  currentWeek: string;
  latestWeek: string;
  updated: boolean;
  message: string;
}> {
  const snap = getSnapshot();
  const apiKey = process.env.GENRANK_API_KEY?.trim();
  if (!apiKey) {
    return {
      checked: false,
      hasRuntimeKey: false,
      currentWeek: snap.weekStart,
      latestWeek: snap.weekStart,
      updated: false,
      message: '주간 자동 갱신은 매주 일요일 05:30 KST 기준으로 반영됩니다.',
    };
  }

  const now = Date.now();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const fiveMinutesMs = 5 * 60 * 1000;
  if (now < nextRefreshAllowedMs) {
    return {
      checked: false,
      hasRuntimeKey: true,
      currentWeek: snap.weekStart,
      latestWeek: snap.weekStart,
      updated: false,
      message: '최근에 이미 측정 주를 확인했습니다. 잠시 후 다시 확인해 주세요.',
    };
  }

  nextRefreshAllowedMs = now + fiveMinutesMs;
  try {
    const res = await fetch('https://www.genrank.com/api/v2/runs?language=ko&scope=regional&weeks=2', {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(4000),
      cache: 'no-store',
    });
    if (!res.ok) {
      return {
        checked: true,
        hasRuntimeKey: true,
        currentWeek: snap.weekStart,
        latestWeek: snap.weekStart,
        updated: false,
        message: `측정 주 확인 응답 지연(HTTP ${res.status}) — 기존 캐시로 유지합니다.`,
      };
    }
    const data = (await res.json()) as { runs?: Array<{ week_start: string; status: string }> };
    const latest = data.runs?.find((r) => r.status === 'completed')?.week_start ?? snap.weekStart;
    nextRefreshAllowedMs = now + sixHoursMs;
    return {
      checked: true,
      hasRuntimeKey: true,
      currentWeek: snap.weekStart,
      latestWeek: latest,
      updated: false,
      message:
        latest > snap.weekStart
          ? `새 측정 주(${latest})가 감지되었습니다. 주간 갱신 작업으로 스냅샷이 곧 반영됩니다.`
          : `현재 최신 측정 주(${snap.weekStart}) 데이터를 사용 중입니다.`,
    };
  } catch {
    return {
      checked: true,
      hasRuntimeKey: true,
      currentWeek: snap.weekStart,
      latestWeek: snap.weekStart,
      updated: false,
      message: '외부 API 응답 지연으로 기존 스냅샷을 유지합니다.',
    };
  }
}
