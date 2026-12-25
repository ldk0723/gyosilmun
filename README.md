# 교실문 앞 (gyosilmun)

> **"AI가 추천한 우리 동네 학원, 상담하러 들어가기 전에 교습비·거리·교육청 등록증부터 펼쳐 봅니다."**

GenRank.com 개발·영상 공모전 2027(개발 부문) 출품작입니다.  
주요 AI 6곳의 지역 학원 추천 결과(GenRank API v2)와 교육부 나이스(NEIS) 학원교습소정보 공개 데이터를 **100% 실측 데이터로 교차 검증**하여, 학부모·학생이 상담 전에 공시 교습비·거리·등록 상태·업력·분관 수·AI 답변과 교육청 원부 간 괴리를 직접 확인할 수 있게 돕습니다.

- **배포 URL (Google Cloud Run):** https://gyosilmun-45gbyiqtfa-de.a.run.app
- **데이터 기준 주:** `2026-12-20` (GenRank 방법론 `v7.2`)
- **출처:** GenRank.com · 교육부 나이스(NEIS) 학원교습소정보 Open API

> AI 추천 순위는 주요 AI 6곳의 답변에서 브랜드가 언급된 빈도와 위치를 집계한 지표이며, **교육 품질이나 합격률 순위가 아닙니다.**

---

## 실제 화면 스크린샷 (데스크톱 `1440×900` · 모바일 `390×844`)

| 데스크톱 첫 화면 (`1440×900`) |
| --- |
| ![교실문 앞 데스크톱 첫 화면](docs/screenshots/desktop-home.png) |

| 모바일 첫 화면 (`390×844`) | 모바일 학군 대조표 (`390×844`) | 모바일 상담 투어 (`390×844`) |
| --- | --- | --- |
| ![모바일 첫 화면](docs/screenshots/mobile-home.png) | ![모바일 강남 수학 대조표](docs/screenshots/mobile-workbench.png) | ![모바일 상담 투어 워크스페이스](docs/screenshots/mobile-tour.png) |

- `.gcloudignore`에서 `docs/screenshots/`를 제외해 Cloud Run 배포 이미지를 경량 유지하면서 GitHub 저장소에서 실제 화면 증빙을 확인할 수 있습니다.

---

## 로컬 실행 및 검증 방법 (Quick Start)

**요구 환경:** Node.js `22+`, npm (API 키 없이도 저장된 `data/snapshot.json` `6.89 MB` 기준으로 모든 화면·테스트·검증이 즉시 동작합니다.)

```bash
# 1. 저장소 클론 및 환경 변수 템플릿 복사 (GENRANK_API_KEY, NEIS_API_KEY는 선택 사항)
cp .env.example .env.local

# 2. 의존성 설치
npm install

# 3. 개발 서버 실행 (http://localhost:8080)
npm run dev

# 4. 단위 테스트 실행 (12개 테스트 파일 · 57개 테스트)
npm test

# 5. 타입 검사 및 프로덕션 빌드 (standalone 패키징 포함)
npx tsc --noEmit && npm run build

# 6. 전 라우트(8개)·상태 화면·SEO·OG PNG·디자인 가드·API 통합 검증
npm run verify

# 7. 로컬 프로덕션 서버 실행 (http://localhost:8080)
npm start

# 8. 주간 스냅샷 수동 재빌드 (GENRANK_API_KEY 필요, NEIS_API_KEY 선택)
GENRANK_API_KEY=... npm run snapshot
```

환경 변수 설명은 [`.env.example`](.env.example)에 정리되어 있습니다.

---

## 상담 실전 핵심 기능 (단순 대조표와의 차별점)

1. **첫 화면 견적 영수증 & 학원법 법정 환불 계산기 (`/`)**
   - 상담에서 들은 월 수강료·교재비/특강비를 입력하면 지역 공시 중앙값 대비 차이, 연간 예상 비용, **학원법 시행령 별표4 기준 교습비 반환 금액**(개강 전 전액 / 1/3 경과 전 2/3 / 1/2 경과 전 1/2 / 1/2 경과 후 반환 없음)을 즉시 계산합니다.
   - 지역 프리셋(강남 수학·분당 영어·수성 수학·인천 미술) 선택 및 교육청 원부 미기재 학원 대비 확인을 바로 수행할 수 있습니다.
2. **AI 말 vs 교육청 원부 모순 적발 (`src/lib/contradiction-analyzer.ts`)**
   - 교육청 **완전 일치(`exact`)** 검증을 통과한 학원에 한해, AI 응답 원문 속 `"소수정예"`, `"1:1 맞춤"`, `"오랜 전통"`, `"10년 이상"`, 특정 개원 연도 표현을 나이스 일시수용정원(대형 100명+) 및 설립일(3년 이하, 연도 차이 3년+)과 대조합니다.
   - 해당 주장 문장과 AI 모델명, 교육청 원부 수치, GenRank 엔티티 원문 링크를 카드별로 함께 제시합니다.
3. **영구 저장 상담 투어(`/tour`) · `.ics` 캘린더 · 가족 공유 링크**
   - 로그인 없이 브라우저 `localStorage`(`gyosilmun_tour_v1`)에 후보 학원 최대 **5곳**을 담아 견적·방문 상태(`방문 예정`·`상담 완료`·`최종 후보`·`보류·제외`)·날짜/시간·체크리스트·메모를 관리합니다.
   - 방문 일정을 RFC 5545 규격 `.ics` 파일(`Asia/Seoul`, 1시간 전 알림 `VALARM`)로 내려받고, 압축 base64url `?share=` URL로 가족·배우자에게 읽기 전용 미리 보기와 이어서 편집 링크를 공유할 수 있습니다.
   - 새 주 스냅샷 반영 시 저장 시점 대비 AI 언급 모델 수 및 공시 최저 수강료 변동을 자동 비교합니다.
4. **내가 받은 AI 답변 복붙 실시간 검증 (`/check`)**
   - ChatGPT·Claude·Gemini·네이버 AI 등에서 받은 학원 추천 글을 그대로 붙여 넣으면 상호를 추출해 교육청 등록 상태·공시 교습비·이번 주 GenRank 등장 여부를 실시간 대조하고, AI 문구와 나이스 원부 간 모순 여부를 확인합니다.
   - 입력 본문은 서버 메모리에서 처리 후 즉시 폐기합니다(`Cache-Control: no-store`, 최대 6,000자 / 50KB 제한).
5. **우리 동네 학군 대조표 (`/q/[slug]`) · 전국 리포트 (`/report`) · 원자료 다운로드 (`/api/export`)**
   - 출발지 거점·주소 기반 근사 거리(도보·대중교통), 월 예산·허용 거리·수용 규모·업력·공시 미기재 제외 필터, 상위 과정 예산 초과 경고(`상담 확인 필요`), 인용 출처 성분표, 맞춤 상담 질문지 인쇄(`@media print`)
   - 전국 56개 학군 통계, 4대 실측 발견 섹션, CSV/JSON 원자료 다운로드(CSV 수식 주입 방어 적용)
6. **전 라우트 개별 SEO 및 Satori OG 이미지**
   - `/`, `/tour`, `/q/[slug]`, `/r/[region]`, `/c/[leaf]`, `/a/[slug]`, `/check`, `/report` 8개 라우트 전체에 고유 `<title>`·`<meta name="description">`·동적 `opengraph-image`(`image/png`) 적용 (`/robots.txt`, `/sitemap.xml` 포함)

---

## GenRank.com API v2 연동 경로 & 자동 주간 갱신

| 엔드포인트 | 호출 위치 | 용도 |
| --- | --- | --- |
| `GET /api/v2/runs?language=ko&scope=regional&weeks=4` | [`scripts/build-snapshot.ts:165`](scripts/build-snapshot.ts#L165) | 최신 완료 측정 주(`week_start`) 확인 |
| `GET /api/v2/models?language=ko&scope=regional` | [`scripts/build-snapshot.ts:166`](scripts/build-snapshot.ts#L166) | 측정 대상 AI 6종 메타데이터 수집 |
| `GET /api/v2/regions?language=ko` | [`scripts/build-snapshot.ts:167`](scripts/build-snapshot.ts#L167) | 56개 학군 및 교육 8개 리프 조합 탐색 |
| `GET /api/v2/questions/results?slugs=...&language=ko` | [`scripts/build-snapshot.ts:208-209`](scripts/build-snapshot.ts#L208-L209) | 질문별 AI 답변·인용 URL·4주 언급률(`cells_4w`) 벌크 수집 (40개 단위 배치, 3초 간격) |
| `GET /api/v2/runs?language=ko&scope=regional&weeks=2` | [`src/lib/snapshot-refresh.ts:570`](src/lib/snapshot-refresh.ts#L570) | 런타임 새 완료 측정 주 확인 (`GENRANK_API_KEY` 설정 시 동작) |
| `GET /api/v2/questions/results?slugs=...&language=ko` | [`src/lib/snapshot-refresh.ts:642`](src/lib/snapshot-refresh.ts#L642) | 새 측정 주 감지 시 질문 결과 재조회·NEIS 보강 필드 보존 병합 |

- **주간 자동 갱신 워크플로:** 매주 일요일 05:30 KST(토요일 20:30 UTC)에 [`.github/workflows/refresh-snapshot.yml`](.github/workflows/refresh-snapshot.yml)이 실행되어 `data/snapshot.json`(약 `6.89 MB`)을 갱신·커밋합니다(GitHub Secrets: `GENRANK_API_KEY`, 선택 `NEIS_API_KEY`).
- **런타임 안전 갱신 & 백오프:** [`src/lib/snapshot-store.ts`](src/lib/snapshot-store.ts)의 `checkNewWeekIfConfigured()`와 [`POST /api/refresh`](src/app/api/refresh/route.ts)는 성공 시 6시간, 실패 시 5분 쿨다운을 적용하고 이전 주차(`item.week_start < latestWeek`)·빈 응답 항목을 걸러낸 뒤 원자적 파일 교체로 저장합니다. `GYOSILMUN_SNAPSHOT_CACHE_PATH`가 명시적으로 설정된 경우 항상 해당 경로에 저장하며, 미설정 상태에서 `data/snapshot.json`이 읽기 전용(`EACCES`/`EROFS`/`EPERM`)이면 `os.tmpdir()/gyosilmun-snapshot.json`(`/tmp/gyosilmun-snapshot.json`)으로 자동 전환합니다.
- **시크릿 보호:** `GENRANK_API_KEY`는 스냅샷 스크립트와 서버 측 주간 확인 로직에서만 읽으며, 클라이언트 번들·HTML·로그·저장소에 포함되지 않습니다.

---

## 이번 주 전국 실측 고유 발견 (`2026-12-20` 기준)

합성 데이터나 임의 후기 없이 `data/snapshot.json`과 `analyzeSnapshotDiscoveries(snap)`로 직접 집계한 결과입니다.

### 전체 스냅샷 요약

| 지표 | 실측 결과 | 비고 / 원문 |
| --- | --- | --- |
| 분석 범위 | 전국 **56개 학군 · 183개 과목 질문** | AI 6곳 답변 총 **1,098건** 전수 대조 |
| AI 답변 중 구체적 수강료 금액 언급 | **195 / 1,098건 (17.8%)** | 할인·장학·지원금·무료체험 문맥 제외 후 산출 ([강남 수학 원문](https://www.genrank.com/ko-kr/q/services-education-math--seoul-gangnam)) |
| AI 인용 출처 중 블로그·지도·목록 비중 | **74.0%** (전체 7,154건) | 공공 출처(`.go.kr` 등) 인용은 단 **8건** ([영어학원 카테고리](https://www.genrank.com/ko-kr/c/services-education-english)) |
| 추천 학원 나이스 등록 일치율 | **1,092 / 2,196건 (49.7%)** | 독서실·스터디카페·타 과목 오매칭 제거 적용 |
| 일치 학원 중 공시 교습비 공개율 | **62 / 1,092곳 (5.7%)** | 미기재는 `0원`으로 채우지 않고 `공시 미기재`로 유지 |
| 지역 공시 교습비 중앙값 | **22만원** | 공시 금액 확인된 벤치마크 표본 **642건** 기준 |
| 설립 2년 미만 신설 학원 | **83곳** | `신설 2년 미만` 배지 및 강사 재직기간 질문 자동 포함 |
| 동일 브랜드 다수 분관(3곳 이상) | **150곳** | 예: 부산광역시 [비투비미술학원](https://www.genrank.com/ko-kr/q/services-education-art--busan) **5곳 이상** (비인증 조회 한도 표기) |
| 대표 도로명 좌표 확보 | **357건** (강남 수학 일치 **4/4곳**) | 도로명 대표 위치 기준 근사 거리 계산용 |

### 4대 고유 발견

1. **AI 4곳+ 추천 학원 98.4% 교습비 미공시 사각지대:** AI **4곳 이상**이 공통 추천한 **122곳** 중 **120곳(98.4%)**이 공시 교습비를 확인할 수 없었습니다. 세부적으로는 **교육청 등록명 미일치 65곳(53.3%)**, **등록명 일치·교습비 미기재 55곳**, **공개 완료 2곳**입니다.
2. **AI 말 vs 교육청 원부 괴리 12건 (완전 일치 검증 기준):** 업력·개원 연도 괴리(`age_gap`) **2건**, 정원·규모 괴리(`scale_gap`) **10건**이 적발되었습니다.
   - 평택 [길탑학원](https://www.genrank.com/ko-kr/e/%EA%B8%B8%ED%83%91%ED%95%99%EC%9B%90-gg-pyeongtaek): Google AI Overviews `"10년 이상"` vs 나이스 설립일 `2026.01.14 (0년차)`
   - 울산 [울산진공무원학원](https://www.genrank.com/ko-kr/e/%EC%9A%B8%EC%82%B0%EC%A7%84%EA%B3%B5%EB%AC%B4%EC%9B%90%ED%95%99%EC%9B%90-ulsan): Claude Haiku 5.5 `"2014년에 문을"` vs 나이스 설립일 `2024.07.30 (2년차)`
   - 서대문 [파고다원 신촌센터](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EA%B3%A0%EB%8B%A4%EC%9B%90-%EC%8B%A0%EC%B4%8C%EC%84%BC%ED%84%B0-seoul-seodaemun): GPT-6 Luna `"1:1 맞춤"` vs 일시수용정원 `298명 (대형)`
   - 춘천 [오름국어수학학원](https://www.genrank.com/ko-kr/e/%EC%98%A4%EB%A6%84%EA%B5%AD%EC%96%B4%EC%88%98%ED%95%99%ED%95%99%EC%9B%90-chuncheon): GPT-6 Luna `"소수정예"` vs 일시수용정원 `223명 (대형)`
3. **한 학원 내 공시 교습비 최대 57배 격차:** 최저·최고 과정 차이가 3배 이상인 학원은 **34곳**입니다. 1위는 인천 송도 [수뮤직음악교습소](https://www.genrank.com/ko-kr/e/%EC%88%98%EB%AE%A4%EC%A7%81%EC%9D%8C%EC%95%85%EA%B5%90%EC%8A%B5%EC%86%8C-incheon-songdo)(최저 2만원 ~ 최고 114만원, **57배**), 2위는 서초구 [파인만 영재고센터 학원](https://www.genrank.com/ko-kr/e/%ED%8C%8C%EC%9D%B8%EB%A7%8C-%EC%98%81%EC%9E%AC%EA%B3%A0%EC%84%BC%ED%84%B0-%ED%95%99%EC%9B%90-seoul-seocho)(최저 2.5만원 ~ 최고 134만원, **53.6배**)입니다.
4. **6대 AI 모델별 수강료 언급률 편차 (0.0%~32.3%):**

| AI 모델 | 언급 수 | 나이스 등록 일치율 | 수강료 발췌 언급률 | 대형 학원 비율 |
| --- | --- | --- | --- | --- |
| Naver AI Briefing | 313건 | **56.2%** | **32.3%** | 18.2% |
| Google AI Overviews | 773건 | 48.6% | 27.7% | 18.6% |
| GPT-6 Luna | 401건 | 51.4% | 27.2% | 15.0% |
| Claude Haiku 5.5 | 771건 | 56.0% | 20.9% | 21.8% |
| Gemini 3.5 Flash-Lite | 604건 | 49.2% | 0.3% | 20.4% |
| Naver AI Tab | 846건 | 46.7% | **0.0%** | 18.0% |

---

## 안정성·오류 처리 위치 및 공공데이터 정직성 원칙

### 오류·빈 결과·지연 처리 파일 매핑

| 상황 | 파일 / 경로 | 동작 |
| --- | --- | --- |
| 전역 런타임 오류 경계 | [`src/app/error.tsx`](src/app/error.tsx) | `StateNotice kind="error"` 안내 및 `reset()` 재시도, 저장된 투어 보존 |
| 전역 로딩 상태 | [`src/app/loading.tsx`](src/app/loading.tsx) | 스켈레톤 레이아웃 표시 |
| 학군 대조표 로딩 상태 | [`src/app/q/[slug]/loading.tsx`](src/app/q/%5Bslug%5D/loading.tsx) | 대조표·필터·카드 스켈레톤 표시 (`aria-live="polite"`) |
| 없는 주소(404) | [`src/app/not-found.tsx`](src/app/not-found.tsx) | 주요 메뉴(첫 화면·상담 투어·AI 답변 확인·전국 리포트) 바로가기 |
| 공통 상태 안내 UI | [`src/components/StateNotice.tsx`](src/components/StateNotice.tsx) | `empty` / `slow` / `error` 상태별 `role="status"`·`role="alert"` 및 복구 버튼 |
| 상태 미리 보기 쿼리 | `/?state=empty`, `/?state=error`, `/q/services-education-math--seoul-gangnam?state=slow` | 빈 결과·오류·응답 지연 UI 즉시 검증 가능 (`npm run verify` 포함) |

### 공공데이터(NEIS) 매칭 및 표기 원칙

- **엔드포인트:** `https://open.neis.go.kr/hub/acaInsTiInfo` ([`src/lib/neis-client.ts`](src/lib/neis-client.ts))
- `Accept: application/json` 헤더 전송 시 NEIS 게이트웨이 HTTP 500 오류가 발생하므로 해당 헤더를 제외해 호출합니다.
- `NEIS_API_KEY` 미설정 시 응답이 `pSize=5`건으로 제한되며(키 설정 시 `pSize=100`), 한도에 도달한 다수 분관은 `branchCountTruncated` 플래그로 **`5곳 이상`**으로 정직하게 표시합니다.
- 교습비 미기재·`0`·음수·손상 값은 절대 `0원`으로 채우지 않고 **`공시 미기재 (상담 확인)`**로 유지합니다.
- 등록명 미일치 시 불법·미등록으로 단정하지 않고 **`교육청 등록명 미일치 (상호 상이·프랜차이즈 본사명·폐원 가능성)`**으로 안내하며, 거리는 **`도로명 대표 위치 기준 근사`**임을 명시합니다.

---

## 최신 디자인 시스템 토큰 & AI 코딩 도구 사용 공개

- **컬러 토큰 ([`src/app/globals.css`](src/app/globals.css)):**
  - 배경 `#FAF9F6` (`--bg`), 카드 `#FFFFFF` (`--surface`), 보조 배경 `#F2EFE8` (`--surface-subtle`)
  - 본문 잉크 `#141715` (`--ink`), 보조 텍스트 `#484F4A` / `#565E59`
  - 괘선 `#E2DFD6` (`--hairline`), 강조 괘선 `#C9C4B6` (`--hairline-strong`)
  - 칠판 초록 `#144535` (`--accent`), 경고 적색 `#B23322` (`--warn`), 주의 황갈 `#8A5308` (`--caution`)
- **타이포그래피 & 카드 규칙:** `Pretendard Variable` 웹폰트(오프라인 시 `Noto Sans KR`·시스템 한글 폴백), 본문 `16px`, 터치 타깃 최소 `44px`, `word-break: keep-all`, `tabular-nums`. **한쪽 색 띠 카드(`border-l-[3px]`, `border-l-4`, `h-1 bg-[var(--accent)]`)를 전면 미사용**하며 `scripts/verify-site.ts`가 정적 스캔으로 차단합니다.
- **화면 반응형 검증:** 데스크톱 `1440×900` · 모바일 `390×844` 실제 Chromium 브라우저 검증 및 스크린샷 확인 결과 가로 넘침(`scrollWidth <= innerWidth`) 없음.

### AI 코딩 도구 사용 공개

본 프로젝트는 기획 조사, 코드 작성, 단위 테스트 설계, 코드 리뷰 및 검증 자동화 과정에서 AI 코딩 어시스턴트(Antigravity)를 페어 프로그래밍 도구로 활용하였습니다. 모든 실측 수치는 GenRank API v2와 교육부 나이스 Open API 실제 응답을 스크립트로 수집·검증하여 반영했습니다.
