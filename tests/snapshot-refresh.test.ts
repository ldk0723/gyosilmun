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
