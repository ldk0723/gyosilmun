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

test('paste check detects scale_gap contradiction when 소수정예 matches 150-capacity NEIS row', async () => {
  const res = await runPasteCheck(
    {
      officeCode: 'B10',
      admstZoneNm: '강남구',
      regionSlug: 'seoul-gangnam',
      text: '1. **한빛수학학원**은 소수정예 수업으로 유명한 학원입니다.',
    },
    {
      neisQueryFn: async () => [
        {
          ATPT_OFCDC_SC_CODE: 'B10',
          ATPT_OFCDC_SC_NM: '서울특별시교육청',
          ADMST_ZONE_NM: '강남구',
          ACA_INSTI_SC_NM: '학원',
          ACA_ASNUM: '3000099999',
          ACA_NM: '한빛수학학원',
          ESTBL_YMD: '20160301',
          REG_YMD: '20160301',
          REG_STTUS_NM: '개원',
          TOFOR_SMTOT: 300,
          DTM_RCPTN_ABLTY_NMPR_SMTOT: 150,
          REALM_SC_NM: '입시.검정 및 보습',
          LE_ORD_NM: '보통교과',
          LE_CRSE_LIST_NM: '수학',
          LE_CRSE_NM: '보습',
          PSNBY_THCC_CNTNT: '',
          THCC_OTHBC_YN: 'N',
          FA_RDNMA: '서울특별시 강남구 테헤란로 100',
          FA_RDNDA: '3층',
          FA_RDNZC: '06160',
          FA_TELNO: '02-000-0000',
          LOAD_DTM: '20261201',
        },
      ],
    },
  );

  assert.equal(res.items.length, 1);
  assert.equal(res.items[0].neis.dailyCapacity, 150);
  assert.equal(res.items[0].contradictions.length, 1);
  assert.equal(res.items[0].contradictions[0].kind, 'scale_gap');
  assert.match(res.items[0].contradictions[0].neisFactLabel, /150명/);
});

test('GET /api/academy-lookup caps at 5 slugs, handles malformed URI encodings, and sets no-store', async () => {
  const { GET: lookupGet } = await import('../src/app/api/academy-lookup/route.ts');
  const q = getQuestionBySlug('services-education-math--seoul-gangnam');
  assert.ok(q);
  const slugs = q.academies.slice(0, 7).map((a) => encodeURIComponent(a.slug));

  const req = new NextRequest(
    `http://localhost/api/academy-lookup?slugs=%E0%A4%A,,${slugs.join(',')}`,
  );
  const res = await lookupGet(req);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');

  const body = (await res.json()) as {
    weekStart: string;
    items: Record<
      string,
      { academy: { slug: string }; benchmark: unknown; checklistItems: unknown[]; contradictions: unknown[] }
    >;
  };
  assert.ok(body.weekStart);
  const keys = Object.keys(body.items);
  assert.equal(keys.length, 5);
  assert.ok(Array.isArray(body.items[keys[0]].checklistItems));
  assert.ok(Array.isArray(body.items[keys[0]].contradictions));
});
