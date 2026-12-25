import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStatutoryRefund,
  evaluateConsultationQuote,
} from '../src/lib/quote-receipt.ts';

test('calculateStatutoryRefund handles exact 1/3 and 1/2 statutory cutoffs without float drift', () => {
  const before = calculateStatutoryRefund(450000, 12, 0);
  assert.equal(before.tier, 'before_start');
  assert.equal(before.statutoryRefundKrw, 450000);

  const underThird = calculateStatutoryRefund(450000, 12, 3);
  assert.equal(underThird.tier, 'under_one_third');
  assert.equal(underThird.statutoryRefundKrw, 300000);
  assert.equal(underThird.oneThirdCutoffSession, 3);

  const exactThird = calculateStatutoryRefund(450000, 12, 4);
  assert.equal(exactThird.tier, 'under_one_half');
  assert.equal(exactThird.statutoryRefundKrw, 225000);

  const underHalf = calculateStatutoryRefund(450000, 12, 5);
  assert.equal(underHalf.tier, 'under_one_half');
  assert.equal(underHalf.statutoryRefundKrw, 225000);
  assert.equal(underHalf.oneHalfCutoffSession, 5);

  const exactHalf = calculateStatutoryRefund(450000, 12, 6);
  assert.equal(exactHalf.tier, 'over_one_half');
  assert.equal(exactHalf.statutoryRefundKrw, 0);
});

test('calculateStatutoryRefund clamps invalid negative and zero inputs safely', () => {
  const r = calculateStatutoryRefund(-10000, 0, 5);
  assert.equal(r.baseTuitionKrw, 0);
  assert.equal(r.totalSessions, 1);
  assert.equal(r.attendedSessions, 1);
  assert.equal(r.statutoryRefundKrw, 0);
});

test('evaluateConsultationQuote computes benchmark delta, annual cost, hidden fee share, and copyable receipt', () => {
  const res = evaluateConsultationQuote({
    academyOrDistrictLabel: '서울 강남구 수학학원',
    monthlyTuitionKrw: 500000,
    extraMonthlyKrw: 100000,
    totalSessions: 12,
    attendedSessions: 3,
    benchmarkMedianKrw: 430000,
    benchmarkMinKrw: 180000,
    benchmarkMaxKrw: 900000,
  });
  assert.equal(res.totalMonthlyKrw, 600000);
  assert.equal(res.annualTotalKrw, 7200000);
  assert.equal(res.extraSharePct, 17);
  assert.equal(res.diffFromMedianKrw, 170000);
  assert.equal(res.verdict, 'above_median');
  assert.ok(res.hiddenFeeWarning !== null);
  assert.equal(res.refund.statutoryRefundKrw, 333333);
  assert.match(res.receiptPlainText, /서울 강남구 수학학원/);
  assert.match(res.receiptPlainText, /학원법 시행령/);
});

test('evaluateConsultationQuote handles missing regional benchmark honestly', () => {
  const res = evaluateConsultationQuote({
    academyOrDistrictLabel: '강원 강릉시 수학학원',
    monthlyTuitionKrw: 250000,
    extraMonthlyKrw: 0,
    totalSessions: 8,
    attendedSessions: 0,
    benchmarkMedianKrw: null,
    benchmarkMinKrw: null,
    benchmarkMaxKrw: null,
  });
  assert.equal(res.verdict, 'no_benchmark');
  assert.equal(res.diffFromMedianKrw, null);
  assert.equal(res.hiddenFeeWarning, null);
});
