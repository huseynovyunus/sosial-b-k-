import type {
  AdSenseConfig,
  Article,
  Category,
  PageBinding,
  PersonalAd,
  SiteConfig,
  SitePage,
} from '../src/types/cms';
import type { ResolvedTickerEntry } from '../src/lib/newsAlgorithms';
import {
  formatEnDate,
  formatEnFullDate,
  isValidAdSenseClientId,
  isValidAdSenseSlotId,
  normalizeAdSenseClientId,
  sanitizeSafeUrl,
} from '../src/lib/newsAlgorithms';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getThemeVars(theme: SiteConfig['theme']) {
  switch (theme) {
    case 'tech':
      return {
        bg: '#090E1A',
        text: '#F1F5F9',
        cardBg: '#131C31',
        cardBorder: '#1E293B',
        accent: '#0EA5E9',
        accentText: '#090E1A',
        tickerBg: '#0F172A',
        tickerText: '#7DD3FC',
        fontDisplay: "'Outfit', sans-serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
      };
    case 'finance':
      return {
        bg: '#FFFFFF',
        text: '#0F172A',
        cardBg: '#FFFFFF',
        cardBorder: '#E2E8F0',
        accent: '#047857',
        accentText: '#FFFFFF',
        tickerBg: '#0F2942',
        tickerText: '#6EE7B7',
        fontDisplay: "'Plus Jakarta Sans', sans-serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
      };
    case 'culture':
      return {
        bg: '#F4F1EA',
        text: '#1C1917',
        cardBg: '#FBF9F4',
        cardBorder: '#D6CEBE',
        accent: '#2D5A27',
        accentText: '#FFFFFF',
        tickerBg: '#2D5A27',
        tickerText: '#F5EFE6',
        fontDisplay: "'Cormorant Garamond', Georgia, serif",
        fontBody: "'Manrope', sans-serif",
      };
    case 'sports':
      return {
        bg: '#F4F5F7',
        text: '#0F172A',
        cardBg: '#FFFFFF',
        cardBorder: '#E2E8F0',
        accent: '#D97706',
        accentText: '#0F172A',
        tickerBg: '#F59E0B',
        tickerText: '#0F172A',
        fontDisplay: "'Barlow Condensed', sans-serif",
        fontBody: "'Plus Jakarta Sans', sans-serif",
      };
    case 'editorial':
    default:
      return {
        bg: '#FAF8F4',
        text: '#1C1917',
        cardBg: '#FFFFFF',
        cardBorder: '#D6D3D1',
        accent: '#B91C1C',
        accentText: '#FFFFFF',
        tickerBg: '#B91C1C',
        tickerText: '#FFFFFF',
        fontDisplay: "'Playfair Display', Georgia, serif",
        fontBody: "'Source Serif 4', Georgia, serif",
      };
  }
}

export function buildStandaloneSiteHtml(params: {
  site: SiteConfig;
  articles: Article[];
  categories: Category[];
  ticker: ResolvedTickerEntry[];
  bindings: PageBinding[];
  pages?: SitePage[];
  personalAds?: PersonalAd[];
  adsenseConfig?: AdSenseConfig;
  apiOrigin: string;
}): string {
  const {
    site,
    articles,
    categories,
    ticker,
    bindings,
    pages = [],
    personalAds = [],
    adsenseConfig,
    apiOrigin,
  } = params;
  const tv = getThemeVars(site.theme);
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const safeOrigin = sanitizeSafeUrl(apiOrigin) ?? '';

  const navItems = [
    ...site.navLinks.map((l) => ({ label: l.label, url: l.url })),
    ...pages
      .filter((p) => p.placement === 'header')
      .map((p) => ({
        label: p.title,
        url: safeOrigin ? `${safeOrigin}/site/${site.slug}/page/${p.slug}` : `/site/${site.slug}/page/${p.slug}`,
      })),
    ...bindings.filter((b) => b.placement === 'header').map((b) => ({ label: b.pageName, url: b.pageUrl })),
  ];

  const initialPayload = JSON.stringify({
    site,
    categories,
    articles,
    ticker,
    bindings,
    pages,
    personalAds,
    adsenseConfig,
  }).replace(/</g, '\\u003c');

  const validAdSense = Boolean(
    adsenseConfig &&
      adsenseConfig.enabled &&
      isValidAdSenseClientId(adsenseConfig.clientId) &&
      isValidAdSenseSlotId(adsenseConfig.slotId)
  );
  const adClientId = adsenseConfig ? normalizeAdSenseClientId(adsenseConfig.clientId) : '';
  const adSenseHeadScript = validAdSense
    ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(
        encodeURIComponent(adClientId)
      )}" crossorigin="anonymous"></script>`
    : '';
  const adSenseBlock =
    validAdSense && adsenseConfig
      ? `<aside class="adsense-box" aria-label="Advertisement"><p class="adsense-label">Advertisement</p><ins class="adsbygoogle" style="display:block" data-ad-client="${escapeHtml(
          adClientId
        )}" data-ad-slot="${escapeHtml(adsenseConfig.slotId.trim())}" data-ad-format="${escapeHtml(
          adsenseConfig.format
        )}" data-full-width-responsive="true"></ins><script>(window.adsbygoogle=window.adsbygoogle||[]).push({});</script></aside>`
      : '';

  const tickerHtml =
    ticker.length > 0
      ? `<div class="ticker-bar"><div class="ticker-label">Breaking News</div><div class="ticker-viewport"><div class="ticker-track">${[
          ...ticker,
          ...ticker,
        ]
          .map((t) => {
            const safeUrl = t.linkUrl ? sanitizeSafeUrl(t.linkUrl) : null;
            return safeUrl
              ? `<a href="${escapeHtml(safeUrl)}">${escapeHtml(t.text)}</a><span>/</span>`
              : `<span>${escapeHtml(t.text)}</span><span>/</span>`;
          })
          .join('')}</div></div></div>`
      : '';

  const cardsHtml = articles
    .map((art) => {
      const safeImg = sanitizeSafeUrl(art.imageUrl);
      const imgTag = safeImg
        ? `<img src="${escapeHtml(
            safeImg.startsWith('/') && safeOrigin ? `${safeOrigin}${safeImg}` : safeImg
          )}" alt="${escapeHtml(art.imageCaption || art.title)}" referrerpolicy="no-referrer" />`
        : '';
      const linksHtml = art.links
        .map((l) => {
          const safeUrl = sanitizeSafeUrl(l.url);
          if (!safeUrl) return '';
          return `<a class="card-link" href="${escapeHtml(safeUrl)}"${
            l.openInNewTab ? ' target="_blank" rel="noopener noreferrer"' : ''
          }>${escapeHtml(l.label)} ↗</a>`;
        })
        .join('');

      return `
        <article class="card">
          <figure class="card-media">
            <div class="card-img-wrap">${imgTag}</div>
            <figcaption>${escapeHtml(art.imageCaption || art.title)}</figcaption>
          </figure>
          <div class="card-body">
            <div class="card-meta">
              <span class="accent">${escapeHtml(categoryMap.get(art.categoryId) ?? 'General')}</span>
              ${art.isBreaking ? '<span>·</span><span class="accent">Breaking</span>' : ''}
              <span>·</span>
              <time>${escapeHtml(formatEnDate(art.publishedAt))}</time>
            </div>
            <h3>${escapeHtml(art.title)}</h3>
            <p>${escapeHtml(art.content)}</p>
            ${linksHtml ? `<div class="card-links">${linksHtml}</div>` : ''}
          </div>
        </article>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(site.name)} — ${escapeHtml(site.tagline)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Cormorant+Garamond:wght@600;700&family=Manrope:wght@400;600&family=Outfit:wght@600;700&family=Playfair+Display:wght@700&family=Plus+Jakarta+Sans:wght@400;600;700&family=Source+Serif+4:wght@400;600&display=swap" rel="stylesheet" />
  ${adSenseHeadScript}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; background: ${tv.bg}; color: ${tv.text}; font-family: ${tv.fontBody}; line-height: 1.6; }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 1200px; margin: 0 auto; padding: 0 20px; }
    header { border-bottom: 1px solid ${tv.cardBorder}; background: ${tv.bg}; position: sticky; top: 0; z-index: 20; }
    .header-inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 14px 20px; max-width: 1200px; margin: 0 auto; }
    .brand { font-family: ${tv.fontDisplay}; font-size: 1.5rem; font-weight: 700; white-space: nowrap; }
    nav { display: flex; gap: 20px; flex-wrap: wrap; font-size: 0.9rem; }
    nav a:hover { text-decoration: underline; }
    .btn-primary { background: ${tv.accent}; color: ${tv.accentText}; border: none; border-radius: 6px; padding: 8px 16px; font-weight: 600; font-size: 0.85rem; cursor: pointer; white-space: nowrap; }
    .ticker-bar { display: flex; align-items: center; overflow: hidden; background: ${tv.tickerBg}; color: ${tv.tickerText}; font-size: 0.85rem; }
    .ticker-label { background: rgba(0,0,0,0.28); padding: 8px 14px; font-weight: 700; white-space: nowrap; }
    .ticker-viewport { flex: 1; overflow: hidden; padding: 8px 0; }
    .ticker-track { display: flex; gap: 24px; width: max-content; animation: scroll 32s linear infinite; padding-left: 16px; }
    .ticker-bar:hover .ticker-track { animation-play-state: paused; }
    @keyframes scroll { 0% { transform: translate3d(0,0,0); } 100% { transform: translate3d(-50%,0,0); } }
    .personal-ad-zone { max-width: 1200px; margin: 18px auto 0 auto; padding: 0 20px; display: none; }
    .personal-ad-card { background: ${tv.cardBg}; border: 1px solid ${tv.cardBorder}; border-radius: 8px; padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 10px; }
    .personal-ad-main { display: flex; align-items: center; gap: 14px; flex: 1; min-width: 240px; }
    .personal-ad-img { width: 110px; height: 68px; object-fit: cover; border-radius: 6px; border: 1px solid ${tv.cardBorder}; }
    .personal-ad-badge { display: inline-block; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: ${tv.accent}; margin-bottom: 4px; }
    .adsense-box { margin: 32px 0; border: 1px solid ${tv.cardBorder}; border-radius: 8px; padding: 12px; text-align: center; }
    .adsense-label { margin: 0 0 8px 0; font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; opacity: 0.65; font-weight: 600; }
    main { padding: 32px 20px; max-width: 1200px; margin: 0 auto; }
    .hero { border-bottom: 1px solid ${tv.cardBorder}; padding-bottom: 24px; margin-bottom: 28px; }
    .hero h1 { font-family: ${tv.fontDisplay}; font-size: clamp(1.8rem, 3.5vw, 3rem); margin: 8px 0; line-height: 1.15; }
    .meta-date { font-size: 0.8rem; opacity: 0.7; }
    .cat-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
    .cat-btn { border: 1px solid ${tv.cardBorder}; background: transparent; color: inherit; padding: 6px 14px; border-radius: 6px; cursor: pointer; font-size: 0.85rem; font-weight: 600; }
    .cat-btn.active { background: ${tv.accent}; color: ${tv.accentText}; border-color: ${tv.accent}; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; }
    .card { background: ${tv.cardBg}; border: 1px solid ${tv.cardBorder}; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; }
    .card-media { margin: 0; }
    .card-img-wrap { aspect-ratio: 16/10; overflow: hidden; background: rgba(127,127,127,0.12); }
    .card-img-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
    figcaption { font-size: 0.78rem; padding: 8px 14px; border-top: 1px solid ${tv.cardBorder}; opacity: 0.8; font-style: italic; }
    .card-body { padding: 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
    .card-meta { font-size: 0.78rem; display: flex; flex-wrap: wrap; gap: 6px; opacity: 0.85; }
    .accent { color: ${tv.accent}; font-weight: 700; }
    .card h3 { margin: 0; font-family: ${tv.fontDisplay}; font-size: 1.35rem; line-height: 1.25; }
    .card p { margin: 0; font-size: 0.94rem; opacity: 0.9; }
    .card-links { margin-top: auto; padding-top: 12px; border-top: 1px solid ${tv.cardBorder}; display: flex; flex-wrap: wrap; gap: 12px; }
    .card-link { color: ${tv.accent}; font-size: 0.82rem; font-weight: 600; }
    .card-link:hover { text-decoration: underline; }
    .subscribe { margin-top: 40px; border: 1px solid ${tv.cardBorder}; border-radius: 14px; background: ${tv.cardBg}; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .sub-accent { height: 4px; background: linear-gradient(90deg, ${tv.accent}, #1C1917); }
    .sub-inner { padding: 28px 32px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; }
    .sub-form { display: grid; grid-template-columns: 1fr 1.3fr auto; gap: 10px; flex: 1; min-width: 280px; }
    .sub-form input { width: 100%; height: 42px; padding: 0 12px; border: 1px solid ${tv.cardBorder}; border-radius: 8px; font-size: 0.9rem; background: transparent; color: inherit; }
    .sub-form .btn-primary { height: 42px; border-radius: 8px; padding: 0 20px; }
    .weekly-zone { margin-bottom: 32px; display: none; }
    .weekly-head { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
    .weekly-title { margin: 0; font-size: 0.82rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: ${tv.accent}; }
    .theme-btn { width: 36px; height: 36px; border-radius: 8px; border: 1px solid ${tv.cardBorder}; background: transparent; color: inherit; cursor: pointer; font-size: 1rem; display: inline-flex; align-items: center; justify-content: center; }
    html[data-color-mode="dark"] body { background: #090E1A; color: #F1F5F9; }
    html[data-color-mode="dark"] header { background: #0B1120; border-color: #1E293B; }
    html[data-color-mode="dark"] .card,
    html[data-color-mode="dark"] .personal-ad-card,
    html[data-color-mode="dark"] .subscribe { background: #131C31; border-color: #334155; color: #F1F5F9; }
    html[data-color-mode="dark"] .cat-btn,
    html[data-color-mode="dark"] .theme-btn,
    html[data-color-mode="dark"] .sub-form input { border-color: #334155; color: #F1F5F9; }
    html[data-color-mode="dark"] .adsense-box { border-color: #1E293B; background: #111A2E; }
    html[data-color-mode="dark"] footer { border-color: #1E293B; background: #070B14; color: #94A3B8; }
    footer { border-top: 1px solid ${tv.cardBorder}; padding: 24px 20px; margin-top: 40px; font-size: 0.85rem; opacity: 0.85; }
    @media (max-width: 720px) { .sub-form { grid-template-columns: 1fr; } }
    @media (max-width: 640px) { nav { display: none; } }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <a class="brand" href="#top">${escapeHtml(site.name)}</a>
      <nav>${navItems
        .map((n) => `<a href="${escapeHtml(sanitizeSafeUrl(n.url) ?? '#')}">${escapeHtml(n.label)}</a>`)
        .join('')}</nav>
      <div style="display:flex;align-items:center;gap:10px">
        <button type="button" class="theme-btn" id="mode-toggle" aria-label="Switch to dark mode" title="Toggle dark/light mode">☾</button>
        <a class="btn-primary" href="#subscribe">Subscribe</a>
      </div>
    </div>
  </header>
  ${tickerHtml}
  <section class="personal-ad-zone" id="personal-ad-zone" aria-label="Sponsored promotions"></section>
  <main id="top">
    <section class="hero" id="hero-section">
      <div class="meta-date">${escapeHtml(formatEnFullDate())}</div>
      <h1>${escapeHtml(site.tagline)}</h1>
      <p>${escapeHtml(site.description)}</p>
      <div class="cat-bar" id="cat-bar"></div>
    </section>
    <section id="article-reader" style="display:none;margin-bottom:28px"></section>
    <section class="weekly-zone" id="weekly-zone" aria-label="Weekly Edition"></section>
    <section class="grid" id="articles-grid">${cardsHtml}</section>
    ${adsenseConfig?.placement !== 'above-footer' ? adSenseBlock : ''}
    <section class="subscribe" id="subscribe">
      <div class="sub-accent"></div>
      <div class="sub-inner">
        <div style="max-width:360px">
          <h2 style="margin:0 0 6px 0">Subscribe to ${escapeHtml(site.name)}</h2>
          <p style="margin:0;opacity:0.78;font-size:0.9rem">Receive weekly digests, breaking stories, and curated news directly in your inbox.</p>
        </div>
        <div style="flex:1;min-width:280px">
          <form class="sub-form" id="sub-form">
            <input type="text" id="sub-name" placeholder="Your name" />
            <input type="email" id="sub-email" required placeholder="you@example.com" />
            <button class="btn-primary" type="submit">Subscribe →</button>
          </form>
          <p id="sub-msg" style="margin:8px 0 0 0;font-size:0.8rem;opacity:0.72">No spam. Unsubscribe anytime with a single click.</p>
        </div>
      </div>
    </section>
    ${adsenseConfig?.placement === 'above-footer' ? adSenseBlock : ''}
  </main>
  <footer>
    <div class="container">${escapeHtml(site.name)} — ${escapeHtml(site.tagline)}</div>
  </footer>
  <script>
    const INITIAL_DATA = ${initialPayload};
    const API_ORIGIN = ${JSON.stringify(safeOrigin)};
    let activeCat = 'all';
    let activeArticleId = null;
    let state = INITIAL_DATA;

    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    }

    function openArticle(id) {
      activeArticleId = id;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (API_ORIGIN && id) {
        fetch(API_ORIGIN + '/api/views', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'article', siteId: state.site.id, articleId: id }),
          keepalive: true
        }).catch(() => {});
      }
    }

    function renderPersonalAds() {
      const zone = document.getElementById('personal-ad-zone');
      if (!zone) return;
      const ads = (state.personalAds || []).filter(a => a && a.isActive);
      if (ads.length === 0) {
        zone.style.display = 'none';
        zone.innerHTML = '';
        return;
      }
      zone.style.display = 'block';
      zone.innerHTML = ads.map(ad => {
        const imgSrc = ad.imageUrl ? (ad.imageUrl.startsWith('/') && API_ORIGIN ? API_ORIGIN + ad.imageUrl : ad.imageUrl) : '';
        return '<div class="personal-ad-card">' +
          '<div class="personal-ad-main">' +
            (imgSrc ? '<a href="' + esc(ad.linkUrl) + '" target="_blank" rel="noopener noreferrer"><img class="personal-ad-img" src="' + esc(imgSrc) + '" alt="' + esc(ad.title) + '" referrerpolicy="no-referrer" /></a>' : '') +
            '<div><span class="personal-ad-badge">Sponsored</span>' +
            '<div style="font-weight:700;font-size:1.05rem"><a href="' + esc(ad.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ad.title) + '</a></div>' +
            (ad.subtitle ? '<div style="font-size:0.85rem;opacity:0.78;margin-top:2px">' + esc(ad.subtitle) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<a class="btn-primary" href="' + esc(ad.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(ad.ctaLabel || 'Learn More') + ' ↗</a>' +
        '</div>';
      }).join('');
    }

    function render() {
      renderPersonalAds();
      const catMap = Object.fromEntries((state.categories || []).map(c => [c.id, c.name]));
      const reader = document.getElementById('article-reader');
      const hero = document.getElementById('hero-section');
      const grid = document.getElementById('articles-grid');

      if (activeArticleId) {
        const art = (state.articles || []).find(a => a.id === activeArticleId);
        if (art) {
          hero.style.display = 'none';
          grid.style.display = 'none';
          reader.style.display = 'block';
          const imgSrc = art.imageUrl ? (art.imageUrl.startsWith('/') && API_ORIGIN ? API_ORIGIN + art.imageUrl : art.imageUrl) : '';
          const links = (art.links || []).map(l => '<a class="card-link" href="' + esc(l.url) + '">' + esc(l.label) + ' ↗</a>').join('');
          reader.innerHTML =
            '<div style="margin-bottom:16px"><button type="button" id="back-to-feed" class="cat-btn">← Back to all news</button></div>' +
            '<article class="card">' +
              (imgSrc ? '<figure class="card-media"><div class="card-img-wrap" style="max-height:420px"><img src="' + esc(imgSrc) + '" alt="' + esc(art.imageCaption || art.title) + '" referrerpolicy="no-referrer" /></div><figcaption>' + esc(art.imageCaption || art.title) + '</figcaption></figure>' : '') +
              '<div class="card-body" style="padding:28px"><div class="card-meta"><span class="accent">' + esc(catMap[art.categoryId] || 'General') + '</span>' +
              (art.isBreaking ? '<span>·</span><span class="accent">Breaking</span>' : '') +
              '</div><h1 style="margin:6px 0 14px 0">' + esc(art.title) + '</h1><p style="font-size:1.05rem;line-height:1.7">' + esc(art.content) + '</p>' +
              (links ? '<div class="card-links">' + links + '</div>' : '') +
              '</div></article>';
          document.getElementById('back-to-feed').onclick = () => { activeArticleId = null; render(); };
          return;
        }
        activeArticleId = null;
      }

      hero.style.display = 'block';
      grid.style.display = 'grid';
      reader.style.display = 'none';

      const used = new Set((state.articles || []).map(a => a.categoryId));
      const cats = (state.categories || []).filter(c => used.has(c.id));
      const bar = document.getElementById('cat-bar');
      bar.innerHTML = '<button class="cat-btn ' + (activeCat === 'all' ? 'active' : '') + '" data-cat="all">All</button>' +
        cats.map(c => '<button class="cat-btn ' + (activeCat === c.id ? 'active' : '') + '" data-cat="' + esc(c.id) + '">' + esc(c.name) + '</button>').join('');
      bar.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => { activeCat = btn.getAttribute('data-cat'); render(); };
      });
      const weeklyZone = document.getElementById('weekly-zone');
      const allSiteArticles = state.articles || [];
      const weeklyList = activeCat === 'all' ? allSiteArticles.filter(a => Boolean(a.isWeekly)) : [];
      if (weeklyZone) {
        if (weeklyList.length === 0) {
          weeklyZone.style.display = 'none';
          weeklyZone.innerHTML = '';
        } else {
          weeklyZone.style.display = 'block';
          weeklyZone.innerHTML = '<div class="weekly-head"><h2 class="weekly-title">Weekly Edition</h2></div>' +
            '<div class="grid">' + weeklyList.map(art => {
              const imgSrc = art.imageUrl ? (art.imageUrl.startsWith('/') && API_ORIGIN ? API_ORIGIN + art.imageUrl : art.imageUrl) : '';
              return '<article class="card">' +
                (imgSrc ? '<figure class="card-media"><div class="card-img-wrap"><img src="' + esc(imgSrc) + '" alt="' + esc(art.imageCaption || art.title) + '" referrerpolicy="no-referrer" /></div><figcaption>' + esc(art.imageCaption || art.title) + '</figcaption></figure>' : '') +
                '<div class="card-body"><div class="card-meta"><span class="accent">Weekly Feature</span><span>·</span><span class="accent">' + esc(catMap[art.categoryId] || 'General') + '</span></div>' +
                '<h3><a href="#article-' + esc(art.id) + '" class="open-article-link" data-article-id="' + esc(art.id) + '">' + esc(art.title) + '</a></h3>' +
                '<p>' + esc(art.content) + '</p>' +
                '<div style="margin-top:6px"><a href="#article-' + esc(art.id) + '" class="card-link open-article-link" data-article-id="' + esc(art.id) + '">Read weekly article ↗</a></div></div></article>';
            }).join('') + '</div>';
          weeklyZone.querySelectorAll('.open-article-link').forEach(el => {
            el.onclick = (ev) => { ev.preventDefault(); openArticle(el.getAttribute('data-article-id')); };
          });
        }
      }

      const list = allSiteArticles.filter(a => {
        if (activeCat === 'all') return !a.isWeekly;
        return a.categoryId === activeCat;
      });
      if (list.length === 0) {
        if (weeklyList.length > 0) {
          grid.style.display = 'none';
          grid.innerHTML = '';
          return;
        }
        grid.style.display = 'block';
        grid.innerHTML = '<div class="card" style="padding:36px;text-align:center"><h3 style="margin:0 0 8px 0">No news articles published yet.</h3><p style="opacity:0.75">Articles added from the management panel will appear here immediately.</p></div>';
        return;
      }
      grid.innerHTML = list.map(art => {
        const imgSrc = art.imageUrl ? (art.imageUrl.startsWith('/') && API_ORIGIN ? API_ORIGIN + art.imageUrl : art.imageUrl) : '';
        const links = (art.links || []).map(l => '<a class="card-link" href="' + esc(l.url) + '">' + esc(l.label) + ' ↗</a>').join('');
        return '<article class="card">' +
          '<figure class="card-media"><div class="card-img-wrap">' +
          (imgSrc ? '<img src="' + esc(imgSrc) + '" alt="' + esc(art.imageCaption || art.title) + '" referrerpolicy="no-referrer" />' : '') +
          '</div><figcaption>' + esc(art.imageCaption || art.title) + '</figcaption></figure>' +
          '<div class="card-body"><div class="card-meta"><span class="accent">' + esc(catMap[art.categoryId] || 'General') + '</span>' +
          (art.isBreaking ? '<span>·</span><span class="accent">Breaking</span>' : '') +
          '</div><h3><a href="#article-' + esc(art.id) + '" class="open-article-link" data-article-id="' + esc(art.id) + '" style="text-decoration:underline;text-underline-offset:4px">' + esc(art.title) + '</a></h3><p>' + esc(art.content) + '</p>' +
          '<div style="margin-top:6px"><a href="#article-' + esc(art.id) + '" class="card-link open-article-link" data-article-id="' + esc(art.id) + '">Read full article ↗</a></div>' +
          (links ? '<div class="card-links">' + links + '</div>' : '') +
          '</div></article>';
      }).join('');
      grid.querySelectorAll('.open-article-link').forEach(el => {
        el.onclick = (ev) => {
          ev.preventDefault();
          openArticle(el.getAttribute('data-article-id'));
        };
      });
    }

    (function initColorMode() {
      const btn = document.getElementById('mode-toggle');
      const apply = (mode) => {
        document.documentElement.setAttribute('data-color-mode', mode);
        if (btn) {
          btn.textContent = mode === 'dark' ? '☀' : '☾';
          btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        }
      };
      let saved = 'light';
      try { saved = localStorage.getItem('daily-dispatch-color-mode') || 'light'; } catch {}
      apply(saved === 'dark' ? 'dark' : 'light');
      if (btn) {
        btn.onclick = () => {
          const next = document.documentElement.getAttribute('data-color-mode') === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem('daily-dispatch-color-mode', next); } catch {}
          apply(next);
        };
      }
    })();

    render();
    if (API_ORIGIN) {
      fetch(API_ORIGIN + '/api/public/sites/' + encodeURIComponent(state.site.slug))
        .then(r => r.ok ? r.json() : null)
        .then(fresh => { if (fresh && fresh.articles) { state = fresh; render(); } })
        .catch(() => {});
      fetch(API_ORIGIN + '/api/views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'site', siteId: state.site.id }),
        keepalive: true
      }).catch(() => {});
    }

    document.getElementById('sub-form').onsubmit = function(e) {
      e.preventDefault();
      const email = document.getElementById('sub-email').value.trim();
      const name = document.getElementById('sub-name').value.trim();
      const msg = document.getElementById('sub-msg');
      if (!API_ORIGIN) { msg.textContent = 'A central server connection is required to subscribe.'; return; }
      fetch(API_ORIGIN + '/api/subscribers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ siteId: state.site.id, email, name })
      }).then(r => r.json()).then(d => {
        if (d.error) { msg.textContent = d.error; return; }
        msg.textContent = d.alreadySubscribed ? 'This email is already subscribed.' : 'Your subscription has been confirmed!';
        if (!d.alreadySubscribed) document.getElementById('sub-email').value = '';
      }).catch(() => { msg.textContent = 'Network error.'; });
    };
  </script>
</body>
</html>`;
}

export function buildStandalonePageHtml(params: {
  page: SitePage;
  site: SiteConfig;
  ticker: ResolvedTickerEntry[];
  otherPages: SitePage[];
  apiOrigin: string;
}): string {
  const { page, site, ticker, otherPages, apiOrigin } = params;
  const tv = getThemeVars(site.theme);
  const safeOrigin = sanitizeSafeUrl(apiOrigin) ?? '';
  const safeImg = page.imageUrl ? sanitizeSafeUrl(page.imageUrl) : null;
  const resolvedImg = safeImg && safeImg.startsWith('/') && safeOrigin ? `${safeOrigin}${safeImg}` : safeImg;
  const homeUrl = safeOrigin
    ? `${safeOrigin}${site.customLink || `/site/${site.slug}`}`
    : site.customLink || `/site/${site.slug}`;

  const navItems = [
    { label: 'Home', url: homeUrl },
    ...otherPages
      .filter((p) => p.placement === 'header')
      .map((p) => ({
        label: p.title,
        url: safeOrigin ? `${safeOrigin}/site/${site.slug}/page/${p.slug}` : `/site/${site.slug}/page/${p.slug}`,
      })),
  ];

  const tickerHtml =
    ticker.length > 0
      ? `<div class="ticker-bar"><div class="ticker-label">Breaking News</div><div class="ticker-viewport"><div class="ticker-track">${[
          ...ticker,
          ...ticker,
        ]
          .map((t) => `<span>${escapeHtml(t.text)}</span><span>/</span>`)
          .join('')}</div></div></div>`
      : '';

  const paragraphsHtml = page.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p)}</p>`)
    .join('');

  const linksHtml = page.links
    .map((l) => {
      const safeUrl = sanitizeSafeUrl(l.url);
      if (!safeUrl) return '';
      return `<a class="card-link" href="${escapeHtml(safeUrl)}">${escapeHtml(l.label)} ↗</a>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(page.title)} — ${escapeHtml(site.name)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; background: ${tv.bg}; color: ${tv.text}; font-family: ${tv.fontBody}; line-height: 1.65; }
    a { color: inherit; text-decoration: none; }
    header { border-bottom: 1px solid ${tv.cardBorder}; background: ${tv.bg}; position: sticky; top: 0; z-index: 20; }
    .header-inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 14px 20px; max-width: 1100px; margin: 0 auto; }
    .brand { font-family: ${tv.fontDisplay}; font-size: 1.5rem; font-weight: 700; white-space: nowrap; }
    nav { display: flex; gap: 18px; flex-wrap: wrap; font-size: 0.9rem; }
    .btn-primary { background: ${tv.accent}; color: ${tv.accentText}; border: none; border-radius: 6px; padding: 8px 16px; font-weight: 600; font-size: 0.85rem; }
    .ticker-bar { display: flex; align-items: center; overflow: hidden; background: ${tv.tickerBg}; color: ${tv.tickerText}; font-size: 0.85rem; }
    .ticker-label { background: rgba(0,0,0,0.28); padding: 8px 14px; font-weight: 700; white-space: nowrap; }
    .ticker-viewport { flex: 1; overflow: hidden; padding: 8px 0; }
    .ticker-track { display: flex; gap: 24px; width: max-content; animation: scroll 32s linear infinite; padding-left: 16px; }
    @keyframes scroll { 0% { transform: translate3d(0,0,0); } 100% { transform: translate3d(-50%,0,0); } }
    main { padding: 32px 20px; max-width: 960px; margin: 0 auto; }
    .card { background: ${tv.cardBg}; border: 1px solid ${tv.cardBorder}; border-radius: 8px; overflow: hidden; }
    .card figure { margin: 0; }
    .card img { width: 100%; max-height: 420px; object-fit: cover; display: block; }
    figcaption { font-size: 0.8rem; padding: 10px 18px; border-top: 1px solid ${tv.cardBorder}; opacity: 0.8; font-style: italic; }
    .body { padding: 28px; }
    h1 { font-family: ${tv.fontDisplay}; font-size: clamp(1.8rem, 3.2vw, 2.8rem); margin: 0 0 10px 0; line-height: 1.18; }
    .subtitle { font-size: 1.05rem; opacity: 0.82; margin: 0 0 20px 0; }
    .card-links { margin-top: 24px; padding-top: 16px; border-top: 1px solid ${tv.cardBorder}; display: flex; flex-wrap: wrap; gap: 16px; }
    .card-link { color: ${tv.accent}; font-weight: 600; font-size: 0.9rem; }
    footer { border-top: 1px solid ${tv.cardBorder}; padding: 24px 20px; margin-top: 40px; font-size: 0.85rem; opacity: 0.85; text-align: center; }
  </style>
</head>
<body>
  <header>
    <div class="header-inner">
      <a class="brand" href="${escapeHtml(homeUrl)}">${escapeHtml(site.name)}</a>
      <nav>${navItems.map((n) => `<a href="${escapeHtml(n.url)}">${escapeHtml(n.label)}</a>`).join('')}</nav>
      <a class="btn-primary" href="${escapeHtml(homeUrl)}#subscribe">Subscribe</a>
    </div>
  </header>
  ${tickerHtml}
  <main>
    <article class="card">
      ${
        resolvedImg
          ? `<figure><img src="${escapeHtml(resolvedImg)}" alt="${escapeHtml(page.imageCaption || page.title)}" referrerpolicy="no-referrer" /><figcaption>${escapeHtml(page.imageCaption || page.title)}</figcaption></figure>`
          : ''
      }
      <div class="body">
        <h1>${escapeHtml(page.title)}</h1>
        ${page.subtitle ? `<p class="subtitle">${escapeHtml(page.subtitle)}</p>` : ''}
        ${paragraphsHtml}
        ${linksHtml ? `<div class="card-links">${linksHtml}</div>` : ''}
      </div>
    </article>
  </main>
  <footer>${escapeHtml(site.name)} — ${escapeHtml(page.title)}</footer>
  <script>
    (function() {
      var origin = ${JSON.stringify(safeOrigin)};
      if (!origin) return;
      fetch(origin + '/api/views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'page', siteId: ${JSON.stringify(site.id)}, pageId: ${JSON.stringify(page.id)} }),
        keepalive: true
      }).catch(function() {});
    })();
  </script>
</body>
</html>`;
}
