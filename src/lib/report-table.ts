import type { RegionSummary } from './types';

export type ReportSortKey =
  | 'default'
  | 'matchRate'
  | 'medianTuition'
  | 'priceMentionRate'
  | 'academyCount';

function safeRate(part: number, whole: number): number {
  return whole > 0 ? part / whole : -1;
}

export function filterAndSortRegions(
  regions: RegionSummary[],
  query: string,
  sortKey: ReportSortKey,
): RegionSummary[] {
  const normalized = query.trim().toLowerCase();
  const filtered = normalized
    ? regions.filter(
        (r) =>
          r.nameKo.toLowerCase().includes(normalized) ||
          r.shortName.toLowerCase().includes(normalized) ||
          r.officeName.toLowerCase().includes(normalized),
      )
    : regions.slice();

  if (sortKey === 'default') return filtered;

  return filtered.sort((a, b) => {
    switch (sortKey) {
      case 'matchRate': {
        const diff =
          safeRate(b.neisMatchedCount, b.academyCount) -
          safeRate(a.neisMatchedCount, a.academyCount);
        return diff !== 0 ? diff : a.nameKo.localeCompare(b.nameKo, 'ko');
      }
      case 'medianTuition': {
        if (a.medianTuitionKrw === null && b.medianTuitionKrw === null) {
          return a.nameKo.localeCompare(b.nameKo, 'ko');
        }
        if (a.medianTuitionKrw === null) return 1;
        if (b.medianTuitionKrw === null) return -1;
        const diff = b.medianTuitionKrw - a.medianTuitionKrw;
        return diff !== 0 ? diff : a.nameKo.localeCompare(b.nameKo, 'ko');
      }
      case 'priceMentionRate': {
        const diff =
          safeRate(b.priceMentionCount, b.validResponseCount) -
          safeRate(a.priceMentionCount, a.validResponseCount);
        return diff !== 0 ? diff : a.nameKo.localeCompare(b.nameKo, 'ko');
      }
      case 'academyCount': {
        const diff = b.academyCount - a.academyCount;
        return diff !== 0 ? diff : a.nameKo.localeCompare(b.nameKo, 'ko');
      }
      default:
        return 0;
    }
  });
}
