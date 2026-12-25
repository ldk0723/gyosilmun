import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

import { SITE_URL } from '@/lib/site-url';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '교실문 앞 — AI가 추천한 우리 동네 학원, 등록증·교습비·거리 검증',
    template: '%s | 교실문 앞',
  },
  description:
    'AI 6곳이 추천한 전국 56개 학군 동네 학원을 교육부 나이스(NEIS) 등록·공시 교습비·업력·정원·실제 거리·인용 출처 데이터로 대조하고 상담 전 질문지까지 정리합니다. 출처: GenRank.com',
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '교실문 앞',
    url: `${SITE_URL}/`,
    title: '교실문 앞 — AI가 추천한 우리 동네 학원 검증표',
    description:
      '상담하러 들어가기 전에 교육청 등록 상태, 공시 교습비, 출발지 거리, AI 인용 출처를 먼저 확인하세요. 출처: GenRank.com',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    title: '교실문 앞 — AI가 추천한 우리 동네 학원 검증표',
    description:
      '상담하러 들어가기 전에 교육청 등록 상태, 공시 교습비, 출발지 거리, AI 인용 출처를 먼저 확인하세요. 출처: GenRank.com',
    images: ['/opengraph-image'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#faf9f6',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
