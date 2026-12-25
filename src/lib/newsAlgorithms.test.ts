import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyViewEvent,
  createDefaultAdSenseConfig,
  createEmptyViewStats,
  filterArticlesBySiteAndCategory,
  formatAzDate,
  formatEnDate,
  formatEnFullDate,
  getActivePersonalAdsForSite,
  getArticleRouteForSite,
  getPageRouteForSite,
  getPagesForSite,
  getTickerItemsForSite,
  getTopSiteByViews,
  getTotalArticleViews,
  getWeeklyArticlesForSite,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  makeUniquePageSlug,
  makeUniqueSiteSlug,
  normalizeAdSenseClientId,
  resolvePageAndSiteFromPath,
  resolveSiteByNameOrLink,
  sanitizeSafeUrl,
  shouldRenderAdSenseForSite,
  slugifyAz,
  sortArticlesLatestFirst,
} from './newsAlgorithms';
import type { AdSenseConfig, Article, PersonalAd, SiteConfig, SitePage, TickerItem } from '../types/cms';

const sampleSites: SiteConfig[] = [
  {
    id: 'site-1',
    name: 'Gündəm Xəbər',
    slug: 'gundem-xeber',
    customLink: '/site/gundem-xeber',
    tagline: 'Günün əsas xəbərləri',
    description: 'Xəbər portalı',
    theme: 'editorial',
    navLinks: [],
  },
  {
    id: 'site-2',
    name: 'TexnoDalğa',
    slug: 'texno-dalga',
    customLink: '/texno-portal',
    tagline: 'Texnologiya və süni intellekt',
    description: 'Texno bloq',
    theme: 'tech',
    navLinks: [],
  },
];

const makeArticle = (overrides: Partial<Article>): Article => ({
  id: 'a1',
  title: 'Başlıq',
  content: 'Məqalə mətni',
  imageUrl: '/src/assets/images/test.jpg',
  imageCaption: 'Alt yazı',
  categoryId: 'cat-1',
  siteIds: ['site-1'],
  links: [],
  isBreaking: false,
  showInTicker: false,
  publishedAt: '2026-11-30T08:00:00.000Z',
  createdAt: '2026-11-30T08:00:00.000Z',
  updatedAt: '2026-11-30T08:00:00.000Z',
  ...overrides,
});

test('sortArticlesLatestFirst places newest publishedAt at the top', () => {
  const older = makeArticle({ id: 'old', title: 'Köhnə', publishedAt: '2026-11-29T10:00:00.000Z' });
  const middle = makeArticle({ id: 'mid', title: 'Orta', publishedAt: '2026-11-30T09:00:00.000Z' });
  const newest = makeArticle({ id: 'new', title: 'Son Xəbər', publishedAt: '2026-11-30T14:30:00.000Z' });

  const sorted = sortArticlesLatestFirst([older, middle, newest]);
  assert.deepEqual(
    sorted.map((a) => a.id),
    ['new', 'mid', 'old']
  );
});

test('resolveSiteByNameOrLink resolves by site name, slug, customLink, or full URL', () => {
  assert.equal(resolveSiteByNameOrLink(sampleSites, 'Gündəm Xəbər')?.id, 'site-1');
  assert.equal(resolveSiteByNameOrLink(sampleSites, 'gündəm xəbər')?.id, 'site-1');
  assert.equal(resolveSiteByNameOrLink(sampleSites, '/site/gundem-xeber')?.id, 'site-1');
  assert.equal(
    resolveSiteByNameOrLink(sampleSites, 'https://example.com/texno-portal')?.id,
    'site-2'
  );
  assert.equal(resolveSiteByNameOrLink(sampleSites, 'texno-dalga')?.id, 'site-2');
  assert.equal(resolveSiteByNameOrLink(sampleSites, 'non-existent-site'), undefined);
});

test('filterArticlesBySiteAndCategory filters by site, category, search, and keeps latest first', () => {
  const a1 = makeArticle({
    id: 'a1',
    siteIds: ['site-1'],
    categoryId: 'cat-1',
    title: 'Bakı forumu',
    publishedAt: '2026-11-30T08:00:00.000Z',
  });
  const a2 = makeArticle({
    id: 'a2',
    siteIds: ['site-1', 'site-2'],
    categoryId: 'cat-1',
    title: 'Yeni iqtisadi layihə',
    publishedAt: '2026-11-30T12:00:00.000Z',
  });
  const a3 = makeArticle({
    id: 'a3',
    siteIds: ['site-2'],
    categoryId: 'cat-2',
    title: 'Süni intellekt',
    publishedAt: '2026-11-30T13:00:00.000Z',
  });

  const site1All = filterArticlesBySiteAndCategory([a1, a2, a3], 'site-1', 'all');
  assert.deepEqual(
    site1All.map((a) => a.id),
    ['a2', 'a1']
  );

  const site2Cat2 = filterArticlesBySiteAndCategory([a1, a2, a3], 'site-2', 'cat-2');
  assert.deepEqual(
    site2Cat2.map((a) => a.id),
    ['a3']
  );

  const searchRes = filterArticlesBySiteAndCategory([a1, a2, a3], 'site-1', 'all', 'Bakı');
  assert.deepEqual(
    searchRes.map((a) => a.id),
    ['a1']
  );
});

test('getTickerItemsForSite combines active ticker items and ticker-enabled articles sorted newest first', () => {
  const tickerItems: TickerItem[] = [
    {
      id: 't1',
      text: 'Təcili: Yeni qərar imzalandı',
      siteIds: ['site-1'],
      publishedAt: '2026-11-30T11:00:00.000Z',
      isActive: true,
    },
    {
      id: 't2',
      text: 'Deaktiv xəbər',
      siteIds: ['site-1'],
      publishedAt: '2026-11-30T15:00:00.000Z',
      isActive: false,
    },
  ];
  const articles: Article[] = [
    makeArticle({
      id: 'a-tick',
      title: 'Ən son xəbər lentə düşdü',
      siteIds: ['site-1'],
      showInTicker: true,
      publishedAt: '2026-11-30T14:00:00.000Z',
    }),
  ];

  const entries = getTickerItemsForSite(tickerItems, articles, 'site-1');
  assert.deepEqual(
    entries.map((e) => e.text),
    ['Ən son xəbər lentə düşdü', 'Təcili: Yeni qərar imzalandı']
  );
});

test('sanitizeSafeUrl blocks dangerous protocols and accepts safe URLs', () => {
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeSafeUrl('data:text/html,<script>'), null);
  assert.equal(sanitizeSafeUrl('/site/gundem-xeber'), '/site/gundem-xeber');
  assert.equal(sanitizeSafeUrl('https://azmedia.az/xeber'), 'https://azmedia.az/xeber');
});

test('slugifyAz transliterates Azerbaijani characters cleanly', () => {
  assert.equal(slugifyAz('Mədəniyyət və İncəsənət'), 'medeniyyet-ve-incesenet');
});

test('formatAzDate formats Azerbaijani month cleanly without M11 fallback', () => {
  const formatted = formatAzDate('2026-11-30T09:40:00.000Z');
  assert.ok(formatted.includes('Noy'), `Expected Noy in ${formatted}`);
  assert.ok(!formatted.includes('M11'), `Unexpected M11 fallback in ${formatted}`);
});

test('formatEnDate and formatEnFullDate format English months and weekdays cleanly', () => {
  const formatted = formatEnDate('2026-11-30T09:40:00.000Z');
  assert.ok(formatted.includes('Nov'), `Expected Nov in ${formatted}`);
  const full = formatEnFullDate(new Date(2026, 10, 30));
  assert.equal(full, '30 November 2026, Monday');
});

test('makeUniqueSiteSlug generates unique slugs across unlimited sites', () => {
  assert.equal(makeUniqueSiteSlug('Gündəm Xəbər', sampleSites), 'gundem-xeber-2');
  assert.equal(makeUniqueSiteSlug('Elm və Kosmos', sampleSites), 'elm-ve-kosmos');
});

test('page resolution, filtering, and unique page slugs work for site-scoped and standalone URLs', () => {
  const samplePages: SitePage[] = [
    {
      id: 'pg-1',
      title: 'Haqqımızda',
      slug: 'haqqimizda',
      customLink: '/haqqimizda',
      subtitle: 'Redaksiya haqqında',
      content: 'Ətraflı məlumat',
      imageUrl: '',
      imageCaption: '',
      siteIds: ['site-1', 'site-2'],
      placement: 'header',
      links: [],
      publishedAt: '2026-11-30T08:00:00.000Z',
      createdAt: '2026-11-30T08:00:00.000Z',
      updatedAt: '2026-11-30T08:00:00.000Z',
    },
    {
      id: 'pg-2',
      title: 'Əlaqə',
      slug: 'elaqe',
      customLink: '/page/elaqe',
      subtitle: 'Bizimlə əlaqə',
      content: 'Ünvan və e-poçt',
      imageUrl: '',
      imageCaption: '',
      siteIds: ['site-2'],
      placement: 'footer',
      links: [],
      publishedAt: '2026-11-30T08:00:00.000Z',
      createdAt: '2026-11-30T08:00:00.000Z',
      updatedAt: '2026-11-30T08:00:00.000Z',
    },
  ];

  assert.equal(makeUniquePageSlug('Haqqımızda', samplePages), 'haqqimizda-2');
  assert.equal(getPagesForSite(samplePages, 'site-2').length, 2);
  assert.equal(getPagesForSite(samplePages, 'site-2', 'footer').length, 1);
  assert.equal(
    getPageRouteForSite(samplePages[0], sampleSites[1]),
    '/site/texno-dalga/page/haqqimizda'
  );

  const scoped = resolvePageAndSiteFromPath(sampleSites, samplePages, '/site/texno-dalga/page/haqqimizda');
  assert.equal(scoped.site?.id, 'site-2');
  assert.equal(scoped.page?.id, 'pg-1');

  const standalone = resolvePageAndSiteFromPath(sampleSites, samplePages, '/haqqimizda');
  assert.equal(standalone.site?.id, 'site-1');
  assert.equal(standalone.page?.id, 'pg-1');

  const siteOnly = resolvePageAndSiteFromPath(sampleSites, samplePages, '/site/gundem-xeber');
  assert.equal(siteOnly.site?.id, 'site-1');
  assert.equal(siteOnly.page, undefined);
});

test('applyViewEvent accurately tracks site, page, article, and daily views', () => {
  let stats = createEmptyViewStats();
  stats = applyViewEvent(stats, {
    type: 'site',
    siteId: 'site-1',
    timestamp: '2026-11-30T10:00:00.000Z',
  });
  stats = applyViewEvent(stats, {
    type: 'page',
    siteId: 'site-2',
    pageId: 'pg-3',
    timestamp: '2026-11-30T10:05:00.000Z',
  });
  stats = applyViewEvent(stats, {
    type: 'page',
    siteId: 'site-2',
    pageId: 'pg-3',
    timestamp: '2026-11-30T10:06:00.000Z',
  });
  stats = applyViewEvent(stats, {
    type: 'article',
    articleId: 'art-1',
    timestamp: '2026-11-30T10:07:00.000Z',
  });

  assert.equal(stats.totalViews, 3);
  assert.equal(stats.siteViews['site-1'], 1);
  assert.equal(stats.siteViews['site-2'], 2);
  assert.equal(stats.pageViews['pg-3'], 2);
  assert.equal(stats.articleViews['art-1'], 1);
  assert.equal(stats.dailyViews['2026-11-30'], 3);
  assert.equal(getTotalArticleViews(stats), 1);

  const top = getTopSiteByViews(sampleSites, stats);
  assert.equal(top.site?.id, 'site-2');
  assert.equal(top.views, 2);
});

test('getArticleRouteForSite and resolvePageAndSiteFromPath resolve site-scoped and standalone article routes', () => {
  const art = makeArticle({ id: 'art-42', siteIds: ['site-2'] });
  assert.equal(getArticleRouteForSite(art, sampleSites[1]), '/site/texno-dalga/article/art-42');
  assert.equal(getArticleRouteForSite(art), '/article/art-42');

  const scoped = resolvePageAndSiteFromPath(sampleSites, [], '/site/texno-dalga/article/art-42', [art]);
  assert.equal(scoped.site?.id, 'site-2');
  assert.equal(scoped.article?.id, 'art-42');

  const standalone = resolvePageAndSiteFromPath(sampleSites, [], '/article/art-42', [art]);
  assert.equal(standalone.site?.id, 'site-2');
  assert.equal(standalone.article?.id, 'art-42');

  let stats = createEmptyViewStats();
  stats = applyViewEvent(stats, {
    type: 'article',
    siteId: 'site-2',
    articleId: 'art-42',
    timestamp: '2026-11-30T11:00:00.000Z',
  });
  assert.equal(stats.totalViews, 1);
  assert.equal(stats.siteViews['site-2'], 1);
  assert.equal(stats.articleViews['art-42'], 1);
});

test('getActivePersonalAdsForSite returns only active personal ads for the target site', () => {
  const ads: PersonalAd[] = [
    {
      id: 'ad-1',
      title: 'Top Brand Offer',
      imageUrl: '/src/assets/images/test.jpg',
      linkUrl: 'https://example.com',
      siteIds: ['site-1'],
      isActive: true,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
    {
      id: 'ad-2',
      title: 'Paused Offer',
      imageUrl: '',
      linkUrl: 'https://example.com/2',
      siteIds: ['site-1'],
      isActive: false,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
    {
      id: 'ad-3',
      title: 'Other Site Offer',
      imageUrl: '',
      linkUrl: 'https://example.com/3',
      siteIds: ['site-2'],
      isActive: true,
      createdAt: '2026-11-30T10:00:00.000Z',
      updatedAt: '2026-11-30T10:00:00.000Z',
    },
  ];

  assert.deepEqual(
    getActivePersonalAdsForSite(ads, 'site-1').map((a) => a.id),
    ['ad-1']
  );
  assert.deepEqual(getActivePersonalAdsForSite([], 'site-1'), []);
  assert.deepEqual(getActivePersonalAdsForSite(undefined, 'site-1'), []);
});

test('AdSense validation and site rendering checks only pass when enabled and valid', () => {
  const defaultCfg = createDefaultAdSenseConfig();
  assert.equal(shouldRenderAdSenseForSite(defaultCfg, 'site-1'), false);

  assert.equal(normalizeAdSenseClientId('pub-1234567890123456'), 'ca-pub-1234567890123456');
  assert.equal(isValidAdSenseClientId('ca-pub-1234567890123456'), true);
  assert.equal(isValidAdSenseClientId('invalid-id'), false);
  assert.equal(isValidAdSenseSlotId('9876543210'), true);
  assert.equal(isValidAdSenseSlotId('abc'), false);

  const activeCfg: AdSenseConfig = {
    enabled: true,
    clientId: 'ca-pub-1234567890123456',
    slotId: '9876543210',
    format: 'auto',
    placement: 'below-news',
    siteIds: ['site-1'],
  };
  assert.equal(shouldRenderAdSenseForSite(activeCfg, 'site-1'), true);
  assert.equal(shouldRenderAdSenseForSite(activeCfg, 'site-2'), false);
  assert.equal(shouldRenderAdSenseForSite({ ...activeCfg, enabled: false }, 'site-1'), false);
});

test('getWeeklyArticlesForSite returns only weekly articles for the target site newest first', () => {
  const a1 = makeArticle({
    id: 'w-old',
    siteIds: ['site-1'],
    isWeekly: true,
    publishedAt: '2026-11-23T08:00:00.000Z',
  });
  const a2 = makeArticle({
    id: 'w-new',
    siteIds: ['site-1'],
    isWeekly: true,
    publishedAt: '2026-11-30T08:00:00.000Z',
  });
  const a3 = makeArticle({
    id: 'regular',
    siteIds: ['site-1'],
    isWeekly: false,
    publishedAt: '2026-11-30T12:00:00.000Z',
  });
  const a4 = makeArticle({
    id: 'w-other-site',
    siteIds: ['site-2'],
    isWeekly: true,
    publishedAt: '2026-11-30T14:00:00.000Z',
  });

  assert.deepEqual(
    getWeeklyArticlesForSite([a1, a2, a3, a4], 'site-1').map((a) => a.id),
    ['w-new', 'w-old']
  );
  assert.deepEqual(getWeeklyArticlesForSite([a3], 'site-1'), []);
});
