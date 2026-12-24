import { ImageResponse } from 'next/og';
import { getQuestionBySlug } from '@/lib/snapshot-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const q = getQuestionBySlug(slug);

  const matched = q ? q.academies.filter((a) => a.neis.status !== 'unmatched').length : 0;
  const total = q ? q.academies.length : 0;
  const matchedText = `${matched}/${total}`;
  const blogText = `${q ? Math.round(q.citations.blogDirectoryRate * 100) : 0}%`;
  const priceText = q ? `${q.priceMentionCount}/${q.validResponseCount}` : '0/0';
  const medianMan =
    q && q.benchmark.medianKrw !== null
      ? `${q.benchmark.medianKrw.toLocaleString('en-US')} KRW`
      : 'N/A';
  const weekLabel = q?.weekStart ?? '2026-12-20';
  const slugLabel = slug.replace('services-education-', '').replace('--', ' / ').toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#FAF9F6',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', width: '100%', height: 10, backgroundColor: '#144535' }} />

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '48px 60px 56px 60px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ display: 'flex', width: 14, height: 14, backgroundColor: '#144535' }} />
              <div style={{ display: 'flex', fontSize: 24, fontWeight: 700, color: '#141715' }}>
                GYOSILMUN
              </div>
              <div style={{ display: 'flex', fontSize: 22, color: '#6C736E' }}>
                {weekLabel}
              </div>
            </div>
            <div style={{ display: 'flex', fontSize: 22, color: '#4D544F' }}>
              Source: GenRank.com
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', fontSize: 24, color: '#144535', fontWeight: 700 }}>
              {slugLabel}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: 58,
                fontWeight: 700,
                color: '#141715',
                lineHeight: 1.12,
                letterSpacing: -1.5,
              }}
            >
              Academy Verification Report
            </div>
            <div style={{ display: 'flex', fontSize: 26, color: '#4D544F' }}>
              NEIS Official Check · Tuition Benchmark · AI Citation Breakdown
            </div>
          </div>

          <div style={{ display: 'flex', gap: 20, width: '100%' }}>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 18, color: '#6C736E' }}>NEIS Matched</div>
              <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#144535', marginTop: 8 }}>
                {matchedText}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 18, color: '#6C736E' }}>AI Price Listed</div>
              <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#B23322', marginTop: 8 }}>
                {priceText}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 18, color: '#6C736E' }}>Blog/Map Cited</div>
              <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#141715', marginTop: 8 }}>
                {blogText}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 24,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 18, color: '#6C736E' }}>Median Tuition</div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 32,
                  fontWeight: 700,
                  color: '#141715',
                  marginTop: 14,
                }}
              >
                {medianMan}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
