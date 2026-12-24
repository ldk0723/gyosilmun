import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSnapshot,
  getQuestionBySlug,
  getRegionDetail,
  getCategoryDetail,
  getAcademyBySlug,
} from '../src/lib/snapshot-store.ts';
import { runPasteCheck } from '../src/app/api/check/check-handler.ts';

test('snapshot store loads real 56-region data with Gangnam math and category details', () => {
  const snap = getSnapshot();
  assert.ok(snap.regions.length >= 50, `expected >=50 regions, got ${snap.regions.length}`);
  assert.ok(Object.keys(snap.questions).length >= 150);

  const q = getQuestionBySlug('services-education-math--seoul-gangnam');
  assert.ok(q, 'expected Gangnam math question in snapshot');
  assert.ok(q.academies.length > 0);

  const region = getRegionDetail('seoul-gangnam');
  assert.ok(region);
  assert.ok(region.questions.length >= 1);

  const cat = getCategoryDetail('services-education-math');
  assert.ok(cat);
  assert.ok(cat.questions.length >= 40);

  const firstAcad = q.academies[0];
  const found = getAcademyBySlug(firstAcad.slug);
  assert.ok(found);
  assert.equal(found.academy.name, firstAcad.name);
});

test('paste check safely handles empty text, generic words, XSS, and 6000+ chars', async () => {
  const emptyRes = await runPasteCheck(
    { officeCode: 'B10', admstZoneNm: '강남구', text: '강남 수학학원 추천해 주세요.' },
    { neisQueryFn: async () => [] },
  );
  assert.equal(emptyRes.extractedCount, 0);
  assert.equal(emptyRes.items.length, 0);
  assert.equal(emptyRes.neisError, false);

  const xssRes = await runPasteCheck(
    {
      officeCode: 'B10',
      admstZoneNm: '강남구',
      text: `<script>alert('xss')</script> 1. **준토에듀수학학원** 추천 ${'가'.repeat(7000)}`,
    },
    { neisQueryFn: async () => [] },
  );
  assert.equal(xssRes.truncated, true);
  assert.ok(xssRes.extractedCount >= 1);
  assert.ok(!JSON.stringify(xssRes).includes('<script>'));
});

test('paste check degrades gracefully when NEIS times out', async () => {
  const res = await runPasteCheck(
    {
      officeCode: 'B10',
      admstZoneNm: '강남구',
      regionSlug: 'seoul-gangnam',
      text: '1. **준토에듀수학학원** 추천합니다.',
    },
    {
      neisQueryFn: async () => {
        throw new Error('timeout');
      },
    },
  );
  assert.equal(res.neisError, true);
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].neis.status, 'unmatched');
});
