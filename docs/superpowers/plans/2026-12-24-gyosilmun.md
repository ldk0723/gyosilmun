# 교실문 앞 (`gyosilmun`) Implementation Plan

- Goal: AI 6곳이 추천한 전국 56개 학군·183개 과목 조합 동네 학원을 교육부 나이스(NEIS) 공식 데이터와 출발지 거리·AI 인용 출처 성분 분석으로 교차 검증하고, 맞춤 상담 질문지까지 생성하는 SSR 웹 서비스 구축 및 배포.
- Spec: 대화 확정안 (타깃: 동네 오프라인 학원, 검증: 안 A 100% 실데이터 교차검증, 아키텍처: 1안 주간 스냅샷 + Next.js SSR 하이브리드, Cloud Run 배포).
- Tasks:
  1. 프로젝트 스캐폴드, 타입 계약(`src/lib/types.ts`), 56지역·8과목 매핑(`src/lib/regions-map.ts`)
  2. 핵심 도메인 엔진 TDD (`tuition-parser`, `neis-matcher`, `citation-analyzer`, `accessibility`)
  3. NEIS/지오코딩 클라이언트 및 주간 스냅샷 빌더(`scripts/build-snapshot.ts`, `data/snapshot.json`)
  4. 서버 스냅샷 스토어 및 API 라우트 5종(`/api/health`, `/api/check`, `/api/geocode`, `/api/export`, `/api/refresh`)
  5. '공시표 × 칠판' 디자인 시스템 및 홈(`/`)·핵심 검증 페이지(`/q/[slug]`) SSR 구현
  6. 지역(`/r/[region]`)·과목(`/c/[leaf]`)·학원(`/a/[slug]`)·복붙 검증(`/check`)·리포트(`/report`)·SEO/OG 구현
  7. 자동 품질 감사(`verify-site.ts`), 모바일 실측, 전체 브랜치 리뷰, README, GitHub 공개 저장소 및 Google Cloud Run 배포
