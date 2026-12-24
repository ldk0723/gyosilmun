import test from 'node:test';
import assert from 'node:assert/strict';
import { NextRequest } from 'next/server';
import {
  getSnapshot,
  getQuestionBySlug,
  getRegionDetail,
  getCategoryDetail,
  getAcademyBySlug,
} from '../src/lib/snapshot-store.ts';
import { runPasteCheck } from '../src/app/api/check/check-handler.ts';
import { POST as checkPost } from '../src/app/api/check/route.ts';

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

test('paste check degrades gracefully when NEIS times out and warns on invalid officeCode', async () => {
  const res = await runPasteCheck(
    {
      officeCode: 'INVALID',
      admstZoneNm: '강남구',
      regionSlug: 'seoul-gangnam',
      originLat: 10,
      originLng: 10,
      text: '1. **준토에듀수학학원 - 대치동** 추천합니다.',
    },
    {
      neisQueryFn: async () => {
        throw new Error('timeout');
      },
    },
  );
  assert.equal(res.neisError, true);
  assert.equal(res.officeCode, 'B10');
  assert.ok(res.notice?.includes('INVALID'));
  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].neis.status, 'unmatched');
  assert.equal(res.items[0].distanceKm, null);
});

test('POST /api/check enforces no-store header, 400 on malformed JSON, and 413 on oversized body', async () => {
  const badJsonReq = new NextRequest('http://localhost/api/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  const badJsonRes = await checkPost(badJsonReq);
  assert.equal(badJsonRes.status, 400);
  assert.equal(badJsonRes.headers.get('cache-control'), 'no-store');

  const bigReq = new NextRequest('http://localhost/api/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: '가'.repeat(60000) }),
  });
  const bigRes = await checkPost(bigReq);
  assert.equal(bigRes.status, 413);
  assert.equal(bigRes.headers.get('cache-control'), 'no-store');

  const okReq = new NextRequest('http://localhost/api/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ officeCode: 'B10', admstZoneNm: '강남구', text: '학원 추천해 주세요' }),
  });
  const okRes = await checkPost(okReq);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.headers.get('cache-control'), 'no-store');
});
