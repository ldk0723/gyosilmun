import { parseTuitionCourses, summarizeTuition } from './tuition-parser.ts';
import type {
  NeisAcademyRow,
  NeisBranchSummary,
  NeisMatchResult,
  ScaleLabel,
  SubjectLeafKey,
} from './types.ts';

const BRANCH_WORDS_RE =
  /(대치본관|해운대센텀직영점|해운대점|센텀점|남천점|사하본원|부산서면|서면점|분당점|송도점|목동점|평촌점|수성점|잠실점|반포점|송파분원|본관|별관|신관|본원|직영점|캠퍼스|분원|지점|아카데미|센터)/gi;

const SUFFIX_RE =
  /(입시보습학원|영어수학학원|수학과학학원|수학전문학원|영어전문학원|미술전문학원|음악전문학원|입시학원|보습학원|수학학원|영어학원|미술학원|음악학원|피아노학원|코딩학원|논술학원|자격증학원|어학원|수학교습소|영어교습소|미술교습소|음악교습소|피아노교습소|교습소|학원)$/i;

const GENERIC_CITY_STEMS = new Set([
  '서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '제주', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남',
  '강남', '서초', '송파', '양천', '목동', '노원', '마포', '종로', '서대문',
  '분당', '판교', '일산', '평촌', '동탄', '수원', '용인', '부천', '안산', '안양', '김포', '군포', '구리', '광명', '하남', '남양주', '파주', '평택', '의정부',
  '해운대', '서면', '수성', '상무', '부평', '송도', '아산', '창원', '천안', '청주', '춘천', '강릉', '김해', '구미', '익산', '전주', '진주', '목포', '포항', '순천', '원주', '양산', '여수',
  '초등', '중등', '고등', '성인', '유아', '입시', '내신', '수능', '기초', '회화', '우리동네', '동네',
]);

const GENERIC_NON_NAMES = new Set([
  '학원', '수학학원', '영어학원', '미술학원', '음악학원', '피아노학원', '보습학원', '입시학원', '어학원', '외국어학원',
  '교습소', '수학교습소', '영어교습소', '미술교습소', '음악교습소', '유명한학원', '유명학원', '대형학원', '소수학원',
  '동네학원', '동네수학학원', '동네영어학원', '전문학원', '추천학원', '해당학원', '인근학원', '브랜드학원', '입시전문학원',
  '수학전문학원', '영어전문학원', '관리형학원', '우리학원', '다른학원',
  '초등수학학원', '중등수학학원', '고등수학학원', '초등영어학원', '중등영어학원', '고등영어학원',
  '입시미술학원', '성인피아노학원', '성인영어학원', '성인회화학원', '아동미술학원', '취미미술학원',
]);

const CONFLICTING_SUBJECT_KEYWORDS: Partial<Record<SubjectLeafKey, RegExp>> = {
  'services-education-math': /(독서실|스터디카페|미술|음악|피아노|바이올린|요리|미용|무용|발레|태권도|검도|국어|논술|독서)/,
  'services-education-english': /(독서실|스터디카페|미술|음악|피아노|요리|미용|무용|발레|태권도|국어|논술|수학전문|수학교습소)/,
  'services-education-language': /(독서실|스터디카페|미술|음악|피아노|요리|미용|무용|발레|태권도|국어|논술|수학전문|수학교습소)/,
  'services-education-art': /(독서실|스터디카페|수학교습소|영어교습소|국어교습소|논술교습소|피아노교습소|음악교습소)/,
  'services-education-music': /(독서실|스터디카페|수학교습소|영어교습소|국어교습소|논술교습소|미술교습소)/,
  'services-education-tutoring': /(독서실|스터디카페|미용|요리|태권도)/,
  'services-education-test-prep': /(독서실|스터디카페|피아노|미술교습소|태권도)/,
};

export function normalizeAcademyName(name: string): string {
  return name
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[\s·\-_/.,!?'"]+/g, '')
    .toLowerCase()
    .trim();
}

export function extractCoreStem(name: string): string {
  let s = name
    .replace(/\([^)]*\)/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/[\s·\-_/.,!?'"]+/g, '')
    .toLowerCase()
    .trim();

  s = s.replace(BRANCH_WORDS_RE, '');
  let prev = '';
  while (s !== prev && s.length > 2) {
    prev = s;
    const stripped = s.replace(SUFFIX_RE, '');
    if (stripped.length >= 2) {
      s = stripped;
    }
  }
  s = s.replace(BRANCH_WORDS_RE, '').trim();
  return s || normalizeAcademyName(name);
}

function parsePositiveInt(val: number | string | null | undefined): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number.parseInt(String(val).replace(/[^\d]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function computeScaleLabel(dailyCapacity: number | null): ScaleLabel {
  if (!dailyCapacity || dailyCapacity <= 0) return '미기재';
  if (dailyCapacity <= 20) return '소수정예';
  if (dailyCapacity <= 80) return '중형';
  return '대형';
}

function computeYearsOpen(estblYmd: string | null | undefined, refDate: Date): number | null {
  if (!estblYmd || !/^\d{8}$/.test(estblYmd.trim())) return null;
  const y = Number.parseInt(estblYmd.slice(0, 4), 10);
  const m = Number.parseInt(estblYmd.slice(4, 6), 10) - 1;
  const d = Number.parseInt(estblYmd.slice(6, 8), 10);
  if (y < 1950 || y > refDate.getUTCFullYear() + 1) return null;
  const start = new Date(Date.UTC(y, m, d));
  const diffDays = (refDate.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 0;
  return Math.floor(diffDays / 365.25);
}

function toBranchSummary(row: NeisAcademyRow): NeisBranchSummary {
  const courses = parseTuitionCourses(row.PSNBY_THCC_CNTNT);
  const summary = summarizeTuition(courses);
  return {
    officialName: row.ACA_NM.trim(),
    asnum: String(row.ACA_ASNUM ?? '').trim(),
    admstZoneNm: String(row.ADMST_ZONE_NM ?? '').trim(),
    regStatus: String(row.REG_STTUS_NM ?? '').trim(),
    estblYmd: String(row.ESTBL_YMD ?? '').trim(),
    dailyCapacity: parsePositiveInt(row.DTM_RCPTN_ABLTY_NMPR_SMTOT),
    roadAddress: String(row.FA_RDNMA ?? '').trim(),
    detailAddress: String(row.FA_RDNDA ?? '').trim(),
    tel: String(row.FA_TELNO ?? '').trim(),
    tuitionMinKrw: summary.minKrw,
    tuitionMaxKrw: summary.maxKrw,
  };
}

function emptyMatch(): NeisMatchResult {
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
    branchCountTruncated: false,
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

function isCompatibleCategory(row: NeisAcademyRow, entityName: string, leafKey?: SubjectLeafKey): boolean {
  const name = row.ACA_NM ?? '';
  const course = `${row.LE_CRSE_NM ?? ''} ${row.LE_CRSE_LIST_NM ?? ''} ${row.REALM_SC_NM ?? ''}`;

  // Reject study halls unless the AI recommendation itself explicitly asks for 독서실/스터디카페
  if (!/(독서실|스터디카페)/.test(entityName) && /(독서실|스터디카페)/.test(`${name} ${course}`)) {
    return false;
  }

  if (leafKey) {
    const conflictRe = CONFLICTING_SUBJECT_KEYWORDS[leafKey];
    if (conflictRe) {
      // Allow only if the conflicting word is also part of the queried entity name (e.g. "독서논술학원")
      const rowMeta = `${name} ${row.LE_CRSE_NM ?? ''}`;
      if (conflictRe.test(rowMeta) && !conflictRe.test(entityName)) {
        return false;
      }
    }
  }

  return true;
}

export function matchAcademyToNeis(
  entityName: string,
  rows: NeisAcademyRow[],
  opts: {
    admstZoneNm: string | null;
    addressHint?: string | null;
    leafKey?: SubjectLeafKey;
    referenceDate?: Date;
    pageCap?: number;
  },
): NeisMatchResult {
  const refDate = opts.referenceDate ?? new Date();
  const targetNorm = normalizeAcademyName(entityName);
  const targetStem = extractCoreStem(entityName);

  if (!targetStem || targetStem.length < 2 || rows.length === 0) return emptyMatch();
  // Pure city/region stems like "평택" are too generic for loose matching
  const allowLooseSubstring = !GENERIC_CITY_STEMS.has(targetStem) && targetStem.length >= 3;

  const matchingRows = rows.filter((row) => {
    if (!isCompatibleCategory(row, entityName, opts.leafKey)) return false;

    const rNorm = normalizeAcademyName(row.ACA_NM ?? '');
    const rStem = extractCoreStem(row.ACA_NM ?? '');
    if (!rNorm || !rStem) return false;

    if (rNorm === targetNorm || rStem === targetStem) return true;
    // Allow prefix match (e.g. "미래탐구" -> "미래탐구고등학원") if stem isn't a city word
    if (!GENERIC_CITY_STEMS.has(targetStem) && rStem.startsWith(targetStem)) return true;
    if (allowLooseSubstring && (rNorm.includes(targetStem) || (rStem.length >= 3 && targetNorm.includes(rStem)))) {
      return true;
    }
    return false;
  });

  if (matchingRows.length === 0) return emptyMatch();

  // Filter by district and optional address hint (e.g., 분당구 inside 성남시)
  const inDistrict = matchingRows.filter((row) => {
    if (!opts.admstZoneNm) return true;
    const zoneMatch = (row.ADMST_ZONE_NM ?? '').trim() === opts.admstZoneNm;
    if (!zoneMatch) return false;
    if (opts.addressHint) {
      const addr = `${row.FA_RDNMA ?? ''} ${row.FA_RDNDA ?? ''} ${row.ACA_NM ?? ''}`;
      return addr.includes(opts.addressHint);
    }
    return true;
  });

  const pool = inDistrict.length > 0 ? inDistrict : matchingRows;
  const openPool = pool.filter((r) => (r.REG_STTUS_NM ?? '').trim() === '개원');
  const chosenPool = openPool.length > 0 ? openPool : pool;

  // Priority: exact normalized -> exact core stem -> disclosed tuition -> earliest established
  const sorted = [...chosenPool].sort((a, b) => {
    const aExact = normalizeAcademyName(a.ACA_NM) === targetNorm ? 1 : 0;
    const bExact = normalizeAcademyName(b.ACA_NM) === targetNorm ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aStemExact = extractCoreStem(a.ACA_NM) === targetStem ? 1 : 0;
    const bStemExact = extractCoreStem(b.ACA_NM) === targetStem ? 1 : 0;
    if (aStemExact !== bStemExact) return bStemExact - aStemExact;

    const aHasTuition = parseTuitionCourses(a.PSNBY_THCC_CNTNT).length > 0 ? 1 : 0;
    const bHasTuition = parseTuitionCourses(b.PSNBY_THCC_CNTNT).length > 0 ? 1 : 0;
    if (aHasTuition !== bHasTuition) return bHasTuition - aHasTuition;

    return String(a.ESTBL_YMD ?? '99999999').localeCompare(String(b.ESTBL_YMD ?? '99999999'));
  });

  const primary = sorted[0];
  const courses = parseTuitionCourses(primary.PSNBY_THCC_CNTNT);
  const tuitionSummary = summarizeTuition(courses);
  const dailyCapacity = parsePositiveInt(primary.DTM_RCPTN_ABLTY_NMPR_SMTOT);
  const totalCapacity = parsePositiveInt(primary.TOFOR_SMTOT);
  const yearsOpen = computeYearsOpen(primary.ESTBL_YMD, refDate);
  const regStatus = (primary.REG_STTUS_NM ?? '').trim() || null;

  let status: NeisMatchResult['status'];
  if (openPool.length === 0) {
    status = 'closed_or_paused';
  } else if (inDistrict.length === 0) {
    status = 'other_district';
  } else if (sorted.length >= 3) {
    status = 'multi_branch';
  } else {
    status = 'exact';
  }

  const pageCap = opts.pageCap ?? 5;
  return {
    status,
    officialName: primary.ACA_NM.trim(),
    asnum: String(primary.ACA_ASNUM ?? '').trim() || null,
    institutionType: String(primary.ACA_INSTI_SC_NM ?? '').trim() || null,
    regStatus,
    estblYmd: String(primary.ESTBL_YMD ?? '').trim() || null,
    yearsOpen,
    isNewUnder2yr: yearsOpen !== null && yearsOpen < 2,
    dailyCapacity,
    totalCapacity,
    scaleLabel: computeScaleLabel(dailyCapacity),
    realmName: String(primary.REALM_SC_NM ?? '').trim() || null,
    courseList: String(primary.LE_CRSE_LIST_NM ?? primary.LE_CRSE_NM ?? '').trim() || null,
    roadAddress: String(primary.FA_RDNMA ?? '').trim() || null,
    detailAddress: String(primary.FA_RDNDA ?? '').trim() || null,
    tel: String(primary.FA_TELNO ?? '').trim() || null,
    admstZoneNm: String(primary.ADMST_ZONE_NM ?? '').trim() || null,
    loadDtm: String(primary.LOAD_DTM ?? '').trim() || null,
    branchCount: sorted.length,
    branchCountTruncated: rows.length >= pageCap,
    branches: sorted.slice(0, 12).map(toBranchSummary),
    tuition: {
      ...tuitionSummary,
      courses,
    },
    lat: null,
    lng: null,
    geocodeSource: null,
  };
}

function stripHtmlLoops(input: string): string {
  let prev = '';
  let out = input;
  let guard = 0;
  while (out !== prev && guard < 6) {
    prev = out;
    out = out
      .replace(/<script[\s\S]*?(?:<\/script>|$)/gi, ' ')
      .replace(/<style[\s\S]*?(?:<\/style>|$)/gi, ' ')
      .replace(/<[^>]*>/g, ' ');
    guard += 1;
  }
  return out;
}

export function extractAcademyNamesFromText(rawText: string): string[] {
  if (!rawText || typeof rawText !== 'string') return [];
  const truncated = rawText.slice(0, 6000);
  const cleaned = stripHtmlLoops(truncated)
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');

  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (raw: string) => {
    let name = raw
      .replace(/^[\d.\-*•#:\s]+/, '')
      .replace(/\s+[-–—:]\s+.*$/, '')
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/\s*등\s*$/, '')
      .replace(/[은는이가을를에의로과와도만]$/g, '')
      .replace(/^(추천하는|유명한|인기\s*있는|대표적인)\s+/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (name.length < 3 || name.length > 28) return;
    if (/(script|alert|function)/i.test(name)) return;
    if (
      /^(강남|서초|송파|양천|목동|노원|분당|일산|평촌|동탄|수성|해운대|부산|대구|인천|서울|대전|광주|울산|세종|제주|우리\s*동네|추천|유명|유명한|인근|주변|대표|주요|초등|중등|고등|성인|입시|취미|동네)\s*(수학|영어|미술|음악|피아노|보습|입시|어|회화)?\s*(학원|교습소)$/.test(
        name,
      )
    ) {
      return;
    }

    const norm = normalizeAcademyName(name);
    if (!norm || norm.length < 3 || GENERIC_NON_NAMES.has(norm)) return;
    const stem = extractCoreStem(name);
    if (GENERIC_CITY_STEMS.has(stem)) return;
    if (seen.has(norm)) return;
    seen.add(norm);
    candidates.push(name);
  };

  // 1. Prioritize markdown bold phrases; split slash/pipe/comma-separated lists
  const boldRe = /\*\*([^*]{2,80})\*\*/g;
  let m: RegExpExecArray | null;
  while ((m = boldRe.exec(cleaned)) !== null && candidates.length < 12) {
    const inside = m[1].trim();
    if (!/(학원|교습소|어학원|아카데미|에듀|영재교육)/.test(inside)) continue;
    for (const part of inside.split(/\s*[\/|·,]\s*/)) {
      if (candidates.length >= 12) break;
      if (/(학원|교습소|어학원|아카데미|에듀|영재교육)/.test(part)) {
        pushCandidate(part);
      }
    }
  }

  // 2. General pattern match for academy names
  const academyRe =
    /([가-힣A-Za-z0-9&]{2,20}(?:\s+[가-힣A-Za-z0-9]{1,8}(?:점|관|본관|본원|캠퍼스))?(?:수학전문학원|영어전문학원|수학학원|영어학원|미술학원|음악학원|피아노학원|보습학원|입시학원|어학원|수학교습소|영어교습소|미술교습소|음악교습소|교습소|학원)(?:\s+[가-힣A-Za-z0-9]{1,8}(?:점|관|본관|본원|캠퍼스))?)/g;

  while ((m = academyRe.exec(cleaned)) !== null && candidates.length < 12) {
    pushCandidate(m[1]);
  }

  return candidates.slice(0, 12);
}
