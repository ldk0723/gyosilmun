import type { AcademyEntry } from './types.ts';

export const TOUR_STORAGE_KEY = 'gyosilmun_tour_v1';
export const MAX_TOUR_ITEMS = 5;

const MAX_MEMO_LENGTH = 300;
const MAX_SHARE_ENCODED_LENGTH = 4000;
const MAX_KRW_VALUE = 100_000_000;
const MAX_CHECKED_QUESTIONS = 30;
const MAX_CHECKED_INDEX = 99;
const SEOUL_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const TOUR_STATUSES = ['planned', 'visited', 'shortlist', 'dropped'] as const;

export type TourStatus = (typeof TOUR_STATUSES)[number];

export interface TourItem {
  academySlug: string;
  questionSlug: string;
  name: string;
  regionLabel: string;
  subjectLabel: string;
  savedWeekStart: string;
  savedAiModelsThisWeek: number;
  savedDisclosedMinKrw: number | null;
  status: TourStatus;
  quotedTuitionKrw: number | null;
  quotedExtraKrw: number | null;
  visitDate: string;
  visitTime: string;
  checkedQuestions: number[];
  memo: string;
  roadAddress: string | null;
  tel: string | null;
  genrankEntityUrl: string;
}

export interface TourState {
  version: 1;
  updatedAt: string;
  items: TourItem[];
}

export interface TourWeeklyDiff {
  academySlug: string;
  name: string;
  weekChanged: boolean;
  previousWeek: string;
  currentWeek: string;
  aiModelsDelta: number;
  tuitionChanged: boolean;
  summary: string;
}

export interface SharedTourEntry {
  academySlug: string;
  status: TourStatus;
  quotedTuitionKrw: number | null;
  quotedExtraKrw: number | null;
  visitDate: string;
  visitTime: string;
  memo: string;
}

type ShareTuple = [
  string,
  TourStatus,
  number | null,
  number | null,
  string,
  string,
  string,
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function trimSurrogateTail(value: string): string {
  if (value.length === 0) return value;
  const lastCode = value.charCodeAt(value.length - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) {
    return value.slice(0, -1);
  }
  return value;
}

function sanitizeMemo(
  value: unknown,
  options: { preserveWhitespace?: boolean } = {},
): string {
  if (typeof value !== 'string') return '';
  const normalized = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  const cleaned = options.preserveWhitespace ? normalized : normalized.trim();
  return trimSurrogateTail(cleaned.slice(0, MAX_MEMO_LENGTH));
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim();
  return trimSurrogateTail(cleaned.slice(0, maxLength));
}

function sanitizeNullableText(value: unknown, maxLength: number): string | null {
  const cleaned = sanitizeText(value, maxLength);
  return cleaned.length > 0 ? cleaned : null;
}

function sanitizeSafeUrl(value: unknown): string {
  const cleaned = sanitizeText(value, 500);
  if (
    cleaned.startsWith('https://') ||
    cleaned.startsWith('http://') ||
    (cleaned.startsWith('/') && !cleaned.startsWith('//') && !cleaned.startsWith('/\\'))
  ) {
    return cleaned;
  }
  return '';
}

function sanitizeStatus(value: unknown): TourStatus {
  if (
    typeof value === 'string' &&
    (TOUR_STATUSES as readonly string[]).includes(value)
  ) {
    return value as TourStatus;
  }
  return 'planned';
}

function sanitizeNullableKrw(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return Math.min(MAX_KRW_VALUE, Math.round(value));
}

function sanitizeNonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.round(value);
}

function parseValidDateParts(
  value: unknown,
): { year: number; month: number; day: number } | null {
  if (typeof value !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function sanitizeDate(value: unknown): string {
  const parts = parseValidDateParts(value);
  if (!parts) return '';
  return `${String(parts.year).padStart(4, '0')}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`;
}

function parseValidTimeParts(
  value: unknown,
): { hour: number; minute: number } | null {
  if (typeof value !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return { hour: Number(match[1]), minute: Number(match[2]) };
}

function sanitizeTime(value: unknown): string {
  const parts = parseValidTimeParts(value);
  if (!parts) return '';
  return `${String(parts.hour).padStart(2, '0')}:${String(parts.minute).padStart(2, '0')}`;
}

function sanitizeCheckedQuestions(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<number>();
  for (const entry of value) {
    if (
      typeof entry === 'number' &&
      Number.isInteger(entry) &&
      entry >= 0 &&
      entry <= MAX_CHECKED_INDEX
    ) {
      unique.add(entry);
    }
  }
  return Array.from(unique)
    .sort((a, b) => a - b)
    .slice(0, MAX_CHECKED_QUESTIONS);
}

function sanitizeTourItem(
  raw: unknown,
  options: { preserveMemoWhitespace?: boolean } = {},
): TourItem | null {
  if (!isRecord(raw)) return null;
  const academySlug = sanitizeText(raw.academySlug, 240);
  const name = sanitizeText(raw.name, 120);
  if (!academySlug || !name) return null;

  return {
    academySlug,
    questionSlug: sanitizeText(raw.questionSlug, 200),
    name,
    regionLabel: sanitizeText(raw.regionLabel, 60),
    subjectLabel: sanitizeText(raw.subjectLabel, 60),
    savedWeekStart: sanitizeDate(raw.savedWeekStart),
    savedAiModelsThisWeek: sanitizeNonNegativeInt(raw.savedAiModelsThisWeek),
    savedDisclosedMinKrw: sanitizeNullableKrw(raw.savedDisclosedMinKrw),
    status: sanitizeStatus(raw.status),
    quotedTuitionKrw: sanitizeNullableKrw(raw.quotedTuitionKrw),
    quotedExtraKrw: sanitizeNullableKrw(raw.quotedExtraKrw),
    visitDate: sanitizeDate(raw.visitDate),
    visitTime: sanitizeTime(raw.visitTime),
    checkedQuestions: sanitizeCheckedQuestions(raw.checkedQuestions),
    memo: sanitizeMemo(raw.memo, {
      preserveWhitespace: options.preserveMemoWhitespace,
    }),
    roadAddress: sanitizeNullableText(raw.roadAddress, 240),
    tel: sanitizeNullableText(raw.tel, 40),
    genrankEntityUrl: sanitizeSafeUrl(raw.genrankEntityUrl),
  };
}

function emptyTourState(): TourState {
  return {
    version: 1,
    updatedAt: '',
    items: [],
  };
}

export function parseTourState(raw: string | null): TourState {
  if (!raw || typeof raw !== 'string') {
    return emptyTourState();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.items)) {
      return emptyTourState();
    }
    const seen = new Set<string>();
    const items: TourItem[] = [];
    for (const candidate of parsed.items) {
      if (items.length >= MAX_TOUR_ITEMS) break;
      const sanitized = sanitizeTourItem(candidate);
      if (!sanitized || seen.has(sanitized.academySlug)) continue;
      seen.add(sanitized.academySlug);
      items.push(sanitized);
    }
    return {
      version: 1,
      updatedAt: sanitizeText(parsed.updatedAt, 64),
      items,
    };
  } catch {
    return emptyTourState();
  }
}

export function upsertTourItem(state: TourState, item: TourItem): TourState {
  const sanitized = sanitizeTourItem(item, { preserveMemoWhitespace: true });
  if (!sanitized) return state;

  const existingIndex = state.items.findIndex(
    (entry) => entry.academySlug === sanitized.academySlug,
  );
  if (existingIndex !== -1) {
    const items = state.items.slice();
    items[existingIndex] = sanitized;
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      items,
    };
  }

  if (state.items.length >= MAX_TOUR_ITEMS) {
    return state;
  }

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: [...state.items, sanitized],
  };
}

export function removeTourItem(state: TourState, academySlug: string): TourState {
  const items = state.items.filter((entry) => entry.academySlug !== academySlug);
  if (items.length === state.items.length) {
    return state;
  }
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items,
  };
}

function encodeUtf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64UrlToUtf8(encoded: string): string | null {
  if (!/^[A-Za-z0-9\-_]+$/.test(encoded) || encoded.length % 4 === 1) {
    return null;
  }
  try {
    const padLength = (4 - (encoded.length % 4)) % 4;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLength);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function encodeTourSharePayload(items: TourItem[]): string {
  const seen = new Set<string>();
  const tuples: ShareTuple[] = [];
  for (const item of items) {
    if (tuples.length >= MAX_TOUR_ITEMS) break;
    const academySlug = sanitizeText(item.academySlug, 240);
    if (!academySlug || seen.has(academySlug)) continue;
    seen.add(academySlug);
    tuples.push([
      academySlug,
      sanitizeStatus(item.status),
      sanitizeNullableKrw(item.quotedTuitionKrw),
      sanitizeNullableKrw(item.quotedExtraKrw),
      sanitizeDate(item.visitDate),
      sanitizeTime(item.visitTime),
      sanitizeMemo(item.memo),
    ]);
  }
  return encodeUtf8ToBase64Url(JSON.stringify({ v: 1, i: tuples }));
}

export function decodeTourSharePayload(
  encoded: string | null | undefined,
): SharedTourEntry[] {
  if (
    typeof encoded !== 'string' ||
    encoded.length === 0 ||
    encoded.length > MAX_SHARE_ENCODED_LENGTH
  ) {
    return [];
  }
  const decodedJson = decodeBase64UrlToUtf8(encoded);
  if (!decodedJson) return [];

  try {
    const parsed: unknown = JSON.parse(decodedJson);
    if (!isRecord(parsed) || parsed.v !== 1 || !Array.isArray(parsed.i)) {
      return [];
    }
    const seen = new Set<string>();
    const entries: SharedTourEntry[] = [];
    for (const tuple of parsed.i) {
      if (entries.length >= MAX_TOUR_ITEMS) break;
      if (!Array.isArray(tuple) || tuple.length < 7) continue;
      const academySlug = sanitizeText(tuple[0], 240);
      if (!academySlug || seen.has(academySlug)) continue;
      seen.add(academySlug);
      entries.push({
        academySlug,
        status: sanitizeStatus(tuple[1]),
        quotedTuitionKrw: sanitizeNullableKrw(tuple[2]),
        quotedExtraKrw: sanitizeNullableKrw(tuple[3]),
        visitDate: sanitizeDate(tuple[4]),
        visitTime: sanitizeTime(tuple[5]),
        memo: sanitizeMemo(tuple[6]),
      });
    }
    return entries;
  } catch {
    return [];
  }
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function formatIcsLocalDateTime(date: Date): string {
  return (
    String(date.getUTCFullYear()).padStart(4, '0') +
    String(date.getUTCMonth() + 1).padStart(2, '0') +
    String(date.getUTCDate()).padStart(2, '0') +
    'T' +
    String(date.getUTCHours()).padStart(2, '0') +
    String(date.getUTCMinutes()).padStart(2, '0') +
    '00'
  );
}

function formatIcsUtcStamp(date: Date): string {
  return (
    String(date.getUTCFullYear()).padStart(4, '0') +
    String(date.getUTCMonth() + 1).padStart(2, '0') +
    String(date.getUTCDate()).padStart(2, '0') +
    'T' +
    String(date.getUTCHours()).padStart(2, '0') +
    String(date.getUTCMinutes()).padStart(2, '0') +
    String(date.getUTCSeconds()).padStart(2, '0') +
    'Z'
  );
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function buildConsultationIcs(opts: {
  academyName: string;
  visitDate: string;
  visitTime: string;
  roadAddress: string | null;
  questions: string[];
  pageUrl: string;
}): string {
  const now = new Date();
  const parsedDate = parseValidDateParts(opts.visitDate);
  let year: number;
  let month: number;
  let day: number;
  if (parsedDate) {
    year = parsedDate.year;
    month = parsedDate.month;
    day = parsedDate.day;
  } else {
    const tomorrowKst = new Date(now.getTime() + SEOUL_OFFSET_MS + DAY_MS);
    year = tomorrowKst.getUTCFullYear();
    month = tomorrowKst.getUTCMonth() + 1;
    day = tomorrowKst.getUTCDate();
  }

  const parsedTime = parseValidTimeParts(opts.visitTime);
  const hour = parsedTime ? parsedTime.hour : 14;
  const minute = parsedTime ? parsedTime.minute : 0;

  const startDate = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));
  const endDate = new Date(startDate.getTime() + HOUR_MS);
  const dtStart = formatIcsLocalDateTime(startDate);
  const dtEnd = formatIcsLocalDateTime(endDate);
  const dtStamp = formatIcsUtcStamp(now);

  const safeName = sanitizeText(opts.academyName, 120) || '학원 상담';
  const safeAddress = sanitizeNullableText(opts.roadAddress, 240);
  const safePageUrl = sanitizeSafeUrl(opts.pageUrl);
  const safeQuestions = opts.questions
    .map((q) => sanitizeText(q, 240))
    .filter((q) => q.length > 0)
    .slice(0, 20);

  const descriptionLines: string[] = [];
  if (safeQuestions.length > 0) {
    descriptionLines.push('[상담 질문 체크리스트]');
    safeQuestions.forEach((question, index) => {
      descriptionLines.push(`${index + 1}. ${question}`);
    });
  }
  if (safePageUrl) {
    if (descriptionLines.length > 0) descriptionLines.push('');
    descriptionLines.push(`교실문 앞 투어 보기: ${safePageUrl}`);
  }

  const uid = `${dtStart}-${fnv1aHex(`${dtStart}|${safeName}|${safePageUrl}`)}@gyosilmun`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gyosilmun//Consultation Tour//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Seoul',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    'TZNAME:KST',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART;TZID=Asia/Seoul:${dtStart}`,
    `DTEND;TZID=Asia/Seoul:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`[교실문 앞] ${safeName} 상담`)}`,
  ];

  if (safeAddress) {
    lines.push(`LOCATION:${escapeIcsText(safeAddress)}`);
  }
  if (descriptionLines.length > 0) {
    lines.push(`DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`);
  }
  if (safePageUrl) {
    lines.push(`URL:${safePageUrl}`);
  }

  lines.push(
    'BEGIN:VALARM',
    'TRIGGER:-PT60M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`${safeName} 상담 1시간 전입니다.`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  );

  return lines.join('\r\n');
}

function formatTuitionBrief(amountKrw: number | null): string {
  if (amountKrw === null || !Number.isFinite(amountKrw)) return '미기재';
  const man = amountKrw / 10000;
  if (Number.isInteger(man)) return `${man}만원`;
  return `${Math.round(amountKrw).toLocaleString('ko-KR')}원`;
}

export function computeTourWeeklyDiffs(
  items: TourItem[],
  currentSnapshotWeek: string,
  lookupAcademy: (slug: string) => AcademyEntry | null,
): TourWeeklyDiff[] {
  const currentWeek = sanitizeDate(currentSnapshotWeek) || sanitizeText(currentSnapshotWeek, 32);

  return items.map((item) => {
    const previousWeek = item.savedWeekStart;
    const weekChanged = Boolean(currentWeek) && previousWeek !== currentWeek;
    const academy = lookupAcademy(item.academySlug);

    if (!academy) {
      return {
        academySlug: item.academySlug,
        name: item.name,
        weekChanged,
        previousWeek,
        currentWeek,
        aiModelsDelta: 0,
        tuitionChanged: false,
        summary: weekChanged
          ? `${previousWeek} → ${currentWeek} 주간 스냅샷에서 항목이 확인되지 않습니다.`
          : '현재 스냅샷에서 항목이 확인되지 않습니다.',
      };
    }

    const currentAiModels =
      typeof academy.aiModelsThisWeek === 'number' && Number.isFinite(academy.aiModelsThisWeek)
        ? academy.aiModelsThisWeek
        : 0;
    const aiModelsDelta = currentAiModels - item.savedAiModelsThisWeek;
    const currentMinKrw = academy.neis?.tuition?.minKrw ?? null;
    const tuitionChanged = currentMinKrw !== item.savedDisclosedMinKrw;

    const parts: string[] = [];
    if (aiModelsDelta > 0) {
      parts.push(`AI 언급 모델 +${aiModelsDelta}곳`);
    } else if (aiModelsDelta < 0) {
      parts.push(`AI 언급 모델 ${aiModelsDelta}곳`);
    }
    if (tuitionChanged) {
      parts.push(
        `공시 최저 수강료 변동 (${formatTuitionBrief(item.savedDisclosedMinKrw)} → ${formatTuitionBrief(currentMinKrw)})`,
      );
    }

    const summary =
      parts.length > 0
        ? parts.join(' · ')
        : weekChanged
          ? `${previousWeek} → ${currentWeek} 저장 시점 대비 변동 없음`
          : '저장 시점과 같은 주차 스냅샷';

    return {
      academySlug: item.academySlug,
      name: item.name,
      weekChanged,
      previousWeek,
      currentWeek,
      aiModelsDelta,
      tuitionChanged,
      summary,
    };
  });
}
