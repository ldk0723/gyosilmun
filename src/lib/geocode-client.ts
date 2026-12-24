export interface GeocodeResult {
  lat: number;
  lng: number;
  label: string;
  source: 'photon' | 'nominatim';
}

function isInKorea(lat: number, lng: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lng) && lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132;
}

export function cleanKoreanRoadAddress(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/,.*$/, ' ')
    .replace(/\s+\d+층.*$/, ' ')
    .replace(/\s+지하\d+.*$/, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractRoadStreetPrefix(raw: string): string {
  const cleaned = cleanKoreanRoadAddress(raw);
  return cleaned.replace(/\s+\d+(?:-\d+)?\s*$/, '').trim() || cleaned;
}

export async function geocodeKoreanAddress(
  rawQuery: string,
  opts?: { timeoutMs?: number; skipPhoton?: boolean; fetchImpl?: typeof fetch },
): Promise<GeocodeResult | null> {
  const query = cleanKoreanRoadAddress(rawQuery);
  if (!query || query.length < 2) return null;

  const fetchFn = opts?.fetchImpl ?? fetch;
  const timeoutMs = opts?.timeoutMs ?? 4500;

  // 1st: Nominatim (reliable in Korea & remote environments; respects countrycodes=kr)
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=kr&limit=1&q=${encodeURIComponent(query)}`;
    const res = await fetchFn(nomUrl, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'GyosilmunContestApp/1.0 (https://github.com/ldk0723/gyosilmun)',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) {
      const list = (await res.json()) as Array<{ lat?: string; lon?: string; display_name?: string }>;
      const first = list?.[0];
      if (first?.lat && first?.lon) {
        const lat = Number.parseFloat(first.lat);
        const lng = Number.parseFloat(first.lon);
        if (isInKorea(lat, lng)) {
          return {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            label: (first.display_name ?? query).split(',').slice(0, 3).join(' ').trim(),
            source: 'nominatim',
          };
        }
      }
    }
  } catch {
    // Fall through to Photon
  }

  if (opts?.skipPhoton) return null;

  // 2nd: Photon fallback
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetchFn(photonUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(Math.min(timeoutMs, 2500)),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: { name?: string; city?: string; district?: string };
        }>;
      };
      const feat = data.features?.[0];
      const coords = feat?.geometry?.coordinates;
      if (feat && coords && coords.length === 2) {
        const [lng, lat] = coords;
        if (isInKorea(lat, lng)) {
          const p = feat.properties ?? {};
          const label = [p.city, p.district, p.name].filter(Boolean).join(' ') || query;
          return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)), label, source: 'photon' };
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}
