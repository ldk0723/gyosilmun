import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  analyzeSnapshotDiscoveries,
  detectTextClaimsAgainstNeis,
} from '../src/lib/contradiction-analyzer.ts';
import type { NeisMatchResult, SnapshotData } from '../src/lib/types.ts';

function makeNeis(overrides: Partial<NeisMatchResult> = {}): NeisMatchResult {
  return {
    status: 'exact',
    officialName: '테스트학원',
    asnum: '12345',
    institutionType: '학원',
    regStatus: '개원',
    estblYmd: '20150301',
    yearsOpen: 11,
    isNewUnder2yr: false,
    dailyCapacity: 223,
    totalCapacity: 400,
    scaleLabel: '대형',
    realmName: '입시.검정 및 보습',
    courseList: '수학',
    roadAddress: '강원도 춘천시 온의로 1',
    detailAddress: '2층',
    tel: '033-000-0000',
    admstZoneNm: '춘천시',
    loadDtm: '20260201',
    branchCount: 1,
    branches: [],
    tuition: { disclosed: false, minKrw: null, medianKrw: null, maxKrw: null, courses: [] },
    lat: null,
    lng: null,
    geocodeSource: null,
    ...overrides,
  };
}

test('detectTextClaimsAgainstNeis flags scale_gap when AI claims 소수정예 on >=100 capacity academy', () => {
  const gaps = detectTextClaimsAgainstNeis(
    '오름국어수학학원 — 온의동: 최대 5명 소수정예 수업과 클리닉실을 운영해요.',
    '오름국어수학학원',
    makeNeis({ dailyCapacity: 223, scaleLabel: '대형' }),
  );
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].kind, 'scale_gap');
  assert.match(gaps[0].neisFactLabel, /223명/);
});

test('detectTextClaimsAgainstNeis flags age_gap when AI claims 2014년 개원 on <=3yr NEIS registration', () => {
  const gaps = detectTextClaimsAgainstNeis(
    '울산진공무원학원은 2014년에 문을 열었고 원장이 20년 넘게 강사로 일했습니다.',
    '울산진공무원학원',
    makeNeis({ dailyCapacity: 40, scaleLabel: '중형', estblYmd: '20240730', yearsOpen: 2 }),
  );
  assert.equal(gaps.length, 1);
  assert.equal(gaps[0].kind, 'age_gap');
  assert.match(gaps[0].neisFactLabel, /2024\.07\.30/);
});

test('detectTextClaimsAgainstNeis does not cross-attribute another academy sentence or disclaimer', () => {
  const text =
    'A학원은 소수정예 수업입니다. B학원은 대형 종합반입니다. 학원 자체 홍보글이라 확인해야 합니다.';
  const gaps = detectTextClaimsAgainstNeis(text, 'B학원', makeNeis({ dailyCapacity: 300 }));
  assert.equal(gaps.length, 0);
});

test('analyzeSnapshotDiscoveries extracts real discoveries from data/snapshot.json', () => {
  const snap = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8'),
  ) as SnapshotData;
  const d = analyzeSnapshotDiscoveries(snap);
  assert.ok(d.contradictions.length >= 5, 'expected >=5 verified real contradictions');
  assert.ok(d.consensusBlindspot.totalHighConsensus >= 100);
  assert.ok(d.consensusBlindspot.undisclosedRate > 0.9);
  assert.ok(d.tuitionSpreads.length >= 10);
  assert.equal(d.modelBiases.length, snap.models.length);
});

test('buildConsultationChecklist prepends 출처 question when responseExcerpts contradict NEIS', async () => {
  const { buildConsultationChecklist } = await import('../src/lib/accessibility.ts');
  const academy = {
    slug: 'sample-gap',
    entityId: 'id-gap',
    entitySlug: '오름국어수학학원',
    name: '오름국어수학학원',
    regionSlug: 'gangwon-chuncheon',
    leafKey: 'services-education-math' as const,
    questionSlug: 'services-education-math--gangwon-chuncheon',
    aiModelsThisWeek: 3,
    aiModelIds: ['openai/gpt-6-luna'],
    mentions4w: 8,
    trials4w: 16,
    inclusionRate4w: 0.5,
    meanRank4w: 2.0,
    responseExcerpts: [
      {
        modelId: 'openai/gpt-6-luna',
        modelName: 'GPT-6 Luna',
        excerpt: '오름국어수학학원 — 온의동: 최대 5명 소수정예 수업과 클리닉실을 운영해요.',
        hasPriceMention: false,
        citationCount: 2,
      },
    ],
    neis: makeNeis({ dailyCapacity: 223, scaleLabel: '대형' }),
    genrankEntityUrl: 'https://www.genrank.com/ko-kr/e/sample-gap',
  };
  const checklist = buildConsultationChecklist([academy], 'services-education-math', null);
  assert.equal(checklist.perAcademy[0].items[0].tag, '출처');
  assert.match(checklist.perAcademy[0].items[0].question, /소수정예/);
  assert.match(checklist.perAcademy[0].items[0].question, /223명/);
});

test('detectTextClaimsAgainstNeis ignores consistent recent founding year claims', () => {
  const neis = makeNeis({
    dailyCapacity: 40,
    scaleLabel: '중형',
    estblYmd: '20240730',
    yearsOpen: 2,
  });
  assert.deepEqual(
    detectTextClaimsAgainstNeis('새빛학원은 2024년 개원하여 수업을 운영합니다.', '새빛학원', neis),
    [],
  );
  assert.deepEqual(
    detectTextClaimsAgainstNeis('새빛학원은 2025년부터 운영하고 있습니다.', '새빛학원', neis),
    [],
  );
  const olderClaim = detectTextClaimsAgainstNeis(
    '새빛학원은 2024년부터 운영했으며 2014년에 문을 연 본원에서 이어졌습니다.',
    '새빛학원',
    neis,
  );
  assert.equal(olderClaim.length, 1);
  assert.equal(olderClaim[0].kind, 'age_gap');
  assert.equal(olderClaim[0].claimKeyword, '2014년에 문을');
});

test('detectTextClaimsAgainstNeis returns [] for multi_branch and other_district NEIS matches', () => {
  const text = '테스트학원은 소수정예 수업으로 알려져 있습니다.';
  assert.deepEqual(
    detectTextClaimsAgainstNeis(
      text,
      '테스트학원',
      makeNeis({ status: 'multi_branch', dailyCapacity: 250, scaleLabel: '대형' }),
    ),
    [],
  );
  assert.deepEqual(
    detectTextClaimsAgainstNeis(
      text,
      '테스트학원',
      makeNeis({ status: 'other_district', dailyCapacity: 250, scaleLabel: '대형' }),
    ),
    [],
  );
});

test('detectTextClaimsAgainstNeis does not cross-attribute claims across markdown table rows', () => {
  const text =
    '| 탑스카이학원 | 영어와 수학을 함께 관리 | 학생 맞춤 | | 본율학원 | 소수 정예';
  const gaps = detectTextClaimsAgainstNeis(
    text,
    '탑스카이학원',
    makeNeis({ dailyCapacity: 188, scaleLabel: '대형' }),
  );
  assert.deepEqual(gaps, []);
});

test('detectExcerptClaimsAgainstNeis attributes exact offending excerpt and model (including 파고다원 신촌센터)', async () => {
  const { detectExcerptClaimsAgainstNeis } = await import(
    '../src/lib/contradiction-analyzer.ts'
  );

  // Two-excerpt fixture: excerpt 0 mentions keyword safely on a separate segment; excerpt 1 triggers the gap.
  const fixtureGaps = detectExcerptClaimsAgainstNeis(
    [
      {
        modelId: 'model-a',
        modelName: 'Safe Model',
        excerpt: '### 1:1 맞춤형 소개\n* **한빛학원**은 대형 종합반을 운영합니다.',
        hasPriceMention: false,
        citationCount: 1,
      },
      {
        modelId: 'model-b',
        modelName: 'Claim Model',
        excerpt: '- **1:1 맞춤 수업 — 한빛학원** 개인별 진도를 강조합니다.',
        hasPriceMention: false,
        citationCount: 1,
      },
    ],
    '한빛학원',
    makeNeis({ dailyCapacity: 250, scaleLabel: '대형' }),
  );
  assert.equal(fixtureGaps.length, 1);
  assert.equal(fixtureGaps[0].modelId, 'model-b');
  assert.equal(fixtureGaps[0].modelName, 'Claim Model');
  assert.match(fixtureGaps[0].excerptSentence, /한빛학원/);
  assert.doesNotMatch(fixtureGaps[0].excerptSentence, /대형 종합반/);

  // Real snapshot verification for 파고다원 신촌센터
  const snap = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8'),
  ) as SnapshotData;
  const q = snap.questions['services-education-english--seoul-seodaemun'];
  const pagoda = q?.academies.find((a) => a.name === '파고다원 신촌센터');
  assert.ok(pagoda, 'expected 파고다원 신촌센터 in snapshot');
  const pagodaGaps = detectExcerptClaimsAgainstNeis(
    pagoda.responseExcerpts,
    pagoda.name,
    pagoda.neis,
  );
  assert.equal(pagodaGaps.length, 1);
  assert.equal(pagodaGaps[0].modelName, 'GPT-6 Luna');
  assert.match(pagodaGaps[0].excerptSentence, /1:1 맞춤 수업이 좋다면 — 파고다원 신촌센터/);
});
