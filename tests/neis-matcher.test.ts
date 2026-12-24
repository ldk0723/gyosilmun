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

test('extracts academy names from pasted AI answers safely and filters generic words', () => {
  const dirty =
    `<script>alert(1)</script>강남 수학학원 추천 리스트입니다. 유명 학원보다 ` +
    `1. **준토에듀수학학원** — 대치동 위치\n` +
    `2. **잠룡승천수학학원**: 중등·고등\n` +
    `3. **클라디학원 대치본관**은 관리형입니다.\n` +
    `영어학원이나 보습학원, 학원 비교가 필요합니다. ` +
    '가'.repeat(7000);
  const extracted = extractAcademyNamesFromText(dirty);
  assert.ok(extracted.includes('준토에듀수학학원'), `missing 준토에듀수학학원 in ${extracted}`);
  assert.ok(extracted.includes('잠룡승천수학학원'), `missing 잠룡승천수학학원 in ${extracted}`);
  assert.ok(!extracted.some((n) => n.includes('script')));
  assert.ok(!extracted.includes('수학학원'));
  assert.ok(!extracted.includes('강남 수학학원'));
  assert.ok(extracted.length <= 12);
});
