import { formatKrwMan } from './accessibility.ts';

export type RefundTier =
  | 'before_start'
  | 'under_one_third'
  | 'under_one_half'
  | 'over_one_half';

export interface RefundBreakdown {
  totalSessions: number;
  attendedSessions: number;
  baseTuitionKrw: number;
  tier: RefundTier;
  statutoryRatio: number;
  statutoryRefundKrw: number;
  oneThirdCutoffSession: number;
  oneHalfCutoffSession: number;
  nextDropWarning: string;
}

export interface QuoteInput {
  academyOrDistrictLabel: string;
  monthlyTuitionKrw: number;
  extraMonthlyKrw: number;
  totalSessions: number;
  attendedSessions: number;
  benchmarkMedianKrw: number | null;
  benchmarkMinKrw: number | null;
  benchmarkMaxKrw: number | null;
  disclosedMinKrw?: number | null;
  disclosedMaxKrw?: number | null;
}

export type QuoteVerdict =
  | 'below_median'
  | 'near_median'
  | 'above_median'
  | 'no_benchmark';

export interface QuoteReceiptResult {
  totalMonthlyKrw: number;
  annualTotalKrw: number;
  extraSharePct: number;
  diffFromMedianKrw: number | null;
  diffFromMedianPct: number | null;
  verdict: QuoteVerdict;
  verdictLabel: string;
  hiddenFeeWarning: string | null;
  refund: RefundBreakdown;
  receiptPlainText: string;
}

function clampNonNegativeInt(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.round(value));
}

function normalizePositiveKrw(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value);
}

function formatWon(amountKrw: number): string {
  const rounded = Math.round(amountKrw);
  return rounded === 0 ? '0원' : formatKrwMan(rounded);
}

function formatSignedKrw(amountKrw: number): string {
  const rounded = Math.round(amountKrw);
  const abs = Math.abs(rounded);
  const formatted = formatWon(abs);
  if (rounded > 0) return `+${formatted}`;
  if (rounded < 0) return `-${formatted}`;
  return '0원';
}

function formatRefundTierLabel(tier: RefundTier): string {
  switch (tier) {
    case 'before_start':
      return '교습 시작 전 (전액)';
    case 'under_one_third':
      return '총 교습 1/3 경과 전 (2/3)';
    case 'under_one_half':
      return '총 교습 1/2 경과 전 (1/2)';
    case 'over_one_half':
      return '총 교습 1/2 이상 경과 (미반환)';
  }
}

export function calculateStatutoryRefund(
  baseTuitionKrw: number,
  totalSessions: number,
  attendedSessions: number,
): RefundBreakdown {
  const safeBaseTuition = clampNonNegativeInt(baseTuitionKrw);
  const safeTotal = Number.isFinite(totalSessions)
    ? Math.max(1, Math.round(totalSessions))
    : 1;
  const safeAttended = Number.isFinite(attendedSessions)
    ? Math.min(safeTotal, Math.max(0, Math.round(attendedSessions)))
    : 0;

  const oneThirdCutoffSession = Math.max(0, Math.ceil(safeTotal / 3) - 1);
  const oneHalfCutoffSession = Math.max(0, Math.ceil(safeTotal / 2) - 1);

  const twoThirdsRefundKrw = Math.round((safeBaseTuition * 2) / 3);
  const halfRefundKrw = Math.round(safeBaseTuition / 2);

  let tier: RefundTier;
  let statutoryRatio: number;
  let statutoryRefundKrw: number;
  let nextDropWarning: string;

  if (safeAttended === 0) {
    tier = 'before_start';
    statutoryRatio = 1;
    statutoryRefundKrw = safeBaseTuition;
    if (oneThirdCutoffSession >= 1) {
      nextDropWarning = `1회차 수강 시 환불액이 2/3(${formatWon(twoThirdsRefundKrw)})으로 줄어듭니다.`;
    } else if (oneHalfCutoffSession >= 1) {
      nextDropWarning = `1회차 수강 시 환불액이 1/2(${formatWon(halfRefundKrw)})으로 줄어듭니다.`;
    } else {
      nextDropWarning = '1회차 수강 시 총 교습 1/2 이상 경과로 법정 반환액이 0원이 됩니다.';
    }
  } else if (safeAttended * 3 < safeTotal) {
    tier = 'under_one_third';
    statutoryRatio = 2 / 3;
    statutoryRefundKrw = twoThirdsRefundKrw;
    const nextDropSession = oneThirdCutoffSession + 1;
    nextDropWarning =
      nextDropSession * 2 < safeTotal
        ? `${nextDropSession}회차부터는 총 교습 1/3 경과로 환불액이 1/2(${formatWon(halfRefundKrw)})으로 줄어듭니다.`
        : `${nextDropSession}회차부터는 총 교습 1/2 이상 경과로 법정 반환액이 0원이 됩니다.`;
  } else if (safeAttended * 2 < safeTotal) {
    tier = 'under_one_half';
    statutoryRatio = 0.5;
    statutoryRefundKrw = halfRefundKrw;
    const nextDropSession = oneHalfCutoffSession + 1;
    nextDropWarning = `${nextDropSession}회차부터는 총 교습 1/2 이상 경과로 법정 반환액이 0원이 됩니다.`;
  } else {
    tier = 'over_one_half';
    statutoryRatio = 0;
    statutoryRefundKrw = 0;
    nextDropWarning = '총 교습의 1/2 이상 경과해 학원법 시행령상 교습비 반환 대상이 아닙니다.';
  }

  return {
    totalSessions: safeTotal,
    attendedSessions: safeAttended,
    baseTuitionKrw: safeBaseTuition,
    tier,
    statutoryRatio,
    statutoryRefundKrw,
    oneThirdCutoffSession,
    oneHalfCutoffSession,
    nextDropWarning,
  };
}

export function evaluateConsultationQuote(input: QuoteInput): QuoteReceiptResult {
  const monthlyTuitionKrw = clampNonNegativeInt(input.monthlyTuitionKrw);
  const extraMonthlyKrw = clampNonNegativeInt(input.extraMonthlyKrw);
  const totalMonthlyKrw = monthlyTuitionKrw + extraMonthlyKrw;
  const annualTotalKrw = totalMonthlyKrw * 12;
  const extraSharePct =
    totalMonthlyKrw > 0 ? Math.round((extraMonthlyKrw / totalMonthlyKrw) * 100) : 0;

  const medianKrw = normalizePositiveKrw(input.benchmarkMedianKrw);
  const minKrw = normalizePositiveKrw(input.benchmarkMinKrw);
  const maxKrw = normalizePositiveKrw(input.benchmarkMaxKrw);
  const disclosedMinKrw = normalizePositiveKrw(input.disclosedMinKrw);
  const disclosedMaxKrw = normalizePositiveKrw(input.disclosedMaxKrw);

  const diffFromMedianKrw = medianKrw !== null ? totalMonthlyKrw - medianKrw : null;
  const diffFromMedianPct =
    medianKrw !== null
      ? Math.round(((totalMonthlyKrw - medianKrw) / medianKrw) * 100)
      : null;

  let verdict: QuoteVerdict;
  let verdictLabel: string;
  if (diffFromMedianPct === null) {
    verdict = 'no_benchmark';
    verdictLabel = '지역 공시 기준선 없음';
  } else if (diffFromMedianPct > 10) {
    verdict = 'above_median';
    verdictLabel = `지역 중앙값보다 ${diffFromMedianPct}% 높음`;
  } else if (diffFromMedianPct < -10) {
    verdict = 'below_median';
    verdictLabel = `지역 중앙값보다 ${Math.abs(diffFromMedianPct)}% 낮음`;
  } else {
    verdict = 'near_median';
    verdictLabel = '지역 중앙값과 유사 (±10% 이내)';
  }

  const hiddenFeeWarning =
    extraMonthlyKrw > 0
      ? `월 기타경비 ${formatWon(extraMonthlyKrw)}(전체 ${extraSharePct}%)가 포함되어 있습니다. 교재·특강·모의고사비 등 공시 외 비용은 영수증과 반환 기준을 별도로 확인하세요.`
      : null;

  // 학원법 시행령 제18조 별표 4 반환 기준은 정규 교습비(monthlyTuitionKrw)에만 적용
  const refund = calculateStatutoryRefund(
    monthlyTuitionKrw,
    input.totalSessions,
    input.attendedSessions,
  );

  const dateLabel = new Date().toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
  const label = input.academyOrDistrictLabel.trim() || '상담 견적';

  const lines: string[] = [
    `[교실문 앞] 상담실 견적 영수증 — ${label}`,
    `작성일: ${dateLabel}`,
    `월 수강료: ${formatWon(monthlyTuitionKrw)}`,
    `월 기타경비: ${formatWon(extraMonthlyKrw)}${extraMonthlyKrw > 0 ? ` (비중 ${extraSharePct}%)` : ''}`,
    `월 실부담 합계: ${formatWon(totalMonthlyKrw)} (연 환산 ${formatWon(annualTotalKrw)})`,
  ];

  if (disclosedMinKrw !== null || disclosedMaxKrw !== null) {
    const disclosedText =
      disclosedMinKrw !== null && disclosedMaxKrw !== null && disclosedMinKrw !== disclosedMaxKrw
        ? `${formatWon(disclosedMinKrw)}~${formatWon(disclosedMaxKrw)}`
        : formatWon(disclosedMinKrw ?? disclosedMaxKrw ?? 0);
    lines.push(`해당 학원 공시 교습비: ${disclosedText}`);
  }

  if (medianKrw !== null && diffFromMedianKrw !== null && diffFromMedianPct !== null) {
    const rangeSuffix =
      minKrw !== null && maxKrw !== null
        ? ` (범위 ${formatWon(minKrw)}~${formatWon(maxKrw)})`
        : '';
    lines.push(
      `지역 공시 중앙값: ${formatWon(medianKrw)}${rangeSuffix}`,
    );
    lines.push(
      `기준선 대비: ${formatSignedKrw(diffFromMedianKrw)} (${diffFromMedianPct > 0 ? `+${diffFromMedianPct}` : diffFromMedianPct}%) · ${verdictLabel}`,
    );
  } else {
    lines.push('지역 공시 중앙값: 자료 없음 (비교 생략)');
  }

  if (hiddenFeeWarning) {
    lines.push(`주의: ${hiddenFeeWarning}`);
  }

  lines.push(
    `학원법 시행령 제18조 반환 예상(정규 교습비 기준, ${refund.attendedSessions}/${refund.totalSessions}회차): ${formatWon(refund.statutoryRefundKrw)} — ${formatRefundTierLabel(refund.tier)}`,
  );
  lines.push(`환불 구간 안내: ${refund.nextDropWarning}`);
  lines.push('출처: GenRank.com · 교육부 나이스(NEIS)');

  return {
    totalMonthlyKrw,
    annualTotalKrw,
    extraSharePct,
    diffFromMedianKrw,
    diffFromMedianPct,
    verdict,
    verdictLabel,
    hiddenFeeWarning,
    refund,
    receiptPlainText: lines.join('\n'),
  };
}
