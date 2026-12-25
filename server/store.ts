import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  AdSenseConfig,
  Article,
  Category,
  CmsDatabase,
  PageBinding,
  PersonalAd,
  SiteConfig,
  SitePage,
  Subscriber,
  TickerItem,
} from '../src/types/cms';
import {
  createDefaultAdSenseConfig,
  createEmptyViewStats,
  resolveSiteByNameOrLink,
  sanitizeSafeUrl,
  slugifyAz,
  sortArticlesLatestFirst,
} from '../src/lib/newsAlgorithms';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'cms-db.json');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');

function createSeedDatabase(): CmsDatabase {
  const sites: SiteConfig[] = [
    {
      id: 'site-1',
      name: 'Daily Dispatch',
      slug: 'daily-dispatch',
      customLink: '/site/daily-dispatch',
      tagline: 'Trusted reporting on global and national affairs',
      description: 'Daily political, civic, and international reporting presented in classic broadsheet style.',
      theme: 'editorial',
      navLinks: [
        { id: 'nl-1', label: 'Top Stories', url: '#latest', openInNewTab: false },
      ],
    },
  ];

  const categories: Category[] = [
    { id: 'cat-1', name: 'Society & Politics', slug: 'society-and-politics' },
    { id: 'cat-2', name: 'Technology & AI', slug: 'technology-and-ai' },
    { id: 'cat-3', name: 'Economy', slug: 'economy' },
    { id: 'cat-4', name: 'Culture', slug: 'culture' },
    { id: 'cat-5', name: 'Sports', slug: 'sports' },
    { id: 'cat-6', name: 'Science & Education', slug: 'science-and-education' },
    { id: 'cat-7', name: 'World', slug: 'world' },
    { id: 'cat-8', name: 'Analysis', slug: 'analysis' },
  ];

  const articles: Article[] = [];

  const tickerItems: TickerItem[] = [];

  const pageBindings: PageBinding[] = [];

  const subscribers: Subscriber[] = [];

  return {
    sites,
    categories,
    articles: sortArticlesLatestFirst(articles),
    tickerItems,
    pageBindings,
    pages: createSeedPages(),
    subscribers,
    viewStats: createEmptyViewStats(),
    personalAds: [],
    adsenseConfig: createDefaultAdSenseConfig(),
  };
}

export function createSeedPages(): SitePage[] {
  return [
    {
      id: 'pg-1',
      title: 'About & Editorial Standards',
      slug: 'about-us',
      customLink: '/page/about-us',
      subtitle: 'Our newsroom mission, fact-checking standards, and editorial team.',
      content:
        'Daily Dispatch is an independent news publication committed to timely, objective, and thoroughly verified journalism. Every report is reviewed against primary records and confirmed directly with sources prior to publication.\n\nOur editorial desk covers civic affairs, infrastructure, education, technology, and international developments. Reader feedback and community tips play a central role in shaping our daily reporting.',
      imageUrl: '/src/assets/images/news_gundem_baku_1796031776805.jpg',
      imageCaption: 'Daily Dispatch central newsroom and city skyline.',
      siteIds: ['site-1'],
      placement: 'header',
      links: [
        { id: 'pgl-1', label: 'Back to Top Stories', url: '/site/daily-dispatch', openInNewTab: false },
        { id: 'pgl-2', label: 'Contact Page', url: '/site/daily-dispatch/page/contact', openInNewTab: false },
      ],
      publishedAt: '2026-11-30T08:00:00.000Z',
      createdAt: '2026-11-30T08:00:00.000Z',
      updatedAt: '2026-11-30T08:00:00.000Z',
    },
    {
      id: 'pg-2',
      title: 'Contact & Submit a Tip',
      slug: 'contact',
      customLink: '/page/contact',
      subtitle: 'Reader inquiries, news tips, and official partnership channels.',
      content:
        'You can send our newsroom information about important local events, public initiatives, and community stories. All submissions are reviewed daily by our duty editors.\n\nAddress: 96 Liberty Avenue, Suite 400. Email: newsroom@dailydispatch.news. For advertising or media partnerships, please reach out through our newsletter section.',
      imageUrl: '/src/assets/images/news_gundem_baku_1796031776805.jpg',
      imageCaption: 'Newsroom and reader relations desk.',
      siteIds: ['site-1'],
      placement: 'footer',
      links: [
        { id: 'pgl-3', label: 'Subscribe to Newsletter', url: '#subscribe', openInNewTab: false },
      ],
      publishedAt: '2026-11-30T07:30:00.000Z',
      createdAt: '2026-11-30T07:30:00.000Z',
      updatedAt: '2026-11-30T07:30:00.000Z',
    },
    {
      id: 'pg-11',
      title: 'Editorial Policy & Privacy',
      slug: 'editorial-policy',
      customLink: '/page/editorial-policy',
      subtitle: 'Ethical principles, subscriber data protection, and terms of use.',
      content:
        'Our reporting adheres strictly to impartiality, transparent sourcing, and rigorous fact verification across every story we publish.\n\nEmail addresses submitted through our newsletter form are used exclusively to deliver news updates and are never shared with third parties.',
      imageUrl: '/src/assets/images/news_gundem_baku_1796031776805.jpg',
      imageCaption: 'Editorial integrity and ethics framework.',
      siteIds: ['site-1'],
      placement: 'footer',
      links: [],
      publishedAt: '2026-11-30T06:00:00.000Z',
      createdAt: '2026-11-30T06:00:00.000Z',
      updatedAt: '2026-11-30T06:00:00.000Z',
    },
  ];
}

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function readDb(): CmsDatabase {
  ensureDirectories();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    let needsSave = false;
    let pages = Array.isArray(parsed.pages) ? parsed.pages : [];
    if (!Array.isArray(parsed.pages)) {
      pages = createSeedPages();
      needsSave = true;
    }
    if (!parsed.viewStats || typeof parsed.viewStats !== 'object') {
      needsSave = true;
    }
    const rawStats = parsed.viewStats;
    const viewStats =
      rawStats && typeof rawStats === 'object'
        ? {
            totalViews: typeof rawStats.totalViews === 'number' ? rawStats.totalViews : 0,
            siteViews: rawStats.siteViews && typeof rawStats.siteViews === 'object' ? rawStats.siteViews : {},
            pageViews: rawStats.pageViews && typeof rawStats.pageViews === 'object' ? rawStats.pageViews : {},
            articleViews:
              rawStats.articleViews && typeof rawStats.articleViews === 'object' ? rawStats.articleViews : {},
            dailyViews:
              rawStats.dailyViews && typeof rawStats.dailyViews === 'object' ? rawStats.dailyViews : {},
            lastViewedAt:
              typeof rawStats.lastViewedAt === 'string' ? rawStats.lastViewedAt : undefined,
          }
        : createEmptyViewStats();

    const rawAdSense = parsed.adsenseConfig as Partial<AdSenseConfig> | undefined;
    const adsenseConfig: AdSenseConfig =
      rawAdSense && typeof rawAdSense === 'object'
        ? {
            enabled: Boolean(rawAdSense.enabled),
            clientId: typeof rawAdSense.clientId === 'string' ? rawAdSense.clientId : '',
            slotId: typeof rawAdSense.slotId === 'string' ? rawAdSense.slotId : '',
            format:
              rawAdSense.format === 'horizontal' || rawAdSense.format === 'rectangle'
                ? rawAdSense.format
                : 'auto',
            placement: rawAdSense.placement === 'above-footer' ? 'above-footer' : 'below-news',
            siteIds: Array.isArray(rawAdSense.siteIds) ? rawAdSense.siteIds : [],
            updatedAt:
              typeof rawAdSense.updatedAt === 'string' ? rawAdSense.updatedAt : undefined,
          }
        : createDefaultAdSenseConfig();

    const normalized: CmsDatabase = {
      sites: Array.isArray(parsed.sites) ? parsed.sites : [],
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      articles: sortArticlesLatestFirst(parsed.articles ?? []),
      tickerItems: Array.isArray(parsed.tickerItems) ? parsed.tickerItems : [],
      pageBindings: Array.isArray(parsed.pageBindings) ? parsed.pageBindings : [],
      pages,
      subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
      viewStats,
      personalAds: Array.isArray(parsed.personalAds) ? (parsed.personalAds as PersonalAd[]) : [],
      adsenseConfig,
    };
    if (needsSave) {
      writeDb(normalized);
    }
    return normalized;
  } catch {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
}

export function writeDb(db: CmsDatabase): void {
  ensureDirectories();
  const normalized: CmsDatabase = {
    ...db,
    articles: sortArticlesLatestFirst(db.articles),
    pages: Array.isArray(db.pages) ? db.pages : [],
    viewStats: db.viewStats ?? createEmptyViewStats(),
    personalAds: Array.isArray(db.personalAds) ? db.personalAds : [],
    adsenseConfig: db.adsenseConfig ?? createDefaultAdSenseConfig(),
  };
  const tmpPath = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(normalized, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function resolveSiteIdsFromTargets(
  sites: SiteConfig[],
  siteIds?: string[],
  targetNameOrLink?: string
): string[] {
  const result = new Set<string>();
  if (Array.isArray(siteIds)) {
    for (const id of siteIds) {
      if (sites.some((s) => s.id === id)) {
        result.add(id);
      } else {
        const resolved = resolveSiteByNameOrLink(sites, id);
        if (resolved) result.add(resolved.id);
      }
    }
  }
  if (targetNameOrLink && targetNameOrLink.trim()) {
    const tokens = targetNameOrLink
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    for (const token of tokens) {
      const resolved = resolveSiteByNameOrLink(sites, token);
      if (resolved) result.add(resolved.id);
    }
  }
  return Array.from(result);
}

export function sanitizeLinks(rawLinks: unknown): { id: string; label: string; url: string; openInNewTab?: boolean }[] {
  if (!Array.isArray(rawLinks)) return [];
  const cleaned: { id: string; label: string; url: string; openInNewTab?: boolean }[] = [];
  for (const item of rawLinks) {
    if (!item || typeof item !== 'object') continue;
    const label = typeof (item as { label?: unknown }).label === 'string' ? (item as { label: string }).label.trim() : '';
    const rawUrl = typeof (item as { url?: unknown }).url === 'string' ? (item as { url: string }).url.trim() : '';
    const safeUrl = sanitizeSafeUrl(rawUrl);
    if (!label || !safeUrl) continue;
    cleaned.push({
      id:
        typeof (item as { id?: unknown }).id === 'string' && (item as { id: string }).id
          ? (item as { id: string }).id
          : `lnk-${crypto.randomUUID().slice(0, 8)}`,
      label,
      url: safeUrl,
      openInNewTab: Boolean((item as { openInNewTab?: unknown }).openInNewTab),
    });
  }
  return cleaned;
}

export function makeUniqueCategorySlug(name: string, categories: Category[], excludeId?: string): string {
  const base = slugifyAz(name) || 'kateqoriya';
  let candidate = base;
  let counter = 2;
  while (categories.some((c) => c.slug === candidate && c.id !== excludeId)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}
