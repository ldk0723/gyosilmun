import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAcademyName,
  extractCoreStem,
  matchAcademyToNeis,
  extractAcademyNamesFromText,
} from '../src/lib/neis-matcher.ts';
import type { NeisAcademyRow } from '../src/lib/types.ts';

function makeRow(overrides: Partial<NeisAcademyRow>): NeisAcademyRow {
  return {
    ATPT_OFCDC_SC_CODE: 'B10',
    ATPT_OFCDC_SC_NM: '서울특별시교육청',
    ADMST_ZONE_NM: '강남구',
    ACA_INSTI_SC_NM: '학원',
    ACA_ASNUM: '3000000001',
    ACA_NM: '테스트학원',
    ESTBL_YMD: '20190313',
    REG_YMD: '20190313',
    REG_STTUS_NM: '개원',
    TOFOR_SMTOT: 100,
    DTM_RCPTN_ABLTY_NMPR_SMTOT: 50,
    REALM_SC_NM: '입시.검정 및 보습',
    LE_ORD_NM: '보통교과',
    LE_CRSE_LIST_NM: '수학',
    LE_CRSE_NM: '보습',
    PSNBY_THCC_CNTNT: ' ',
    THCC_OTHBC_YN: 'Y',
    FA_RDNMA: '서울특별시 강남구 선릉로64길 11-10',
    FA_RDNDA: '3층',
    FA_RDNZC: '06206',
    FA_TELNO: '02-555-1234',
    LOAD_DTM: '20261201',
    ...overrides,
  };
}

test('normalizes names and extracts core stems cleanly', () => {
  assert.equal(normalizeAcademyName('준토에듀 수학학원 (대치)'), '준토에듀수학학원');
  assert.equal(extractCoreStem('잠룡승천수학학원'), '잠룡승천');
  assert.equal(extractCoreStem('클라디학원 대치본관'), '클라디');
  assert.equal(extractCoreStem('YBM어학원 부산서면'), 'ybm');
  assert.equal(extractCoreStem('평택어학원 (성인 회화 학원)'), '평택');
});

test('matches exact stem even when official registration omits subject suffix', () => {
  const result = matchAcademyToNeis(
    '잠룡승천수학학원',
    [
      makeRow({
        ACA_NM: '잠룡승천학원',
        ESTBL_YMD: '20160229',
        DTM_RCPTN_ABLTY_NMPR_SMTOT: 221,
      }),
    ],
    { admstZoneNm: '강남구', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(result.status, 'exact');
  assert.equal(result.officialName, '잠룡승천학원');
  assert.equal(result.yearsOpen, 10);
  assert.equal(result.isNewUnder2yr, false);
  assert.equal(result.scaleLabel, '대형');
});

test('rejects study halls (독서실), cross-subject mismatches, and substring collisions', () => {
  // 강남대성학원 should NOT match 강남대성송민퀀텀라이브러리독서실 when checking math academies
  const studyHall = matchAcademyToNeis(
    '강남대성학원',
    [
      makeRow({
        ACA_NM: '강남대성송민퀀텀라이브러리독서실',
        REALM_SC_NM: '입시.검정 및 보습',
        LE_CRSE_NM: '독서실',
        PSNBY_THCC_CNTNT: '독서실:290000',
      }),
    ],
    { admstZoneNm: '강남구', leafKey: 'services-education-math', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(studyHall.status, 'unmatched');

  // 미독수학학원 must match 미독학원 over 플라톤아카데미독서논술... even when the latter has tuition
  const midok = matchAcademyToNeis(
    '미독수학학원',
    [
      makeRow({
        ACA_ASNUM: '1',
        ACA_NM: '플라톤아카데미독서논술전문위례송파논술교습소',
        PSNBY_THCC_CNTNT: '논술:200000',
      }),
      makeRow({
        ACA_ASNUM: '2',
        ACA_NM: '미독학원',
        PSNBY_THCC_CNTNT: ' ',
      }),
    ],
    { admstZoneNm: '강남구', leafKey: 'services-education-math', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(midok.status, 'exact');
  assert.equal(midok.officialName, '미독학원');
  assert.equal(midok.branchCount, 1);

  // Math academy must NOT match art academy (이룸미술교습소)
  const crossSubj = matchAcademyToNeis(
    '이룸수학학원',
    [
      makeRow({
        ACA_NM: '이룸미술교습소',
        REALM_SC_NM: '예능(대)',
        LE_CRSE_NM: '미술',
        PSNBY_THCC_CNTNT: '미술:150000',
      }),
    ],
    { admstZoneNm: '강남구', leafKey: 'services-education-math', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(crossSubj.status, 'unmatched');

  // Out-of-district closed academy must be reported as closed_or_paused
  const closedOther = matchAcademyToNeis(
    '폐원수학학원',
    [makeRow({ ACA_NM: '폐원수학학원', ADMST_ZONE_NM: '서초구', REG_STTUS_NM: '휴원' })],
    { admstZoneNm: '강남구', leafKey: 'services-education-math', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(closedOther.status, 'closed_or_paused');
});

test('classifies multi_branch, other_district, closed_or_paused, and unmatched accurately', () => {
  const branchRows = [1, 2, 3, 4, 5].map((n) =>
    makeRow({
      ACA_ASNUM: `300000000${n}`,
      ACA_NM: `미래탐구${n}관학원`,
      ESTBL_YMD: '20260128',
      DTM_RCPTN_ABLTY_NMPR_SMTOT: 12,
    }),
  );
  const multi = matchAcademyToNeis('미래탐구', branchRows, {
    admstZoneNm: '강남구',
    referenceDate: new Date('2026-12-24'),
  });
  assert.equal(multi.status, 'multi_branch');
  assert.equal(multi.branchCount, 5);
  assert.equal(multi.isNewUnder2yr, true);
  assert.equal(multi.scaleLabel, '소수정예');

  const otherDist = matchAcademyToNeis(
    '반포수학학원',
    [makeRow({ ACA_NM: '반포수학학원', ADMST_ZONE_NM: '서초구' })],
    { admstZoneNm: '강남구', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(otherDist.status, 'other_district');

  const paused = matchAcademyToNeis(
    '휴원영어학원',
    [makeRow({ ACA_NM: '휴원영어학원', REG_STTUS_NM: '휴원' })],
    { admstZoneNm: '강남구', referenceDate: new Date('2026-12-24') },
  );
  assert.equal(paused.status, 'closed_or_paused');

  const none = matchAcademyToNeis('존재하지않는학원', [], {
    admstZoneNm: '강남구',
    referenceDate: new Date('2026-12-24'),
  });
  assert.equal(none.status, 'unmatched');
  assert.equal(none.scaleLabel, '미기재');
});

test('splits slash-separated bold names, strips nested scripts, and rejects generic school-level nouns', () => {
  const dirty =
    `<scr<script>ipt>alert(1)</script>강남 수학학원 추천 리스트입니다. 노원수학학원, 초등수학학원, 입시미술학원, 동네수학학원 ` +
    `**더원학원 / 클라디학원 / 메이드학원 등**\n` +
    `1. **준토에듀수학학원 - 대치동**\n` +
    `2. **준토에듀수학학원**은 관리형입니다.\n` +
    `3. **잠룡승천수학학원**: 중등·고등\n` +
    '가'.repeat(7000);
  const extracted = extractAcademyNamesFromText(dirty);
  assert.ok(extracted.includes('더원학원'), `missing 더원학원 in ${extracted}`);
  assert.ok(extracted.includes('클라디학원'), `missing 클라디학원 in ${extracted}`);
  assert.ok(extracted.includes('메이드학원'), `missing 메이드학원 in ${extracted}`);
  assert.ok(!extracted.some((n) => n.includes('/')));
  assert.ok(extracted.filter((n) => n.includes('준토에듀')).length === 1);
  assert.ok(!extracted.some((n) => /script|alert/i.test(n)));
  assert.ok(!extracted.includes('노원수학학원'));
  assert.ok(!extracted.includes('초등수학학원'));
  assert.ok(!extracted.includes('입시미술학원'));
  assert.ok(!extracted.includes('동네수학학원'));
  assert.ok(extracted.length <= 12);
});
