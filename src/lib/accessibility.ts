import { detectTextClaimsAgainstNeis } from './contradiction-analyzer.ts';
import { getSubjectMeta } from './regions-map.ts';
import type {
  AcademyEntry,
  AcademyFitVerdict,
  ConsultationChecklist,
  ConsultationChecklistItem,
  FilterCriteria,
  RegionBenchmark,
  SubjectLeafKey,
} from './types.ts';

const EARTH_RADIUS_KM = 6371;

export function formatKrwMan(amountKrw: number | null): string {
  if (amountKrw === null || !Number.isFinite(amountKrw)) return '공시 미기재';
  const man = amountKrw / 10000;
  if (Number.isInteger(man)) return `${man}만원`;
  return `${Math.round(amountKrw).toLocaleString('ko-KR')}원`;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function estimateTravelMinutes(km: number): { walkMin: number; transitMin: number } {
  const walkMin = Math.max(1, Math.round(km * 15));
  const transitMin = Math.max(3, Math.round(km * 4 + 8));
  return { walkMin, transitMin };
}

export function evaluateAcademyFit(
  academy: AcademyEntry,
  criteria: FilterCriteria,
): AcademyFitVerdict {
  const reasons: string[] = [];
  let distanceKm: number | null = null;
  let walkMin: number | null = null;
  let transitMin: number | null = null;

  if (criteria.origin && academy.neis.lat !== null && academy.neis.lng !== null) {
    distanceKm = Number(
      haversineKm(criteria.origin.lat, criteria.origin.lng, academy.neis.lat, academy.neis.lng).toFixed(2),
    );
    const est = estimateTravelMinutes(distanceKm);
    walkMin = est.walkMin;
    transitMin = est.transitMin;
  }

  if (academy.neis.status === 'closed_or_paused') {
    return {
      status: 'closed_or_unmatched',
      distanceKm,
      walkMin,
      transitMin,
      reasons: [`교육청 등록 상태: ${academy.neis.regStatus ?? '휴·폐원 확인 필요'}`],
    };
  }

  if (academy.neis.status === 'unmatched') {
    return {
      status: 'closed_or_unmatched',
      distanceKm,
      walkMin,
      transitMin,
      reasons: ['교육청 등록명 미일치 (상호 상이·본사명·폐원 가능성)'],
    };
  }

  if (criteria.scale !== 'all' && academy.neis.scaleLabel !== criteria.scale) {
    return {
      status: 'filtered_out',
      distanceKm,
      walkMin,
      transitMin,
      reasons: [`수용 규모 불일치 (현재: ${academy.neis.scaleLabel})`],
    };
  }

  if (criteria.minYearsOpen > 0) {
    if (academy.neis.yearsOpen === null || academy.neis.yearsOpen < criteria.minYearsOpen) {
      return {
        status: 'filtered_out',
        distanceKm,
        walkMin,
        transitMin,
        reasons: [
          academy.neis.yearsOpen === null
            ? '설립일 미기재'
            : `설립 ${academy.neis.yearsOpen}년차 (${criteria.minYearsOpen}년 미만)`,
        ],
      };
    }
  }

  if (criteria.maxKm !== null && distanceKm !== null && distanceKm > criteria.maxKm) {
    return {
      status: 'over_distance',
      distanceKm,
      walkMin,
      transitMin,
      reasons: [`출발지 기준 ${distanceKm}km (허용 ${criteria.maxKm}km 초과)`],
    };
  }

  const hasTuition = academy.neis.tuition.disclosed && academy.neis.tuition.minKrw !== null;
  if (!hasTuition && criteria.excludeUndisclosed) {
    return {
      status: 'filtered_out',
      distanceKm,
      walkMin,
      transitMin,
      reasons: ['교육청 공시 교습비 미기재 제외됨'],
    };
  }

  if (hasTuition && criteria.budgetKrw !== null && academy.neis.tuition.minKrw! > criteria.budgetKrw) {
    return {
      status: 'over_budget',
      distanceKm,
      walkMin,
      transitMin,
      reasons: [
        `공시 최저 ${formatKrwMan(academy.neis.tuition.minKrw)} (예산 ${formatKrwMan(criteria.budgetKrw)} 초과)`,
      ],
    };
  }

  if (!hasTuition) {
    reasons.push('공시 교습비 미기재 — 상담 시 월 수강료 확인 필요');
  } else if (
    criteria.budgetKrw !== null &&
    academy.neis.tuition.maxKrw !== null &&
    academy.neis.tuition.minKrw! <= criteria.budgetKrw &&
    academy.neis.tuition.maxKrw > criteria.budgetKrw
  ) {
    reasons.push(
      `일부 상위 과정(${formatKrwMan(academy.neis.tuition.maxKrw)})은 예산 초과 — 수강 학년 과정명 확인 필요`,
    );
  }
  if (academy.neis.status === 'multi_branch') {
    reasons.push(`동일 브랜드 분관 ${academy.neis.branchCount}곳${academy.neis.branchCountTruncated ? ' 이상' : ''} — 실제 등원 지점 확인 필요`);
  }
  if (academy.neis.status === 'other_district') {
    reasons.push(`타 행정구역(${academy.neis.admstZoneNm ?? '인근'}) 등록 확인됨`);
  }
  if (criteria.origin && distanceKm === null) {
    reasons.push('도로명 좌표 미확인 — 지도 앱으로 거리 확인 필요');
  }

  if (reasons.length > 0) {
    return { status: 'needs_check', distanceKm, walkMin, transitMin, reasons };
  }

  return {
    status: 'pass',
    distanceKm,
    walkMin,
    transitMin,
    reasons: ['설정한 거리·예산·규모 조건 통과'],
  };
}

export const STATUTORY_REFUND_RULES = [
  { period: '교습 시작 전', refund: '이미 납부한 교습비등 전액' },
  { period: '총 교습시간의 1/3 경과 전', refund: '이미 납부한 교습비등의 2/3 해당액' },
  { period: '총 교습시간의 1/2 경과 전 (1/2 이후 미반환)', refund: '이미 납부한 교습비등의 1/2 해당액' },
];

export function buildConsultationChecklist(
  academies: AcademyEntry[],
  leafKey: SubjectLeafKey,
  benchmark: RegionBenchmark | null,
): ConsultationChecklist {
  const subjectMeta = getSubjectMeta(leafKey);
  const perAcademy = academies.map((a) => {
    const items: ConsultationChecklistItem[] = [];

    if (!a.neis.tuition.disclosed) {
      const benchNote =
        benchmark && benchmark.medianKrw !== null
          ? ` (이 지역 공시 중앙값은 약 ${formatKrwMan(benchmark.medianKrw)}입니다.)`
          : '';
      items.push({
        tag: '비용',
        question: `교육청 공시 교습비가 비어 있습니다. 해당 학년 정규 월 수강료와 모의고사·교재·특강 별도 비용을 항목별로 알려주세요.${benchNote}`,
      });
    } else {
      items.push({
        tag: '비용',
        question: `공시 교습비(${formatKrwMan(a.neis.tuition.minKrw)}~${formatKrwMan(a.neis.tuition.maxKrw)}) 외에 교재비·관리비·모의고사비가 별도로 추가되나요?`,
      });
    }

    if (a.neis.status === 'multi_branch') {
      items.push({
        tag: '등록',
        question: `동일 브랜드 분관이 ${a.neis.branchCount}곳 검색됩니다. 자녀가 실제 등원할 관(건물 주소)과 셔틀 탑승 위치를 확인해 주세요.`,
      });
    } else if (a.neis.status === 'unmatched') {
      items.push({
        tag: '등록',
        question: '교육청 등록 상호가 추천명과 일치하지 않습니다. 정식 학원·교습소 등록 명칭과 등록번호, 교습비 게시표를 확인할 수 있나요?',
      });
    } else if (a.neis.status === 'closed_or_paused') {
      items.push({
        tag: '등록',
        question: `교육청 자료상 상태가 '${a.neis.regStatus ?? '확인 필요'}'입니다. 현재 정상 운영 여부와 사업자 변경 이력을 확인해 주세요.`,
      });
    }

    if (a.neis.isNewUnder2yr) {
      items.push({
        tag: '업력',
        question: `개원 ${a.neis.yearsOpen ?? 0}년차 신설 학원입니다. 담당 강사진의 평균 재직 기간과 커리큘럼 변경 계획이 있는지 물어봐 주세요.`,
      });
    }

    if (a.neis.scaleLabel === '대형') {
      items.push({
        tag: '규모',
        question: `일시수용정원 ${a.neis.dailyCapacity}명 규모의 대형 학원입니다. 실제 한 반 평균 정원과 담당 강사의 개별 피드백 시간을 알려주세요.`,
      });
    }

    if (subjectMeta) {
      for (const q of subjectMeta.checklistQuestions) {
        items.push({ tag: '과목', question: q });
      }
    }

    const claimGaps = detectTextClaimsAgainstNeis(
      a.responseExcerpts.map((e) => e.excerpt).join('\n'),
      a.name,
      a.neis,
    );
    for (const gap of [...claimGaps].reverse()) {
      items.unshift({
        tag: '출처',
        question: `AI 설명에는 '${gap.claimKeyword}' 표현이 있으나 ${gap.neisFactLabel}입니다. ${gap.advice}`,
      });
    }

    return {
      name: a.name,
      slug: a.slug,
      genrankEntityUrl: a.genrankEntityUrl,
      items,
    };
  });

  const lines: string[] = [
    `[교실문 앞] 상담 전 확인 질문지 (${subjectMeta?.label ?? '학원'})`,
    '',
  ];
  for (const entry of perAcademy) {
    lines.push(`■ ${entry.name}`);
    entry.items.forEach((item, idx) => {
      lines.push(`  ${idx + 1}. [${item.tag}] ${item.question}`);
    });
    lines.push(`  - GenRank 기록: ${entry.genrankEntityUrl}`);
    lines.push('');
  }
  lines.push('■ 학원법 시행령 기준 교습비 반환 안내 (1개월 이내 교습 기준)');
  for (const r of STATUTORY_REFUND_RULES) {
    lines.push(`  - ${r.period}: ${r.refund}`);
  }
  lines.push('');
  lines.push('출처: GenRank.com · 교육부 나이스(NEIS) 학원교습소정보');

  return {
    perAcademy,
    refundRules: STATUTORY_REFUND_RULES,
    plainText: lines.join('\n'),
  };
}
