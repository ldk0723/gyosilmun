import test from 'node:test';
import assert from 'node:assert/strict';
import { filterAndSortRegions } from '../src/lib/report-table';
import type { RegionSummary } from '../src/lib/types';

const SAMPLE: RegionSummary[] = [
  {
    slug: 'seoul-gangnam',
    nameKo: '서울 강남구',
    shortName: '강남',
    level: 'sigungu',
    officeCode: 'B10',
    officeName: '서울특별시교육청',
    admstZoneNm: '강남구',
    leaves: ['services-education-math'],
    questionCount: 4,
    academyCount: 20,
    neisMatchedCount: 10,
    tuitionDisclosedCount: 2,
    priceMentionCount: 1,
    validResponseCount: 10,
    medianTuitionKrw: 350000,
  },
  {
    slug: 'busan-haeundae',
    nameKo: '부산 해운대구',
    shortName: '해운대',
    level: 'sigungu',
    officeCode: 'C10',
    officeName: '부산광역시교육청',
    admstZoneNm: '해운대구',
    leaves: ['services-education-math'],
    questionCount: 3,
    academyCount: 10,
    neisMatchedCount: 8,
    tuitionDisclosedCount: 1,
    priceMentionCount: 5,
    validResponseCount: 10,
    medianTuitionKrw: null,
  },
  {
    slug: 'daegu-suseong',
    nameKo: '대구 수성구',
    shortName: '수성',
    level: 'sigungu',
    officeCode: 'D10',
    officeName: '대구광역시교육청',
    admstZoneNm: '수성구',
    leaves: ['services-education-math'],
    questionCount: 2,
    academyCount: 15,
    neisMatchedCount: 9,
    tuitionDisclosedCount: 3,
    priceMentionCount: 3,
    validResponseCount: 10,
    medianTuitionKrw: 220000,
  },
];

test('filterAndSortRegions filters by Korean name, short name, or office name', () => {
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '부산', 'default').map((r) => r.slug),
    ['busan-haeundae'],
  );
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '수성', 'default').map((r) => r.slug),
    ['daegu-suseong'],
  );
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '  ', 'default').map((r) => r.slug),
    ['seoul-gangnam', 'busan-haeundae', 'daegu-suseong'],
  );
});

test('filterAndSortRegions sorts null medianTuitionKrw last and computes rates accurately', () => {
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '', 'medianTuition').map((r) => r.slug),
    ['seoul-gangnam', 'daegu-suseong', 'busan-haeundae'],
  );
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '', 'matchRate').map((r) => r.slug),
    ['busan-haeundae', 'daegu-suseong', 'seoul-gangnam'],
  );
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '', 'priceMentionRate').map((r) => r.slug),
    ['busan-haeundae', 'daegu-suseong', 'seoul-gangnam'],
  );
  assert.deepEqual(
    filterAndSortRegions(SAMPLE, '', 'academyCount').map((r) => r.slug),
    ['seoul-gangnam', 'daegu-suseong', 'busan-haeundae'],
  );
});
