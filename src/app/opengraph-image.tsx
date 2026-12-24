import { ImageResponse } from 'next/og';
import { getSnapshot } from '@/lib/snapshot-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const snap = getSnapshot();
  const { findings } = snap;
  const pricePct = `${Math.round(findings.priceMentionRate * 1000) / 10}%`;
  const blogPct = `${Math.round(findings.blogDirectoryCitationRate * 100)}%`;
  const neisPct = `${Math.round(findings.neisMatchRate * 100)}%`;
  const summaryLine = `${findings.totalRegions} Regions · ${findings.totalQuestions} Queries · ${findings.totalAcademies} Academies Verified`;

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
              <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: '#141715' }}>
                GYOSILMUN
              </div>
              <div style={{ display: 'flex', fontSize: 22, color: '#6C736E' }}>
                {snap.weekStart}
              </div>
            </div>
            <div style={{ display: 'flex', fontSize: 22, color: '#4D544F' }}>
              Source: GenRank.com + NEIS
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 64,
                fontWeight: 700,
                color: '#141715',
                lineHeight: 1.12,
                letterSpacing: -2,
              }}
            >
              GenRank x NEIS Academy Ledger
            </div>
            <div style={{ display: 'flex', fontSize: 30, color: '#4D544F' }}>{summaryLine}</div>
          </div>

          <div style={{ display: 'flex', gap: 24, width: '100%' }}>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 20, color: '#6C736E' }}>AI Price Mentioned</div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 50,
                  fontWeight: 700,
                  color: '#B23322',
                  marginTop: 8,
                }}
              >
                {pricePct}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 20, color: '#6C736E' }}>
                Blog &amp; Map Citations
              </div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 50,
                  fontWeight: 700,
                  color: '#141715',
                  marginTop: 8,
                }}
              >
                {blogPct}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2DFD6',
                borderRadius: 10,
                padding: 28,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', fontSize: 20, color: '#6C736E' }}>NEIS Registered</div>
              <div
                style={{
                  display: 'flex',
                  fontSize: 50,
                  fontWeight: 700,
                  color: '#144535',
                  marginTop: 8,
                }}
              >
                {neisPct}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
