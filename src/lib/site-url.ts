export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://gyosilmun-45gbyiqtfa-de.a.run.app'
).replace(/\/$/, '');

export const DEFAULT_OPEN_GRAPH = {
  type: 'website' as const,
  locale: 'ko_KR',
  siteName: '교실문 앞',
};

export function buildRouteOpenGraph(opts: {
  title: string;
  description: string;
  url: string;
  images: string[];
}) {
  return {
    ...DEFAULT_OPEN_GRAPH,
    title: opts.title,
    description: opts.description,
    url: opts.url,
    images: opts.images,
  };
}

