# 교실문 앞 (gyosilmun)

> **"AI가 추천한 우리 동네 학원, 상담하러 들어가기 전에 교습비·거리·교육청 등록증부터 펼쳐 봅니다."**

GenRank.com 개발·영상 공모전 2027(개발 부문) 출품작입니다.  
주요 AI 6곳의 지역 학원 추천 결과(GenRank API v2)와 교육부 나이스(NEIS) 학원교습소정보 공개 데이터를 **100% 실측 데이터로 교차 검증**하여, 학부모·학생이 상담 전에 현실 조건(공시 교습비·거리·등록 상태·업력·분관 수·AI 인용 출처)을 확인할 수 있게 돕습니다.

- **배포 URL (Google Cloud Run):** https://gyosilmun-45gbyiqtfa-de.a.run.app
- **데이터 기준 주:** `2026-12-20` (GenRank 방법론 `v7.2`)
- **출처:** GenRank.com · 교육부 나이스(NEIS) 학원교습소정보 Open API

> AI 추천 순위는 주요 AI 6곳의 답변에서 브랜드가 언급된 빈도와 위치를 집계한 지표이며, **교육 품질이나 합격률 순위가 아닙니다.**

---

## 핵심 기능

1. **우리 동네 AI 추천 학원 대조표 (`/q/[slug]`)**
   - 출발지 거점(역·동) 또는 주소 직접 검색 → **도로명 대표 위치 기준 근사 거리**, 도보·대중교통 예상 시간 계산
   - 월 예산, 허용 거리, 수용 규모(소수정예/중형/대형), 업력(3·5·10년 이상), 공시 미기재 제외 필터
   - **일부 상위 과정 예산 초과 경고**: 최저 과정은 예산 이내여도 최고 과정이 예산을 넘으면 `상담 확인 필요`로 정직하게 표시
   - AI 답변의 **인용 출처 성분표** (블로그·포털 / 지도·목록 / 커뮤니티 / 공식·언론 / 영상·SNS / 기타)와 지역 공시 교습비 분포 막대
   - **맞춤 상담 질문지 생성·인쇄(`@media print`)**: 담은 학원(최대 5곳)별로 공시 미기재·분관·신설·대형 규모·과목 특화 질문 + 학원법 시행령 기준 교습비 반환 규정 자동 구성
2. **내가 받은 AI 답변 복붙 검증 (`/check`)**
   - ChatGPT·Claude·Gemini·네이버 AI 등에서 받은 학원 추천 글을 그대로 붙여 넣으면 상호를 추출해 교육청 등록 상태·공시 교습비·이번 주 GenRank 등장 여부를 실시간 대조
   - 입력 본문은 서버 메모리에서 처리 후 즉시 폐기 (`Cache-Control: no-store`, 최대 6,000자 / 50KB 제한)
3. **전국 56개 학군 데이터 리포트 (`/report`) 및 지역·과목·학원 상세 (`/r/[region]`, `/c/[leaf]`, `/a/[slug]`)**
   - 지역별 등록 일치율, 교습비 공개율, AI 수강료 언급률, 공시 중앙값 비교 및 **CSV·JSON 원자료 다운로드** (`/api/export`)
   - CSV 수식 주입 방어(`=`, `+`, `-`, `@`, 탭, 개행 이스케이프) 적용
4. **동적 SEO 및 OG 공유 이미지**
   - `/robots.txt`, `/sitemap.xml`, `/opengraph-image`, `/q/[slug]/opengraph-image` (Satori `ImageResponse`)

---

## 이번 주 전국 실측 발견 (`2026-12-20` 기준)

합성 데이터나 임의 후기 없이, GenRank 지역 학원 실측 결과와 나이스 공개 자료만 교차 집계한 결과입니다.

| 지표 | 실측 결과 | 비고 / 원문 |
| --- | --- | --- |
| 분석 범위 | 전국 **56개 학군 · 183개 과목 질문** | AI 6곳 답변 총 **1,098건** 전수 대조 |
| AI 답변 중 구체적 수강료 금액 언급 | **195 / 1,098건 (17.8%)** | 할인·장학·지원금·무료체험 문맥 제외 후 산출 ([강남 수학 원문](https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam)) |
| AI 인용 출처 중 블로그·지도·목록 비중 | **74.0%** (전체 7,154건) | 공공 출처(`.go.kr` 등) 인용은 단 **8건** ([영어학원 카테고리](https://www.genrank.com/ko-kr/c/services-education-english)) |
| 추천 학원 나이스 등록 일치율 | **1,092 / 2,196건 (49.7%)** | 독서실·스터디카페·타 과목 오매칭 제거 적용 |
| 일치 학원 중 공시 교습비 공개율 | **62 / 1,092곳 (5.7%)** | 미기재는 `0원`으로 채우지 않고 `공시 미기재`로 유지 |
| 지역 공시 교습비 중앙값 | **22만원** | 공시 금액 확인된 벤치마크 표본 **642건** 기준 |
| 설립 2년 미만 신설 학원 | **83곳** | `신설 2년 미만` 배지 및 강사 재직기간 확인 질문 자동 포함 |
| 동일 브랜드 다수 분관(3곳 이상) | **150곳** | 예: 부산광역시 [비투비미술학원](https://www.genrank.com/ko-kr/q/services-education-art--busan) **5관 이상** (비인증 조회 한도 표기) |
| 지오코딩 대표 도로명 확보 | **185개 도로명** | Nominatim 우선 조회 (강남 수학 일치 학원 4/4곳 좌표 확보) |

---

## GenRank API v2 연동 위치

| 엔드포인트 | 호출 위치 | 용도 |
| --- | --- | --- |
| `GET /api/v2/runs?language=ko&scope=regional&weeks=4` | [`scripts/build-snapshot.ts:165`](scripts/build-snapshot.ts#L165) | 최신 완료 측정 주(`week_start`) 확인 |
| `GET /api/v2/models?language=ko&scope=regional` | [`scripts/build-snapshot.ts:166`](scripts/build-snapshot.ts#L166) | 측정 대상 AI 6종 메타데이터 수집 |
| `GET /api/v2/regions?language=ko` | [`scripts/build-snapshot.ts:167`](scripts/build-snapshot.ts#L167) | 56개 학군 및 교육 8개 리프 조합 탐색 |
| `GET /api/v2/questions/results?slugs=...&language=ko` | [`scripts/build-snapshot.ts:208-209`](scripts/build-snapshot.ts#L208-L209) | 질문별 AI 답변·인용 URL·4주 언급률(`cells_4w`) 벌크 수집 (40개 단위 배치, 3초 간격) |
| `GET /api/v2/runs?language=ko&scope=regional&weeks=2` | [`src/lib/snapshot-store.ts:165`](src/lib/snapshot-store.ts#L165) | 런타임 새 측정 주 확인(성공 시 6시간, 실패 시 5분 백오프) |

모든 데이터 화면과 카드에는 측정 주(`2026-12-20`), `출처: GenRank.com`, 그리고 실제 GenRank 딥링크(`/ko-kr/q/{slug}`, `/ko-kr/e/{entitySlug}`, `/ko-kr/c/{leaf}/r/{region}`, `/ko-kr/c/{leaf}`)가 표시됩니다.

---

## 공공데이터(NEIS) 매칭 및 정직한 표기 원칙

- **엔드포인트:** `https://open.neis.go.kr/hub/acaInsTiInfo` ([`src/lib/neis-client.ts`](src/lib/neis-client.ts))
- **확인된 API 특이사항:**
  - `Accept: application/json` 헤더를 전송하면 NEIS 게이트웨이가 HTTP 500을 반환하므로 해당 헤더를 제외해 호출합니다.
  - `NEIS_API_KEY` 없이 호출하면 응답이 최대 `pSize=5`건으로 제한됩니다(키 설정 시 `pSize=100`). 응답 건수가 한도에 도달한 다수 분관 학원은 `branchCountTruncated` 플래그를 켜서 **`5곳 이상`**으로 표기합니다.
- **정직한 미일치·미기재 원칙:**
  - 교습비 칸이 비어 있거나 `0`·음수·손상된 값이면 절대 `0원`이나 추정가로 채우지 않고 **`공시 미기재 (상담 확인)`**로 표시합니다.
  - 교육청 등록명과 추천명이 다를 때는 "미등록 불법 학원"으로 단정하지 않고 **`교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)`**으로 안내합니다.
  - 독서실·스터디카페, 타 과목(예: 수학 검색 시 미술·음악·태권도 등) 오매칭과 단순 할인/장학/무료체험 문맥을 필터링합니다.
- **거리 근사 한계:** 도로명 주소에서 추출한 대표 도로명 좌표를 Nominatim(`countrycodes=kr`, 1 req/sec 정책 준수)으로 조회해 직선거리 기반 도보·이동 시간을 계산하며, UI에 **`도로명 대표 위치 기준 근사`**임을 명시합니다.

---

## 주간 자동 갱신 및 아키텍처

- **하이브리드 SSR + 주간 스냅샷:** 매주 일요일 05:30 KST(토요일 20:30 UTC)에 [`.github/workflows/refresh-snapshot.yml`](.github/workflows/refresh-snapshot.yml)이 실행되어 `data/snapshot.json`(약 `6.89 MB`)을 갱신합니다. (GitHub Secrets에 `GENRANK_API_KEY`, 선택적으로 `NEIS_API_KEY` 필요)
- **배포 패키징:** Next.js 15 `output: 'standalone'` 빌드 + [`scripts/prepare-standalone.mjs`](scripts/prepare-standalone.mjs)로 `.next/standalone` 번들을 구성하고, [`server.mjs`](server.mjs)로 Google Cloud Run에 배포합니다.
- **시크릿 보호:** `GENRANK_API_KEY`는 빌드/스냅샷 스크립트와 서버 측 주간 확인 로직에서만 읽으며, 클라이언트 번들·HTML·로그·저장소에 포함되지 않습니다.

---

## 디자인 시스템 및 모바일 검증

- **콘셉트:** 따뜻한 모눈·원장지 위에 칠판 초록 포인트와 등록증 스탬프를 얹은 **학원 상담 전 체크리스트 노트**
- **색상 토큰 (6색 + 보조 틴트):**
  - 종이 배경 `#F6F3EC`, 카드 `#FFFFFF`, 괘선 `#D8D1C3`
  - 잉크 `#191917`, 보조 텍스트 `#57534A`
  - 칠판 초록 `#164234`, 경고 적색 `#A83222`, 주의 황갈 `#8A5209`
- **타이포그래피 및 접근성:** `Noto Sans KR` / `Noto Serif KR` 런타임 로드(오프라인/차단 환경 시스템 한글 폴백), 본문 `16px`, 터치 타깃 최소 `44px`, `word-break: keep-all`, `tabular-nums`, 이모지·보라/파란 그라데이션·글래스모피즘 미사용
- **모바일·데스크톱 QA:** `390×844` 모바일 및 `1280×800` 데스크톱 브라우저 점검 결과 `/`, `/q/services-education-math--seoul-gangnam`, `/check` 모두 가로 스크롤 없음(`scrollWidth <= viewport`), 필터·상담 질문지 모달·복붙 검증 정상 동작 확인

---

## 로컬 실행·테스트·검증

```bash
# 1. 의존성 설치
npm install

# 2. 단위 테스트 (22개 테스트: 지역 매핑, 교습비 파싱, NEIS 매칭, 인용 분석, 접근성, API 보안/예외)
npm test

# 3. 타입 검사 & 프로덕션 빌드 (standalone 패키징 포함)
npx tsc --noEmit && npm run build

# 4. SSR·SEO·OG 이미지·금지어·시크릿 유출·API 통합 검증
npm run verify

# 5. 로컬 프로덕션 서버 실행 (http://localhost:8080)
npm start

# 6. 주간 스냅샷 수동 재빌드 (GENRANK_API_KEY 필요)
GENRANK_API_KEY=... npm run snapshot
```

---

## AI 코딩 도구 사용 공개

본 프로젝트는 기획 조사, 코드 작성, 단위 테스트 설계, 코드 리뷰 및 검증 자동화 과정에서 AI 코딩 어시스턴트(Antigravity)를 페어 프로그래밍 도구로 활용하였습니다. 모든 실측 수치는 GenRank API v2와 교육부 나이스 Open API 실제 응답을 스크립트로 수집·검증하여 반영했습니다.
