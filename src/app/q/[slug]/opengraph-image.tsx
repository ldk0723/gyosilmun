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
      ? `${Math.round(q.benchmark.medianKrw / 10000)}0,000 KRW`
      : 'N/A';
  const badgeText = `${q?.weekStart ?? '2026-12-20'} · GENRANK x NEIS`;
  const slugLabel = slug.replace('services-education-', '').replace('--', ' / ').toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#F6F3EC',
          padding: 56,
          border: '16px solid #164234',
          fontFamily: 'sans-serif',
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
          <div
            style={{
              display: 'flex',
              backgroundColor: '#164234',
              color: '#F6F3EC',
              padding: '10px 22px',
              fontSize: 26,
              fontWeight: 700,
            }}
          >
            {badgeText}
          </div>
          <div style={{ display: 'flex', fontSize: 22, color: '#57534A' }}>
            Source: GenRank.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', fontSize: 26, color: '#164234', fontWeight: 700 }}>
            {slugLabel}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 58,
              fontWeight: 700,
              color: '#191917',
              lineHeight: 1.15,
            }}
          >
            Academy Verification Report
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#57534A' }}>
            NEIS Official Check · Tuition Benchmark · AI Citation Breakdown
          </div>
        </div>

        <div style={{ display: 'flex', gap: 22, width: '100%' }}>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', fontSize: 20, color: '#57534A' }}>NEIS Matched</div>
            <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#164234' }}>
              {matchedText}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', fontSize: 20, color: '#57534A' }}>AI Price Listed</div>
            <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#A83222' }}>
              {priceText}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', fontSize: 20, color: '#57534A' }}>Blog/Map Cited</div>
            <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, color: '#191917' }}>
              {blogText}
            </div>
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', fontSize: 20, color: '#57534A' }}>Median Tuition</div>
            <div
              style={{
                display: 'flex',
                fontSize: 34,
                fontWeight: 700,
                color: '#191917',
                marginTop: 8,
              }}
            >
              {medianMan}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
