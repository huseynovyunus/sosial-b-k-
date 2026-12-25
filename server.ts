import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import {
  UPLOADS_DIR,
  makeUniqueCategorySlug,
  readDb,
  resolveSiteIdsFromTargets,
  sanitizeLinks,
  writeDb,
} from './server/store';
import {
  createNotification,
  readConnectDb,
  sanitizeAvatarTone,
  sanitizeConnectCategory,
  writeConnectDb,
} from './server/connectStore';
import {
  getInitials,
  MAX_COMMENT_LENGTH,
  validatePostContent,
} from './src/lib/connectAlgorithms';
import {
  applyViewEvent,
  createDefaultAdSenseConfig,
  createEmptyViewStats,
  getActivePersonalAdsForSite,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  normalizeAdSenseClientId,
  resolveSiteByNameOrLink,
  makeUniquePageSlug,
  makeUniqueSiteSlug,
  sanitizeSafeUrl,
  shouldRenderAdSenseForSite,
  slugifyAz,
  sortArticlesLatestFirst,
  filterArticlesBySiteAndCategory,
  getTickerItemsForSite,
  getPagesForSite,
} from './src/lib/newsAlgorithms';
import { buildStandalonePageHtml, buildStandaloneSiteHtml } from './server/exportHtml';
import { buildZipBuffer, collectProjectFiles } from './server/zipBuilder';
import type {
  AdSenseConfig,
  Article,
  Category,
  PageBinding,
  PersonalAd,
  SiteConfig,
  SitePage,
  SiteTheme,
  Subscriber,
  TickerItem,
} from './src/types/cms';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Allow standalone exported HTML sites hosted externally to fetch public site feeds & submit subscriptions
  app.use('/api/public', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    next();
  });
  app.use('/api/subscribers', (req, res, next) => {
    if (req.method === 'POST' || req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });
  app.use('/api/views', (req, res, next) => {
    if (req.method === 'POST' || req.method === 'OPTIONS') {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // Serve safely uploaded image assets
  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: false }));

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Single unified bootstrap endpoint
  app.get('/api/bootstrap', (_req, res) => {
    const db = readDb();
    res.json(db);
  });

  // Public external JSON feeds (for external/remote sites consuming this central source)
  app.get('/api/public/sites', (_req, res) => {
    const db = readDb();
    res.json({
      sites: db.sites.map((site) => ({
        ...site,
        articles: filterArticlesBySiteAndCategory(db.articles, site.id),
        ticker: getTickerItemsForSite(db.tickerItems, db.articles, site.id),
        bindings: db.pageBindings.filter((b) => b.siteId === site.id),
        pages: getPagesForSite(db.pages, site.id),
        personalAds: getActivePersonalAdsForSite(db.personalAds, site.id),
        adsenseConfig: shouldRenderAdSenseForSite(db.adsenseConfig, site.id)
          ? db.adsenseConfig
          : undefined,
      })),
      categories: db.categories,
    });
  });

  app.get('/api/public/sites/:slugOrId', (req, res) => {
    const db = readDb();
    const site = resolveSiteByNameOrLink(db.sites, req.params.slugOrId);
    if (!site) {
      res.status(404).json({ error: 'Sayt tapılmadı.' });
      return;
    }
    res.json({
      site,
      categories: db.categories,
      articles: sortArticlesLatestFirst(db.articles.filter((a) => a.siteIds.includes(site.id))),
      ticker: getTickerItemsForSite(db.tickerItems, db.articles, site.id),
      bindings: db.pageBindings.filter((b) => b.siteId === site.id),
      pages: getPagesForSite(db.pages, site.id),
      personalAds: getActivePersonalAdsForSite(db.personalAds, site.id),
      adsenseConfig: shouldRenderAdSenseForSite(db.adsenseConfig, site.id)
        ? db.adsenseConfig
        : undefined,
    });
  });

  // Download a standalone self-contained HTML page for any site
  app.get('/api/sites/:id/export', (req, res) => {
    const db = readDb();
    const site =
      db.sites.find((s) => s.id === req.params.id) ??
      resolveSiteByNameOrLink(db.sites, req.params.id);
    if (!site) {
      res.status(404).json({ error: 'Sayt tapılmadı.' });
      return;
    }
    const host = req.get('x-forwarded-host') || req.get('host') || '';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const apiOrigin = host ? `${proto}://${host}` : '';
    const html = buildStandaloneSiteHtml({
      site,
      articles: sortArticlesLatestFirst(db.articles.filter((a) => a.siteIds.includes(site.id))),
      categories: db.categories,
      ticker: getTickerItemsForSite(db.tickerItems, db.articles, site.id),
      bindings: db.pageBindings.filter((b) => b.siteId === site.id),
      pages: getPagesForSite(db.pages, site.id),
      personalAds: getActivePersonalAdsForSite(db.personalAds, site.id),
      adsenseConfig: shouldRenderAdSenseForSite(db.adsenseConfig, site.id)
        ? db.adsenseConfig
        : undefined,
      apiOrigin,
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${site.slug}.html"`);
    res.send(html);
  });

  // Download a standalone self-contained HTML file for a prepared SitePage
  app.get('/api/pages/:id/export', (req, res) => {
    const db = readDb();
    const page = db.pages.find((p) => p.id === req.params.id || p.slug === req.params.id);
    if (!page) {
      res.status(404).json({ error: 'Səhifə tapılmadı.' });
      return;
    }
    const site = db.sites.find((s) => page.siteIds.includes(s.id)) ?? db.sites[0];
    const host = req.get('x-forwarded-host') || req.get('host') || '';
    const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
    const apiOrigin = host ? `${proto}://${host}` : '';
    const html = buildStandalonePageHtml({
      page,
      site,
      ticker: getTickerItemsForSite(db.tickerItems, db.articles, site.id),
      otherPages: getPagesForSite(db.pages, site.id),
      apiOrigin,
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${page.slug}.html"`);
    res.send(html);
  });

  // Download full project source code as a standard ZIP archive
  app.get('/api/export-zip', (_req, res) => {
    try {
      const files = collectProjectFiles(process.cwd());
      const zipBuffer = buildZipBuffer(files);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="azmedia-cms-paket.zip"');
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).json({ error: 'ZIP arxivi hazırlana bilmədi.' });
    }
  });

  // Upload local image (PNG/JPEG/WEBP up to 3MB)
  app.post('/api/upload', (req, res) => {
    const { dataUrl } = req.body ?? {};
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Şəkil məlumatı tələb olunur.' });
      return;
    }
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Yalnız PNG, JPG və ya WEBP şəkillər qəbul olunur.' });
      return;
    }
    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.byteLength > 3 * 1024 * 1024) {
      res.status(400).json({ error: 'Şəkil ölçüsü 3MB-dan böyük ola bilməz.' });
      return;
    }
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const filename = `img-${Date.now()}-${crypto.randomUUID().slice(0, 6)}.${ext}`;
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Yanlış fayl yolu.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  // Create a new site (manage unlimited sites from outside)
  app.post('/api/sites', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Saytın adı mütləqdir.' });
      return;
    }
    const allowedThemes: SiteTheme[] = ['editorial', 'tech', 'finance', 'culture', 'sports'];
    const theme: SiteTheme = allowedThemes.includes(body.theme) ? body.theme : 'editorial';
    const rawSlugInput = typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : name;
    const slug = makeUniqueSiteSlug(rawSlugInput, db.sites);
    const rawCustomLink =
      typeof body.customLink === 'string' && body.customLink.trim()
        ? body.customLink.trim()
        : `/site/${slug}`;
    const customLink = sanitizeSafeUrl(rawCustomLink) ?? `/site/${slug}`;

    const newSite: SiteConfig = {
      id: `site-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug,
      customLink,
      tagline:
        typeof body.tagline === 'string' && body.tagline.trim()
          ? body.tagline.trim()
          : `${name} — Xəbər və Məqalə Portalı`,
      description:
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim()
          : `${name} saytının ən son xəbərləri və xüsusi məqalələri.`,
      theme,
      navLinks:
        body.navLinks !== undefined
          ? sanitizeLinks(body.navLinks)
          : [{ id: `nl-${crypto.randomUUID().slice(0, 6)}`, label: 'Əsas Xəbərlər', url: '#latest' }],
    };

    db.sites.push(newSite);
    writeDb(db);
    res.status(201).json(newSite);
  });

  // Update a site's configuration, custom link/slug, or navigation links
  app.put('/api/sites/:id', (req, res) => {
    const db = readDb();
    const idx = db.sites.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Sayt tapılmadı.' });
      return;
    }
    const current = db.sites[idx];
    const body = req.body ?? {};
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : current.name;
    const rawSlug = typeof body.slug === 'string' && body.slug.trim() ? slugifyAz(body.slug) : current.slug;
    const slug = rawSlug || current.slug;
    const rawCustomLink =
      typeof body.customLink === 'string' && body.customLink.trim()
        ? body.customLink.trim()
        : `/site/${slug}`;
    const safeCustomLink = sanitizeSafeUrl(rawCustomLink) ?? `/site/${slug}`;
    const allowedThemes: SiteTheme[] = ['editorial', 'tech', 'finance', 'culture', 'sports'];
    const theme: SiteTheme = allowedThemes.includes(body.theme) ? body.theme : current.theme;

    const updated = {
      ...current,
      name,
      slug,
      customLink: safeCustomLink,
      theme,
      tagline: typeof body.tagline === 'string' ? body.tagline.trim() : current.tagline,
      description: typeof body.description === 'string' ? body.description.trim() : current.description,
      navLinks: body.navLinks !== undefined ? sanitizeLinks(body.navLinks) : current.navLinks,
    };
    db.sites[idx] = updated;
    writeDb(db);
    res.json(updated);
  });

  // Delete a site (keep at least 1 site in the system)
  app.delete('/api/sites/:id', (req, res) => {
    const db = readDb();
    if (db.sites.length <= 1) {
      res.status(400).json({ error: 'Sistemdə ən azı 1 sayt qalmalıdır.' });
      return;
    }
    const exists = db.sites.some((s) => s.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Sayt tapılmadı.' });
      return;
    }
    db.sites = db.sites.filter((s) => s.id !== req.params.id);
    db.articles = db.articles.map((a) => ({
      ...a,
      siteIds: a.siteIds.filter((id) => id !== req.params.id),
    }));
    db.tickerItems = db.tickerItems.map((t) => ({
      ...t,
      siteIds: t.siteIds.filter((id) => id !== req.params.id),
    }));
    db.pageBindings = db.pageBindings.filter((b) => b.siteId !== req.params.id);
    db.pages = db.pages.map((p) => ({
      ...p,
      siteIds: p.siteIds.filter((id) => id !== req.params.id),
    }));
    db.subscribers = db.subscribers.filter((s) => s.siteId !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Categories CRUD
  app.post('/api/categories', (req, res) => {
    const db = readDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Kateqoriya adı boş ola bilməz.' });
      return;
    }
    const category: Category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name,
      slug: makeUniqueCategorySlug(name, db.categories),
    };
    db.categories.push(category);
    writeDb(db);
    res.status(201).json(category);
  });

  app.put('/api/categories/:id', (req, res) => {
    const db = readDb();
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kateqoriya tapılmadı.' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      res.status(400).json({ error: 'Kateqoriya adı boş ola bilməz.' });
      return;
    }
    db.categories[idx] = {
      ...db.categories[idx],
      name,
      slug: makeUniqueCategorySlug(name, db.categories, db.categories[idx].id),
    };
    writeDb(db);
    res.json(db.categories[idx]);
  });

  app.delete('/api/categories/:id', (req, res) => {
    const db = readDb();
    const exists = db.categories.some((c) => c.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Kateqoriya tapılmadı.' });
      return;
    }
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    const fallbackId = db.categories[0]?.id ?? '';
    db.articles = db.articles.map((a) =>
      a.categoryId === req.params.id ? { ...a, categoryId: fallbackId } : a
    );
    writeDb(db);
    res.json({ ok: true });
  });

  // Articles CRUD
  app.post('/api/articles', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!title || !content) {
      res.status(400).json({ error: 'Məqalənin başlığı və mətni mütləqdir.' });
      return;
    }
    const resolvedSites = resolveSiteIdsFromTargets(
      db.sites,
      body.siteIds,
      typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
    );
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçin və ya adını/linkini daxil edin.' });
      return;
    }
    const categoryId =
      typeof body.categoryId === 'string' && db.categories.some((c) => c.id === body.categoryId)
        ? body.categoryId
        : db.categories[0]?.id ?? '';

    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imageUrl = (rawImage ? sanitizeSafeUrl(rawImage) : null) ?? '';
    const imageCaption = typeof body.imageCaption === 'string' ? body.imageCaption.trim() : '';
    const now = new Date().toISOString();
    const publishedAt =
      typeof body.publishedAt === 'string' && !Number.isNaN(Date.parse(body.publishedAt))
        ? new Date(body.publishedAt).toISOString()
        : now;

    const article: Article = {
      id: `art-${crypto.randomUUID().slice(0, 8)}`,
      title,
      content,
      imageUrl,
      imageCaption,
      categoryId,
      siteIds: resolvedSites,
      links: sanitizeLinks(body.links),
      isBreaking: Boolean(body.isBreaking),
      showInTicker: Boolean(body.showInTicker),
      isWeekly: Boolean(body.isWeekly),
      publishedAt,
      createdAt: now,
      updatedAt: now,
    };

    db.articles.unshift(article);
    writeDb(db);
    res.status(201).json(article);
  });

  app.put('/api/articles/:id', (req, res) => {
    const db = readDb();
    const idx = db.articles.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Məqalə tapılmadı.' });
      return;
    }
    const current = db.articles[idx];
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : current.title;
    const content = typeof body.content === 'string' ? body.content.trim() : current.content;
    if (!title || !content) {
      res.status(400).json({ error: 'Məqalənin başlığı və mətni boş ola bilməz.' });
      return;
    }
    const resolvedSites =
      body.siteIds !== undefined || body.targetSiteQuery !== undefined
        ? resolveSiteIdsFromTargets(
            db.sites,
            body.siteIds,
            typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
          )
        : current.siteIds;

    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçilməlidir.' });
      return;
    }

    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : current.imageUrl;
    const imageUrl = rawImage ? sanitizeSafeUrl(rawImage) ?? '' : '';

    const updated: Article = {
      ...current,
      title,
      content,
      imageUrl,
      imageCaption:
        typeof body.imageCaption === 'string' ? body.imageCaption.trim() : current.imageCaption,
      categoryId:
        typeof body.categoryId === 'string' && db.categories.some((c) => c.id === body.categoryId)
          ? body.categoryId
          : current.categoryId,
      siteIds: resolvedSites,
      links: body.links !== undefined ? sanitizeLinks(body.links) : current.links,
      isBreaking: body.isBreaking !== undefined ? Boolean(body.isBreaking) : current.isBreaking,
      showInTicker:
        body.showInTicker !== undefined ? Boolean(body.showInTicker) : current.showInTicker,
      isWeekly: body.isWeekly !== undefined ? Boolean(body.isWeekly) : Boolean(current.isWeekly),
      publishedAt:
        typeof body.publishedAt === 'string' && !Number.isNaN(Date.parse(body.publishedAt))
          ? new Date(body.publishedAt).toISOString()
          : current.publishedAt,
      updatedAt: new Date().toISOString(),
    };

    db.articles[idx] = updated;
    writeDb(db);
    res.json(updated);
  });

  app.delete('/api/articles/:id', (req, res) => {
    const db = readDb();
    const exists = db.articles.some((a) => a.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Məqalə tapılmadı.' });
      return;
    }
    db.articles = db.articles.filter((a) => a.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Moving news (Ticker) CRUD
  app.post('/api/ticker', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Hərəkətli xəbər mətni boş ola bilməz.' });
      return;
    }
    const resolvedSites = resolveSiteIdsFromTargets(
      db.sites,
      body.siteIds,
      typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
    );
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Hərəkətli xəbər üçün sayt seçin.' });
      return;
    }
    const rawLink = typeof body.linkUrl === 'string' ? body.linkUrl.trim() : '';
    const linkUrl = rawLink ? sanitizeSafeUrl(rawLink) ?? undefined : undefined;
    const item: TickerItem = {
      id: `tick-${crypto.randomUUID().slice(0, 8)}`,
      text,
      linkUrl,
      siteIds: resolvedSites,
      publishedAt: new Date().toISOString(),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    };
    db.tickerItems.unshift(item);
    writeDb(db);
    res.status(201).json(item);
  });

  app.put('/api/ticker/:id', (req, res) => {
    const db = readDb();
    const idx = db.tickerItems.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Hərəkətli xəbər tapılmadı.' });
      return;
    }
    const current = db.tickerItems[idx];
    const body = req.body ?? {};
    const text = typeof body.text === 'string' ? body.text.trim() : current.text;
    if (!text) {
      res.status(400).json({ error: 'Hərəkətli xəbər mətni boş ola bilməz.' });
      return;
    }
    const resolvedSites =
      body.siteIds !== undefined || body.targetSiteQuery !== undefined
        ? resolveSiteIdsFromTargets(
            db.sites,
            body.siteIds,
            typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
          )
        : current.siteIds;
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir sayt seçilməlidir.' });
      return;
    }
    const rawLink = typeof body.linkUrl === 'string' ? body.linkUrl.trim() : current.linkUrl ?? '';
    const linkUrl = rawLink ? sanitizeSafeUrl(rawLink) ?? undefined : undefined;

    db.tickerItems[idx] = {
      ...current,
      text,
      linkUrl,
      siteIds: resolvedSites,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : current.isActive,
    };
    writeDb(db);
    res.json(db.tickerItems[idx]);
  });

  app.delete('/api/ticker/:id', (req, res) => {
    const db = readDb();
    db.tickerItems = db.tickerItems.filter((t) => t.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Page bindings (bind page to a site by site name or link)
  app.post('/api/bindings', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const pageName = typeof body.pageName === 'string' ? body.pageName.trim() : '';
    const rawUrl = typeof body.pageUrl === 'string' ? body.pageUrl.trim() : '';
    const pageUrl = sanitizeSafeUrl(rawUrl);
    if (!pageName || !pageUrl) {
      res.status(400).json({ error: 'Səhifənin adı və düzgün linki mütləqdir.' });
      return;
    }
    const siteTarget =
      typeof body.siteNameOrLink === 'string' ? body.siteNameOrLink.trim() : '';
    const targetSite =
      db.sites.find((s) => s.id === body.siteId) ?? resolveSiteByNameOrLink(db.sites, siteTarget);
    if (!targetSite) {
      res.status(400).json({ error: 'Hədəf sayt adı və ya linki tapılmadı.' });
      return;
    }
    const placement =
      body.placement === 'footer' || body.placement === 'featured' ? body.placement : 'header';

    const binding: PageBinding = {
      id: `pb-${crypto.randomUUID().slice(0, 8)}`,
      pageName,
      pageUrl,
      siteId: targetSite.id,
      placement,
      createdAt: new Date().toISOString(),
    };
    db.pageBindings.unshift(binding);
    writeDb(db);
    res.status(201).json(binding);
  });

  app.delete('/api/bindings/:id', (req, res) => {
    const db = readDb();
    db.pageBindings = db.pageBindings.filter((b) => b.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Prepared Pages CRUD (Səhifələr)
  app.post('/api/pages', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!title || !content) {
      res.status(400).json({ error: 'Səhifənin başlığı və mətni mütləqdir.' });
      return;
    }
    const resolvedSites = resolveSiteIdsFromTargets(
      db.sites,
      body.siteIds,
      typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
    );
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçin və ya adını/linkini daxil edin.' });
      return;
    }
    const slugSource =
      typeof body.slug === 'string' && body.slug.trim() ? body.slug.trim() : title;
    const slug = makeUniquePageSlug(slugSource, db.pages);
    const rawLink =
      typeof body.customLink === 'string' && body.customLink.trim()
        ? body.customLink.trim()
        : `/page/${slug}`;
    const safeCustomLink = sanitizeSafeUrl(rawLink.startsWith('/') ? rawLink : `/${rawLink}`) ?? `/page/${slug}`;
    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imageUrl = (rawImage ? sanitizeSafeUrl(rawImage) : null) ?? '';
    const placement =
      body.placement === 'footer' || body.placement === 'featured' ? body.placement : 'header';
    const now = new Date().toISOString();

    const page: SitePage = {
      id: `pg-${crypto.randomUUID().slice(0, 8)}`,
      title,
      slug,
      customLink: safeCustomLink,
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim() : '',
      content,
      imageUrl,
      imageCaption: typeof body.imageCaption === 'string' ? body.imageCaption.trim() : '',
      siteIds: resolvedSites,
      placement,
      links: sanitizeLinks(body.links),
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    db.pages.unshift(page);
    writeDb(db);
    res.status(201).json(page);
  });

  app.put('/api/pages/:id', (req, res) => {
    const db = readDb();
    const idx = db.pages.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Səhifə tapılmadı.' });
      return;
    }
    const current = db.pages[idx];
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : current.title;
    const content = typeof body.content === 'string' ? body.content.trim() : current.content;
    if (!title || !content) {
      res.status(400).json({ error: 'Səhifənin başlığı və mətni boş ola bilməz.' });
      return;
    }
    const resolvedSites =
      body.siteIds !== undefined || body.targetSiteQuery !== undefined
        ? resolveSiteIdsFromTargets(
            db.sites,
            body.siteIds,
            typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
          )
        : current.siteIds;
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçilməlidir.' });
      return;
    }
    const slug =
      typeof body.slug === 'string' && body.slug.trim()
        ? makeUniquePageSlug(body.slug.trim(), db.pages, current.id)
        : current.slug;
    const rawLink =
      typeof body.customLink === 'string' && body.customLink.trim()
        ? body.customLink.trim()
        : current.customLink;
    const safeCustomLink =
      sanitizeSafeUrl(rawLink.startsWith('/') ? rawLink : `/${rawLink}`) ?? current.customLink;
    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : current.imageUrl;
    const imageUrl = rawImage ? sanitizeSafeUrl(rawImage) ?? '' : '';
    const placement =
      body.placement === 'footer' || body.placement === 'featured' || body.placement === 'header'
        ? body.placement
        : current.placement;

    const updated: SitePage = {
      ...current,
      title,
      slug,
      customLink: safeCustomLink,
      subtitle: typeof body.subtitle === 'string' ? body.subtitle.trim() : current.subtitle,
      content,
      imageUrl,
      imageCaption:
        typeof body.imageCaption === 'string' ? body.imageCaption.trim() : current.imageCaption,
      siteIds: resolvedSites,
      placement,
      links: body.links !== undefined ? sanitizeLinks(body.links) : current.links,
      updatedAt: new Date().toISOString(),
    };
    db.pages[idx] = updated;
    writeDb(db);
    res.json(updated);
  });

  app.delete('/api/pages/:id', (req, res) => {
    const db = readDb();
    const exists = db.pages.some((p) => p.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Səhifə tapılmadı.' });
      return;
    }
    db.pages = db.pages.filter((p) => p.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Subscriptions
  app.post('/api/subscribers', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const siteId = typeof body.siteId === 'string' ? body.siteId : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const site = db.sites.find((s) => s.id === siteId) ?? resolveSiteByNameOrLink(db.sites, siteId);
    if (!site) {
      res.status(400).json({ error: 'Site not found.' });
      return;
    }
    const duplicate = db.subscribers.find((s) => s.email === email && s.siteId === site.id);
    if (duplicate) {
      res.status(200).json({ subscriber: duplicate, alreadySubscribed: true });
      return;
    }
    const subscriber: Subscriber = {
      id: `sub-${crypto.randomUUID().slice(0, 8)}`,
      email,
      name: name || 'Reader',
      siteId: site.id,
      subscribedAt: new Date().toISOString(),
    };
    db.subscribers.unshift(subscriber);
    writeDb(db);
    res.status(201).json({ subscriber, alreadySubscribed: false });
  });

  app.delete('/api/subscribers/:id', (req, res) => {
    const db = readDb();
    db.subscribers = db.subscribers.filter((s) => s.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // View counting (site, page, and article reads)
  app.post('/api/views', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const type = body.type === 'site' || body.type === 'page' || body.type === 'article' ? body.type : null;
    if (!type) {
      res.status(400).json({ error: 'Yanlış baxış növü.' });
      return;
    }

    const siteId = typeof body.siteId === 'string' && db.sites.some((s) => s.id === body.siteId) ? body.siteId : undefined;
    const pageId = typeof body.pageId === 'string' && db.pages.some((p) => p.id === body.pageId) ? body.pageId : undefined;
    const articleId =
      typeof body.articleId === 'string' && db.articles.some((a) => a.id === body.articleId)
        ? body.articleId
        : undefined;

    if (
      (type === 'site' && !siteId) ||
      (type === 'page' && !pageId) ||
      (type === 'article' && !articleId)
    ) {
      res.status(404).json({ error: 'Baxış hədəfi tapılmadı.' });
      return;
    }

    db.viewStats = applyViewEvent(db.viewStats, { type, siteId, pageId, articleId });
    writeDb(db);
    res.status(201).json({ viewStats: db.viewStats });
  });

  app.post('/api/views/reset', (_req, res) => {
    const db = readDb();
    db.viewStats = createEmptyViewStats();
    writeDb(db);
    res.json({ viewStats: db.viewStats });
  });

  // Personal Ads CRUD (Top dedicated slot only)
  app.post('/api/ads/personal', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const subtitle = typeof body.subtitle === 'string' ? body.subtitle.trim() : '';
    const ctaLabel = typeof body.ctaLabel === 'string' ? body.ctaLabel.trim() : '';
    const rawLink = typeof body.linkUrl === 'string' ? body.linkUrl.trim() : '';
    const linkUrl = sanitizeSafeUrl(rawLink);
    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : '';
    const imageUrl = rawImage ? sanitizeSafeUrl(rawImage) ?? '' : '';

    if (!title) {
      res.status(400).json({ error: 'Reklam başlığı tələb olunur.' });
      return;
    }
    if (!linkUrl) {
      res.status(400).json({ error: 'Düzgün keçid linki (https://... və ya /...) daxil edin.' });
      return;
    }

    const resolvedSites = resolveSiteIdsFromTargets(
      db.sites,
      body.siteIds,
      typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
    );
    const targetSites = resolvedSites.length > 0 ? resolvedSites : db.sites[0] ? [db.sites[0].id] : [];
    if (targetSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçilməlidir.' });
      return;
    }

    const now = new Date().toISOString();
    const ad: PersonalAd = {
      id: `pad-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subtitle: subtitle || undefined,
      imageUrl,
      linkUrl,
      ctaLabel: ctaLabel || undefined,
      siteIds: targetSites,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
      createdAt: now,
      updatedAt: now,
    };
    db.personalAds = [ad, ...(db.personalAds ?? [])];
    writeDb(db);
    res.status(201).json(ad);
  });

  app.put('/api/ads/personal/:id', (req, res) => {
    const db = readDb();
    const ads = db.personalAds ?? [];
    const idx = ads.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Şəxsi reklam tapılmadı.' });
      return;
    }
    const current = ads[idx];
    const body = req.body ?? {};
    const title = typeof body.title === 'string' ? body.title.trim() : current.title;
    if (!title) {
      res.status(400).json({ error: 'Reklam başlığı boş ola bilməz.' });
      return;
    }
    const linkUrl =
      typeof body.linkUrl === 'string' ? sanitizeSafeUrl(body.linkUrl.trim()) : current.linkUrl;
    if (!linkUrl) {
      res.status(400).json({ error: 'Düzgün keçid linki daxil edin.' });
      return;
    }
    const rawImage = typeof body.imageUrl === 'string' ? body.imageUrl.trim() : current.imageUrl;
    const imageUrl = rawImage ? sanitizeSafeUrl(rawImage) ?? '' : '';
    const resolvedSites =
      body.siteIds !== undefined || body.targetSiteQuery !== undefined
        ? resolveSiteIdsFromTargets(
            db.sites,
            body.siteIds,
            typeof body.targetSiteQuery === 'string' ? body.targetSiteQuery : undefined
          )
        : current.siteIds;
    if (resolvedSites.length === 0) {
      res.status(400).json({ error: 'Ən azı bir hədəf sayt seçilməlidir.' });
      return;
    }

    const updated: PersonalAd = {
      ...current,
      title,
      subtitle:
        typeof body.subtitle === 'string' ? body.subtitle.trim() || undefined : current.subtitle,
      ctaLabel:
        typeof body.ctaLabel === 'string' ? body.ctaLabel.trim() || undefined : current.ctaLabel,
      imageUrl,
      linkUrl,
      siteIds: resolvedSites,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : current.isActive,
      updatedAt: new Date().toISOString(),
    };
    ads[idx] = updated;
    db.personalAds = ads;
    writeDb(db);
    res.json(updated);
  });

  app.delete('/api/ads/personal/:id', (req, res) => {
    const db = readDb();
    const ads = db.personalAds ?? [];
    if (!ads.some((a) => a.id === req.params.id)) {
      res.status(404).json({ error: 'Şəxsi reklam tapılmadı.' });
      return;
    }
    db.personalAds = ads.filter((a) => a.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Google AdSense Configuration
  app.put('/api/ads/adsense', (req, res) => {
    const db = readDb();
    const body = req.body ?? {};
    const enabled = Boolean(body.enabled);
    const clientId = normalizeAdSenseClientId(
      typeof body.clientId === 'string' ? body.clientId : ''
    );
    const slotId = typeof body.slotId === 'string' ? body.slotId.trim() : '';

    if (enabled || clientId) {
      if (!isValidAdSenseClientId(clientId)) {
        res.status(400).json({
          error: 'Google AdSense Publisher ID düzgün deyil (məs: ca-pub-1234567890123456).',
        });
        return;
      }
    }
    if (enabled || slotId) {
      if (!isValidAdSenseSlotId(slotId)) {
        res.status(400).json({
          error: 'Google AdSense Slot ID yalnız rəqəmlərdən ibarət olmalıdır (6–20 rəqəm).',
        });
        return;
      }
    }

    const format: AdSenseConfig['format'] =
      body.format === 'horizontal' || body.format === 'rectangle' ? body.format : 'auto';
    const placement: AdSenseConfig['placement'] =
      body.placement === 'above-footer' ? 'above-footer' : 'below-news';
    const resolvedSites = resolveSiteIdsFromTargets(db.sites, body.siteIds);
    const siteIds =
      resolvedSites.length > 0 ? resolvedSites : db.sites[0] ? [db.sites[0].id] : [];

    const nextConfig: AdSenseConfig = {
      ...(db.adsenseConfig ?? createDefaultAdSenseConfig()),
      enabled,
      clientId,
      slotId,
      format,
      placement,
      siteIds,
      updatedAt: new Date().toISOString(),
    };
    db.adsenseConfig = nextConfig;
    writeDb(db);
    res.json(nextConfig);
  });

  // 24Connect Text-Based Social Network API
  app.get('/api/connect/bootstrap', (_req, res) => {
    const connectDb = readConnectDb();
    res.json(connectDb);
  });

  app.post('/api/connect/posts', (req, res) => {
    const body = req.body ?? {};
    const validation = validatePostContent(typeof body.content === 'string' ? body.content : '');
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const connectDb = readConnectDb();
    const category = sanitizeConnectCategory(body.category);
    const authorName = connectDb.profile.name || 'İstifadəçi';
    const authorHandle = connectDb.profile.handle || '@men';
    const post = {
      id: `post-${crypto.randomUUID().slice(0, 8)}`,
      authorName,
      authorHandle,
      authorInitials: connectDb.profile.initials || getInitials(authorName),
      authorTone: sanitizeAvatarTone(connectDb.profile.avatarTone),
      authorVerified: false,
      category,
      content: validation.value,
      createdAt: new Date().toISOString(),
      likesCount: 0,
      likedByMe: false,
      repostsCount: 0,
      repostedByMe: false,
      sharesCount: 0,
      bookmarkedByMe: false,
      isMine: true,
      comments: [],
    };
    connectDb.posts.unshift(post);
    connectDb.notifications.unshift(
      createNotification('system', '24Connect', `“${category}” bölməsində yeni paylaşımınız dərc edildi.`, post.id)
    );
    connectDb.notifications = connectDb.notifications.slice(0, 40);
    writeConnectDb(connectDb);
    res.status(201).json(post);
  });

  app.delete('/api/connect/posts/:id', (req, res) => {
    const connectDb = readConnectDb();
    const exists = connectDb.posts.some((p) => p.id === req.params.id);
    if (!exists) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    connectDb.posts = connectDb.posts.filter((p) => p.id !== req.params.id);
    connectDb.notifications = connectDb.notifications.filter((n) => n.postId !== req.params.id);
    writeConnectDb(connectDb);
    res.json({ ok: true });
  });

  app.post('/api/connect/posts/:id/like', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    post.likedByMe = !post.likedByMe;
    post.likesCount = Math.max(0, post.likesCount + (post.likedByMe ? 1 : -1));
    if (post.likedByMe && !post.isMine) {
      connectDb.notifications.unshift(
        createNotification('like', post.authorName, `paylaşımını bəyəndiniz.`, post.id)
      );
      connectDb.notifications = connectDb.notifications.slice(0, 40);
    }
    writeConnectDb(connectDb);
    res.json(post);
  });

  app.post('/api/connect/posts/:id/repost', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    post.repostedByMe = !post.repostedByMe;
    post.repostsCount = Math.max(0, post.repostsCount + (post.repostedByMe ? 1 : -1));
    writeConnectDb(connectDb);
    res.json(post);
  });

  app.post('/api/connect/posts/:id/share', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    post.sharesCount += 1;
    writeConnectDb(connectDb);
    res.json(post);
  });

  app.post('/api/connect/posts/:id/bookmark', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    post.bookmarkedByMe = !post.bookmarkedByMe;
    writeConnectDb(connectDb);
    res.json(post);
  });

  app.post('/api/connect/posts/:id/comments', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) {
      res.status(400).json({ error: 'Şərh mətni boş ola bilməz.' });
      return;
    }
    if (text.length > MAX_COMMENT_LENGTH) {
      res.status(400).json({ error: `Şərh maksimum ${MAX_COMMENT_LENGTH} simvol ola bilər.` });
      return;
    }
    const comment = {
      id: `cmt-${crypto.randomUUID().slice(0, 8)}`,
      authorName: connectDb.profile.name || 'İstifadəçi',
      authorHandle: connectDb.profile.handle || '@men',
      authorInitials: connectDb.profile.initials || getInitials(connectDb.profile.name),
      authorTone: sanitizeAvatarTone(connectDb.profile.avatarTone),
      text,
      createdAt: new Date().toISOString(),
    };
    post.comments.push(comment);
    connectDb.notifications.unshift(
      createNotification('comment', comment.authorName, `${post.authorName} paylaşımına şərh yazdı.`, post.id)
    );
    connectDb.notifications = connectDb.notifications.slice(0, 40);
    writeConnectDb(connectDb);
    res.status(201).json({ post, comment });
  });

  app.post('/api/connect/posts/:id/report', (req, res) => {
    const connectDb = readConnectDb();
    const post = connectDb.posts.find((p) => p.id === req.params.id);
    if (!post) {
      res.status(404).json({ error: 'Paylaşım tapılmadı.' });
      return;
    }
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const details = typeof req.body?.details === 'string' ? req.body.details.trim().slice(0, 400) : '';
    if (!reason) {
      res.status(400).json({ error: 'Şikayət səbəbini seçin.' });
      return;
    }
    const report = {
      id: `rpt-${crypto.randomUUID().slice(0, 8)}`,
      postId: post.id,
      reason,
      details,
      createdAt: new Date().toISOString(),
    };
    connectDb.reports.unshift(report);
    writeConnectDb(connectDb);
    res.status(201).json(report);
  });

  app.post('/api/connect/notifications/read-all', (_req, res) => {
    const connectDb = readConnectDb();
    connectDb.notifications = connectDb.notifications.map((n) => ({ ...n, read: true }));
    writeConnectDb(connectDb);
    res.json(connectDb.notifications);
  });

  app.put('/api/connect/profile', (req, res) => {
    const connectDb = readConnectDb();
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
    if (!name) {
      res.status(400).json({ error: 'Ad boş ola bilməz.' });
      return;
    }
    const rawHandle = typeof body.handle === 'string' ? body.handle.trim().replace(/[^a-zA-Z0-9_@.-]/g, '') : '';
    const handle = rawHandle
      ? rawHandle.startsWith('@')
        ? rawHandle.slice(0, 32)
        : `@${rawHandle.slice(0, 31)}`
      : connectDb.profile.handle;
    const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 180) : '';
    const avatarTone = sanitizeAvatarTone(body.avatarTone ?? connectDb.profile.avatarTone);
    const initials = getInitials(name);

    connectDb.profile = {
      ...connectDb.profile,
      name,
      handle,
      bio,
      initials,
      avatarTone,
    };
    connectDb.posts = connectDb.posts.map((post) =>
      post.isMine
        ? {
            ...post,
            authorName: name,
            authorHandle: handle,
            authorInitials: initials,
            authorTone: avatarTone,
          }
        : post
    );
    writeConnectDb(connectDb);
    res.json(connectDb.profile);
  });

  // Vite middleware in development, static dist in production
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
