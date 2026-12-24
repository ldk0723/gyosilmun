# Taste Skill 2.6 Installation & Gyosilmun Editorial Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Install the official `Leonxlnx/taste-skill` v2.6.0 (`design-taste-frontend`) skill into this workspace and redesign every route of **교실문 앞 (`gyosilmun`)** using its Editorial Civic Proofsheet & Task-First Verification Workbench direction (`instrument` for site, `switchboard` for dashboard).

**Architecture:** Preserve the civic-schoolroom identity (`#FAF9F6` warm paper canvas, `#144535` deep chalkboard green accent, `#141715` charcoal-forest ink) while replacing boxed `border-2` chrome, ruled background grids, stamp badges, `01.–04.` index numbers, eyebrow labels, and serif headings with clean `Pretendard Variable` typography, tight display tracking, tabular numerals, `1px` hairlines (`#E2DFD6`), live interactive previews, reconciled filter totals, and a sticky desktop Consultation Checklist Inspector. Pure filtering/reconciliation helpers live in `src/lib/filter-summary.ts` and `src/lib/report-table.ts` with unit tests.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, Lucide React, Node 22 test runner (`node --import tsx --test`), `design-taste-frontend` v2.6.0 (`style.mjs`, `look.mjs`).

**Spec:** User request to install `taste` frontend design skill and redesign `gyosilmun` following the skill's guidance; Taste Skill 2.6 `SKILL.md`, `references/writing.md`, `subskills/index`, `subskills/workspace`, `subskills/operations`, and `style.mjs` selections (`instrument` + `switchboard`).

## Global Constraints

- NEVER run `npx skills add` or `npx skills update`; install verified release ZIP via `gh release download` + `sha256sum` + `unzip`.
- Banned copy in `src/app/` and `src/components/`: `'AI 기반'`, `'한눈에'`, `'인사이트'`, `'스마트한'`, `'혁신적인'`, `'솔루션'` (even in comments).
- Attribution on every SSR route: `출처: GenRank.com`, `YYYY-MM-DD` measurement week date, and at least one GenRank deep link matching `https://www.genrank.com/ko-kr/(q|e|c)/`.
- Honest disclosures: undisclosed tuition stays `공시 미기재` (never `0원`); unmatched NEIS never labels an academy illegal/unregistered; distance notes `도로명 대표 위치 기준 근사`; AI ranking disclaimer states it is not an education quality or admission rate ranking.
- Accessibility & mobile: `16px` body, `word-break: keep-all`, `tabular-nums`, `min-h-[44px]` touch targets, `prefers-reduced-motion: reduce`, clean `@media print` for `.print-only-checklist`, zero horizontal overflow at `390x844` and `1440x900`.
- Hygiene: keep `src/lib/*` (existing modules), `src/app/api/*`, `data/snapshot.json` untouched; exclude `/.agents/` and `/.taste-skill/` in `.gcloudignore`; ignore `.taste-skill/` in `.gitignore`.
- Satori OG images: every element with >1 child must explicitly set `display: 'flex'`.

## Review Focus

- `TuitionBenchmarkBar` budget marker near `0%` or `100%`: label must clamp/edge-align so it never causes horizontal overflow at `390px`.
- Mobile navigation at `320px`/`390px`: links must collapse into a crisp accessible menu drawer without wrapping or horizontal scrolling.
- `ChecklistDrawer` Escape key & focus return: closing the modal must return focus cleanly to the button that opened it.
- `summarizeEvaluation` when all items are filtered out (`visible === 0`): reconciled total invariant (`visible + filteredOut === total`) must hold cleanly and expose active filter dismissal labels.
- `filterAndSortRegions` with Korean search queries and `null` `medianTuitionKrw`: null tuition values must always sort last regardless of direction or filter.

---

### Task 1: Bootstrap Dependencies & Install `design-taste-frontend` v2.6.0
- [x] Run `npm ci` and verify baseline `npm test` passes (22/22).
- [x] Download `design-taste-frontend-2.6.0.zip` and `SHA256SUMS.txt` from `Leonxlnx/taste-skill`, verify SHA-256 checksum, unpack to `.agents/skills/design-taste-frontend/`.
- [x] Note: `save_skill` rejected reserved nested filename `subskills/character/SKILL.md`; workspace discovery under `.agents/skills/design-taste-frontend/` remains active and all scripts work directly.
- [x] Update `.gitignore` (`.taste-skill/`) and `.gcloudignore` (`/.agents/`, `/.taste-skill/`).
- [x] Run `style.mjs` for `site` (`instrument`) and `dashboard` (`switchboard`), and read `subskills/index`, `subskills/workspace`, `subskills/operations`.
- [ ] Commit skill installation, ignore updates, and plan document.

### Task 2: Design Tokens, Typography, & Application Shell
**Files:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/SiteNav.tsx`, `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx`, `src/components/StateNotice.tsx`, `src/app/icon.svg`
- [ ] Replace old tokens, remove `.ledger-grid`, `.stamp-badge`, `.font-serif-ledger`, `.chalk-surface`, add `.display-heading`, `.status-dot`, and `prefers-reduced-motion`.
- [ ] Load `Pretendard Variable` dynamic subset in `layout.tsx`, set `themeColor: '#faf9f6'`.
- [ ] Build `SiteNav.tsx` (active underline, accessible mobile dropdown menu) and simplify `SiteHeader.tsx` (architectural dot + typographic wordmark).
- [ ] Restyle `SiteFooter.tsx`, `StateNotice.tsx`, and `icon.svg`.

### Task 3: Landing Page Redesign with Live District Preview
**Files:** `src/components/HomeFinderForm.tsx`, `src/components/HomeLivePreview.tsx`, `src/app/page.tsx`
- [ ] Redesign `HomeFinderForm.tsx` as clean hairline search bar with solid accent button `대조표 열기`.
- [ ] Create `HomeLivePreview.tsx` with 4 real snapshot districts, `aria-pressed` segmented switchers, proportional citation bar, and top 3 verified academies.
- [ ] Redesign `src/app/page.tsx` across 5 calm editorial bands (3-second opening, 4-column typographic proof strip without `01.–04.` numbers, interactive live preview, hairline regional index, asymmetric 2-track tool band).

### Task 4: Verification Workbench (`/q/[slug]`) & Pure Reconciliation Helper
**Files:** `src/lib/filter-summary.ts`, `tests/filter-summary.test.ts`, `src/app/q/[slug]/page.tsx`, `src/components/TuitionBenchmarkBar.tsx`, `src/components/CitationBar.tsx`, `src/components/AcademyLedgerCard.tsx`, `src/components/ChecklistDrawer.tsx`, `src/components/QuestionFilterClient.tsx`
- [ ] TDD: write failing `tests/filter-summary.test.ts`, implement `summarizeEvaluation` in `src/lib/filter-summary.ts`, verify pass.
- [ ] Restyle `TuitionBenchmarkBar.tsx` with edge-safe clamped budget label and `CitationBar.tsx` with rounded segmented bar.
- [ ] Restyle `AcademyLedgerCard.tsx` with left status stripe, status dot, 4-column grouped spec grid, and honest disclosures.
- [ ] Add `ChecklistInspector` (sticky desktop sidebar) and upgrade `ChecklistDrawer` (Escape close + focus return) in `ChecklistDrawer.tsx`.
- [ ] Re-architect `QuestionFilterClient.tsx` with compact filter bar, live reconciliation bar with dismissible filter chips, and 2-column desktop workbench layout.
- [ ] Restyle `src/app/q/[slug]/page.tsx` with underline sibling subject tabs and clean CTA strip.

### Task 5: Paste Checker, Report, Region, Category, & Academy Detail Pages
**Files:** `src/lib/report-table.ts`, `tests/report-table.test.ts`, `src/components/ReportTableClient.tsx`, `src/app/report/page.tsx`, `src/app/check/page.tsx`, `src/components/PasteCheckClient.tsx`, `src/app/r/[region]/page.tsx`, `src/app/c/[leaf]/page.tsx`, `src/components/PrintChecklistButton.tsx`, `src/app/a/[slug]/page.tsx`
- [ ] TDD: write failing `tests/report-table.test.ts`, implement `filterAndSortRegions` in `src/lib/report-table.ts`, verify pass.
- [ ] Build `ReportTableClient.tsx` (search + sort + reconciled count + match rate bar) and update `src/app/report/page.tsx`.
- [ ] Redesign `src/app/check/page.tsx` and `src/components/PasteCheckClient.tsx` as 2-column desktop workbench.
- [ ] Redesign `src/app/r/[region]/page.tsx`, `src/app/c/[leaf]/page.tsx`, `src/components/PrintChecklistButton.tsx`, and `src/app/a/[slug]/page.tsx`.

### Task 6: Satori OG Images
**Files:** `src/app/opengraph-image.tsx`, `src/app/q/[slug]/opengraph-image.tsx`
- [ ] Update both OG images to `#FAF9F6` canvas, thin top `#144535` accent stripe, `#141715` ink, hairline metric cards, explicit `display: 'flex'` on all multi-child nodes.

### Task 7: Full Verification, Taste Skill 2.6 `look.mjs` Browser Audit & Final Commit
- [ ] Run `npm test`, `npx tsc --noEmit`, `npm run build`, and `npm run verify`.
- [ ] Run `look.mjs` against standalone server on port `8091` for `/`, `/q/services-education-math--seoul-gangnam`, `/check`, and `/report`.
- [ ] Inspect desktop + mobile screenshots via `view_file`, fix any visual defects, and re-verify.
- [ ] Remove `.taste-skill/` and `/tmp/taste-skill-dl`, check `git status` and commit changes cleanly.
