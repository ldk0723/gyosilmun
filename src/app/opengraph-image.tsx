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
  const headerBadge = `GYOSILMUN · ${snap.weekStart}`;
  const summaryLine = `${findings.totalRegions} Regions · ${findings.totalQuestions} Queries · ${findings.totalAcademies} Academies Verified`;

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
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            {headerBadge}
          </div>
          <div style={{ display: 'flex', fontSize: 24, color: '#57534A' }}>
            Source: GenRank.com + NEIS
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 64,
              fontWeight: 700,
              color: '#191917',
              lineHeight: 1.15,
            }}
          >
            GenRank x NEIS Academy Ledger
          </div>
          <div style={{ display: 'flex', fontSize: 32, color: '#57534A' }}>{summaryLine}</div>
        </div>

        <div style={{ display: 'flex', gap: 28, width: '100%' }}>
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
            <div style={{ display: 'flex', fontSize: 22, color: '#57534A' }}>AI Price Mentioned</div>
            <div
              style={{
                display: 'flex',
                fontSize: 48,
                fontWeight: 700,
                color: '#A83222',
                marginTop: 6,
              }}
            >
              {pricePct}
            </div>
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
            <div style={{ display: 'flex', fontSize: 22, color: '#57534A' }}>
              Blog &amp; Map Citations
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: 48,
                fontWeight: 700,
                color: '#191917',
                marginTop: 6,
              }}
            >
              {blogPct}
            </div>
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
            <div style={{ display: 'flex', fontSize: 22, color: '#57534A' }}>NEIS Registered</div>
            <div
              style={{
                display: 'flex',
                fontSize: 48,
                fontWeight: 700,
                color: '#164234',
                marginTop: 6,
              }}
            >
              {neisPct}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
