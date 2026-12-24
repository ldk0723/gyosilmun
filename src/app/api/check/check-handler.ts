import { extractAcademyNamesFromText, extractCoreStem, matchAcademyToNeis } from '@/lib/neis-matcher';
import { queryNeisAcademies } from '@/lib/neis-client';
import { SIDO_OFFICES, getRegionMeta } from '@/lib/regions-map';
import { findGenRankMatchesInRegion } from '@/lib/snapshot-store';
import { estimateTravelMinutes, haversineKm } from '@/lib/accessibility';
import { geocodeKoreanAddress } from '@/lib/geocode-client';
import type { NeisAcademyRow, NeisMatchResult } from '@/lib/types';

export interface PasteCheckInput {
  officeCode: string;
  admstZoneNm?: string | null;
  regionSlug?: string | null;
  originLat?: number | null;
  originLng?: number | null;
  text: string;
}

export interface PasteCheckItem {
  extractedName: string;
  stem: string;
  neis: NeisMatchResult;
  distanceKm: number | null;
  walkMin: number | null;
  transitMin: number | null;
  genrankMatches: Array<{
    name: string;
    questionSlug: string;
    aiModelsThisWeek: number;
    inclusionRate4w: number;
    genrankEntityUrl: string;
  }>;
}

export interface PasteCheckOutput {
  officeCode: string;
  admstZoneNm: string | null;
  truncated: boolean;
  extractedCount: number;
  neisError: boolean;
  items: PasteCheckItem[];
  notice: string | null;
}

export async function runPasteCheck(
  input: PasteCheckInput,
  deps?: {
    neisQueryFn?: (opts: {
      officeCode: string;
      admstZoneNm?: string | null;
      acaNm?: string | null;
      timeoutMs?: number;
    }) => Promise<NeisAcademyRow[]>;
    geocodeFn?: (addr: string) => Promise<{ lat: number; lng: number; source: 'photon' | 'nominatim' } | null>;
  },
): Promise<PasteCheckOutput> {
  const safeOffice = SIDO_OFFICES[input.officeCode] ? input.officeCode : 'B10';
  const regionMeta = input.regionSlug ? getRegionMeta(input.regionSlug) : null;
  const admstZoneNm = input.admstZoneNm?.trim() || regionMeta?.admstZoneNm || null;
  const rawText = typeof input.text === 'string' ? input.text : '';
  const truncated = rawText.length > 6000;
  const names = extractAcademyNamesFromText(rawText);

  if (names.length === 0) {
    return {
      officeCode: safeOffice,
      admstZoneNm,
      truncated,
      extractedCount: 0,
      neisError: false,
      items: [],
      notice:
        '붙여 넣은 글에서 학원·교습소 이름을 찾지 못했습니다. "○○수학학원"처럼 상호가 포함된 AI 답변을 그대로 붙여 넣어 주세요.',
    };
  }

  const neisFn = deps?.neisQueryFn ?? queryNeisAcademies;
  const geoFn =
    deps?.geocodeFn ??
    ((addr: string) => geocodeKoreanAddress(addr, { timeoutMs: 3000, skipPhoton: true }));

  let neisError = false;
  const refDate = new Date();
  const hasOrigin =
    typeof input.originLat === 'number' &&
    typeof input.originLng === 'number' &&
    Number.isFinite(input.originLat) &&
    Number.isFinite(input.originLng);

  const items: PasteCheckItem[] = await Promise.all(
    names.map(async (extractedName) => {
      const stem = extractCoreStem(extractedName);
      let rows: NeisAcademyRow[] = [];
      try {
        rows = await neisFn({
          officeCode: safeOffice,
          admstZoneNm,
          acaNm: stem,
          timeoutMs: 4000,
        });
      } catch {
        neisError = true;
      }

      const neis = matchAcademyToNeis(extractedName, rows, {
        admstZoneNm,
        addressHint: regionMeta?.addressHint ?? null,
        referenceDate: refDate,
      });

      let distanceKm: number | null = null;
      let walkMin: number | null = null;
      let transitMin: number | null = null;
      if (hasOrigin && neis.roadAddress) {
        const geo = await geoFn(neis.roadAddress);
        if (geo) {
          neis.lat = geo.lat;
          neis.lng = geo.lng;
          neis.geocodeSource = geo.source;
          distanceKm = Number(
            haversineKm(input.originLat!, input.originLng!, geo.lat, geo.lng).toFixed(2),
          );
          const est = estimateTravelMinutes(distanceKm);
          walkMin = est.walkMin;
          transitMin = est.transitMin;
        }
      }

      const genrankMatches = findGenRankMatchesInRegion(regionMeta?.slug ?? null, stem);

      return {
        extractedName,
        stem,
        neis,
        distanceKm,
        walkMin,
        transitMin,
        genrankMatches,
      };
    }),
  );

  return {
    officeCode: safeOffice,
    admstZoneNm,
    truncated,
    extractedCount: names.length,
    neisError,
    items,
    notice: neisError
      ? '일부 교육청 나이스(NEIS) 조회가 지연되거나 실패했습니다. GenRank 측정 기록과 성공한 항목은 먼저 표시합니다.'
      : null,
  };
}
