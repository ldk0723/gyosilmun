import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  mergeFreshGenRankWeek,
  refreshSnapshotIfNewerWeek,
} from '../src/lib/snapshot-refresh.ts';
import { getSnapshot } from '../src/lib/snapshot-store.ts';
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

function loadTwoQuestionSnapshot(): SnapshotData {
  const full = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8'),
  ) as SnapshotData;
  const slugs = Object.keys(full.questions).slice(0, 2);
  const questions: SnapshotData['questions'] = {};
  for (const slug of slugs) {
    questions[slug] = { ...full.questions[slug], weekStart: '2026-12-13' };
  }
  return {
    ...full,
    weekStart: '2026-12-13',
    questions,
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
  assert.equal(res.outcome, 'up_to_date');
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
  assert.equal(res.outcome, 'updated');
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
  assert.equal(res.outcome, 'error');
  assert.equal(persistedCalled, false);
  assert.match(res.message, /HTTP 503/);
});

test('mergeFreshGenRankWeek updates findings totals cleanly and skips empty error responses', () => {
  const current = loadMiniSnapshot();
  const slug = 'services-education-math--seoul-gangnam';
  const existingName = current.questions[slug].academies[0].name;

  const next = mergeFreshGenRankWeek(current, '2026-12-20', [
    {
      question: { slug },
      week_start: '2026-12-20',
      responses: [
        {
          model_id: 'openai/gpt-6-luna',
          status: 'ok',
          response_text: `${existingName} 월 40만원 정규반`,
          entities: [{ id: 'e1', slug: 'e1', name: existingName }],
          citations: [{ domain: 'blog.naver.com', url: 'https://blog.naver.com/a' }],
        },
        {
          model_id: 'google/gemini-3.5-flash-lite',
          status: 'ok',
          response_text: `${existingName} 교육청 공시 확인 권장`,
          entities: [{ id: 'e1', slug: 'e1', name: existingName }],
          citations: [{ domain: 'open.neis.go.kr', url: 'https://open.neis.go.kr/a', type: 'public' }],
        },
        {
          model_id: 'anthropic/claude-haiku-5.5',
          status: 'error',
          response_text: '',
          entities: [{ id: 'ghost', slug: 'ghost', name: '오류유령학원' }],
        },
      ],
    },
  ]);

  assert.equal(next.weekStart, '2026-12-20');
  assert.equal(next.findings.totalQuestions, 1);
  assert.equal(next.findings.totalAiResponses, 2);
  assert.equal(next.findings.priceMentionCount, 1);
  assert.equal(next.findings.priceMentionRate, 0.5);
  assert.equal(next.findings.totalCitations, 2);
  assert.equal(next.findings.blogDirectoryCitationRate, 0.5);
  assert.equal(next.findings.publicCitationCount, 1);
  assert.ok(!next.questions[slug].academies.some((a) => a.name === '오류유령학원'));
});

test('refreshSnapshotIfNewerWeek skips stale item.week_start and zero-valid-response items without persisting', async () => {
  const current = loadTwoQuestionSnapshot();
  const [staleSlug, emptySlug] = Object.keys(current.questions);
  const originalStalePriceCount = current.questions[staleSlug].priceMentionCount;
  const originalEmptyValidCount = current.questions[emptySlug].validResponseCount;
  let persistCalled = false;

  const staleAndEmptyItems = [
    {
      question: { slug: staleSlug },
      week_start: '2026-12-13',
      responses: [
        {
          model_id: 'openai/gpt-6-luna',
          status: 'ok',
          response_text: '예전 주 월 99만원 안내',
          entities: [{ id: 'old', slug: 'old', name: '예전학원' }],
        },
      ],
    },
    {
      question: { slug: emptySlug },
      week_start: '2026-12-20',
      responses: [
        {
          model_id: 'openai/gpt-6-luna',
          status: 'error',
          response_text: '',
        },
      ],
    },
  ];

  const merged = mergeFreshGenRankWeek(current, '2026-12-20', staleAndEmptyItems);
  assert.equal(merged.questions[staleSlug].weekStart, '2026-12-13');
  assert.equal(merged.questions[staleSlug].priceMentionCount, originalStalePriceCount);
  assert.equal(merged.questions[emptySlug].weekStart, '2026-12-13');
  assert.equal(merged.questions[emptySlug].validResponseCount, originalEmptyValidCount);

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
      return new Response(JSON.stringify({ results: staleAndEmptyItems }), { status: 200 });
    },
    persistFn: async () => {
      persistCalled = true;
    },
  });

  assert.equal(res.updated, false);
  assert.equal(res.outcome, 'error');
  assert.equal(res.refreshedQuestions, 0);
  assert.equal(persistCalled, false);
  assert.match(res.message, /유효한 응답/);
});

test('snapshot-store prefers newer GYOSILMUN_SNAPSHOT_CACHE_PATH and falls back to bundled snapshot when corrupt', (t) => {
  const prevCachePath = process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gyosilmun-cache-test-'));
  const overridePath = path.join(tempDir, 'runtime-snapshot.json');

  t.after(() => {
    if (prevCachePath === undefined) {
      delete process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH;
    } else {
      process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH = prevCachePath;
    }
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  delete process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH;
  const bundled = getSnapshot();
  const bundledWeek = bundled.weekStart;

  const newerSnapshot: SnapshotData = {
    ...bundled,
    weekStart: '2099-01-05',
  };
  fs.writeFileSync(overridePath, JSON.stringify(newerSnapshot), 'utf8');
  process.env.GYOSILMUN_SNAPSHOT_CACHE_PATH = overridePath;

  assert.equal(getSnapshot().weekStart, '2099-01-05');

  fs.writeFileSync(overridePath, '{corrupted json', 'utf8');
  const future = new Date(Date.now() + 2000);
  fs.utimesSync(overridePath, future, future);

  assert.equal(getSnapshot().weekStart, bundledWeek);
});
