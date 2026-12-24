import type { RegionBenchmark, SchoolLevel, TuitionCourse, TuitionSummary } from './types.ts';

const MAX_VALID_MONTHLY_KRW = 20_000_000;
const NON_TUITION_RE = /(할인|감면|환불|공제|보증금|입학금|교재비|재료비|모의고사|특강비|응시료)/;

function detectSchoolLevel(courseName: string): SchoolLevel {
  if (/초등|(?:^|[^\p{L}])초\d|유아|어린이|키즈/u.test(courseName)) return '초등';
  if (/중등|중학|(?:^|[^\p{L}])중\d/u.test(courseName)) return '중등';
  if (/고등|(?:^|[^\p{L}])고\d|수능|입시|재수/u.test(courseName)) return '고등';
  if (/성인|직장|토익|오픽|자격|실버/.test(courseName)) return '성인';
  return '일반';
}

export function parseTuitionCourses(raw: string | null | undefined): TuitionCourse[] {
  if (!raw || typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const courses: TuitionCourse[] = [];
  // Split on commas that are NOT thousands separators (e.g. 180,000)
  for (const chunk of trimmed.split(/,(?!\d{3}(?:\D|$))/)) {
    const part = chunk.trim();
    if (!part) continue;
    const colonIdx = part.lastIndexOf(':');
    if (colonIdx <= 0) continue;

    const courseName = part.slice(0, colonIdx).trim();
    if (!courseName || NON_TUITION_RE.test(courseName)) continue;

    const rhs = part.slice(colonIdx + 1).trim();
    // Strict integer amount check (optional thousands commas and trailing '원')
    const match = rhs.match(/^(\d{1,3}(?:,\d{3})+|\d+)\s*(?:원)?$/);
    if (!match) continue;

    const amountKrw = Number.parseInt(match[1].replace(/,/g, ''), 10);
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
