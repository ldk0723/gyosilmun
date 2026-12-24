import { formatKrwMan } from './accessibility';
import type { AcademyFitVerdict, FilterCriteria } from './types';

export type ActiveFilterKey =
  | 'maxKm'
  | 'budgetKrw'
  | 'scale'
  | 'minYearsOpen'
  | 'excludeUndisclosed';

export interface ActiveFilterChip {
  key: ActiveFilterKey;
  label: string;
}

export interface EvaluationSummary {
  total: number;
  visible: number;
  pass: number;
  needsCheck: number;
  overBudget: number;
  overDistance: number;
  closedOrUnmatched: number;
  filteredOut: number;
  activeFilters: ActiveFilterChip[];
}

export function summarizeEvaluation(
  evaluated: Array<{ verdict: AcademyFitVerdict }>,
  criteria: FilterCriteria,
): EvaluationSummary {
  let pass = 0;
  let needsCheck = 0;
  let overBudget = 0;
  let overDistance = 0;
  let closedOrUnmatched = 0;
  let filteredOut = 0;

  for (const item of evaluated) {
    switch (item.verdict.status) {
      case 'pass':
        pass += 1;
        break;
      case 'needs_check':
        needsCheck += 1;
        break;
      case 'over_budget':
        overBudget += 1;
        break;
      case 'over_distance':
        overDistance += 1;
        break;
      case 'closed_or_unmatched':
        closedOrUnmatched += 1;
        break;
      case 'filtered_out':
        filteredOut += 1;
        break;
    }
  }

  const activeFilters: ActiveFilterChip[] = [];
  if (criteria.maxKm !== null) {
    activeFilters.push({ key: 'maxKm', label: `${criteria.maxKm}km 이내` });
  }
  if (criteria.budgetKrw !== null) {
    activeFilters.push({ key: 'budgetKrw', label: `예산 ${formatKrwMan(criteria.budgetKrw)} 이하` });
  }
  if (criteria.scale !== 'all') {
    activeFilters.push({ key: 'scale', label: `규모 ${criteria.scale}` });
  }
  if (criteria.minYearsOpen > 0) {
    activeFilters.push({ key: 'minYearsOpen', label: `업력 ${criteria.minYearsOpen}년 이상` });
  }
  if (criteria.excludeUndisclosed) {
    activeFilters.push({ key: 'excludeUndisclosed', label: '공시 미기재 제외' });
  }

  return {
    total: evaluated.length,
    visible: evaluated.length - filteredOut,
    pass,
    needsCheck,
    overBudget,
    overDistance,
    closedOrUnmatched,
    filteredOut,
    activeFilters,
  };
}
