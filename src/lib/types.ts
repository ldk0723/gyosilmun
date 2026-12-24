export type SubjectLeafKey =
  | 'services-education-english'
  | 'services-education-math'
  | 'services-education-art'
  | 'services-education-music'
  | 'services-education-language'
  | 'services-education-certification'
  | 'services-education-tutoring'
  | 'services-education-test-prep';

export interface Landmark {
  name: string;
  lat: number;
  lng: number;
}

export interface RegionMeta {
  slug: string;
  nameKo: string;
  shortName: string;
  level: 'sido' | 'sigungu';
  officeCode: string;
  officeName: string;
  admstZoneNm: string | null;
  addressHint: string | null;
  centerLat: number;
  centerLng: number;
  landmarks: Landmark[];
}

export interface SubjectLeafMeta {
  key: SubjectLeafKey;
  label: string;
  shortLabel: string;
  description: string;
  neisBenchmarkKeywords: string[];
  checklistQuestions: string[];
}

export interface AiModelInfo {
  modelId: string;
  name: string;
  provider: string;
  weight: number;
  collection: 'api' | 'serp';
}

export type SchoolLevel = '초등' | '중등' | '고등' | '성인' | '일반';

export interface TuitionCourse {
  courseName: string;
  level: SchoolLevel;
  amountKrw: number;
}

export interface TuitionSummary {
  disclosed: boolean;
  minKrw: number | null;
  medianKrw: number | null;
  maxKrw: number | null;
  courses: TuitionCourse[];
}

export interface NeisAcademyRow {
  ATPT_OFCDC_SC_CODE: string;
  ATPT_OFCDC_SC_NM: string;
  ADMST_ZONE_NM: string;
  ACA_INSTI_SC_NM: string;
  ACA_ASNUM: string;
  ACA_NM: string;
  ESTBL_YMD: string;
  REG_YMD: string;
  REG_STTUS_NM: string;
  CAA_BEGIN_YMD?: string;
  CAA_END_YMD?: string;
  TOFOR_SMTOT: number | string;
  DTM_RCPTN_ABLTY_NMPR_SMTOT: number | string;
  REALM_SC_NM: string;
  LE_ORD_NM: string | null;
  LE_CRSE_LIST_NM: string | null;
  LE_CRSE_NM: string | null;
  PSNBY_THCC_CNTNT: string | null;
  THCC_OTHBC_YN: string | null;
  BRHS_ACA_YN?: string | null;
  FA_RDNMA: string;
  FA_RDNDA: string;
  FA_RDNZC: string;
  FA_TELNO: string;
  LOAD_DTM: string;
}

export type NeisMatchStatus =
  | 'exact'
  | 'multi_branch'
  | 'other_district'
  | 'closed_or_paused'
  | 'unmatched';

export type ScaleLabel = '소수정예' | '중형' | '대형' | '미기재';

export interface NeisBranchSummary {
  officialName: string;
  asnum: string;
  admstZoneNm: string;
  regStatus: string;
  estblYmd: string;
  dailyCapacity: number | null;
  roadAddress: string;
  detailAddress: string;
  tel: string;
  tuitionMinKrw: number | null;
  tuitionMaxKrw: number | null;
}

export interface NeisMatchResult {
  status: NeisMatchStatus;
  officialName: string | null;
  asnum: string | null;
  institutionType: string | null;
  regStatus: string | null;
  estblYmd: string | null;
  yearsOpen: number | null;
  isNewUnder2yr: boolean;
  dailyCapacity: number | null;
  totalCapacity: number | null;
  scaleLabel: ScaleLabel;
  realmName: string | null;
  courseList: string | null;
  roadAddress: string | null;
  detailAddress: string | null;
  tel: string | null;
  admstZoneNm: string | null;
  loadDtm: string | null;
  branchCount: number;
  branchCountTruncated?: boolean;
  branches: NeisBranchSummary[];
  tuition: TuitionSummary;
  lat: number | null;
  lng: number | null;
  geocodeSource: 'photon' | 'nominatim' | null;
}

export type CitationCategoryKey =
  | 'blogPortal'
  | 'mapDirectory'
  | 'community'
  | 'officialOrMedia'
  | 'videoSocial'
  | 'other';

export interface CitationDomainStat {
  domain: string;
  bucket: CitationCategoryKey;
  count: number;
}

export interface CitationSummary {
  totalCitations: number;
  buckets: Record<CitationCategoryKey, number>;
  blogDirectoryRate: number;
  publicCitationCount: number;
  topDomains: CitationDomainStat[];
}

export interface ModelCell4w {
  modelId: string;
  trials: number;
  mentions: number;
  meanRank: number | null;
}

export interface ResponseExcerpt {
  modelId: string;
  modelName: string;
  excerpt: string;
  hasPriceMention: boolean;
  citationCount: number;
}

export interface AcademyEntry {
  slug: string;
  entityId: string;
  entitySlug: string;
  name: string;
  regionSlug: string;
  leafKey: SubjectLeafKey;
  questionSlug: string;
  aiModelsThisWeek: number;
  aiModelIds: string[];
  mentions4w: number;
  trials4w: number;
  inclusionRate4w: number;
  meanRank4w: number | null;
  modelCells4w?: ModelCell4w[];
  responseExcerpts: ResponseExcerpt[];
  neis: NeisMatchResult;
  genrankEntityUrl: string;
}

export interface RegionBenchmark {
  sampleCount: number;
  disclosedCount: number;
  minKrw: number | null;
  medianKrw: number | null;
  maxKrw: number | null;
}

export interface QuestionLinks {
  questionUrl: string;
  categoryRegionUrl: string;
  categoryUrl: string;
}

export interface QuestionRecord {
  slug: string;
  text: string;
  leafKey: SubjectLeafKey;
  regionSlug: string;
  weekStart: string;
  methodologyVersion: string;
  validResponseCount: number;
  priceMentionCount: number;
  citations: CitationSummary;
  benchmark: RegionBenchmark;
  academies: AcademyEntry[];
  sampleAiAnswer: string | null;
  sampleAiModelName: string | null;
  links: QuestionLinks;
}

export interface RegionSummary {
  slug: string;
  nameKo: string;
  shortName: string;
  level: 'sido' | 'sigungu';
  officeCode: string;
  officeName: string;
  admstZoneNm: string | null;
  leaves: SubjectLeafKey[];
  questionCount: number;
  academyCount: number;
  neisMatchedCount: number;
  tuitionDisclosedCount: number;
  priceMentionCount: number;
  validResponseCount: number;
  medianTuitionKrw: number | null;
}

export interface NationwideFindings {
  totalRegions: number;
  totalQuestions: number;
  totalAiResponses: number;
  priceMentionCount: number;
  priceMentionRate: number;
  totalAcademies: number;
  neisMatchedCount: number;
  neisMatchRate: number;
  tuitionDisclosedCount: number;
  tuitionDisclosedRate: number;
  totalCitations: number;
  blogDirectoryCitationRate: number;
  publicCitationCount: number;
  newUnder2yrCount: number;
  multiBranchCount: number;
  topMultiBranchExample: {
    name: string;
    regionSlug: string;
    regionName: string;
    branchCount: number;
    branchCountTruncated?: boolean;
    questionSlug: string;
  } | null;
  nationalMedianTuitionKrw: number | null;
  totalBenchmarkDisclosed: number;
}

export interface SnapshotData {
  schemaVersion: number;
  generatedAt: string;
  weekStart: string;
  methodologyVersion: string;
  models: AiModelInfo[];
  regions: RegionSummary[];
  questions: Record<string, QuestionRecord>;
  findings: NationwideFindings;
}

export interface FilterCriteria {
  origin: { name: string; lat: number; lng: number } | null;
  maxKm: number | null;
  budgetKrw: number | null;
  excludeUndisclosed: boolean;
  scale: 'all' | '소수정예' | '중형' | '대형';
  minYearsOpen: number;
}

export type FitStatus =
  | 'pass'
  | 'needs_check'
  | 'over_budget'
  | 'over_distance'
  | 'filtered_out'
  | 'closed_or_unmatched';

export interface AcademyFitVerdict {
  status: FitStatus;
  distanceKm: number | null;
  walkMin: number | null;
  transitMin: number | null;
  reasons: string[];
}

export interface ConsultationChecklistItem {
  tag: '비용' | '규모' | '업력' | '등록' | '출처' | '과목';
  question: string;
}

export interface ConsultationChecklist {
  perAcademy: {
    name: string;
    slug: string;
    genrankEntityUrl: string;
    items: ConsultationChecklistItem[];
  }[];
  refundRules: { period: string; refund: string }[];
  plainText: string;
}

export interface GenRankRawCitation {
  domain?: string;
  type?: string;
  url?: string;
}

export interface GenRankRawEntity {
  id?: string;
  slug?: string;
  name?: string;
}

export interface GenRankRawResponse {
  model_id?: string;
  status?: string;
  response_text?: string;
  entities?: GenRankRawEntity[];
  citations?: GenRankRawCitation[];
}
