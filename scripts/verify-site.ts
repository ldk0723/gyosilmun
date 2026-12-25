import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PORT = 8089;
const BASE = `http://127.0.0.1:${PORT}`;
const BANNED_WORDS = ['AI 기반', '한눈에', '인사이트', '스마트한', '혁신적인', '솔루션'];
const BANNED_EDGE_STRIPES = ['border-l-[3px]', 'border-l-4', 'h-1 bg-[var(--accent)]'];

const errors: string[] = [];

function checkNoBannedCopy(label: string, text: string) {
  for (const word of BANNED_WORDS) {
    if (text.includes(word)) {
      errors.push(`[BANNED COPY] ${label} contains "${word}"`);
    }
  }
}

function checkNoEdgeStripes(label: string, text: string) {
  for (const pattern of BANNED_EDGE_STRIPES) {
    if (text.includes(pattern)) {
      errors.push(`[DESIGN GUARD] ${label} contains disallowed edge stripe "${pattern}"`);
    }
  }
}

function checkNoSecretLeak(label: string, text: string) {
  const secret = process.env.GENRANK_API_KEY?.trim();
  if (secret && secret.length >= 10 && text.includes(secret)) {
    errors.push(`[SECRET LEAK] ${label} contains GENRANK_API_KEY!`);
  }
  if (/Bearer\s+[A-Za-z0-9._-]{20,}/.test(text)) {
    errors.push(`[SECRET LEAK] ${label} contains a hardcoded Bearer token pattern!`);
  }
}

function scanDirectory(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirectory(full);
    } else if (/\.(ts|tsx|js|jsx|mjs|css)$/.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8');
      checkNoSecretLeak(path.relative(process.cwd(), full), content);
      // Only check user-facing copy and card design guards inside src/app and src/components
      if (full.includes('/src/app/') || full.includes('/src/components/')) {
        checkNoBannedCopy(path.relative(process.cwd(), full), content);
        checkNoEdgeStripes(path.relative(process.cwd(), full), content);
      }
    }
  }
}

function extractTitle(html: string): string | null {
  const match = /<title>([^<]+)<\/title>/i.exec(html);
  return match ? match[1].trim() : null;
}

function extractMetaContent(html: string, attrName: 'name' | 'property', key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tagRe = /<meta\b[^>]*>/gi;
  const keyRe = new RegExp(`\\b${attrName}=["']${escaped}["']`, 'i');
  const contentRe = /\bcontent=(?:"([^"]*)"|'([^']*)')/i;
  for (const match of html.matchAll(tagRe)) {
    const tag = match[0];
    if (keyRe.test(tag)) {
      const contentMatch = contentRe.exec(tag);
      return contentMatch ? (contentMatch[1] ?? contentMatch[2]).trim() : null;
    }
  }
  return null;
}

async function waitForServer(timeoutMs = 20000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return;
    } catch {
      // Wait and retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('Server did not become ready in time');
}

async function verifyHtmlRoute(route: string, opts: { requireGenRankLink?: boolean } = {}) {
  const res = await fetch(`${BASE}${route}`);
  if (res.status !== 200) {
    errors.push(`[HTTP] ${route} returned ${res.status}`);
    return '';
  }
  const html = await res.text();
  checkNoSecretLeak(`HTML ${route}`, html);
  checkNoBannedCopy(`HTML ${route}`, html);
  if (!extractTitle(html)) {
    errors.push(`[SEO] ${route} missing <title>`);
  }
  if (!extractMetaContent(html, 'name', 'description')) {
    errors.push(`[SEO] ${route} missing meta description`);
  }
  if (!html.includes('출처: GenRank.com')) {
    errors.push(`[ATTRIBUTION] ${route} missing "출처: GenRank.com"`);
  }
  if (!/\d{4}-\d{2}-\d{2}/.test(html)) {
    errors.push(`[ATTRIBUTION] ${route} missing measurement week date`);
  }
  if (opts.requireGenRankLink !== false && !/https:\/\/www\.genrank\.com\/ko-kr\/(q|e|c)\//.test(html)) {
    errors.push(`[GENRANK LINK] ${route} missing GenRank.com deep link (/ko-kr/(q|e|c)/)`);
  }
  return html;
}

async function main() {
  console.log('[verify] 1/4 Scanning src/ for banned copy, edge-stripe classes, and leaked secrets...');
  scanDirectory(path.resolve(process.cwd(), 'src'));

  const snapRaw = fs.readFileSync(path.resolve(process.cwd(), 'data', 'snapshot.json'), 'utf8');
  const snap = JSON.parse(snapRaw) as {
    weekStart: string;
    questions: Record<string, { academies: Array<{ slug: string }> }>;
  };
  const gangnam = snap.questions['services-education-math--seoul-gangnam'];
  const firstAcademySlug = gangnam?.academies[0]?.slug;
  if (!firstAcademySlug) {
    errors.push('[SNAPSHOT] Missing Gangnam math academy slug');
  }

  console.log(`[verify] 2/4 Booting production server on port ${PORT}...`);
  const child = spawn('node', ['server.mjs'], {
    env: { ...process.env, PORT: String(PORT), NODE_ENV: 'production' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  let caughtError: unknown = null;
  try {
    await waitForServer();

    console.log('[verify] 3/4 Checking SSR routes, distinct SEO, OG PNGs, and API endpoints...');
    const mainRoutes = [
      '/',
      '/tour',
      '/q/services-education-math--seoul-gangnam',
      '/r/seoul-gangnam',
      '/c/services-education-math',
      ...(firstAcademySlug ? [`/a/${encodeURIComponent(firstAcademySlug)}`] : []),
      '/check',
      '/report',
    ];
    const stateRoutes = [
      '/?state=empty',
      '/?state=error',
      '/q/services-education-math--seoul-gangnam?state=slow',
    ];

    const seenTitles = new Map<string, string>();
    const seenDescriptions = new Map<string, string>();
    const verifiedOgPaths = new Set<string>();

    for (const r of mainRoutes) {
      const html = await verifyHtmlRoute(r);
      if (!html) continue;

      const title = extractTitle(html);
      if (title) {
        const prev = seenTitles.get(title);
        if (prev) {
          errors.push(`[SEO] Duplicate <title> on ${r} (same as ${prev}): "${title}"`);
        } else {
          seenTitles.set(title, r);
        }
      }

      const description = extractMetaContent(html, 'name', 'description');
      if (description) {
        const prev = seenDescriptions.get(description);
        if (prev) {
          errors.push(`[SEO] Duplicate meta description on ${r} (same as ${prev})`);
        } else {
          seenDescriptions.set(description, r);
        }
      }

      const ogImage = extractMetaContent(html, 'property', 'og:image');
      if (!ogImage) {
        errors.push(`[SEO] ${r} missing <meta property="og:image">`);
      } else {
        let ogPath = '';
        try {
          const parsed = new URL(ogImage, BASE);
          ogPath = `${parsed.pathname}${parsed.search}`;
        } catch {
          errors.push(`[OG] ${r} has invalid og:image URL: "${ogImage}"`);
        }
        if (ogPath && !verifiedOgPaths.has(ogPath)) {
          verifiedOgPaths.add(ogPath);
          const ogRes = await fetch(`${BASE}${ogPath}`);
          try {
            const contentType = ogRes.headers.get('content-type') ?? '';
            if (ogRes.status !== 200) {
              errors.push(`[OG] ${r} og:image ${ogPath} returned HTTP ${ogRes.status}`);
            } else if (!contentType.toLowerCase().startsWith('image/png')) {
              errors.push(`[OG] ${r} og:image ${ogPath} returned content-type "${contentType}" (expected image/png)`);
            }
          } finally {
            await ogRes.body?.cancel();
          }
        }
      }
    }

    for (const r of stateRoutes) {
      await verifyHtmlRoute(r);
    }

    for (const r of ['/robots.txt', '/sitemap.xml']) {
      const res = await fetch(`${BASE}${r}`);
      if (res.status !== 200) {
        errors.push(`[HTTP] ${r} returned ${res.status}`);
      }
      if (r === '/robots.txt') {
        const body = await res.text();
        if (/Disallow:\s*\/\s*$/m.test(body)) {
          errors.push('[SEO] robots.txt blocks crawling!');
        }
      }
      if (r === '/sitemap.xml') {
        const body = await res.text();
        if (!body.includes('/q/services-education-math--seoul-gangnam')) {
          errors.push('[SEO] sitemap.xml missing question routes');
        }
      }
    }

    if (firstAcademySlug) {
      const lookupRes = await fetch(`${BASE}/api/academy-lookup?slugs=${encodeURIComponent(firstAcademySlug)}`);
      if (lookupRes.status !== 200) {
        errors.push(`[API] GET /api/academy-lookup returned ${lookupRes.status}`);
      } else {
        const cc = lookupRes.headers.get('cache-control') ?? '';
        if (!cc.includes('no-store')) {
          errors.push(`[PRIVACY] GET /api/academy-lookup missing Cache-Control: no-store (got "${cc}")`);
        }
        const lookupJson = (await lookupRes.json()) as { items?: Record<string, unknown> };
        if (!lookupJson.items || !(firstAcademySlug in lookupJson.items)) {
          errors.push(`[API] GET /api/academy-lookup missing requested slug "${firstAcademySlug}"`);
        }
      }
    }

    const expRes = await fetch(`${BASE}/api/export?format=json`);
    if (expRes.status !== 200) errors.push(`[API] /api/export returned ${expRes.status}`);

    const csvRes = await fetch(`${BASE}/api/export?format=csv`);
    if (csvRes.status !== 200) errors.push(`[API] /api/export?format=csv returned ${csvRes.status}`);

    const checkRes = await fetch(`${BASE}/api/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        officeCode: 'B10',
        admstZoneNm: '강남구',
        regionSlug: 'seoul-gangnam',
        text: '<script>alert(1)</script> 강남 수학학원 추천: 1. **준토에듀수학학원**',
      }),
    });
    if (checkRes.status !== 200) {
      errors.push(`[API] POST /api/check returned ${checkRes.status}`);
    } else {
      const cc = checkRes.headers.get('cache-control') ?? '';
      if (!cc.includes('no-store')) {
        errors.push(`[PRIVACY] POST /api/check missing Cache-Control: no-store (got "${cc}")`);
      }
      const payload = await checkRes.text();
      if (payload.includes('<script>')) {
        errors.push('[XSS] POST /api/check echoed raw script tag');
      }
    }
  } catch (err) {
    caughtError = err;
  } finally {
    child.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
    if (child.exitCode === null) child.kill('SIGKILL');
  }

  if (caughtError) {
    if (stderr.trim()) console.error('Server stderr:\n', stderr.trim());
    throw caughtError;
  }

  console.log('[verify] 4/4 Summary:');
  if (errors.length > 0) {
    console.error(`FAILED (${errors.length} issue(s)):`);
    for (const e of errors) console.error(' -', e);
    if (stderr.trim()) console.error('Server stderr:\n', stderr.trim());
    process.exit(1);
  }
  console.log('ALL CHECKS PASSED (0 banned copy, 0 edge stripes, 0 secret leaks, all 8 routes SEO/OG PNG/API checks OK)');
}

main().catch((err) => {
  console.error('[verify] ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
