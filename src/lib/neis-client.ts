import type { NeisAcademyRow } from './types.ts';

export interface NeisQueryOptions {
  officeCode: string;
  admstZoneNm?: string | null;
  acaNm?: string | null;
  pageSize?: number;
  pageIndex?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const NEIS_BASE_URL = 'https://open.neis.go.kr/hub/acaInsTiInfo';

export async function queryNeisAcademies(opts: NeisQueryOptions): Promise<NeisAcademyRow[]> {
  const fetchFn = opts.fetchImpl ?? fetch;
  const apiKey = process.env.NEIS_API_KEY?.trim();
  const maxPageSize = apiKey ? 100 : 5;
  const pSize = Math.min(opts.pageSize ?? maxPageSize, maxPageSize);

  const params = new URLSearchParams({
    Type: 'json',
    pIndex: String(opts.pageIndex ?? 1),
    pSize: String(pSize),
    ATPT_OFCDC_SC_CODE: opts.officeCode,
  });
  if (apiKey) params.set('KEY', apiKey);
  if (opts.admstZoneNm) params.set('ADMST_ZONE_NM', opts.admstZoneNm);
  if (opts.acaNm) params.set('ACA_NM', opts.acaNm);

  const url = `${NEIS_BASE_URL}?${params.toString()}`;
  const timeoutMs = opts.timeoutMs ?? 4500;

  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetchFn(url, {
        signal: AbortSignal.timeout(timeoutMs),
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`NEIS HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        RESULT?: { CODE?: string; MESSAGE?: string };
        acaInsTiInfo?: Array<{
          head?: Array<{ list_total_count?: number; RESULT?: { CODE?: string } }>;
          row?: NeisAcademyRow[];
        }>;
      };
      if (data.RESULT?.CODE === 'INFO-200') return [];
      if (data.RESULT?.CODE && data.RESULT.CODE !== 'INFO-000') {
        throw new Error(`NEIS API ${data.RESULT.CODE}`);
      }
      const rows = data.acaInsTiInfo?.[1]?.row;
      return Array.isArray(rows) ? rows : [];
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('NEIS request failed');
}
