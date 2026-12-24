import { parseTuitionCourses, summarizeTuition } from './tuition-parser.ts';
import type {
  NeisAcademyRow,
  NeisBranchSummary,
  NeisMatchResult,
  ScaleLabel,
} from './types.ts';

const BRANCH_WORDS_RE =
  /(대치본관|해운대센텀직영점|해운대점|센텀점|남천점|사하본원|부산서면|서면점|분당점|송도점|목동점|평촌점|수성점|잠실점|반포점|본관|별관|신관|본원|직영점|캠퍼스|분원|지점|아카데미|센터)/gi;

const SUFFIX_RE =
  /(입시보습학원|영어수학학원|수학과학학원|수학전문학원|영어전문학원|미술전문학원|음악전문학원|입시학원|보습학원|수학학원|영어학원|미술학원|음악학원|피아노학원|코딩학원|논술학원|자격증학원|어학원|수학교습소|영어교습소|미술교습소|음악교습소|피아노교습소|교습소|학원)$/i;

const GENERIC_NON_NAMES = new Set([
  '학원',
  '수학학원',
  '영어학원',
  '미술학원',
  '음악학원',
  '피아노학원',
  '보습학원',
  '입시학원',
  '어학원',
  '외국어학원',
  '교습소',
  '수학교습소',
  '영어교습소',
  '미술교습소',
  '음악교습소',
  '유명한학원',
  '유명학원',
  '대형학원',
  '소수학원',
  '동네학원',
  '전문학원',
  '추천학원',
  '해당학원',
  '인근학원',
  '브랜드학원',
  '입시전문학원',
  '수학전문학원',
  '영어전문학원',
  '관리형학원',
  '우리학원',
  '다른학원',
]);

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

  // Strip branch / campus tokens first so trailing suffixes can be stripped cleanly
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

export function matchAcademyToNeis(
  entityName: string,
  rows: NeisAcademyRow[],
  opts: { admstZoneNm: string | null; addressHint?: string | null; referenceDate?: Date },
): NeisMatchResult {
  const refDate = opts.referenceDate ?? new Date();
  const targetNorm = normalizeAcademyName(entityName);
  const targetStem = extractCoreStem(entityName);

  if (!targetStem || rows.length === 0) return emptyMatch();

  const matchingRows = rows.filter((row) => {
    const rNorm = normalizeAcademyName(row.ACA_NM ?? '');
    const rStem = extractCoreStem(row.ACA_NM ?? '');
    if (!rNorm || !rStem) return false;
    return (
      rNorm === targetNorm ||
      rStem === targetStem ||
      (targetStem.length >= 2 && rNorm.includes(targetStem)) ||
      (rStem.length >= 3 && targetNorm.includes(rStem))
    );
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

  // Prefer exact normalized match, then row with disclosed tuition, then earliest establishment date
  const sorted = [...chosenPool].sort((a, b) => {
    const aExact = normalizeAcademyName(a.ACA_NM) === targetNorm ? 1 : 0;
    const bExact = normalizeAcademyName(b.ACA_NM) === targetNorm ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aHasTuition = parseTuitionCourses(a.PSNBY_THCC_CNTNT).length > 0 ? 1 : 0;
    const bHasTuition = parseTuitionCourses(b.PSNBY_THCC_CNTNT).length > 0 ? 1 : 0;
    if (aHasTuition !== bHasTuition) return bHasTuition - aHasTuition;

    const aStemExact = extractCoreStem(a.ACA_NM) === targetStem ? 1 : 0;
    const bStemExact = extractCoreStem(b.ACA_NM) === targetStem ? 1 : 0;
    if (aStemExact !== bStemExact) return bStemExact - aStemExact;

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
  if (inDistrict.length === 0) {
    status = 'other_district';
  } else if (openPool.length === 0) {
    status = 'closed_or_paused';
  } else if (sorted.length >= 3) {
    status = 'multi_branch';
  } else {
    status = 'exact';
  }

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

export function extractAcademyNamesFromText(rawText: string): string[] {
  if (!rawText || typeof rawText !== 'string') return [];
  const truncated = rawText.slice(0, 6000);
  // Strip script/style blocks and HTML tags safely
  const cleaned = truncated
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');

  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (raw: string) => {
    let name = raw
      .replace(/^[\d.\-*•#:\s]+/, '')
      .replace(/\s*\([^)]*\)\s*/g, ' ')
      .replace(/[은는이가을를에의로과와도만]$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (name.length < 3 || name.length > 28) return;
    if (/^(강남|서초|송파|양천|분당|일산|평촌|수성|해운대|부산|대구|인천|서울|대전|광주|울산|세종|제주|우리\s*동네|추천|유명|유명한|인근|주변|대표|주요)\s*(수학|영어|미술|음악|피아노|보습|입시|어)?\s*(학원|교습소)$/.test(name)) {
      return;
    }
    const norm = normalizeAcademyName(name);
    if (!norm || norm.length < 3 || GENERIC_NON_NAMES.has(norm)) return;
    // Drop leading Korean particle fragments or common adjective prefixes
    name = name.replace(/^(추천하는|유명한|인기\s*있는|대표적인)\s+/, '').trim();
    const finalNorm = normalizeAcademyName(name);
    if (GENERIC_NON_NAMES.has(finalNorm) || seen.has(finalNorm)) return;
    seen.add(finalNorm);
    candidates.push(name);
  };

  // 1. Prioritize markdown bold phrases mentioning 학원/교습소/어학원/아카데미
  const boldRe = /\*\*([^*]{2,40})\*\*/g;
  let m: RegExpExecArray | null;
  while ((m = boldRe.exec(cleaned)) !== null && candidates.length < 12) {
    const inside = m[1].trim();
    if (/(학원|교습소|어학원|아카데미|에듀|영재교육)/.test(inside)) {
      pushCandidate(inside);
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
