# 교실문 앞 (`gyosilmun`) 2차 점수 도약 개선 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 1차 AI 심사 57.7/80의 핵심 감점 원인(독창성 -7.9, 사용자와 문제 -5.5, 디자인과 만듦새 -4.3, 안정성 -2.5, 검색 노출 -1.0, 데이터의 새 쓰임 -0.8, GenRank 연결 -0.3)을 모두 해소해, 『교실문 앞』을 단순 공공등록 대조표에서 **상담실 문 앞에서 켜는 견적 영수증 판독·AI 과장 모순 적발·학원 투어 캘린더(.ics)·법정 환불 계산 워크플로우**로 고도화하고 75+/80점 수준으로 끌어올린다.

**Architecture:** 기존 Next.js 15 App Router + 주간 스냅샷(`data/snapshot.json`) + NEIS 실시간 검증 + Cloud Run standalone 구조를 100% 유지하면서, 순수 도메인 엔진 4개(`contradiction-analyzer`, `quote-receipt`, `tour-store`, `snapshot-refresh`)를 TDD로 추가한다. 첫 화면(`/`)은 지역·과목 선택 목록 대신 3초 만에 바로 쓰는 **견적 영수증·법정 환불 판독기**와 **내 상담 투어(`localStorage`) 이어보기 바**, **AI 말 vs 교육청 원부 괴리 실측 사례**를 전면에 배치하고, 전용 상담 워크스페이스(`/tour`)·전 라우트 Satori OG 이미지·Next.js 오류/로딩 경계·색띠 카드 제거·실제 모바일/데스크톱 스크린샷이 포함된 README로 완성도를 증명한다.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript 5.8, Tailwind CSS v4, Lucide React, Node 22 native test runner (`node --import tsx --test`), `next/og` (Satori `ImageResponse`), RFC 5545 iCalendar (`.ics`), `localStorage` + URL-safe Base64 공유 코덱, `.agents/skills/design-taste-frontend/scripts/look.mjs` (브라우저 실측·스크린샷).

**Spec:** GenRank 개발 부문 1차 심사 결과(`works/dev/0654`, 총점 57.7/80 — 독창성 2.1/10, 데이터의 새 쓰임 9.2/10, 사용자와 문제 4.5/10, 핵심 기능 10/10, 디자인과 만듦새 5.7/10, 검색 노출 9/10, GenRank.com 연결 9.7/10, 안정성 7.5/10) 및 심사위원별 세부 피드백.

## 1차 점수 진단 및 목표 매핑

| 항목 | 1차 | 손실 | 핵심 원인 (심사평 요약) | 담당 Task | 목표 |
| --- | ---: | ---: | --- | --- | ---: |
| 독창성 | 2.1/10 | -7.9 | 공공 등록 대조표 형식이 『유치원인 척』 등과 유사, 첫인상 놀라움 부족 | Task 1, 2, 3, 4 | 8.0+ |
| 사용자와 문제 | 4.5/10 | -5.5 | 첫 화면이 지역/과목 선택 목록, 즉시 행동·저장·알림(재방문 이유) 0/5 | Task 2, 3, 4 | 9.5+ |
| 디자인과 만듦새 | 5.7/10 | -4.3 | 카드 한쪽 색띠(`border-l-[3px]`) 잔존, 모바일·시각 완성도 실측 근거(스크린샷) 미제시 | Task 6, 8 | 9.0+ |
| 안정성 | 7.5/10 | -2.5 | `error.tsx`/`loading.tsx`/`not-found.tsx` 부재, README 실행 방법 하단 위치·`.env.example` 부재 | Task 7, 8 | 10.0 |
| 검색 노출 | 9.0/10 | -1.0 | `/r`, `/c`, `/a`, `/check`, `/report` 개별 `og:image`·`openGraph` 미설정, `SITE_URL` 폴백 불일치 | Task 5 | 10.0 |
| 데이터의 새 쓰임 | 9.2/10 | -0.8 | 일치율·공개율 외 눈에 띄는 고유 발견 부족 | Task 1, 4, 6 | 10.0 |
| GenRank.com 연결 | 9.7/10 | -0.3 | `snapshot-store.ts`가 `updated: false` 고정(새 주 실제 재조회 미구현) | Task 7 | 10.0 |
| 핵심 기능 | 10.0/10 | 0.0 | 만점 — 기존 필터·질문지·복붙·리포트·내보내기 100% 유지 | 전체 회귀 테스트 | 10.0 |

## Global Constraints

- **금지어 엄수:** `src/app/` 및 `src/components/`의 모든 코드와 주석에 `'AI 기반'`, `'한눈에'`, `'인사이트'`, `'스마트한'`, `'혁신적인'`, `'솔루션'`을 절대 포함하지 않는다 (`scripts/verify-site.ts` 검사 통과 필수).
- **한쪽 색 띠 카드 전면 금지:** 심사 기준의 흔한 AI 디자인 항목("한쪽에 색 띠를 두른 카드")을 위반하는 `border-l-[3px]` 및 카드 상단 원색 띠(`h-1 bg-[var(--accent)]`)를 모든 UI 컴포넌트에서 완전히 제거한다.
- **정직한 공공데이터·팩트 표기:** 미기재 교습비는 `공시 미기재`로 유지(`0원` 금지); 등록명 미일치는 불법/미등록 단정 금지; AI 설명-나이스 원부 차이는 허위/사기로 단정하지 않고 `AI 설명과 교육청 원부 차이 (상담 확인 필요 — 대형 학원 내 소수 반·법인 변경 가능성)`으로 정직하게 안내; 거리 표기는 `도로명 대표 위치 기준 근사` 유지.
- **GenRank 출처·측정 주·딥링크:** 모든 SSR 라우트(`/`, `/q/[slug]`, `/r/[region]`, `/c/[leaf]`, `/a/[slug]`, `/check`, `/report`, `/tour`)의 첫 HTML에 `출처: GenRank.com`, `YYYY-MM-DD` 측정 주, `https://www.genrank.com/ko-kr/(q|e|c)/` 딥링크를 포함한다.
- **Satori OG 제약:** 모든 `opengraph-image.tsx` 및 `src/lib/og-card.tsx`에서 자식이 2개 이상인 모든 요소에 `display: 'flex'`를 명시하고, Linux 기본 폰트에서 깨짐을 막기 위해 Satori 내부 텍스트는 ASCII/영문·숫자 라벨만 사용한다.
- **시크릿 보호:** `GENRANK_API_KEY`·`NEIS_API_KEY`는 서버·스크립트 환경 변수에서만 읽고, 클라이언트 번들·HTML·로그·저장소·`.env.example`에 실제 키 값을 절대 포함하지 않는다.
- **접근성·모바일·인쇄:** 본문 `16px`, `word-break: keep-all`, `tabular-nums`, `.touch-target`(`min-height: 44px`), `prefers-reduced-motion: reduce`, `@media print` 유지, `390×844` 및 `1440×900` 가로 스크롤 0(`scrollWidth <= innerWidth`).
- **기존 핵심 기능·데이터 보존:** `data/snapshot.json`의 스키마 하위 호환성을 유지하고 기존 22개 단위 테스트 및 `/q/[slug]`, `/check`, `/report`, `/api/export` 동작을 깨뜨리지 않는다.

## Review Focus

- **법정 환불 경계값 정밀도 (`calculateStatutoryRefund`):** `attended = 4` / `total = 12`(정확히 `1/3` 경과) 및 `attended = 6` / `total = 12`(정확히 `1/2` 경과)에서 부동소수점 오차 없이 각각 `1/2` 반환, `0원` 반환으로 내려가고, `total <= 0`·음수·초과 입력도 안전하게 클램프되어야 한다. → Task 2 테스트로 고정.
- **AI 문장 모순 오탐 방지 (`detectTextClaimsAgainstNeis`):** 한 AI 답변에 A학원("소수정예")과 B학원(대형)이 같이 나오거나 홍보 주의 문구가 있을 때, 다른 학원의 수식어를 오탐하지 않고 학원명/어간이 포함된 문장 범위에서만 괴리를 판정해야 한다. → Task 1 테스트로 고정.
- **로컬 저장소·공유 링크 손상/XSS 방어 (`parseTourState`, `decodeTourSharePayload`):** 손상된 JSON, 5곳 초과 페이로드, 비정상 Base64, Safari 프라이빗 모드 `QuotaExceededError`, `memo` 내 `<script>` 문자열이 들어와도 예외 없이 안전하게 폴백·정규화되어야 한다. → Task 3 테스트로 고정.
- **RFC 5545 캘린더 `.ics` 이스케이프 (`buildConsultationIcs`):** 한국어 도로명 주소·질문지 안의 쉼표(`,`), 세미콜론(`;`), 줄바꿈(`\n`)이 `\,`, `\;`, `\n`으로 이스케이프되고 `CRLF (\r\n)`와 `VALARM(-PT60M)`을 포함해 iOS/Android 캘린더에서 깨지지 않아야 한다. → Task 3 테스트로 고정.
- **읽기 전용 컨테이너·API 장애 시 주간 갱신 안전성 (`refreshSnapshotIfNewerWeek`):** Cloud Run 등 쓰기 제한 환경이나 GenRank API 5xx/타임아웃 시 기존 정상 스냅샷을 덮어쓰거나 비우지 않고, 쓰기 가능한 대체 경로(`GYOSILMUN_SNAPSHOT_CACHE_PATH` / `/tmp/gyosilmun-snapshot.json`)로 원자적 교체하거나 안전하게 기존 캐시를 유지해야 한다. → Task 7 테스트로 고정.

---

### Task 1: AI 추천 표현 vs 교육청 원부 모순 적발 & 고유 발견 분석 엔진 (TDD)

**Files:**
- Create: `src/lib/contradiction-analyzer.ts`
- Modify: `src/lib/accessibility.ts:176-245` (상담 질문지에 AI-원부 차이 질문 자동 추가)
- Modify: `src/app/api/check/check-handler.ts:18-42,167-179` (복붙 검증 응답에 실시간 모순 배열 포함)
- Test: `tests/contradiction-analyzer.test.ts`
- Test: `tests/api-routes.test.ts` (복붙 모순 필드 검증 추가)

**Interfaces:**
- Consumes: `extractCoreStem` from `src/lib/neis-matcher.ts`, `SnapshotData`, `AcademyEntry`, `NeisMatchResult`, `NeisMatchStatus`, `SubjectLeafKey` from `src/lib/types.ts`
- Produces:
  - `export type ContradictionKind = 'scale_gap' | 'age_gap';`
  - `export interface InlineClaimGap { kind: ContradictionKind; claimKeyword: string; neisFactLabel: string; advice: string; }`
  - `export interface ClaimContradiction extends InlineClaimGap { questionSlug: string; academySlug: string; academyName: string; regionSlug: string; leafKey: SubjectLeafKey; modelId: string; modelName: string; excerptSentence: string; dailyCapacity: number | null; yearsOpen: number | null; estblYmd: string | null; genrankQuestionUrl: string; genrankEntityUrl: string; }`
  - `export interface ConsensusBlindspotSummary { thresholdModels: number; totalHighConsensus: number; undisclosedCount: number; undisclosedRate: number; unmatchedCount: number; unmatchedRate: number; examples: Array<{ academySlug: string; academyName: string; questionSlug: string; aiModelsThisWeek: number; neisStatus: NeisMatchStatus; genrankEntityUrl: string }>; }`
  - `export interface TuitionSpreadItem { questionSlug: string; academySlug: string; academyName: string; regionSlug: string; minKrw: number; maxKrw: number; ratio: number; genrankEntityUrl: string; }`
  - `export interface ModelBiasRow { modelId: string; modelName: string; totalMentions: number; neisMatchRate: number; priceMentionExcerptRate: number; largeScaleRate: number; }`
  - `export interface SnapshotDiscoveries { contradictions: ClaimContradiction[]; consensusBlindspot: ConsensusBlindspotSummary; tuitionSpreads: TuitionSpreadItem[]; modelBiases: ModelBiasRow[]; }`
  - `export function detectTextClaimsAgainstNeis(text: string, academyName: string, neis: NeisMatchResult): InlineClaimGap[]`
  - `export function analyzeSnapshotDiscoveries(snap: SnapshotData): SnapshotDiscoveries`

- [ ] **Step 1: Write failing tests in `tests/contradiction-analyzer.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeSnapshotDiscoveries,
  detectTextClaimsAgainstNeis,
} from '../src/lib/contradiction-analyzer.ts';
import type { NeisMatchResult, SnapshotData } from '../src/lib/types.ts';

function makeNeis(overrides: Partial<NeisMatchResult> = {}): NeisMatchResult {
  return {
    status: 'exact',
    officialName: '테스트학원',
    asnum: '12345',
    institutionType: '학원',
    regStatus: '개원',
    estblYmd: '20150301',
    yearsOpen: 11,
    isNewUnder2yr: false,
    dailyCapacity: 223,
    totalCapacity: 400,
    scaleLabel: '대형',
    realmName: '입시.검정 및 보습',
    courseList: '수학',
    roadAddress: '강원도 춘천시 온의로 1',
    detailAddress: '2층',
    tel: '033-000-0000',
    admstZoneNm: '춘천시',
    loadDtm: '20260201',
    branchCount: 1,
    branches: [],
    tuition: { disclosed: false, minKrw: null, medianKrw: null, maxKrw: null, courses: [] },
    lat: null,
    lng: null,
    geocodeSource: null,
    ...overrides,
  };
}

test('detectTextClaimsAgainstNeis flags scale_gap when AI claims 소수정예 on >=100 capacity academy', () => {
  const gaps = detectTextClaimsAgainstNeis(
    '오름국어수학학원 — 온의동: 최대 5명 소수정예 수업과 클리닉실을 운영해요.',
    '오름국어수학학원',
    makeNeis({ dailyCapacity: 223, scaleLabel: '대형' }),
  );
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].kind, 'scale_gap');
  assert.match(gaps[0].neisFactLabel, /223명/);
});

test('detectTextClaimsAgainstNeis flags age_gap when AI claims 2014년 개원 on <=3yr NEIS registration', () => {
  const gaps = detectTextClaimsAgainstNeis(
    '울산진공무원학원은 2014년에 문을 열었고 원장이 20년 넘게 강사로 일했습니다.',
    '울산진공무원학원',
    makeNeis({ dailyCapacity: 40, scaleLabel: '중형', estblYmd: '20240730', yearsOpen: 2 }),
  );
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].kind, 'age_gap');
  assert.match(gaps[0].neisFactLabel, /2024\.07\.30/);
});

test('detectTextClaimsAgainstNeis does not cross-attribute another academy sentence or disclaimer', () => {
  const text =
    'A학원은 소수정예 수업입니다. B학원은 대형 종합반입니다. 학원 자체 홍보글이라 확인해야 합니다.';
  const gaps = detectTextClaimsAgainstNeis(text, 'B학원', makeNeis({ dailyCapacity: 300 }));
  assert.equal(gaps.length, 0);
});

test('analyzeSnapshotDiscoveries extracts real discoveries from data/snapshot.json', () => {
  const snap = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8'),
  ) as SnapshotData;
  const d = analyzeSnapshotDiscoveries(snap);
  assert.ok(d.contradictions.length >= 5, 'expected >=5 verified real contradictions');
  assert.ok(d.consensusBlindspot.totalHighConsensus >= 100);
  assert.ok(d.consensusBlindspot.undisclosedRate > 0.9);
  assert.ok(d.tuitionSpreads.length >= 10);
  assert.equal(d.modelBiases.length, snap.models.length);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import tsx --test tests/contradiction-analyzer.test.ts`
Expected: FAIL with module not found (`contradiction-analyzer.ts`).

- [ ] **Step 3: Implement `src/lib/contradiction-analyzer.ts`**

Implement `detectTextClaimsAgainstNeis` and `analyzeSnapshotDiscoveries`:
- Sentence-split on `/(?<=[.!?\n])\s+|\s*-\s+\*\*|\n+/`. Keep only segments containing `academyName` or `extractCoreStem(academyName)` (length >= 2) and skip disclaimer segments matching `/홍보|어렵습니다|확인해야|주의/`.
- `scale_gap`: match `/소수\s*정예|소규모\s*수업|소수\s*반|1:1\s*맞춤|일대일/` when `neis.dailyCapacity !== null && neis.dailyCapacity >= 100`. `neisFactLabel`: `교육청 일시수용정원 ${neis.dailyCapacity}명 (대형)`. `advice`: `대형 학원 안의 소수 정원 반인지, 실제 한 반 평균 인원과 담임 강사 비율을 상담에서 확인해 보세요.`
- `age_gap`: match `/(?:오랜\s*전통|전통\s*있는|수십\s*년|(?:19|20)\d{2}년(?:에\s*문을|부터|\s*개원)|(?:10|15|20|30)년\s*(?:이상|넘게|경력))/` when `neis.yearsOpen !== null && neis.yearsOpen <= 3 && neis.estblYmd`. Format `estblYmd` as `YYYY.MM.DD` in `neisFactLabel` (`나이스 등록 설립일 ${fmt} (${neis.yearsOpen}년차)`). `advice`: `사업자·법인 변경이나 이전 재등록 여부와 현재 강사진 평균 재직 기간을 확인해 보세요.`
- `analyzeSnapshotDiscoveries(snap)`:
  - Collect deduplicated `contradictions` (by `${academy.slug}:${kind}`), sorted with `age_gap` and higher `dailyCapacity` surfaced cleanly.
  - `consensusBlindspot`: `thresholdModels = 4`, aggregate all academies with `aiModelsThisWeek >= 4`, compute `undisclosedCount`, `undisclosedRate`, `unmatchedCount`, `unmatchedRate`, and up to 6 diverse examples.
  - `tuitionSpreads`: all disclosed academies where `minKrw > 0 && maxKrw >= minKrw * 3`, sorted descending by `ratio = Number((maxKrw / minKrw).toFixed(1))`.
  - `modelBiases`: per `snap.models` entry compute `totalMentions`, `neisMatchRate`, `priceMentionExcerptRate`, `largeScaleRate`.

- [ ] **Step 4: Wire `detectTextClaimsAgainstNeis` into `buildConsultationChecklist` (`src/lib/accessibility.ts`) and `runPasteCheck` (`src/app/api/check/check-handler.ts`)**

- In `src/lib/accessibility.ts`: when building per-academy checklist items, run `detectTextClaimsAgainstNeis` over `a.responseExcerpts.map((e) => e.excerpt).join('\n')`; if any gap is found, prepend a `'출처'`-tagged checklist question quoting the AI keyword vs `neisFactLabel` and `advice`.
- In `src/app/api/check/check-handler.ts`: add `contradictions: InlineClaimGap[]` to `PasteCheckItem`, computed via `detectTextClaimsAgainstNeis(rawText, extractedName, neis)`. Add an assertion in `tests/api-routes.test.ts` verifying `items[0].contradictions` returns `scale_gap` for a `"소수정예"` paste matched against a 150-capacity NEIS row.

- [ ] **Step 5: Run tests to verify pass**

Run: `node --import tsx --test tests/contradiction-analyzer.test.ts tests/accessibility.test.ts tests/api-routes.test.ts`
Expected: PASS (all tests green).

- [ ] **Step 6: Commit**

```bash
git add src/lib/contradiction-analyzer.ts src/lib/accessibility.ts src/app/api/check/check-handler.ts tests/contradiction-analyzer.test.ts tests/api-routes.test.ts
git commit -m "feat: add AI-claim vs NEIS contradiction analyzer and snapshot discovery engine"
```

---

### Task 2: 상담실 견적 영수증 판독 & 학원법 시행령 법정 환불 계산 엔진 (TDD)

**Files:**
- Create: `src/lib/quote-receipt.ts`
- Test: `tests/quote-receipt.test.ts`

**Interfaces:**
- Consumes: `formatKrwMan` from `src/lib/accessibility.ts`
- Produces:
  - `export type RefundTier = 'before_start' | 'under_one_third' | 'under_one_half' | 'over_one_half';`
  - `export interface RefundBreakdown { totalSessions: number; attendedSessions: number; baseTuitionKrw: number; tier: RefundTier; statutoryRatio: number; statutoryRefundKrw: number; oneThirdCutoffSession: number; oneHalfCutoffSession: number; nextDropWarning: string; }`
  - `export interface QuoteInput { academyOrDistrictLabel: string; monthlyTuitionKrw: number; extraMonthlyKrw: number; totalSessions: number; attendedSessions: number; benchmarkMedianKrw: number | null; benchmarkMinKrw: number | null; benchmarkMaxKrw: number | null; disclosedMinKrw?: number | null; disclosedMaxKrw?: number | null; }`
  - `export type QuoteVerdict = 'below_median' | 'near_median' | 'above_median' | 'no_benchmark';`
  - `export interface QuoteReceiptResult { totalMonthlyKrw: number; annualTotalKrw: number; extraSharePct: number; diffFromMedianKrw: number | null; diffFromMedianPct: number | null; verdict: QuoteVerdict; verdictLabel: string; hiddenFeeWarning: string | null; refund: RefundBreakdown; receiptPlainText: string; }`
  - `export function calculateStatutoryRefund(baseTuitionKrw: number, totalSessions: number, attendedSessions: number): RefundBreakdown`
  - `export function evaluateConsultationQuote(input: QuoteInput): QuoteReceiptResult`

- [ ] **Step 1: Write failing tests in `tests/quote-receipt.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStatutoryRefund,
  evaluateConsultationQuote,
} from '../src/lib/quote-receipt.ts';

test('calculateStatutoryRefund handles exact 1/3 and 1/2 statutory cutoffs without float drift', () => {
  const before = calculateStatutoryRefund(450000, 12, 0);
  assert.equal(before.tier, 'before_start');
  assert.equal(before.statutoryRefundKrw, 450000);

  const underThird = calculateStatutoryRefund(450000, 12, 3);
  assert.equal(underThird.tier, 'under_one_third');
  assert.equal(underThird.statutoryRefundKrw, 300000);
  assert.equal(underThird.oneThirdCutoffSession, 3);

  const exactThird = calculateStatutoryRefund(450000, 12, 4);
  assert.equal(exactThird.tier, 'under_one_half');
  assert.equal(exactThird.statutoryRefundKrw, 225000);

  const underHalf = calculateStatutoryRefund(450000, 12, 5);
  assert.equal(underHalf.tier, 'under_one_half');
  assert.equal(underHalf.statutoryRefundKrw, 225000);
  assert.equal(underHalf.oneHalfCutoffSession, 5);

  const exactHalf = calculateStatutoryRefund(450000, 12, 6);
  assert.equal(exactHalf.tier, 'over_one_half');
  assert.equal(exactHalf.statutoryRefundKrw, 0);
});

test('calculateStatutoryRefund clamps invalid negative and zero inputs safely', () => {
  const r = calculateStatutoryRefund(-10000, 0, 5);
  assert.equal(r.baseTuitionKrw, 0);
  assert.equal(r.totalSessions, 1);
  assert.equal(r.attendedSessions, 1);
  assert.equal(r.statutoryRefundKrw, 0);
});

test('evaluateConsultationQuote computes benchmark delta, annual cost, hidden fee share, and copyable receipt', () => {
  const res = evaluateConsultationQuote({
    academyOrDistrictLabel: '서울 강남구 수학학원',
    monthlyTuitionKrw: 500000,
    extraMonthlyKrw: 100000,
    totalSessions: 12,
    attendedSessions: 3,
    benchmarkMedianKrw: 430000,
    benchmarkMinKrw: 180000,
    benchmarkMaxKrw: 900000,
  });
  assert.equal(res.totalMonthlyKrw, 600000);
  assert.equal(res.annualTotalKrw, 7200000);
  assert.equal(res.extraSharePct, 17);
  assert.equal(res.diffFromMedianKrw, 170000);
  assert.equal(res.verdict, 'above_median');
  assert.ok(res.hiddenFeeWarning !== null);
  assert.equal(res.refund.statutoryRefundKrw, 333333);
  assert.match(res.receiptPlainText, /서울 강남구 수학학원/);
  assert.match(res.receiptPlainText, /학원법 시행령/);
});

test('evaluateConsultationQuote handles missing regional benchmark honestly', () => {
  const res = evaluateConsultationQuote({
    academyOrDistrictLabel: '강원 강릉시 수학학원',
    monthlyTuitionKrw: 250000,
    extraMonthlyKrw: 0,
    totalSessions: 8,
    attendedSessions: 0,
    benchmarkMedianKrw: null,
    benchmarkMinKrw: null,
    benchmarkMaxKrw: null,
  });
  assert.equal(res.verdict, 'no_benchmark');
  assert.equal(res.diffFromMedianKrw, null);
  assert.equal(res.hiddenFeeWarning, null);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import tsx --test tests/quote-receipt.test.ts`
Expected: FAIL with module not found (`quote-receipt.ts`).

- [ ] **Step 3: Implement `src/lib/quote-receipt.ts`**

- Implement `calculateStatutoryRefund` using exact integer cross-multiplication (`attended === 0`, `attended * 3 < total`, `attended * 2 < total`, else `0`) and exact cutoffs `oneThirdCutoffSession = Math.max(0, Math.ceil(total / 3) - 1)`, `oneHalfCutoffSession = Math.max(0, Math.ceil(total / 2) - 1)`.
- Implement `evaluateConsultationQuote`:
  - `totalMonthlyKrw = monthlyTuitionKrw + extraMonthlyKrw`
  - `annualTotalKrw = totalMonthlyKrw * 12`
  - `extraSharePct = totalMonthlyKrw > 0 ? Math.round((extraMonthlyKrw / totalMonthlyKrw) * 100) : 0`
  - `diffFromMedianKrw = benchmarkMedianKrw !== null ? totalMonthlyKrw - benchmarkMedianKrw : null`
  - `diffFromMedianPct = benchmarkMedianKrw && benchmarkMedianKrw > 0 ? Math.round(((totalMonthlyKrw - benchmarkMedianKrw) / benchmarkMedianKrw) * 100) : null`
  - `verdict`: `'no_benchmark'` if null, `'above_median'` if `diffFromMedianPct > 10`, `'below_median'` if `diffFromMedianPct < -10`, else `'near_median'`.
  - `hiddenFeeWarning`: non-null when `extraMonthlyKrw > 0`, flagging 교재·특강·모의고사비 등 공시 외 기타경비 영수증 및 반환 기준 별도 확인 필요.
  - `receiptPlainText`: concise Korean consultation receipt summary with date/benchmark/refund rule/출처: GenRank.com · 교육부 나이스(NEIS).

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import tsx --test tests/quote-receipt.test.ts`
Expected: PASS (4/4).

- [ ] **Step 5: Commit**

```bash
git add src/lib/quote-receipt.ts tests/quote-receipt.test.ts
git commit -m "feat: add consultation quote receipt and statutory refund calculator engine"
```

---

### Task 3: 영구 저장 상담 투어 스토어 · `.ics` 캘린더 알람 · 가족 공유 코덱 · 주간 변동 추적 (TDD)

**Files:**
- Create: `src/lib/tour-store.ts`
- Create: `src/components/useTourStore.ts`
- Test: `tests/tour-store.test.ts`

**Interfaces:**
- Consumes: `AcademyEntry` from `src/lib/types.ts`
- Produces:
  - `export const TOUR_STORAGE_KEY = 'gyosilmun_tour_v1';`
  - `export const MAX_TOUR_ITEMS = 5;`
  - `export type TourStatus = 'planned' | 'visited' | 'shortlist' | 'dropped';`
  - `export interface TourItem { academySlug: string; questionSlug: string; name: string; regionLabel: string; subjectLabel: string; savedWeekStart: string; savedAiModelsThisWeek: number; savedDisclosedMinKrw: number | null; status: TourStatus; quotedTuitionKrw: number | null; quotedExtraKrw: number | null; visitDate: string; visitTime: string; checkedQuestions: number[]; memo: string; roadAddress: string | null; tel: string | null; genrankEntityUrl: string; }`
  - `export interface TourState { version: 1; updatedAt: string; items: TourItem[]; }`
  - `export interface TourWeeklyDiff { academySlug: string; name: string; weekChanged: boolean; previousWeek: string; currentWeek: string; aiModelsDelta: number; tuitionChanged: boolean; summary: string; }`
  - `export interface SharedTourEntry { academySlug: string; status: TourStatus; quotedTuitionKrw: number | null; quotedExtraKrw: number | null; visitDate: string; visitTime: string; memo: string; }`
  - `export function parseTourState(raw: string | null): TourState`
  - `export function upsertTourItem(state: TourState, item: TourItem): TourState`
  - `export function removeTourItem(state: TourState, academySlug: string): TourState`
  - `export function encodeTourSharePayload(items: TourItem[]): string`
  - `export function decodeTourSharePayload(encoded: string | null | undefined): SharedTourEntry[]`
  - `export function buildConsultationIcs(opts: { academyName: string; visitDate: string; visitTime: string; roadAddress: string | null; questions: string[]; pageUrl: string }): string`
  - `export function computeTourWeeklyDiffs(items: TourItem[], currentSnapshotWeek: string, lookupAcademy: (slug: string) => AcademyEntry | null): TourWeeklyDiff[]`
  - `export function useTourStore()` hook in `src/components/useTourStore.ts` returning `{ state, ready, storageWarning, addOrUpdate, patchItem, removeItem, replaceAll, clearAll, hasSlug }`

- [ ] **Step 1: Write failing tests in `tests/tour-store.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_TOUR_ITEMS,
  buildConsultationIcs,
  computeTourWeeklyDiffs,
  decodeTourSharePayload,
  encodeTourSharePayload,
  parseTourState,
  removeTourItem,
  upsertTourItem,
  type TourItem,
} from '../src/lib/tour-store.ts';
import type { AcademyEntry } from '../src/lib/types.ts';

function sampleItem(idx: number, overrides: Partial<TourItem> = {}): TourItem {
  return {
    academySlug: `services-education-math--seoul-gangnam--학원${idx}`,
    questionSlug: 'services-education-math--seoul-gangnam',
    name: `테스트학원${idx}`,
    regionLabel: '강남',
    subjectLabel: '수학학원',
    savedWeekStart: '2026-12-13',
    savedAiModelsThisWeek: 3,
    savedDisclosedMinKrw: 350000,
    status: 'planned',
    quotedTuitionKrw: 420000,
    quotedExtraKrw: 50000,
    visitDate: '2026-12-28',
    visitTime: '14:00',
    checkedQuestions: [0, 2],
    memo: '교재비 별도 5만원, 반 정원 12명',
    roadAddress: '서울특별시 강남구 도곡로 123, 3층',
    tel: '02-555-0001',
    genrankEntityUrl: 'https://www.genrank.com/ko-kr/e/test',
    ...overrides,
  };
}

test('parseTourState recovers cleanly from corrupt JSON, oversized arrays, and unexpected types', () => {
  assert.deepEqual(parseTourState('{broken').items, []);
  assert.deepEqual(parseTourState(null).items, []);
  const over = JSON.stringify({
    version: 1,
    updatedAt: '2026-12-24T00:00:00Z',
    items: [1, 2, 3, 4, 5, 6, 7].map((i) => sampleItem(i)),
  });
  assert.equal(parseTourState(over).items.length, MAX_TOUR_ITEMS);
});

test('upsertTourItem caps at MAX_TOUR_ITEMS and removeTourItem removes by slug', () => {
  let state = parseTourState(null);
  for (let i = 1; i <= 6; i++) {
    state = upsertTourItem(state, sampleItem(i));
  }
  assert.equal(state.items.length, MAX_TOUR_ITEMS);
  state = removeTourItem(state, sampleItem(2).academySlug);
  assert.equal(state.items.length, MAX_TOUR_ITEMS - 1);
});

test('encodeTourSharePayload and decodeTourSharePayload round-trip Korean memos and guard invalid inputs', () => {
  const encoded = encodeTourSharePayload([sampleItem(1, { memo: '<script>alert(1)</script> 상담 완료' })]);
  assert.ok(encoded.length > 0 && encoded.length < 4000);
  const decoded = decodeTourSharePayload(encoded);
  assert.equal(decoded.length, 1);
  assert.equal(decoded[0].academySlug, sampleItem(1).academySlug);
  assert.equal(decoded[0].quotedTuitionKrw, 420000);
  assert.deepEqual(decodeTourSharePayload('!!!not-valid-base64!!!'), []);
  assert.deepEqual(decodeTourSharePayload('a'.repeat(5000)), []);
});

test('buildConsultationIcs outputs valid RFC 5545 VCALENDAR with CRLF, escaped punctuation, and 60m VALARM', () => {
  const ics = buildConsultationIcs({
    academyName: '강남, 수학; 학원',
    visitDate: '2026-12-28',
    visitTime: '14:30',
    roadAddress: '서울 강남구 도곡로 123, 3층; 본관',
    questions: ['교재비, 모의고사비 별도인가요?', '한 반 평균 정원은 몇 명인가요?'],
    pageUrl: 'https://gyosilmun-45gbyiqtfa-de.a.run.app/tour',
  });
  assert.ok(ics.includes('\r\n'));
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('DTSTART;TZID=Asia/Seoul:20261228T143000\r\n'));
  assert.ok(ics.includes('DTEND;TZID=Asia/Seoul:20261228T153000\r\n'));
  assert.ok(ics.includes('LOCATION:서울 강남구 도곡로 123\\, 3층\\; 본관\r\n'));
  assert.ok(ics.includes('TRIGGER:-PT60M\r\n'));
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'));
});

test('computeTourWeeklyDiffs detects AI mention delta and tuition changes when week advances', () => {
  const item = sampleItem(1, { savedWeekStart: '2026-12-13', savedAiModelsThisWeek: 3, savedDisclosedMinKrw: 350000 });
  const fakeAcademy = {
    slug: item.academySlug,
    aiModelsThisWeek: 5,
    neis: { tuition: { minKrw: 380000 } },
  } as unknown as AcademyEntry;
  const diffs = computeTourWeeklyDiffs([item], '2026-12-20', () => fakeAcademy);
  assert.equal(diffs.length, 1);
  assert.equal(diffs[0].weekChanged, true);
  assert.equal(diffs[0].aiModelsDelta, 2);
  assert.equal(diffs[0].tuitionChanged, true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import tsx --test tests/tour-store.test.ts`
Expected: FAIL with module not found (`tour-store.ts`).

- [ ] **Step 3: Implement `src/lib/tour-store.ts` and `src/components/useTourStore.ts`**

- Implement `src/lib/tour-store.ts` as pure TypeScript with zero browser globals so tests run in Node.
  - Use `Buffer` / `TextEncoder` + `btoa`/`atob` universal UTF-8 URL-safe base64 encoding (`+` -> `-`, `/` -> `_`, strip `=`).
  - Strip control chars and cap `memo` at 300 chars in `parseTourState` and `decodeTourSharePayload`.
  - In `buildConsultationIcs`, validate `YYYY-MM-DD` and `HH:MM` (default to next day `14:00` if empty), compute +1 hour `DTEND` safely (handling `23:xx` rollover via UTC Date math), escape `\`, `;`, `,`, `\n`, and join lines with `\r\n`.
- Implement `src/components/useTourStore.ts` (`'use client'`):
  - Safely read/write `localStorage` under `TOUR_STORAGE_KEY` in `try/catch` (setting `storageWarning` if `QuotaExceededError` or disabled storage).
  - Dispatch `window.dispatchEvent(new Event('gyosilmun:tour-updated'))` on writes and subscribe to both `storage` and `gyosilmun:tour-updated` so `SiteNav`, `HomeTourBar`, `/q/[slug]`, `/a/[slug]`, and `/tour` stay live-synced.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --import tsx --test tests/tour-store.test.ts`
Expected: PASS (5/5).

- [ ] **Step 5: Commit**

```bash
git add src/lib/tour-store.ts src/components/useTourStore.ts tests/tour-store.test.ts
git commit -m "feat: add persistent consultation tour store, ICS calendar generator, and share codec"
```

---

### Task 4: 첫 화면 즉시 실행 UX 전면 고도화(`/`) · 상담 투어 워크스페이스(`/tour`) · 복붙 모순 실시간 적발

**Files:**
- Create: `src/components/HomeTourBar.tsx` (첫 화면 상단 내 상담 투어 이어보기 + 1클릭 예시 투어 체험 바)
- Create: `src/components/HomeQuoteReceipt.tsx` (첫 화면 즉시 실행 견적 영수증 판독기 + 학원법 환불 계산기 + 투어 저장 CTA)
- Create: `src/components/TourWorkbenchClient.tsx` (`/tour` 후보 비교표·견적 입력·질문지 체크·`.ics` 캘린더·가족 공유·주간 변동 알림)
- Create: `src/app/tour/page.tsx` (`/tour` SSR 페이지 + metadata)
- Create: `src/components/SaveToTourButton.tsx` (`/a/[slug]`, `/q/[slug]`, `HomeLivePreview` 공용 1클릭 투어 저장 버튼)
- Modify: `src/app/page.tsx` (첫 화면을 즉시 실행 견적 영수증 + 투어 바 + AI 말 vs 원부 모순 실측 발견 + 투어 담기 가능한 미리보기로 개편)
- Modify: `src/components/HomeLivePreview.tsx` (미리보기 학원별 `투어 담기` 버튼 추가)
- Modify: `src/components/SiteNav.tsx` (`상담 투어` 링크 + 저장 개수 실시간 뱃지 추가)
- Modify: `src/components/QuestionFilterClient.tsx` (`selectedSlugs`를 `useTourStore`와 동기화해 새로고침·재방문 시 후보 유지)
- Modify: `src/components/AcademyLedgerCard.tsx` (AI-원부 모순 감지 배지 표시 및 `투어·질문지 담기` 연동)
- Modify: `src/app/a/[slug]/page.tsx` (`SaveToTourButton` 및 AI-원부 모순 실측 박스 추가)
- Modify: `src/components/PasteCheckClient.tsx` (`item.contradictions` 실시간 모순 경보 렌더링)

**Interfaces:**
- Consumes: `analyzeSnapshotDiscoveries`, `detectTextClaimsAgainstNeis` (Task 1), `evaluateConsultationQuote` (Task 2), `useTourStore`, `buildConsultationIcs`, `encodeTourSharePayload`, `decodeTourSharePayload`, `computeTourWeeklyDiffs` (Task 3)
- Produces: Complete user workflow across `/`, `/tour`, `/q/[slug]`, `/a/[slug]`, `/check`

- [ ] **Step 1: Build `src/components/SaveToTourButton.tsx` and `src/components/HomeTourBar.tsx`**

- `SaveToTourButton`: accepts `item: Omit<TourItem, 'status' | 'quotedTuitionKrw' | 'quotedExtraKrw' | 'visitDate' | 'visitTime' | 'checkedQuestions' | 'memo'>`, toggles membership via `useTourStore()`, shows `"투어에 담김"` / `"상담 투어 담기"` (`aria-pressed`, `min-h-[44px]`).
- `HomeTourBar`: accepts `weekStart: string` and `sampleItems: TourItem[]` (2 real Gangnam math academies passed from server `getSnapshot()`).
  - When user has saved items (`state.items.length > 0`): displays `"내 상담 투어 N곳 저장됨 · 비교표·일정 열기"` + weekly diff notice if any item has `savedWeekStart < weekStart`.
  - When empty: displays `"이 기기에 상담 후보·견적·일정이 자동 저장됩니다 (로그인 불필요)"` + 1-click button `"강남 수학 2곳 예시 투어 체험"` (seeds `sampleItems` and navigates to `/tour`).

- [ ] **Step 2: Build `src/components/HomeQuoteReceipt.tsx`**

- Accepts `presets: Array<{ slug: string; label: string; regionLabel: string; subjectLabel: string; defaultTuitionKrw: number; benchmarkMedianKrw: number | null; benchmarkMinKrw: number | null; benchmarkMaxKrw: number | null; topAcademy: TourItem | null; questionUrl: string }>` (4 real districts from `snapshot.json`: 강남 수학, 분당 영어, 수성 수학, 인천 미술) + `regions: RegionSummary[]` + `weekStart: string`.
- Layout (2-column desktop, stacked mobile, zero colored left stripes):
  - Left column (Interactive controls — usable in 3 seconds without reading instructions):
    - 1-tap preset pills (`강남 수학`, `분당 영어`, `수성 수학`, `인천 미술`)
    - 월 수강료 견적 입력/프리셋 버튼 (`25만`, `35만`, `45만`, `60만` + 숫자 input)
    - 교재·특강·모의고사 추가비 입력 (`0`, `5만`, `10만`)
    - 중도 해지 시뮬레이터 슬라이더/스텝퍼 (`월 12회 중 N회 수강 시`)
  - Right column (Tactile paper receipt panel: `bg-[var(--surface)] border border-[var(--hairline-strong)] rounded-lg`, dashed horizontal receipt dividers `border-dashed border-[var(--hairline-strong)]`, `tabular-nums`):
    - 실제 총월액 / 연간 누적액(12개월)
    - 동네 나이스 공시 중앙값 대비 차액 & 판정 (`중앙값 대비 +XX만원 (+XX%)`)
    - 학원법 시행령 별표4 법정 환불액 + `"N회차(1/3) 전 취소 시 XX만원 / M회차(1/2) 이후 0원"` 3구간 바
    - 숨은 부대비용 경고 (`extraMonthlyKrw > 0`)
    - 2 action buttons: `"이 예산으로 동네 대조표 열기"` (`/q/{preset.slug}?budget={totalMonthlyKrw}`), `"영수증 복사"`, `"대표 학원 투어에 저장"` (persists `quotedTuitionKrw`/`quotedExtraKrw` into `useTourStore`!).
    - Footer attribution inside receipt: `측정 주 {weekStart} · 출처: GenRank.com · 교육부 나이스(NEIS)` + GenRank question link.

- [ ] **Step 3: Build `src/components/TourWorkbenchClient.tsx` and `src/app/tour/page.tsx`**

- `src/app/tour/page.tsx` (`export const dynamic = 'force-dynamic'`):
  - Loads `snap = getSnapshot()`, builds `academyIndex` (lookup map of slugs -> compact academy + benchmark + checklist questions + contradictions needed for `/tour`, keeping payload lean by indexing only requested `?share=` slugs + sample tour + supporting dynamic `/api/tour-lookup` OR passing a compact slug-to-summary map of all 2,196 academies — check payload size: 2,196 compact entries would be ~300KB, so instead create a tiny `GET /api/academy-lookup?slugs=...` endpoint in `src/app/api/academy-lookup/route.ts` that returns live `AcademyEntry` + `benchmark` + `checklist` + `contradictions` for up to 5 slugs in `<5KB`!).
  - **Interface for `GET /api/academy-lookup?slugs=a,b` (`src/app/api/academy-lookup/route.ts`)**: returns `{ weekStart: string; items: Record<string, { academy: AcademyEntry; benchmark: RegionBenchmark; checklistItems: ConsultationChecklistItem[]; contradictions: InlineClaimGap[] }> }` with `Cache-Control: no-store`.
  - Renders SSR header, `출처: GenRank.com`, `weekStart`, GenRank link, and `TourWorkbenchClient`.
- `src/components/TourWorkbenchClient.tsx`:
  - Supports `?share=<encoded>` read-only preview banner with `"내 기기에 저장해 이어서 편집하기"` button.
  - Weekly diff banner (`computeTourWeeklyDiffs`) + `"최신 측정 주 확인"` trigger (`POST /api/refresh`, wired in Task 7) showing `loading` / `updated` / `error` state.
  - Per-academy consultation card (max 5): status selector, quoted tuition + extra fee inputs → live `evaluateConsultationQuote` summary (benchmark delta + statutory refund cutoff), visit date/time pickers + **`.ics` 캘린더 알람 내려받기** (`Blob` download of `buildConsultationIcs`), interactive checklist checkboxes (with auto-included AI-NEIS contradiction questions!), memo textarea, remove button.
  - When `items.length >= 2`: renders **후보 학원 나란히 최종 비교표** (실제 총월액, 연간 비용, 공시 교습비, 업력·규모, AI 추천 수, 상담 상태, 메모) + **"가족·배우자 공유 링크 복사"** + **"상담 노트 인쇄"**.
  - Empty state: `StateNotice kind="empty"` + `"강남 수학 2곳 예시 투어 불러오기"` button + link to `/`.

- [ ] **Step 4: Update `src/app/page.tsx`, `src/components/HomeLivePreview.tsx`, `src/components/SiteNav.tsx`, `src/components/QuestionFilterClient.tsx`, `src/components/AcademyLedgerCard.tsx`, `src/app/a/[slug]/page.tsx`, and `src/components/PasteCheckClient.tsx`**

- `src/app/page.tsx`:
  - Band 0: `HomeTourBar` right at the top.
  - Band 1: 1-line headline + `HomeQuoteReceipt` (immediate interactive receipt & refund tool) + compact `HomeFinderForm` directly below for any of the 56 districts × 8 subjects.
  - Band 2: Upgraded 4-column proof strip (`4곳+ AI 만장일치 학원 XX% 교습비 미공시`, `AI 답변 수강료 언급 17.8%`, `블로그·지도 출처 74%`, `한 학원 내 교습비 격차 최대 XX배`) + **「AI 추천 표현 vs 교육청 원부 차이 실측」** 3-card evidence strip from `analyzeSnapshotDiscoveries(snap).contradictions.slice(0, 3)` linking to `/a/[slug]` and `genrankQuestionUrl`.
  - Band 3: `HomeLivePreview` with per-academy `SaveToTourButton`.
  - Band 4–5: Regional index + 3-track tool strip (`/tour`, `/check`, `/report`).
- `src/components/SiteNav.tsx`: add `{ href: '/tour', matchPrefix: '/tour', label: '상담 투어' }` with live count pill when `state.items.length > 0`.
- `src/components/QuestionFilterClient.tsx`: sync `selectedSlugs` with `useTourStore` (filter tour items matching `question.slug` or toggle via `addOrUpdate`/`removeItem`) so selections persist across reloads and open directly in `/tour` as well as `ChecklistDrawer`.
- `src/components/AcademyLedgerCard.tsx` & `src/app/a/[slug]/page.tsx`: compute `detectTextClaimsAgainstNeis` from `academy.responseExcerpts` and display a calm honest disclosure callout (`AI 설명과 교육청 원부 차이 확인`) when detected; add `SaveToTourButton` on `/a/[slug]`.
- `src/components/PasteCheckClient.tsx`: display `item.contradictions` callout inside each extracted academy result card.

- [ ] **Step 5: Run tests and typecheck**

Run: `npm test && npx tsc --noEmit`
Expected: PASS (0 TypeScript errors, all tests pass).

- [ ] **Step 6: Commit**

```bash
git add src/app/page.tsx src/app/tour/page.tsx src/app/api/academy-lookup/route.ts src/app/a/[slug]/page.tsx src/components/HomeTourBar.tsx src/components/HomeQuoteReceipt.tsx src/components/TourWorkbenchClient.tsx src/components/SaveToTourButton.tsx src/components/HomeLivePreview.tsx src/components/SiteNav.tsx src/components/QuestionFilterClient.tsx src/components/AcademyLedgerCard.tsx src/components/PasteCheckClient.tsx
git commit -m "feat: add first-screen quote receipt, AI contradiction cards, and persistent /tour workspace"
```

---

### Task 5: 전 라우트 맞춤형 SEO 메타데이터 · 동적 Satori OG 이미지 · `SITE_URL` 정상화

**Files:**
- Create: `src/lib/site-url.ts` (기본 URL을 실제 배포 주소 `https://gyosilmun-45gbyiqtfa-de.a.run.app`으로 통일)
- Create: `src/lib/og-card.tsx` (공용 Satori `ImageResponse` 렌더러 — 모든 다중 자식 노드에 `display: 'flex'` 보장, ASCII-safe 라벨)
- Create: `src/app/r/[region]/opengraph-image.tsx`
- Create: `src/app/c/[leaf]/opengraph-image.tsx`
- Create: `src/app/a/[slug]/opengraph-image.tsx`
- Create: `src/app/check/opengraph-image.tsx`
- Create: `src/app/report/opengraph-image.tsx`
- Create: `src/app/tour/opengraph-image.tsx`
- Modify: `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`
- Modify: `src/app/opengraph-image.tsx`, `src/app/q/[slug]/opengraph-image.tsx`
- Modify: `src/app/q/[slug]/page.tsx`, `src/app/r/[region]/page.tsx`, `src/app/c/[leaf]/page.tsx`, `src/app/a/[slug]/page.tsx`, `src/app/check/page.tsx`, `src/app/report/page.tsx`, `src/app/tour/page.tsx`

**Interfaces:**
- Produces:
  - `export const SITE_URL: string` in `src/lib/site-url.ts`
  - `export interface OgMetricBox { label: string; value: string; tone?: 'ink' | 'accent' | 'warn'; }`
  - `export function renderOgCard(opts: { kicker: string; title: string; subtitle: string; weekLabel: string; metrics: OgMetricBox[] }): ImageResponse` in `src/lib/og-card.tsx`

- [ ] **Step 1: Create `src/lib/site-url.ts` and `src/lib/og-card.tsx`**

- `SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://gyosilmun-45gbyiqtfa-de.a.run.app').replace(/\/$/, '')`.
- `renderOgCard`: `1200×630` warm paper `#FAF9F6`, `#144535` architectural square mark + `GYOSILMUN` + `weekLabel` + `Source: GenRank.com + NEIS`, title, subtitle, and 3–4 hairline `#FFFFFF` metric boxes (`border: '1px solid #E2DFD6'`, `display: 'flex'` on EVERY container).

- [ ] **Step 2: Add route-specific `opengraph-image.tsx` for `/r/[region]`, `/c/[leaf]`, `/a/[slug]`, `/check`, `/report`, `/tour` and refactor `/` and `/q/[slug]` to use `renderOgCard`**

- Keep all Satori text ASCII-safe (`SEOUL-GANGNAM`, `MATH`, `NEIS Matched 4/12`, `Median 430,000 KRW`, `AI 6-Model Check`, `Consultation Tour`) so glyphs never render as tofu on Linux containers.
- For `/a/[slug]/opengraph-image.tsx`: decode slug safely, show region/subject ASCII code + `NEIS #asnum` (or `NEIS Unmatched`) + metrics (`AI Mentions`, `4w Inclusion`, `Capacity`, `Tuition`).

- [ ] **Step 3: Add explicit `openGraph` (`title`, `description`, `url`, `images`), `twitter` (`card: 'summary_large_image'`, `title`, `description`, `images`), and `alternates.canonical` on ALL 8 route `generateMetadata`/`metadata` exports, and add `/tour` to `src/app/sitemap.ts`**

- Replace hardcoded `https://gyosilmun.cloud.run` in `src/app/layout.tsx`, `src/app/sitemap.ts`, and `src/app/robots.ts` with `SITE_URL` from `src/lib/site-url.ts`.

- [ ] **Step 4: Build and verify every route's OG image returns HTTP 200 PNG**

Run: `npx tsc --noEmit && npm run build`
Expected: PASS with all 8 `opengraph-image` routes compiled cleanly.

- [ ] **Step 5: Commit**

```bash
git add src/lib/site-url.ts src/lib/og-card.tsx src/app/
git commit -m "feat: add per-route SEO metadata and Satori OG images across all routes"
```

---

### Task 6: 디자인 정제(한쪽 색 띠 카드 전면 제거) & `/report` 4대 고유 발견 섹션 추가

**Files:**
- Modify: `src/components/AcademyLedgerCard.tsx` (`border-l-[3px]` 및 `status.stripe` 제거 → 1px 헤어라인 + 상태 도트/배지)
- Modify: `src/components/PasteCheckClient.tsx` (`border-l-[3px]` 및 `stripe` 제거)
- Modify: `src/components/StateNotice.tsx` (`border-l-[3px]` 제거 → 1px 상태 색 테두리 + 은은한 틴트 배경 + 아이콘)
- Modify: `src/components/QuestionFilterClient.tsx` (183줄 요약 바 `border-l-[3px]` 제거 → 1px 헤어라인 + 상태 도트)
- Modify: `src/app/a/[slug]/page.tsx` (85줄 상단 원색 띠 `h-1 bg-[var(--accent)]` 제거 → 1px 상단 메타 헤더 바)
- Modify: `src/app/report/page.tsx` (`analyzeSnapshotDiscoveries(snap)` 기반 4대 고유 발견 섹션: 만장일치 블랙박스 + AI 말-원부 괴리 사례 + 원내 교습비 3배+ 격차 + 6대 AI 모델별 등록일치율·수강료언급률 표 추가)

- [ ] **Step 1: Remove every `border-l-[3px]` and top colored card stripe across `src/components/` and `src/app/`**

- Verify via `rg "border-l-\[3px\]|border-l-4|h-1 bg-\[var\(--accent\)\]" src/` returning 0 matches.
- Ensure visual hierarchy remains crisp using `1px` hairline borders (`border-[var(--hairline)]`), dashed receipt dividers (`border-dashed`), `.status-dot`, and tabular numeric contrast.

- [ ] **Step 2: Add the data-backed discoveries and 6-model bias breakdown to `src/app/report/page.tsx`**

- Render directly from `analyzeSnapshotDiscoveries(snap)`:
  1. **AI 4곳 이상 만장일치 추천 학원의 공시 공백** (`122곳 중 120곳(98.4%) 교습비 미기재 · 65곳(53.3%) 등록명 미일치` + 실제 학원 링크)
  2. **AI 추천 표현 vs 교육청 원부 차이 실측 사례** (상위 6건 표/카드, AI 모델명·발췌 문구·나이스 공식 수치·학원 상세/GenRank 원문 링크)
  3. **같은 학원 내 공시 교습비 3배 이상 격차 사례** (상위 5곳, 최저~최고 및 배수)
  4. **AI 6개 모델별 교육청 등록 일치율 · 발췌문 수강료 언급률 비교표**

- [ ] **Step 3: Run tests and grep guard**

Run: `rg -n "border-l-\[3px\]|border-l-4" src/ || echo "CLEAN"` and `npm test && npx tsc --noEmit`
Expected: `CLEAN` and all tests + typecheck pass.

- [ ] **Step 4: Commit**

```bash
git add src/components/AcademyLedgerCard.tsx src/components/PasteCheckClient.tsx src/components/StateNotice.tsx src/components/QuestionFilterClient.tsx src/app/a/[slug]/page.tsx src/app/report/page.tsx
git commit -m "style: remove colored-edge card stripes and add discovery sections to /report"
```

---

### Task 7: 런타임 새 측정 주 실제 재조회·자동 갱신 & Next.js 전역 오류·로딩·404 경계 (TDD)

**Files:**
- Create: `src/lib/snapshot-refresh.ts`
- Modify: `src/lib/snapshot-store.ts` (writable cache path 우선 읽기 + `checkNewWeekIfConfigured()`가 새 주 감지 시 실제로 GenRank API 결과를 재조회·병합·원자적 저장하고 `updated: true` 반환)
- Create: `src/components/RefreshStatusButton.tsx` (`POST /api/refresh` 호출 및 loading/slow/updated/error UI 피드백)
- Modify: `src/components/SiteFooter.tsx` (`RefreshStatusButton` 연결)
- Modify: `src/components/TourWorkbenchClient.tsx` (`RefreshStatusButton` 연결)
- Create: `src/app/loading.tsx`
- Create: `src/app/error.tsx`
- Create: `src/app/not-found.tsx`
- Create: `src/app/q/[slug]/loading.tsx`
- Test: `tests/snapshot-refresh.test.ts`

**Interfaces:**
- Consumes: `analyzeCitations`, `hasConcretePriceMention` from `src/lib/citation-analyzer.ts`, `SnapshotData`, `QuestionRecord` from `src/lib/types.ts`
- Produces:
  - `export interface GenRankQuestionBatchItem { question: { slug: string; text?: string }; responses?: Array<{ model_id?: string; status?: string; response_text?: string; entities?: Array<{ id?: string; slug?: string; name?: string }>; citations?: Array<{ domain?: string; type?: string; url?: string }> }> }`
  - `export function mergeFreshGenRankWeek(current: SnapshotData, latestWeek: string, freshItems: GenRankQuestionBatchItem[]): SnapshotData`
  - `export async function refreshSnapshotIfNewerWeek(opts: { current: SnapshotData; apiKey: string; fetchImpl?: typeof fetch; persistFn?: (next: SnapshotData) => Promise<void> }): Promise<{ checked: boolean; updated: boolean; currentWeek: string; latestWeek: string; refreshedQuestions: number; message: string }>`

- [ ] **Step 1: Write failing tests in `tests/snapshot-refresh.test.ts`**

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mergeFreshGenRankWeek,
  refreshSnapshotIfNewerWeek,
} from '../src/lib/snapshot-refresh.ts';
import type { SnapshotData } from '../src/lib/types.ts';

function loadMiniSnapshot(): SnapshotData {
  const full = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8'),
  ) as SnapshotData;
  const slug = 'services-education-math--seoul-gangnam';
  return {
    ...full,
    weekStart: '2026-12-13',
    questions: { [slug]: { ...full.questions[slug], weekStart: '2026-12-13' } },
  };
}

test('refreshSnapshotIfNewerWeek skips bulk fetch when latest completed week matches current', async () => {
  let fetchCalls = 0;
  const current = loadMiniSnapshot();
  const res = await refreshSnapshotIfNewerWeek({
    current,
    apiKey: 'dummy-test-key',
    fetchImpl: async () => {
      fetchCalls++;
      return new Response(
        JSON.stringify({ runs: [{ week_start: '2026-12-13', status: 'completed' }] }),
        { status: 200 },
      );
    },
  });
  assert.equal(fetchCalls, 1);
  assert.equal(res.updated, false);
  assert.equal(res.latestWeek, '2026-12-13');
});

test('refreshSnapshotIfNewerWeek fetches fresh results, preserves NEIS enrichment, persists, and returns updated=true', async () => {
  const current = loadMiniSnapshot();
  const slug = 'services-education-math--seoul-gangnam';
  const existingName = current.questions[slug].academies[0].name;
  let persisted: SnapshotData | null = null;

  const res = await refreshSnapshotIfNewerWeek({
    current,
    apiKey: 'dummy-test-key',
    fetchImpl: async (url) => {
      const u = String(url);
      if (u.includes('/api/v2/runs')) {
        return new Response(
          JSON.stringify({ runs: [{ week_start: '2026-12-20', status: 'completed' }] }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          results: [
            {
              question: { slug },
              responses: [
                {
                  model_id: 'openai/gpt-6-luna',
                  status: 'ok',
                  response_text: `${existingName} 월 35만원 수업 안내`,
                  entities: [{ id: 'e1', slug: 'e1', name: existingName }],
                  citations: [{ domain: 'blog.naver.com', url: 'https://blog.naver.com/test' }],
                },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    },
    persistFn: async (next) => {
      persisted = next;
    },
  });

  assert.equal(res.updated, true);
  assert.equal(res.currentWeek, '2026-12-20');
  assert.equal(res.refreshedQuestions, 1);
  assert.ok(persisted !== null);
  const refreshedAcademy = (persisted as SnapshotData).questions[slug].academies.find(
    (a) => a.name === existingName,
  );
  assert.ok(refreshedAcademy);
  assert.equal(refreshedAcademy.neis.status, current.questions[slug].academies[0].neis.status);
  assert.equal((persisted as SnapshotData).questions[slug].priceMentionCount, 1);
});

test('refreshSnapshotIfNewerWeek keeps existing snapshot safely when upstream fails', async () => {
  const current = loadMiniSnapshot();
  let persistedCalled = false;
  const res = await refreshSnapshotIfNewerWeek({
    current,
    apiKey: 'dummy-test-key',
    fetchImpl: async () => new Response('upstream error', { status: 503 }),
    persistFn: async () => {
      persistedCalled = true;
    },
  });
  assert.equal(res.updated, false);
  assert.equal(persistedCalled, false);
  assert.match(res.message, /HTTP 503/);
});

test('mergeFreshGenRankWeek updates findings totals cleanly', () => {
  const current = loadMiniSnapshot();
  const next = mergeFreshGenRankWeek(current, '2026-12-20', []);
  assert.equal(next.weekStart, '2026-12-20');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --import tsx --test tests/snapshot-refresh.test.ts`
Expected: FAIL with module not found (`snapshot-refresh.ts`).

- [ ] **Step 3: Implement `src/lib/snapshot-refresh.ts` and upgrade `src/lib/snapshot-store.ts`**

- `mergeFreshGenRankWeek`: updates `weekStart`, `generatedAt`, question-level `validResponseCount`, `priceMentionCount`, `citations`, `academies` (`aiModelsThisWeek`, `aiModelIds`, `responseExcerpts` refreshed while preserving existing `neis` / geocode / 4w cells for known academies), and recomputes `findings` totals (`totalAiResponses`, `priceMentionCount`, `priceMentionRate`, `totalCitations`, `blogDirectoryCitationRate`, `publicCitationCount`).
- `refreshSnapshotIfNewerWeek`: queries `/api/v2/runs?language=ko&scope=regional&weeks=2`; if `latest > current.weekStart`, fetches `/api/v2/questions/results?slugs=...&language=ko` in chunks of 40 with `AbortSignal.timeout(10000)`, merges via `mergeFreshGenRankWeek`, calls `persistFn(next)`, and returns `updated: true`.
- In `src/lib/snapshot-store.ts`:
  - Resolve writable runtime override path (`process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH || path.join(os.tmpdir(), 'gyosilmun-snapshot.json')`) and prefer whichever of `runtimePath` vs `data/snapshot.json` has a newer `weekStart` (or `mtimeMs`).
  - Persist atomically (write to `.tmp` then `fs.renameSync`), falling back from `data/snapshot.json` to `runtimePath` on `EACCES`/`EROFS`.
  - Deduplicate concurrent calls with `refreshInFlight` promise and update `cachedSnapshot` immediately on `updated: true`.

- [ ] **Step 4: Add `src/components/RefreshStatusButton.tsx`, wire into `SiteFooter.tsx` and `TourWorkbenchClient.tsx`, and create `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx`, `src/app/q/[slug]/loading.tsx`**

- `src/app/error.tsx` (`'use client'`): renders `StateNotice kind="error"` with `onReset={reset}` ("다시 시도") and fallback link to `/`.
- `src/app/not-found.tsx`: renders `StateNotice kind="empty"` with quick links to `/`, `/tour`, `/check`, `/report`.
- `src/app/loading.tsx` and `src/app/q/[slug]/loading.tsx`: calm hairline skeleton + accessible `role="status"` message (`학원 검증 자료를 불러오는 중입니다...`).
- `RefreshStatusButton`: triggers `POST /api/refresh` with 2.5s slow-response hint and renders live status message cleanly.

- [ ] **Step 5: Run all unit tests and typecheck**

Run: `npm test && npx tsc --noEmit`
Expected: PASS (all existing + new `snapshot-refresh` tests pass).

- [ ] **Step 6: Commit**

```bash
git add src/lib/snapshot-refresh.ts src/lib/snapshot-store.ts src/components/RefreshStatusButton.tsx src/components/SiteFooter.tsx src/components/TourWorkbenchClient.tsx src/app/loading.tsx src/app/error.tsx src/app/not-found.tsx src/app/q/[slug]/loading.tsx tests/snapshot-refresh.test.ts
git commit -m "feat: implement runtime weekly GenRank refresh and Next.js resilience boundaries"
```

---

### Task 8: 자동 품질 검증 확장 · 실제 데스크톱/모바일 브라우저 스크린샷 캡처 · `.env.example` & README 전면 보강

**Files:**
- Modify: `scripts/verify-site.ts` (전 라우트 개별 `<title>`/`meta description`/`og:image` 200 PNG 검사, `/tour` 검사, `border-l-[3px]` 금지 가드 추가)
- Create: `.env.example`
- Create: `docs/screenshots/desktop-home.png`, `docs/screenshots/mobile-home.png`, `docs/screenshots/mobile-workbench.png`, `docs/screenshots/mobile-tour.png`
- Modify: `.gcloudignore` (`docs/screenshots/` 제외해 Cloud Run 이미지 경량 유지)
- Modify: `README.md` (상단에 서비스 핵심 + 실제 데스크톱/모바일 스크린샷 4장 + 완전한 Quick Start 로컬 실행 방법 + GenRank API v2 경로/런타임+Actions 자동 갱신 + 4대 실측 발견 + 오류/빈결과/지연 처리 파일 매핑 + 최신 디자인 토큰 동기화)

- [ ] **Step 1: Extend `scripts/verify-site.ts`**

Add automated assertions for:
1. All routes: `/`, `/tour`, `/q/services-education-math--seoul-gangnam`, `/r/seoul-gangnam`, `/c/services-education-math`, `/a/${encodeURIComponent(firstAcademySlug)}`, `/check`, `/report`, plus `?state=empty|error|slow`.
2. Distinct `<title>` and `<meta name="description">` across every checked route, AND every route exposes a `<meta property="og:image" content="..."/>` whose pathname returns HTTP `200` with `content-type: image/png`!
3. Zero occurrences of `border-l-[3px]` or `border-l-4` in `src/app/` and `src/components/`.
4. `GET /api/academy-lookup?slugs=${encodeURIComponent(firstAcademySlug)}` returns HTTP `200` with `Cache-Control: no-store`.

- [ ] **Step 2: Run full test, typecheck, production build, and `npm run verify`**

Run: `npm test && npx tsc --noEmit && npm run build && npm run verify`
Expected: `ALL CHECKS PASSED` with 0 errors.

- [ ] **Step 3: Boot standalone production server locally and capture verified Desktop (`1440×900`) & Mobile (`390×844`) screenshots**

- Boot `PORT=8091 node server.mjs` (temporary process, cleaned up after capture), run `.agents/skills/design-taste-frontend/scripts/look.mjs` (or headless Chromium via Node) across `/`, `/q/services-education-math--seoul-gangnam`, `/tour`, and `/check` at `1440×900` and `390×844`.
- Check that `scrollWidth <= innerWidth` on every route/viewport.
- Save clean PNGs to:
  - `docs/screenshots/desktop-home.png`
  - `docs/screenshots/mobile-home.png`
  - `docs/screenshots/mobile-workbench.png`
  - `docs/screenshots/mobile-tour.png`
- Visually inspect all 4 PNGs via `view_file` and fix any spacing, clipping, wrapping, or contrast issue before proceeding. Remove any `.taste-skill/` temp output directory afterward.

- [ ] **Step 4: Create `.env.example`, update `.gcloudignore`, and overhaul `README.md`**

- `.env.example`: document `PORT=8080`, `NEXT_PUBLIC_SITE_URL=https://gyosilmun-45gbyiqtfa-de.a.run.app`, `GENRANK_API_KEY=` (주간 스냅샷 빌드 및 런타임 새 주 자동 갱신용, 미설정 시 저장 스냅샷으로 정상 실행), `NEIS_API_KEY=` (선택, 미설정 시 나이스 공개 비인증 한도 5건으로 동작).
- `.gcloudignore`: add `docs/screenshots/` so Cloud Run deploys stay under ~75MB while GitHub README renders the screenshots.
- `README.md` top-to-bottom structure (keeping Quick Start & visual evidence in the top half so no evaluator misses them):
  1. 서비스 한 줄 소개, 배포 URL, 측정 주, AI 순위 면책 고지
  2. **실제 화면 스크린샷 (데스크톱 `1440×900` · 모바일 `390×844`)** — `docs/screenshots/*.png` 4장 임베드
  3. **로컬 실행 및 검증 방법 (Quick Start)** — Node.js 22+, `.env.example` 복사, `npm install`, `npm run dev`, `npm test`, `npx tsc --noEmit && npm run build`, `npm run verify`, `npm start`, `npm run snapshot`
  4. **상담 실전 핵심 기능 (단순 대조표와의 차별점)** — 첫 화면 견적 영수증·법정 환불 계산기, AI 말 vs 교육청 원부 모순 적발, 영구 저장 상담 투어(`/tour`)·`.ics` 캘린더·가족 공유 링크, 복붙 실시간 모순 검증
  5. **GenRank.com API v2 연동 경로 & 자동 주간 갱신** (`scripts/build-snapshot.ts`, `src/lib/snapshot-refresh.ts`, `src/lib/snapshot-store.ts`, `.github/workflows/refresh-snapshot.yml`)
  6. **이번 주 전국 실측 고유 발견** (4곳+ AI 만장일치 학원 98.4% 교습비 미공시, AI 말-원부 괴리 사례, 한 학원 내 최대 57배 격차, 6대 AI 모델별 수강료 언급률 0%~32%)
  7. **안정성·오류 처리 위치** (`src/app/error.tsx`, `loading.tsx`, `not-found.tsx`, `src/components/StateNotice.tsx`, `/?state=empty|error`, `/q/... ?state=slow`)
  8. **최신 디자인 시스템 토큰 (`#FAF9F6`, `#144535`, `#141715`, `Pretendard Variable`, 한쪽 색 띠 카드 미사용, `390×844` 실측 검증)** 및 AI 코딩 도구 사용 공개.

- [ ] **Step 5: Final full verification pass & commit**

Run: `npm test && npx tsc --noEmit && npm run build && npm run verify && git status -s`
Expected: All tests pass, TypeScript clean, standalone build succeeds, `verify-site.ts` passes all checks.

```bash
git add .env.example .gcloudignore README.md scripts/verify-site.ts docs/screenshots/
git commit -m "docs: add mobile/desktop visual proof, quickstart env guide, and extended site verification"
```

- [ ] **Step 6: Post-implementation deployment reminder**

After all 8 tasks pass verification, confirm with the user to push to GitHub (`git push`) and redeploy to Google Cloud Run (`cloud-run-deploy` skill) so both the GitHub repository and live URL (`https://gyosilmun-45gbyiqtfa-de.a.run.app`) reflect every upgrade before re-evaluation.
