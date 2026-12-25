import type { MetadataRoute } from 'next';
import { getAllAcademySlugs, getSnapshot } from '@/lib/snapshot-store';
import { SUBJECT_LEAVES } from '@/lib/regions-map';

import { SITE_URL } from '@/lib/site-url';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const snap = getSnapshot();
  const lastModified = new Date(snap.generatedAt);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/check`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/report`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/tour`, lastModified, changeFrequency: 'weekly', priority: 0.85 },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = Object.keys(SUBJECT_LEAVES).map((leaf) => ({
    url: `${SITE_URL}/c/${leaf}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const regionRoutes: MetadataRoute.Sitemap = snap.regions.map((r) => ({
    url: `${SITE_URL}/r/${r.slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const questionRoutes: MetadataRoute.Sitemap = Object.keys(snap.questions).map((slug) => ({
    url: `${SITE_URL}/q/${slug}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const academyRoutes: MetadataRoute.Sitemap = getAllAcademySlugs(400).map((slug) => ({
    url: `${SITE_URL}/a/${encodeURIComponent(slug)}`,
    lastModified,
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...regionRoutes,
    ...questionRoutes,
    ...academyRoutes,
  ];
}
