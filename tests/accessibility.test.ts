import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineKm,
  estimateTravelMinutes,
  evaluateAcademyFit,
  buildConsultationChecklist,
} from '../src/lib/accessibility.ts';
import type { AcademyEntry } from '../src/lib/types.ts';

function makeAcademy(overrides: Partial<AcademyEntry>): AcademyEntry {
  return {
    slug: 'sample-academy',
    entityId: 'id-1',
    entitySlug: '샘플수학학원',
    name: '샘플수학학원',
    regionSlug: 'seoul-gangnam',
    leafKey: 'services-education-math',
    questionSlug: 'services-education-math--seoul-gangnam',
    aiModelsThisWeek: 3,
    aiModelIds: ['openai/gpt-6-luna'],
    mentions4w: 10,
    trials4w: 24,
    inclusionRate4w: 0.4167,
    meanRank4w: 2.3,
    responseExcerpts: [],
    neis: {
      status: 'exact',
      officialName: '샘플수학학원',
      asnum: '3000000001',
      institutionType: '학원',
      regStatus: '개원',
      estblYmd: '20180301',
      yearsOpen: 8,
      isNewUnder2yr: false,
      dailyCapacity: 50,
      totalCapacity: 100,
      scaleLabel: '중형',
      realmName: '입시.검정 및 보습',
      courseList: '수학',
      roadAddress: '서울특별시 강남구 선릉로64길 11-10',
      detailAddress: '3층',
      tel: '02-555-1234',
      admstZoneNm: '강남구',
      loadDtm: '20261201',
      branchCount: 1,
      branches: [],
      tuition: {
        disclosed: true,
        minKrw: 250000,
        medianKrw: 280000,
        maxKrw: 320000,
        courses: [{ courseName: '중등수학', level: '중등', amountKrw: 280000 }],
      },
      lat: 37.4979,
      lng: 127.0532,
      geocodeSource: 'nominatim',
    },
    genrankEntityUrl: 'https://www.genrank.com/ko-kr/e/sample',
    ...overrides,
  };
}

test('calculates distance and travel time between Gangnam stations accurately', () => {
  const km = haversineKm(37.4946, 127.0636, 37.4979, 127.0532);
  assert.ok(km > 0.9 && km < 1.1, `expected ~0.99km, got ${km}`);
  const t = estimateTravelMinutes(km);
  assert.ok(t.walkMin >= 14 && t.walkMin <= 16);
  assert.ok(t.transitMin >= 11 && t.transitMin <= 13);
});

test('evaluates budget, undisclosed tuition, distance, and closed status honestly', () => {
  const origin = { lat: 37.4946, lng: 127.0636, name: '대치역' };
  const overBudget = evaluateAcademyFit(
    makeAcademy({
      neis: {
        ...makeAcademy({}).neis,
        tuition: {
          disclosed: true,
          minKrw: 380000,
          medianKrw: 420000,
          maxKrw: 480000,
          courses: [{ courseName: '고등수학', level: '고등', amountKrw: 380000 }],
        },
      },
    }),
    { origin, maxKm: 2, budgetKrw: 300000, excludeUndisclosed: false, scale: 'all', minYearsOpen: 0 },
  );
  assert.equal(overBudget.status, 'over_budget');

  const undisclosedIncluded = evaluateAcademyFit(
    makeAcademy({
      neis: {
        ...makeAcademy({}).neis,
        tuition: { disclosed: false, minKrw: null, medianKrw: null, maxKrw: null, courses: [] },
      },
    }),
    { origin, maxKm: 2, budgetKrw: 300000, excludeUndisclosed: false, scale: 'all', minYearsOpen: 0 },
  );
  assert.equal(undisclosedIncluded.status, 'needs_check');

  const undisclosedExcluded = evaluateAcademyFit(
    makeAcademy({
      neis: {
        ...makeAcademy({}).neis,
        tuition: { disclosed: false, minKrw: null, medianKrw: null, maxKrw: null, courses: [] },
      },
    }),
    { origin, maxKm: 2, budgetKrw: 300000, excludeUndisclosed: true, scale: 'all', minYearsOpen: 0 },
  );
  assert.equal(undisclosedExcluded.status, 'filtered_out');

  const tooFar = evaluateAcademyFit(makeAcademy({}), {
    origin,
    maxKm: 0.5,
    budgetKrw: 500000,
    excludeUndisclosed: false,
    scale: 'all',
    minYearsOpen: 0,
  });
  assert.equal(tooFar.status, 'over_distance');

  const partialRange = evaluateAcademyFit(makeAcademy({}), {
    origin,
    maxKm: 2,
    budgetKrw: 300000,
    excludeUndisclosed: false,
    scale: 'all',
    minYearsOpen: 0,
  });
  assert.equal(partialRange.status, 'needs_check');
  assert.ok(partialRange.reasons[0]?.includes('상위 과정'));
});

test('generates tailored consultation checklist including undisclosed tuition, new academy, subject items, and refund rules', () => {
  const target = makeAcademy({
    neis: {
      ...makeAcademy({}).neis,
      isNewUnder2yr: true,
      yearsOpen: 0,
      scaleLabel: '대형',
      dailyCapacity: 150,
      tuition: { disclosed: false, minKrw: null, medianKrw: null, maxKrw: null, courses: [] },
    },
  });
  const checklist = buildConsultationChecklist(
    [target],
    'services-education-art',
    { sampleCount: 10, disclosedCount: 8, minKrw: 120000, medianKrw: 200000, maxKrw: 350000 },
  );
  const joined = checklist.perAcademy[0].items.map((i) => i.question).join(' ');
  assert.ok(joined.includes('교습비'), 'should ask about undisclosed tuition');
  assert.ok(joined.includes('신설') || joined.includes('강사'), 'should ask about teacher tenure for new academy');
  assert.ok(joined.includes('재료비'), 'should ask art-specific material fee question');
  assert.equal(checklist.refundRules.length, 3);
  assert.ok(checklist.plainText.includes('출처: GenRank.com'));
});
