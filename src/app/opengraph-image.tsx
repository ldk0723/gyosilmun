import { ImageResponse } from 'next/og';
import { getSnapshot } from '@/lib/snapshot-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();
  const { findings } = snap;
  const pricePct = Math.round(findings.priceMentionRate * 1000) / 10;
  const blogPct = Math.round(findings.blogDirectoryCitationRate * 100);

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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div
            style={{
              backgroundColor: '#164234',
              color: '#F6F3EC',
              padding: '10px 22px',
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            GYOSILMUN · {snap.weekStart}
          </div>
          <div style={{ fontSize: 24, color: '#57534A' }}>Source: GenRank.com + NEIS</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 700, color: '#191917', lineHeight: 1.15 }}>
            GenRank x NEIS Academy Ledger
          </div>
          <div style={{ fontSize: 32, color: '#57534A' }}>
            {findings.totalRegions} Regions · {findings.totalQuestions} Queries · {findings.totalAcademies} Academies Verified
          </div>
        </div>

        <div style={{ display: 'flex', gap: 28 }}>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontSize: 22, color: '#57534A' }}>AI Price Mentioned</span>
            <span style={{ fontSize: 48, fontWeight: 700, color: '#A83222', marginTop: 6 }}>
              {pricePct}%
            </span>
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontSize: 22, color: '#57534A' }}>Blog &amp; Map Citations</span>
            <span style={{ fontSize: 48, fontWeight: 700, color: '#191917', marginTop: 6 }}>
              {blogPct}%
            </span>
          </div>
          <div
            style={{
              flex: 1,
              backgroundColor: '#FFFFFF',
              border: '3px solid #191917',
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span style={{ fontSize: 22, color: '#57534A' }}>NEIS Registered</span>
            <span style={{ fontSize: 48, fontWeight: 700, color: '#164234', marginTop: 6 }}>
              {Math.round(findings.neisMatchRate * 100)}%
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
