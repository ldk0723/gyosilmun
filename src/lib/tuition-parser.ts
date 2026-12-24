import type { RegionBenchmark, SchoolLevel, TuitionCourse, TuitionSummary } from './types.ts';

const MAX_VALID_MONTHLY_KRW = 20_000_000;

function detectSchoolLevel(courseName: string): SchoolLevel {
  if (/초등|초\d|유아|어린이|키즈/.test(courseName)) return '초등';
  if (/중등|중학|중\d/.test(courseName)) return '중등';
  if (/고등|고\d|수능|입시|재수/.test(courseName)) return '고등';
  if (/성인|직장|토익|오픽|자격|실버/.test(courseName)) return '성인';
  return '일반';
}

export function parseTuitionCourses(raw: string | null | undefined): TuitionCourse[] {
  if (!raw || typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const courses: TuitionCourse[] = [];
  for (const chunk of trimmed.split(',')) {
    const part = chunk.trim();
    if (!part) continue;
    const colonIdx = part.lastIndexOf(':');
    if (colonIdx <= 0) continue;

    const courseName = part.slice(0, colonIdx).trim();
    const rawAmount = part.slice(colonIdx + 1).replace(/[^\d.-]/g, '').trim();
    if (!courseName || !rawAmount || !/^\d+$/.test(rawAmount)) continue;

    const amountKrw = Number.parseInt(rawAmount, 10);
    if (!Number.isFinite(amountKrw) || amountKrw <= 0 || amountKrw > MAX_VALID_MONTHLY_KRW) {
      continue;
    }

    courses.push({
      courseName,
      level: detectSchoolLevel(courseName),
      amountKrw,
    });
  }

  return courses;
}

function medianOf(sortedNumbers: number[]): number {
  const mid = Math.floor(sortedNumbers.length / 2);
  if (sortedNumbers.length % 2 === 1) return sortedNumbers[mid];
  return Math.round((sortedNumbers[mid - 1] + sortedNumbers[mid]) / 2);
}

export function summarizeTuition(courses: TuitionCourse[]): Omit<TuitionSummary, 'courses'> {
  if (!courses || courses.length === 0) {
    return {
      disclosed: false,
      minKrw: null,
      medianKrw: null,
      maxKrw: null,
    };
  }
  const sorted = courses.map((c) => c.amountKrw).sort((a, b) => a - b);
  return {
    disclosed: true,
    minKrw: sorted[0],
    medianKrw: medianOf(sorted),
    maxKrw: sorted[sorted.length - 1],
  };
}

export function computeRegionBenchmark(samples: TuitionCourse[][]): RegionBenchmark {
  const sampleCount = samples.length;
  const disclosedMedians: number[] = [];
  let minKrw: number | null = null;
  let maxKrw: number | null = null;

  for (const courses of samples) {
    if (!courses || courses.length === 0) continue;
    const s = summarizeTuition(courses);
    if (!s.disclosed || s.medianKrw === null || s.minKrw === null || s.maxKrw === null) continue;
    disclosedMedians.push(s.medianKrw);
    minKrw = minKrw === null ? s.minKrw : Math.min(minKrw, s.minKrw);
    maxKrw = maxKrw === null ? s.maxKrw : Math.max(maxKrw, s.maxKrw);
  }

  if (disclosedMedians.length === 0) {
    return {
      sampleCount,
      disclosedCount: 0,
      minKrw: null,
      medianKrw: null,
      maxKrw: null,
    };
  }

  disclosedMedians.sort((a, b) => a - b);
  return {
    sampleCount,
    disclosedCount: disclosedMedians.length,
    minKrw,
    medianKrw: medianOf(disclosedMedians),
    maxKrw,
  };
}
