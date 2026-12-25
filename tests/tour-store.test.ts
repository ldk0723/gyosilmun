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

test('parseTourState and decodeTourSharePayload strip control chars and cap memo at 300 chars', () => {
  const dirtyMemo = `안녕\u0000\u0007\u001b[31m\n상담\t메모${'가'.repeat(350)}`;
  const raw = JSON.stringify({
    version: 1,
    updatedAt: '2026-12-24T00:00:00Z',
    items: [
      sampleItem(1, { memo: dirtyMemo, status: 'invalid' as TourItem['status'], checkedQuestions: [2, 0, 2, -1, 1.5] }),
      { nope: true },
    ],
  });
  const parsed = parseTourState(raw);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].status, 'planned');
  assert.ok(parsed.items[0].memo.length <= 300);
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(parsed.items[0].memo));
  assert.deepEqual(parsed.items[0].checkedQuestions, [0, 2]);

  const encoded = encodeTourSharePayload([sampleItem(1, { memo: dirtyMemo })]);
  const decoded = decodeTourSharePayload(encoded);
  assert.equal(decoded.length, 1);
  assert.ok(decoded[0].memo.length <= 300);
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(decoded[0].memo));
});

test('upsertTourItem updates existing slug in place and sanitizes fields', () => {
  let state = parseTourState(null);
  state = upsertTourItem(state, sampleItem(1, { memo: '초기 메모' }));
  state = upsertTourItem(state, sampleItem(2));
  state = upsertTourItem(
    state,
    sampleItem(1, { memo: '상담\u0000 메모 \n', status: 'shortlist' }),
  );
  assert.equal(state.items.length, 2);
  assert.equal(state.items[0].memo, '상담 메모 \n');
  assert.equal(state.items[0].status, 'shortlist');
});

test('sanitizeSafeUrl rejects protocol-relative URLs in parseTourState and buildConsultationIcs', () => {
  const parsed = parseTourState(
    JSON.stringify({
      version: 1,
      updatedAt: '2026-12-24T00:00:00Z',
      items: [
        sampleItem(1, { genrankEntityUrl: '//evil.example/phish' }),
        sampleItem(2, { genrankEntityUrl: '/\\evil.example/phish' }),
      ],
    }),
  );
  assert.equal(parsed.items[0].genrankEntityUrl, '');
  assert.equal(parsed.items[1].genrankEntityUrl, '');

  const ics = buildConsultationIcs({
    academyName: 'URL 검증 학원',
    visitDate: '2026-12-28',
    visitTime: '14:00',
    roadAddress: '서울시 강남구',
    questions: ['교재비 별도인가요?'],
    pageUrl: '//evil.example/tour',
  });
  assert.ok(!ics.includes('\r\nURL:'));
  assert.ok(!ics.includes('//evil.example'));

  const icsBackslash = buildConsultationIcs({
    academyName: 'URL 검증 학원 2',
    visitDate: '2026-12-28',
    visitTime: '14:00',
    roadAddress: '서울시 강남구',
    questions: ['교재비 별도인가요?'],
    pageUrl: '/\\evil.example/tour',
  });
  assert.ok(!icsBackslash.includes('\r\nURL:'));
  assert.ok(!icsBackslash.includes('evil.example'));
});

test('buildConsultationIcs handles 23:xx rollover, escaping, and empty date/time defaults', () => {
  const rollover = buildConsultationIcs({
    academyName: '역슬래시\\테스트\n학원',
    visitDate: '2026-12-31',
    visitTime: '23:45',
    roadAddress: null,
    questions: ['질문 1\\설명'],
    pageUrl: 'https://example.com/tour',
  });
  assert.ok(rollover.includes('DTSTART;TZID=Asia/Seoul:20261231T234500\r\n'));
  assert.ok(rollover.includes('DTEND;TZID=Asia/Seoul:20270101T004500\r\n'));
  assert.ok(rollover.includes('SUMMARY:[교실문 앞] 역슬래시\\\\테스트 학원 상담\r\n'));
  assert.ok(!rollover.includes('\r\nLOCATION:'));

  const fallback = buildConsultationIcs({
    academyName: '기본값 테스트',
    visitDate: '',
    visitTime: '',
    roadAddress: '서울시',
    questions: [],
    pageUrl: 'https://example.com/tour',
  });
  assert.match(fallback, /DTSTART;TZID=Asia\/Seoul:\d{8}T140000\r\n/);
  assert.match(fallback, /DTEND;TZID=Asia\/Seoul:\d{8}T150000\r\n/);
});

test('computeTourWeeklyDiffs handles unchanged week and missing academy lookup', () => {
  const item = sampleItem(1, { savedWeekStart: '2026-12-20', savedAiModelsThisWeek: 3, savedDisclosedMinKrw: 350000 });
  const sameWeek = computeTourWeeklyDiffs([item], '2026-12-20', () => ({
    slug: item.academySlug,
    aiModelsThisWeek: 4,
    neis: { tuition: { minKrw: 350000 } },
  }) as unknown as AcademyEntry);
  assert.equal(sameWeek[0].weekChanged, false);
  assert.equal(sameWeek[0].aiModelsDelta, 1);
  assert.equal(sameWeek[0].tuitionChanged, false);

  const missing = computeTourWeeklyDiffs([item], '2026-12-27', () => null);
  assert.equal(missing[0].weekChanged, true);
  assert.equal(missing[0].aiModelsDelta, 0);
  assert.equal(missing[0].tuitionChanged, false);
  assert.ok(missing[0].summary.length > 0);
});
