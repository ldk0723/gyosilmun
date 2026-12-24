import { NextRequest, NextResponse } from 'next/server';
import { geocodeKoreanAddress, type GeocodeResult } from '@/lib/geocode-client';

export const dynamic = 'force-dynamic';

const MAX_CACHE = 500;
const HIT_TTL_MS = 60 * 60 * 1000;
const MISS_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { value: GeocodeResult | null; expiresAt: number }>();

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (q.length < 2 || q.length > 100) {
    return NextResponse.json(
      { ok: false, error: '검색어를 2~100자 이내로 입력해 주세요.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const key = q.toLowerCase();
  const now = Date.now();
  const cached = cache.get(key);
  let result: GeocodeResult | null;
  if (cached && cached.expiresAt > now) {
    result = cached.value;
  } else {
    result = await geocodeKoreanAddress(q, { timeoutMs: 4000 });
    if (cache.size >= MAX_CACHE) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey) cache.delete(oldestKey);
    }
    cache.set(key, { value: result, expiresAt: now + (result ? HIT_TTL_MS : MISS_TTL_MS) });
  }

  if (!result) {
    return NextResponse.json(
      { ok: false, result: null, error: '해당 위치의 좌표를 찾지 못했습니다. 역명이나 도로명으로 다시 검색해 주세요.' },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  return NextResponse.json(
    { ok: true, result },
    { headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
