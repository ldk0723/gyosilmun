import { NextRequest, NextResponse } from 'next/server';
import { runPasteCheck } from './check-handler';

export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 50 * 1024;

export async function POST(req: NextRequest) {
  try {
    const contentLengthHeader = req.headers.get('content-length');
    if (contentLengthHeader) {
      const contentLength = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
        return NextResponse.json(
          { error: '요청 크기가 허용 한도(50KB)를 초과했습니다.' },
          { status: 413, headers: { 'Cache-Control': 'no-store' } },
        );
      }
    }

    const rawBody = await req.text();
    if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: '요청 크기가 허용 한도(50KB)를 초과했습니다.' },
        { status: 413, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    const body = JSON.parse(rawBody) as {
      officeCode?: string;
      admstZoneNm?: string | null;
      regionSlug?: string | null;
      originLat?: number | null;
      originLng?: number | null;
      text?: string;
    };

    const result = await runPasteCheck({
      officeCode: typeof body.officeCode === 'string' ? body.officeCode : 'B10',
      admstZoneNm: typeof body.admstZoneNm === 'string' ? body.admstZoneNm : null,
      regionSlug: typeof body.regionSlug === 'string' ? body.regionSlug : null,
      originLat: typeof body.originLat === 'number' ? body.originLat : null,
      originLng: typeof body.originLng === 'number' ? body.originLng : null,
      text: typeof body.text === 'string' ? body.text : '',
    });

    // Never cache or store user-pasted text responses
    return NextResponse.json(result, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return NextResponse.json(
      { error: '요청 형식을 확인해 주세요.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
