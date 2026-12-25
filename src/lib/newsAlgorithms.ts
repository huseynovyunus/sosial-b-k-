import type {
  AdSenseConfig,
  Article,
  Category,
  PersonalAd,
  SiteConfig,
  SitePage,
  TickerItem,
  ViewStats,
} from '../types/cms';

export interface ResolvedTickerEntry {
  id: string;
  text: string;
  linkUrl?: string;
  publishedAt: string;
  isBreaking?: boolean;
}

/**
 * Normalizes a URL or site slug for flexible matching.
 */
function normalizeTarget(input: string): string {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      return parsed.pathname.replace(/\/+$/, '');
    }
  } catch {
    // Fallback to raw trimmed string
  }
  return trimmed.replace(/\/+$/, '');
}

/**
 * Resolves a site by its display name, slug, customLink, or full URL path.
 * Supports binding pages/articles by entering either the site name or link.
 */
export function resolveSiteByNameOrLink(
  sites: SiteConfig[],
  nameOrLink: string
): SiteConfig | undefined {
  const normalized = normalizeTarget(nameOrLink);
  if (!normalized) return undefined;

  // 1. Exact match on id, slug, name, or customLink
  const exact = sites.find((site) => {
    const candidates = [
      site.id.toLowerCase(),
      site.name.trim().toLowerCase(),
      site.slug.trim().toLowerCase(),
      `/site/${site.slug}`.toLowerCase(),
      normalizeTarget(site.customLink),
    ];
    return candidates.includes(normalized);
  });
  if (exact) return exact;

  // 2. Match tail segment of a path (e.g. "/custom/gundem-xeber" -> "gundem-xeber")
  const lastSegment = normalized.split('/').filter(Boolean).pop() ?? '';
  if (lastSegment) {
    const bySegment = sites.find(
      (site) =>
        site.slug.toLowerCase() === lastSegment ||
        normalizeTarget(site.customLink).split('/').filter(Boolean).pop() === lastSegment
    );
    if (bySegment) return bySegment;
  }

  // 3. Partial case-insensitive match on site name
  return sites.find((site) => site.name.trim().toLowerCase().includes(normalized));
}

/**
 * Latest-first sorting algorithm:
 * Always places the newest/latest news ("son xəbər") at the top.
 * Ties in timestamp break by isBreaking first, then createdAt descending.
 */
export function sortArticlesLatestFirst(articles: Article[]): Article[] {
  return [...articles].sort((a, b) => {
    const timeA = Date.parse(a.publishedAt) || 0;
    const timeB = Date.parse(b.publishedAt) || 0;
    if (timeB !== timeA) {
      return timeB - timeA;
    }
    if (a.isBreaking !== b.isBreaking) {
      return a.isBreaking ? -1 : 1;
    }
    const createdA = Date.parse(a.createdAt) || 0;
    const createdB = Date.parse(b.createdAt) || 0;
    return createdB - createdA;
  });
}

/**
 * Filters articles for a specific site, optional category, and optional search query,
 * always returning them sorted with the latest news at the top.
 */
export function filterArticlesBySiteAndCategory(
  articles: Article[],
  siteId: string,
  categoryId?: string | null,
  searchQuery?: string
): Article[] {
  const query = (searchQuery ?? '').trim().toLowerCase();

  const filtered = articles.filter((article) => {
    if (!article.siteIds.includes(siteId)) return false;
    if (categoryId && categoryId !== 'all' && article.categoryId !== categoryId) {
      return false;
    }
    if (query) {
      const hay = `${article.title} ${article.content} ${article.imageCaption}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return sortArticlesLatestFirst(filtered);
}

/**
 * Returns weekly news articles (`isWeekly === true`) for a site, sorted latest-first.
 * Returns an empty array when no weekly articles are published so the UI renders nothing.
 */
export function getWeeklyArticlesForSite(articles: Article[], siteId: string): Article[] {
  const weekly = articles.filter(
    (article) => Boolean(article.isWeekly) && article.siteIds.includes(siteId)
  );
  return sortArticlesLatestFirst(weekly);
}

/**
 * Builds the moving/scrolling news ticker list for a site from dedicated ticker items
 * plus articles flagged with `showInTicker`, sorted latest-first.
 */
export function getTickerItemsForSite(
  tickerItems: TickerItem[],
  articles: Article[],
  siteId: string
): ResolvedTickerEntry[] {
  const dedicated: ResolvedTickerEntry[] = tickerItems
    .filter((item) => item.isActive && item.siteIds.includes(siteId))
    .map((item) => ({
      id: item.id,
      text: item.text,
      linkUrl: item.linkUrl,
      publishedAt: item.publishedAt,
      isBreaking: true,
    }));

  const fromArticles: ResolvedTickerEntry[] = articles
    .filter((article) => article.showInTicker && article.siteIds.includes(siteId))
    .map((article) => ({
      id: `art-${article.id}`,
      text: article.title,
      linkUrl: article.links[0]?.url,
      publishedAt: article.publishedAt,
      isBreaking: article.isBreaking,
    }));

  return [...dedicated, ...fromArticles].sort((a, b) => {
    const timeA = Date.parse(a.publishedAt) || 0;
    const timeB = Date.parse(b.publishedAt) || 0;
    return timeB - timeA;
  });
}

/**
 * Returns categories relevant to a site (categories that appear in the site's articles,
 * or all categories if none yet), preserving order.
 */
export function getCategoriesForSite(
  categories: Category[],
  articles: Article[],
  siteId: string
): Category[] {
  const siteArticles = articles.filter((a) => a.siteIds.includes(siteId));
  if (siteArticles.length === 0) return categories;
  const usedIds = new Set(siteArticles.map((a) => a.categoryId));
  const filtered = categories.filter((c) => usedIds.has(c.id));
  return filtered.length > 0 ? filtered : categories;
}

/**
 * Sanitizes URLs to allow only safe http(s), relative paths (/), or hash anchors (#).
 * Blocks javascript:, vbscript:, and unsafe data: URIs.
 */
export function sanitizeSafeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function slugifyAz(input: string): string {
  const map: Record<string, string> = {
    ə: 'e',
    Ə: 'e',
    ö: 'o',
    Ö: 'o',
    ü: 'u',
    Ü: 'u',
    ğ: 'g',
    Ğ: 'g',
    ş: 's',
    Ş: 's',
    ç: 'c',
    Ç: 'c',
    ı: 'i',
    İ: 'i',
  };
  return input
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeUniqueSiteSlug(
  nameOrSlug: string,
  sites: SiteConfig[],
  excludeId?: string
): string {
  const base = slugifyAz(nameOrSlug) || 'sayt';
  let candidate = base;
  let counter = 2;
  while (sites.some((s) => s.slug === candidate && s.id !== excludeId)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

export function makeUniquePageSlug(
  titleOrSlug: string,
  pages: SitePage[],
  excludeId?: string
): string {
  const base = slugifyAz(titleOrSlug) || 'sehife';
  let candidate = base;
  let counter = 2;
  while (pages.some((p) => p.slug === candidate && p.id !== excludeId)) {
    candidate = `${base}-${counter++}`;
  }
  return candidate;
}

export function getPagesForSite(
  pages: SitePage[],
  siteId: string,
  placement?: SitePage['placement']
): SitePage[] {
  return pages.filter((p) => {
    if (!p.siteIds.includes(siteId)) return false;
    if (placement && p.placement !== placement) return false;
    return true;
  });
}

export function getPageRouteForSite(page: SitePage, site?: SiteConfig): string {
  if (site) {
    return `/site/${site.slug}/page/${page.slug}`;
  }
  return page.customLink || `/page/${page.slug}`;
}

export function getArticleRouteForSite(article: Article, site?: SiteConfig): string {
  if (site) {
    return `/site/${site.slug}/article/${article.id}`;
  }
  return `/article/${article.id}`;
}

export interface ResolvedRouteMatch {
  site?: SiteConfig;
  page?: SitePage;
  article?: Article;
}

/**
 * Resolves a browser pathname into either:
 * - { site, article } for site-scoped article URLs (/site/:siteSlug/article/:articleId) or /article/:articleId
 * - { site, page } for site-scoped page URLs (/site/:siteSlug/page/:pageSlug) or standalone page URLs (/page/:slug or customLink)
 * - { site } for a site homepage (/site/:slug or site.customLink)
 * - {} if nothing matches (so caller can render the Central Panel or 404)
 */
export function resolvePageAndSiteFromPath(
  sites: SiteConfig[],
  pages: SitePage[],
  pathname: string,
  articles: Article[] = []
): ResolvedRouteMatch {
  const normalized = normalizeTarget(pathname);
  if (!normalized || normalized === '/' || normalized === '/admin' || normalized === '/panel') {
    return {};
  }

  // 1. Check /site/:siteSlug/article/:articleId
  const scopedArticleMatch = /^\/site\/([^/]+)\/article\/([^/]+)$/.exec(normalized);
  if (scopedArticleMatch) {
    const [, siteSeg, articleSeg] = scopedArticleMatch;
    const site = resolveSiteByNameOrLink(sites, siteSeg);
    const article = articles.find((a) => a.id.toLowerCase() === articleSeg);
    if (article) {
      const boundSite = site ?? sites.find((s) => article.siteIds.includes(s.id)) ?? sites[0];
      return { site: boundSite, article };
    }
  }

  // 2. Check /article/:articleId
  const standaloneArticleMatch = /^\/article\/([^/]+)$/.exec(normalized);
  if (standaloneArticleMatch) {
    const [, articleSeg] = standaloneArticleMatch;
    const article = articles.find((a) => a.id.toLowerCase() === articleSeg);
    if (article) {
      const boundSite = sites.find((s) => article.siteIds.includes(s.id)) ?? sites[0];
      return { site: boundSite, article };
    }
  }

  // 3. Check /site/:siteSlug/page/:pageSlug
  const scopedMatch = /^\/site\/([^/]+)\/page\/([^/]+)$/.exec(normalized);
  if (scopedMatch) {
    const [, siteSeg, pageSeg] = scopedMatch;
    const site = resolveSiteByNameOrLink(sites, siteSeg);
    const page = pages.find((p) => p.slug.toLowerCase() === pageSeg || p.id.toLowerCase() === pageSeg);
    if (page && site) {
      return { site, page };
    }
    if (page) {
      const boundSite = sites.find((s) => page.siteIds.includes(s.id)) ?? sites[0];
      return { site: boundSite, page };
    }
  }

  // 4. Check standalone page URL (/page/:slug or page.customLink)
  const matchedPage = pages.find((p) => {
    const candidates = [
      p.id.toLowerCase(),
      p.slug.toLowerCase(),
      `/page/${p.slug}`.toLowerCase(),
      normalizeTarget(p.customLink),
    ];
    return candidates.includes(normalized);
  });

  if (matchedPage) {
    const boundSite = sites.find((s) => matchedPage.siteIds.includes(s.id)) ?? sites[0];
    return { site: boundSite, page: matchedPage };
  }

  // 5. Check site homepage
  const matchedSite = resolveSiteByNameOrLink(sites, normalized);
  if (matchedSite) {
    return { site: matchedSite };
  }

  return {};
}

const AZ_MONTHS_SHORT = [
  'Yan',
  'Fev',
  'Mar',
  'Apr',
  'May',
  'İyn',
  'İyl',
  'Avq',
  'Sen',
  'Okt',
  'Noy',
  'Dek',
];

const AZ_MONTHS_LONG = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'İyun',
  'İyul',
  'Avqust',
  'Sentyabr',
  'Oktyabr',
  'Noyabr',
  'Dekabr',
];

const AZ_WEEKDAYS = [
  'Bazar',
  'Bazar ertəsi',
  'Çərşənbə axşamı',
  'Çərşənbə',
  'Cümə axşamı',
  'Cümə',
  'Şənbə',
];

const EN_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const EN_MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const EN_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatAzDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, '0');
  const month = AZ_MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${mins}`;
}

export function formatAzFullDate(date: Date = new Date()): string {
  if (Number.isNaN(date.getTime())) return '';
  const day = date.getDate();
  const month = AZ_MONTHS_LONG[date.getMonth()];
  const year = date.getFullYear();
  const weekday = AZ_WEEKDAYS[date.getDay()];
  return `${day} ${month} ${year}, ${weekday}`;
}

export function formatEnDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const day = String(date.getDate()).padStart(2, '0');
  const month = EN_MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${mins}`;
}

export function formatEnFullDate(date: Date = new Date()): string {
  if (Number.isNaN(date.getTime())) return '';
  const day = date.getDate();
  const month = EN_MONTHS_LONG[date.getMonth()];
  const year = date.getFullYear();
  const weekday = EN_WEEKDAYS[date.getDay()];
  return `${day} ${month} ${year}, ${weekday}`;
}

export function createEmptyViewStats(): ViewStats {
  return {
    totalViews: 0,
    siteViews: {},
    pageViews: {},
    articleViews: {},
    dailyViews: {},
  };
}

export interface ViewEventInput {
  type: 'site' | 'page' | 'article';
  siteId?: string;
  pageId?: string;
  articleId?: string;
  timestamp?: string;
}

export function applyViewEvent(current: ViewStats | undefined, event: ViewEventInput): ViewStats {
  const base = current ?? createEmptyViewStats();
  const ts = event.timestamp ?? new Date().toISOString();
  const dateKey = ts.slice(0, 10);

  const next: ViewStats = {
    totalViews: base.totalViews,
    siteViews: { ...base.siteViews },
    pageViews: { ...base.pageViews },
    articleViews: { ...base.articleViews },
    dailyViews: { ...base.dailyViews },
    lastViewedAt: ts,
  };

  if (event.type === 'site' && event.siteId) {
    next.totalViews += 1;
    next.siteViews[event.siteId] = (next.siteViews[event.siteId] ?? 0) + 1;
    next.dailyViews[dateKey] = (next.dailyViews[dateKey] ?? 0) + 1;
  } else if (event.type === 'page' && event.pageId) {
    next.totalViews += 1;
    next.pageViews[event.pageId] = (next.pageViews[event.pageId] ?? 0) + 1;
    if (event.siteId) {
      next.siteViews[event.siteId] = (next.siteViews[event.siteId] ?? 0) + 1;
    }
    next.dailyViews[dateKey] = (next.dailyViews[dateKey] ?? 0) + 1;
  } else if (event.type === 'article' && event.articleId) {
    next.articleViews[event.articleId] = (next.articleViews[event.articleId] ?? 0) + 1;
    if (event.siteId) {
      next.totalViews += 1;
      next.siteViews[event.siteId] = (next.siteViews[event.siteId] ?? 0) + 1;
      next.dailyViews[dateKey] = (next.dailyViews[dateKey] ?? 0) + 1;
    }
  }

  return next;
}

export function getTotalArticleViews(stats?: ViewStats): number {
  if (!stats) return 0;
  return Object.values(stats.articleViews).reduce((sum, count) => sum + count, 0);
}

export function getTopSiteByViews(
  sites: SiteConfig[],
  stats?: ViewStats
): { site?: SiteConfig; views: number } {
  if (!stats || sites.length === 0) return { site: sites[0], views: 0 };
  let bestSite = sites[0];
  let bestViews = stats.siteViews[sites[0].id] ?? 0;
  for (const s of sites) {
    const v = stats.siteViews[s.id] ?? 0;
    if (v > bestViews) {
      bestSite = s;
      bestViews = v;
    }
  }
  return { site: bestSite, views: bestViews };
}

export function createDefaultAdSenseConfig(): AdSenseConfig {
  return {
    enabled: false,
    clientId: '',
    slotId: '',
    format: 'auto',
    placement: 'below-news',
    siteIds: [],
  };
}

export function normalizeAdSenseClientId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^pub-\d+$/i.test(trimmed)) {
    return `ca-${trimmed.toLowerCase()}`;
  }
  if (/^ca-pub-\d+$/i.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return trimmed;
}

export function isValidAdSenseClientId(clientId: string): boolean {
  return /^ca-pub-\d{10,20}$/.test(normalizeAdSenseClientId(clientId));
}

export function isValidAdSenseSlotId(slotId: string): boolean {
  return /^\d{6,20}$/.test(slotId.trim());
}

export function getActivePersonalAdsForSite(
  ads: PersonalAd[] | undefined,
  siteId: string
): PersonalAd[] {
  if (!Array.isArray(ads) || ads.length === 0) return [];
  return ads.filter((ad) => ad.isActive && ad.siteIds.includes(siteId));
}

export function shouldRenderAdSenseForSite(
  config: AdSenseConfig | undefined,
  siteId: string
): boolean {
  if (!config || !config.enabled) return false;
  if (!isValidAdSenseClientId(config.clientId) || !isValidAdSenseSlotId(config.slotId)) {
    return false;
  }
  return config.siteIds.includes(siteId);
}
