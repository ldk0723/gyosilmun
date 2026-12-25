import { ImageResponse } from 'next/og';

export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;

export interface OgMetricBox {
  label: string;
  value: string;
  tone?: 'ink' | 'accent' | 'warn';
}

const TONE_COLOR: Record<NonNullable<OgMetricBox['tone']>, string> = {
  ink: '#141715',
  accent: '#144535',
  warn: '#B23322',
};

const SUBJECT_ASCII_LABELS: Record<string, string> = {
  'services-education-english': 'ENGLISH',
  'services-education-math': 'MATH',
  'services-education-art': 'ART',
  'services-education-music': 'MUSIC',
  'services-education-language': 'LANGUAGE',
  'services-education-certification': 'CERTIFICATION',
  'services-education-tutoring': 'TUTORING',
  'services-education-test-prep': 'TEST-PREP',
};

const SUBJECT_ASCII_TITLES: Record<string, string> = {
  'services-education-english': 'English Academies',
  'services-education-math': 'Math Academies',
  'services-education-art': 'Art Academies',
  'services-education-music': 'Music & Piano Academies',
  'services-education-language': 'Language Academies',
  'services-education-certification': 'Certification Academies',
  'services-education-tutoring': 'Tutoring Academies',
  'services-education-test-prep': 'Test-Prep Academies',
};

export function toAsciiCode(raw: string, fallback = 'INDEX'): string {
  const cleaned = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-\/ #:().,+%&]/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
}

export function formatLeafAscii(leafKey: string): string {
  return (
    SUBJECT_ASCII_LABELS[leafKey] ??
    toAsciiCode(leafKey.replace(/^services-education-/, ''), 'ACADEMY')
  );
}

export function formatLeafTitleAscii(leafKey: string): string {
  return SUBJECT_ASCII_TITLES[leafKey] ?? `${formatLeafAscii(leafKey)} Academies`;
}

export function formatKrwAscii(krw: number | null): string {
  if (krw === null || !Number.isFinite(krw)) return 'N/A';
  return `${Math.round(krw).toLocaleString('en-US')} KRW`;
}

export function formatKrwRangeAscii(minKrw: number | null, maxKrw: number | null): string {
  if (minKrw === null || !Number.isFinite(minKrw)) return 'Undisclosed';
  if (maxKrw === null || !Number.isFinite(maxKrw) || maxKrw === minKrw) {
    return formatKrwAscii(minKrw);
  }
  const fmtCompact = (v: number) => `${Math.round(v / 1000)}k`;
  return `${fmtCompact(minKrw)}-${fmtCompact(maxKrw)} KRW`;
}

export function renderOgCard(opts: {
  kicker: string;
  title: string;
  subtitle: string;
  weekLabel: string;
  metrics: OgMetricBox[];
}): ImageResponse {
  const isFourCol = opts.metrics.length >= 4;
  const titleFontSize = opts.title.length > 34 ? 46 : opts.title.length > 26 ? 54 : 62;
  const titleTracking = opts.title.length > 26 ? -1.4 : -2;
  const metricsToRender = opts.metrics.slice(0, 4);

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
              <div style={{ display: 'flex', fontSize: 25, fontWeight: 700, color: '#141715' }}>
                GYOSILMUN
              </div>
              <div style={{ display: 'flex', fontSize: 21, color: '#6C736E' }}>
                {opts.weekLabel}
              </div>
            </div>
            <div style={{ display: 'flex', fontSize: 21, color: '#4D544F' }}>
              Source: GenRank.com + NEIS
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 23,
                color: '#144535',
                fontWeight: 700,
                letterSpacing: 0.4,
              }}
            >
              {opts.kicker}
            </div>
            <div
              style={{
                display: 'flex',
                fontSize: titleFontSize,
                fontWeight: 700,
                color: '#141715',
                lineHeight: 1.12,
                letterSpacing: titleTracking,
              }}
            >
              {opts.title}
            </div>
            <div style={{ display: 'flex', fontSize: 26, color: '#4D544F' }}>
              {opts.subtitle}
            </div>
          </div>

          <div style={{ display: 'flex', gap: isFourCol ? 20 : 24, width: '100%' }}>
            {metricsToRender.map((m) => {
              const color = TONE_COLOR[m.tone ?? 'ink'];
              const isLong = m.value.length >= 11;
              const isVeryLong = m.value.length >= 14;
              const valueSize = isFourCol
                ? isVeryLong
                  ? 26
                  : isLong
                    ? 31
                    : 42
                : isLong
                  ? 38
                  : 48;
              const topMargin = isFourCol && isLong ? 14 : 8;

              return (
                <div
                  key={m.label}
                  style={{
                    flex: 1,
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2DFD6',
                    borderRadius: 10,
                    padding: isFourCol ? 24 : 28,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', fontSize: isFourCol ? 18 : 20, color: '#6C736E' }}>
                    {m.label}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      fontSize: valueSize,
                      fontWeight: 700,
                      color,
                      marginTop: topMargin,
                    }}
                  >
                    {m.value}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    ),
    { ...OG_IMAGE_SIZE },
  );
}
