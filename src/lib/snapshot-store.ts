import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getRegionMeta, getSubjectMeta } from './regions-map.ts';
import { refreshSnapshotIfNewerWeek } from './snapshot-refresh.ts';
import type {
  AcademyEntry,
  QuestionRecord,
  RegionSummary,
  SnapshotData,
  SubjectLeafKey,
} from './types.ts';

export interface RefreshCheckResult {
  checked: boolean;
  hasRuntimeKey: boolean;
  currentWeek: string;
  latestWeek: string;
  updated: boolean;
  message: string;
  refreshedQuestions?: number;
}

let cachedSnapshot: SnapshotData | null = null;
let cachedBundledPath = '';
let cachedRuntimePath = '';
let cachedBundledMtimeMs: number | null = null;
let cachedRuntimeMtimeMs: number | null = null;
let nextRefreshAllowedMs = 0;
let refreshInFlight: Promise<RefreshCheckResult> | null = null;

function getBundledSnapshotFilePath(): string {
  return path.resolve(process.cwd(), 'data', 'snapshot.json');
}

export function getRuntimeSnapshotCachePath(): string {
  return (
    process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH?.trim() ||
    path.join(os.tmpdir(), 'gyosilmun-snapshot.json')
  );
}

function statMtimeOrNull(filePath: string): number | null {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return null;
  }
}

function isValidSnapshotData(value: unknown): value is SnapshotData {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<SnapshotData>;
  return (
    typeof candidate.weekStart === 'string' &&
    Boolean(candidate.questions) &&
    typeof candidate.questions === 'object'
  );
}

function tryLoadSnapshot(
  filePath: string,
  mtimeMs: number | null,
): { data: SnapshotData; mtimeMs: number } | null {
  if (mtimeMs === null) return null;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (!isValidSnapshotData(parsed)) return null;
    return { data: parsed, mtimeMs };
  } catch {
    return null;
  }
}

function writeAtomicJson(targetPath: string, serialized: string): void {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, serialized, 'utf8');
    fs.renameSync(tmpPath, targetPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup failures
    }
    throw err;
  }
}

async function persistSnapshotAtomically(next: SnapshotData): Promise<void> {
  const serialized = JSON.stringify(next);
  const bundledPath = getBundledSnapshotFilePath();
  const runtimePath = getRuntimeSnapshotCachePath();
  const hasExplicitRuntimePath = Boolean(process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH?.trim());

  if (hasExplicitRuntimePath) {
    writeAtomicJson(runtimePath, serialized);
  } else {
    try {
      writeAtomicJson(bundledPath, serialized);
    } catch (err) {
      const code = (err as NodeJS.ErrnoException | null)?.code;
      if (code === 'EACCES' || code === 'EROFS' || code === 'EPERM') {
        writeAtomicJson(runtimePath, serialized);
      } else {
        throw err;
      }
    }
  }

  cachedSnapshot = next;
  cachedBundledPath = bundledPath;
  cachedRuntimePath = runtimePath;
  cachedBundledMtimeMs = statMtimeOrNull(bundledPath);
  cachedRuntimeMtimeMs = statMtimeOrNull(runtimePath);
}

export function getSnapshot(): SnapshotData {
  const bundledPath = getBundledSnapshotFilePath();
  const runtimePath = getRuntimeSnapshotCachePath();
  const bundledMtime = statMtimeOrNull(bundledPath);
  const runtimeMtime = runtimePath === bundledPath ? bundledMtime : statMtimeOrNull(runtimePath);

  if (
    cachedSnapshot &&
    cachedBundledPath === bundledPath &&
    cachedRuntimePath === runtimePath &&
    cachedBundledMtimeMs === bundledMtime &&
    cachedRuntimeMtimeMs === runtimeMtime
  ) {
    return cachedSnapshot;
  }

  const bundled = tryLoadSnapshot(bundledPath, bundledMtime);
  const runtime = runtimePath === bundledPath ? null : tryLoadSnapshot(runtimePath, runtimeMtime);

  let chosen: SnapshotData | null = null;
  if (bundled && runtime) {
    if (runtime.data.weekStart > bundled.data.weekStart) {
      chosen = runtime.data;
    } else if (bundled.data.weekStart > runtime.data.weekStart) {
      chosen = bundled.data;
    } else {
      chosen = runtime.mtimeMs > bundled.mtimeMs ? runtime.data : bundled.data;
    }
  } else {
    chosen = runtime?.data ?? bundled?.data ?? null;
  }

  if (!chosen) {
    throw new Error(`Snapshot file not found or invalid at ${bundledPath}`);
  }

  cachedSnapshot = chosen;
  cachedBundledPath = bundledPath;
  cachedRuntimePath = runtimePath;
  cachedBundledMtimeMs = bundledMtime;
  cachedRuntimeMtimeMs = runtimeMtime;
  return chosen;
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

export async function checkNewWeekIfConfigured(): Promise<RefreshCheckResult> {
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

  if (refreshInFlight) {
    return refreshInFlight;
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
  refreshInFlight = (async (): Promise<RefreshCheckResult> => {
    try {
      const result = await refreshSnapshotIfNewerWeek({
        current: snap,
        apiKey,
        persistFn: persistSnapshotAtomically,
      });

      if (result.outcome === 'updated' || result.outcome === 'up_to_date') {
        nextRefreshAllowedMs = Date.now() + sixHoursMs;
      }

      return {
        checked: result.checked,
        hasRuntimeKey: true,
        currentWeek: result.currentWeek,
        latestWeek: result.latestWeek,
        updated: result.updated,
        message: result.message,
        refreshedQuestions: result.refreshedQuestions,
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
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

