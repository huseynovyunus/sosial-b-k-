import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import type { CmsDatabase, SiteConfig } from '../../types/cms';
import { recordView } from '../../lib/api';
import {
  filterArticlesBySiteAndCategory,
  formatEnFullDate,
  getActivePersonalAdsForSite,
  getCategoriesForSite,
  getPageRouteForSite,
  getPagesForSite,
  getTickerItemsForSite,
  getWeeklyArticlesForSite,
} from '../../lib/newsAlgorithms';
import { useColorMode } from '../../lib/useColorMode';
import { GoogleAdSenseSlot } from '../shared/GoogleAdSenseSlot';
import { MovingTicker } from '../shared/MovingTicker';
import { PersonalAdTopSlot } from '../shared/PersonalAdTopSlot';
import { SafeLink } from '../shared/SafeLink';
import { SubscriptionBox } from '../shared/SubscriptionBox';
import { ThemeToggleButton } from '../shared/ThemeToggleButton';
import { ArticleCard } from './ArticleCard';
import { WeeklyNewsSection } from './WeeklyNewsSection';

interface FiveSitesViewProps {
  site: SiteConfig;
  db: CmsDatabase;
  onNavigate: (path: string) => void;
  onRefreshDb: () => void;
}

export function FiveSitesView({ site, db, onNavigate, onRefreshDb }: FiveSitesViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggleColorMode } = useColorMode();

  useEffect(() => {
    document.title = `${site.name} — ${site.tagline}`;
    void recordView({ type: 'site', siteId: site.id });
  }, [site.id, site.name, site.tagline]);

  const siteCategories = useMemo(
    () => getCategoriesForSite(db.categories, db.articles, site.id),
    [db.categories, db.articles, site.id]
  );

  const articles = useMemo(
    () =>
      filterArticlesBySiteAndCategory(
        db.articles,
        site.id,
        selectedCategoryId,
        searchQuery
      ),
    [db.articles, site.id, selectedCategoryId, searchQuery]
  );

  const tickerEntries = useMemo(
    () => getTickerItemsForSite(db.tickerItems, db.articles, site.id),
    [db.tickerItems, db.articles, site.id]
  );

  const sitePages = useMemo(
    () => getPagesForSite(db.pages, site.id),
    [db.pages, site.id]
  );
  const activePersonalAds = useMemo(
    () => getActivePersonalAdsForSite(db.personalAds, site.id),
    [db.personalAds, site.id]
  );
  const headerPages = sitePages.filter((p) => p.placement === 'header');
  const featuredPages = sitePages.filter((p) => p.placement === 'featured');
  const footerPages = sitePages.filter((p) => p.placement === 'footer');

  const siteBindings = useMemo(
    () => db.pageBindings.filter((b) => b.siteId === site.id),
    [db.pageBindings, site.id]
  );

  const headerBindings = siteBindings.filter((b) => b.placement === 'header');
  const featuredBindings = siteBindings.filter((b) => b.placement === 'featured');
  const footerBindings = siteBindings.filter((b) => b.placement === 'footer');

  const combinedNavLinks = [
    ...site.navLinks.map((l) => ({ id: l.id, label: l.label, url: l.url, openInNewTab: l.openInNewTab })),
    ...headerPages.map((p) => ({
      id: p.id,
      label: p.title,
      url: getPageRouteForSite(p, site),
      openInNewTab: false,
    })),
    ...headerBindings.map((b) => ({ id: b.id, label: b.pageName, url: b.pageUrl, openInNewTab: false })),
  ].slice(0, 5);

  const categoryMap = useMemo(() => {
    const map = new Map(db.categories.map((c) => [c.id, c]));
    return map;
  }, [db.categories]);

  const totalSiteArticles = useMemo(
    () => db.articles.filter((a) => a.siteIds.includes(site.id)).length,
    [db.articles, site.id]
  );

  const weeklyArticles = useMemo(
    () => getWeeklyArticlesForSite(db.articles, site.id),
    [db.articles, site.id]
  );

  const isDefaultFeedView = selectedCategoryId === 'all' && !searchQuery.trim();
  const visibleWeeklyArticles = isDefaultFeedView ? weeklyArticles : [];
  const regularArticles = useMemo(
    () => (isDefaultFeedView ? articles.filter((a) => !a.isWeekly) : articles),
    [articles, isDefaultFeedView]
  );

  const leadArticle = regularArticles[0];
  const restArticles = regularArticles.slice(1);

  const todayFormatted = formatEnFullDate();

  // Theme tokens per site (with light/dark mode support)
  const theme = site.theme;
  const effectiveDark = isDark || theme === 'tech';

  const pageBg = effectiveDark
    ? 'bg-[#090E1A] text-slate-100'
    : theme === 'editorial'
    ? 'bg-[#FAF8F4] text-stone-900'
    : theme === 'finance'
    ? 'bg-white text-slate-900'
    : theme === 'culture'
    ? 'bg-[#F4F1EA] text-stone-900'
    : 'bg-[#F4F5F7] text-slate-900';

  const headerClass = effectiveDark
    ? 'bg-[#0B1120]/95 border-b border-slate-800 text-white backdrop-blur'
    : theme === 'editorial'
    ? 'bg-[#FAF8F4]/95 border-b border-stone-300 text-stone-900 backdrop-blur'
    : theme === 'finance'
    ? 'bg-white/95 border-b border-slate-200 text-[#0F2942] backdrop-blur'
    : theme === 'culture'
    ? 'bg-[#F4F1EA]/95 border-b border-stone-300 text-stone-900 backdrop-blur'
    : 'bg-[#12151A] border-b border-slate-800 text-white';

  const brandClass = effectiveDark
    ? theme === 'editorial'
      ? 'font-editorial-serif text-2xl sm:text-3xl font-bold tracking-tight text-white'
      : theme === 'culture'
      ? 'font-culture-serif text-2xl sm:text-3xl font-semibold tracking-wide text-white'
      : theme === 'sports'
      ? 'font-sports-display text-2xl sm:text-3xl font-bold uppercase tracking-wider text-amber-400'
      : theme === 'finance'
      ? 'text-xl sm:text-2xl font-bold tracking-tight text-white'
      : 'font-tech-display text-xl sm:text-2xl font-bold tracking-tight text-white'
    : theme === 'editorial'
    ? 'font-editorial-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-950'
    : theme === 'finance'
    ? 'text-xl sm:text-2xl font-bold tracking-tight text-[#0F2942]'
    : theme === 'culture'
    ? 'font-culture-serif text-2xl sm:text-3xl font-semibold tracking-wide text-stone-900'
    : 'font-sports-display text-2xl sm:text-3xl font-bold uppercase tracking-wider text-amber-400';

  const primaryCtaClass =
    theme === 'editorial'
      ? 'bg-[#B91C1C] text-white hover:bg-red-800'
      : theme === 'tech'
      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400 font-semibold'
      : theme === 'finance'
      ? 'bg-[#047857] text-white hover:bg-emerald-800'
      : theme === 'culture'
      ? 'bg-[#2D5A27] text-white hover:bg-[#22461D]'
      : 'bg-[#F59E0B] text-slate-950 hover:bg-amber-400 font-bold';

  const activeTabClass = effectiveDark
    ? theme === 'tech'
      ? 'bg-sky-500 text-slate-950 font-semibold'
      : 'bg-slate-100 text-slate-950 font-semibold'
    : theme === 'editorial'
    ? 'bg-stone-900 text-white'
    : theme === 'finance'
    ? 'bg-[#0F2942] text-white'
    : theme === 'culture'
    ? 'bg-[#2D5A27] text-white'
    : 'bg-slate-900 text-amber-400 font-semibold';

  const inactiveTabClass = effectiveDark
    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
    : 'text-stone-600 hover:bg-black/5 hover:text-stone-900';

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${pageBg}`} data-site-theme={theme} data-color-mode={isDark ? 'dark' : 'light'}>
      {/* Top Bar Contract: 1-row 3-zone header (Brand | Nav Links | Primary CTA) */}
      <header className={`sticky top-0 z-30 ${headerClass}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href={site.customLink || `/site/${site.slug}`}
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`whitespace-nowrap shrink-0 ${brandClass}`}
          >
            {site.name}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium" aria-label="Main navigation">
            {combinedNavLinks.map((lnk) => (
              <SafeLink
                key={lnk.id}
                url={lnk.url}
                openInNewTab={lnk.openInNewTab}
                onNavigate={onNavigate}
                className="whitespace-nowrap shrink-0 opacity-80 transition-opacity hover:opacity-100 hover:underline underline-offset-4"
              >
                {lnk.label}
              </SafeLink>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton isDark={isDark} theme={theme} onToggle={toggleColorMode} />
            <a
              href="#subscribe"
              className={`rounded-md px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${primaryCtaClass}`}
            >
              Subscribe
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-current/20 md:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="border-t border-current/10 px-4 py-3 flex flex-col gap-2 md:hidden"
            aria-label="Mobile navigation"
          >
            {combinedNavLinks.map((lnk) => (
              <SafeLink
                key={lnk.id}
                url={lnk.url}
                openInNewTab={lnk.openInNewTab}
                onNavigate={(path) => {
                  setMobileMenuOpen(false);
                  onNavigate(path);
                }}
                className="py-2 text-sm font-medium"
              >
                {lnk.label}
              </SafeLink>
            ))}
          </nav>
        )}
      </header>

      {/* Moving News Ticker */}
      <MovingTicker items={tickerEntries} theme={theme} onNavigate={onNavigate} />

      {/* Personal Ads — Dedicated Top Slot (renders ONLY when active personal ads exist) */}
      <PersonalAdTopSlot
        ads={activePersonalAds}
        theme={theme}
        isDark={isDark}
        onNavigate={onNavigate}
      />

      {/* Main Public Content */}
      <main id="latest" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {/* Site Hero / Editorial Intro Bar tailored per theme */}
        <section
          className={`mb-8 pb-6 border-b ${
            effectiveDark ? 'border-slate-800' : 'border-current/15'
          }`}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-1.5 flex items-center gap-2 text-xs font-mono-tabular opacity-65">
                <span>{todayFormatted}</span>
                <span aria-hidden="true">·</span>
                <span>{articles.length} {articles.length === 1 ? 'article' : 'articles'}</span>
              </div>
              <h1
                className={`text-balance ${
                  theme === 'editorial'
                    ? 'font-editorial-serif text-3xl sm:text-5xl font-bold'
                    : theme === 'tech'
                    ? 'font-tech-display text-3xl sm:text-5xl font-bold text-white'
                    : theme === 'finance'
                    ? `text-3xl sm:text-4xl font-bold ${effectiveDark ? 'text-white' : 'text-[#0F2942]'}`
                    : theme === 'culture'
                    ? 'font-culture-serif text-4xl sm:text-5xl font-semibold'
                    : 'font-sports-display text-4xl sm:text-6xl font-bold uppercase'
                }`}
              >
                {site.tagline}
              </h1>
              <p className="mt-2 text-sm sm:text-base opacity-75">{site.description}</p>
            </div>

            {/* Live Search Input */}
            <div className="w-full lg:w-72 shrink-0">
              <label htmlFor={`site-search-${site.id}`} className="sr-only">
                Search news
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50"
                  aria-hidden="true"
                />
                <input
                  id={`site-search-${site.id}`}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search headlines or articles..."
                  className={`w-full rounded-lg border py-2.5 pl-9 pr-3 text-sm outline-none transition-colors ${
                    effectiveDark
                      ? 'border-slate-700 bg-slate-900 text-white placeholder:text-slate-400 focus:border-slate-400'
                      : 'border-stone-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-slate-700'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Interactive News Categories Filter Bar */}
          <div
            className="mt-6 flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="News categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategoryId === 'all'}
              onClick={() => setSelectedCategoryId('all')}
              className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                selectedCategoryId === 'all' ? activeTabClass : inactiveTabClass
              }`}
            >
              All
            </button>
            {siteCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={selectedCategoryId === cat.id}
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-md px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
                  selectedCategoryId === cat.id ? activeTabClass : inactiveTabClass
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </section>

        {/* Weekly News Edition (ONLY renders when weekly articles exist) */}
        <WeeklyNewsSection
          articles={visibleWeeklyArticles}
          site={site}
          categoryMap={categoryMap}
          theme={theme}
          isDark={isDark}
          onNavigate={onNavigate}
        />

        {/* Empty State or Regular Articles Feed */}
        {regularArticles.length === 0 ? (
          visibleWeeklyArticles.length > 0 ? null : totalSiteArticles === 0 ? (
            <div
              className={`rounded-xl border p-12 text-center ${
                effectiveDark ? 'border-slate-800 bg-slate-900/50' : 'border-stone-300 bg-white/60'
              }`}
            >
              <p className="text-lg font-semibold">No news articles published yet.</p>
              <p className="mt-1 text-sm opacity-70">
                Articles added from the management panel will appear here immediately.
              </p>
            </div>
          ) : (
            <div
              className={`rounded-xl border p-12 text-center ${
                effectiveDark ? 'border-slate-800 bg-slate-900/50' : 'border-stone-300 bg-white/60'
              }`}
            >
              <p className="text-lg font-semibold">No articles found for this category or search query.</p>
              <p className="mt-1 text-sm opacity-70">
                Try selecting another category or clearing your search text.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('all');
                  setSearchQuery('');
                }}
                className={`mt-4 rounded-md px-4 py-2 text-sm font-medium ${primaryCtaClass}`}
              >
                Show all news
              </button>
            </div>
          )
        ) : theme === 'finance' ? (
          /* Site 3 Layout: Financial 8/4 Journal Layout with Bound Pages Rail */
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-8">
              {leadArticle && (
                <ArticleCard
                  article={leadArticle}
                  site={site}
                  category={categoryMap.get(leadArticle.categoryId)}
                  theme={theme}
                  isDark={isDark}
                  featured
                  layout="vertical"
                  onNavigate={onNavigate}
                />
              )}
              <div className="space-y-6">
                {restArticles.map((art) => (
                  <ArticleCard
                    key={art.id}
                    article={art}
                    site={site}
                    category={categoryMap.get(art.categoryId)}
                    theme={theme}
                    isDark={isDark}
                    layout="horizontal"
                    onNavigate={onNavigate}
                  />
                ))}
              </div>
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className={`rounded-md border p-5 ${effectiveDark ? 'border-slate-800 bg-[#131C31]' : 'border-slate-200 bg-slate-50'}`}>
                <h2 className={`text-sm font-bold uppercase tracking-wider ${effectiveDark ? 'text-slate-200' : 'text-[#0F2942]'}`}>
                  Site Pages & Links
                </h2>
                <ul className="mt-4 divide-y divide-slate-200">
                  {sitePages.map((p) => (
                    <li key={p.id} className="py-2.5">
                      <SafeLink
                        url={getPageRouteForSite(p, site)}
                        onNavigate={onNavigate}
                        className="flex items-center justify-between text-sm font-semibold text-[#047857] hover:underline"
                      >
                        <span>{p.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </SafeLink>
                    </li>
                  ))}
                  {featuredBindings.concat(headerBindings).map((b) => (
                    <li key={b.id} className="py-2.5">
                      <SafeLink
                        url={b.pageUrl}
                        onNavigate={onNavigate}
                        className="flex items-center justify-between text-sm font-medium text-[#047857] hover:underline"
                      >
                        <span>{b.pageName}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </SafeLink>
                    </li>
                  ))}
                  {site.navLinks.map((lnk) => (
                    <li key={lnk.id} className="py-2.5">
                      <SafeLink
                        url={lnk.url}
                        openInNewTab={lnk.openInNewTab}
                        onNavigate={onNavigate}
                        className="flex items-center justify-between text-sm font-medium text-[#0F2942] hover:underline"
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </SafeLink>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`rounded-md border p-5 ${effectiveDark ? 'border-slate-800 bg-[#131C31]' : 'border-slate-200 bg-white'}`}>
                <h2 className={`text-sm font-bold uppercase tracking-wider ${effectiveDark ? 'text-slate-200' : 'text-[#0F2942]'}`}>
                  Category Index
                </h2>
                <div className="mt-3 flex flex-col gap-1.5">
                  {siteCategories.map((c) => {
                    const count = db.articles.filter(
                      (a) => a.siteIds.includes(site.id) && a.categoryId === c.id
                    ).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(c.id)}
                        className={`flex items-center justify-between rounded px-2 py-1.5 text-left text-sm ${effectiveDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
                      >
                        <span>{c.name}</span>
                        <span className="font-mono-tabular text-xs opacity-65">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>
          </div>
        ) : theme === 'tech' ? (
          /* Site 2 Layout: Dark Bento Tech Magazine */
          <div className="space-y-8">
            {leadArticle && (
              <ArticleCard
                article={leadArticle}
                site={site}
                category={categoryMap.get(leadArticle.categoryId)}
                theme={theme}
                isDark={isDark}
                featured
                layout="horizontal"
                onNavigate={onNavigate}
              />
            )}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {restArticles.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  site={site}
                  category={categoryMap.get(art.categoryId)}
                  theme={theme}
                  isDark={isDark}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ) : theme === 'culture' ? (
          /* Site 4 Layout: Spacious Curatorial 2-Column Magazine */
          <div className="space-y-10">
            {leadArticle && (
              <ArticleCard
                article={leadArticle}
                site={site}
                category={categoryMap.get(leadArticle.categoryId)}
                theme={theme}
                isDark={isDark}
                featured
                layout="horizontal"
                onNavigate={onNavigate}
              />
            )}
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {restArticles.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  site={site}
                  category={categoryMap.get(art.categoryId)}
                  theme={theme}
                  isDark={isDark}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ) : theme === 'sports' ? (
          /* Site 5 Layout: Dynamic Athletic 3-Column Sports Grid */
          <div className="space-y-8">
            {leadArticle && (
              <ArticleCard
                article={leadArticle}
                site={site}
                category={categoryMap.get(leadArticle.categoryId)}
                theme={theme}
                isDark={isDark}
                featured
                layout="horizontal"
                onNavigate={onNavigate}
              />
            )}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {restArticles.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  site={site}
                  category={categoryMap.get(art.categoryId)}
                  theme={theme}
                  isDark={isDark}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        ) : (
          /* Site 1 Layout: Classic Broadsheet Editorial Grid */
          <div className="space-y-8">
            {leadArticle && (
              <ArticleCard
                article={leadArticle}
                site={site}
                category={categoryMap.get(leadArticle.categoryId)}
                theme={theme}
                isDark={isDark}
                featured
                layout="horizontal"
                onNavigate={onNavigate}
              />
            )}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {restArticles.map((art) => (
                <ArticleCard
                  key={art.id}
                  article={art}
                  site={site}
                  category={categoryMap.get(art.categoryId)}
                  theme={theme}
                  isDark={isDark}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </div>
        )}

        {/* Featured Site Pages & Bindings strip (when not in finance sidebar) */}
        {theme !== 'finance' && (featuredPages.length > 0 || featuredBindings.length > 0) && (
          <section
            aria-label="Site pages"
            className={`mt-10 border-t pt-6 ${
              theme === 'tech' ? 'border-slate-800' : 'border-current/15'
            }`}
          >
            <h2 className="text-sm font-semibold uppercase tracking-wider opacity-70">
              Site Pages
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {featuredPages.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-lg border p-4 transition-colors ${
                    effectiveDark
                      ? 'border-slate-800 bg-[#131C31]'
                      : 'border-current/15 bg-white/70'
                  }`}
                >
                  <SafeLink
                    url={getPageRouteForSite(p, site)}
                    onNavigate={onNavigate}
                    className="inline-flex items-center gap-1.5 text-base font-bold underline-offset-4 hover:underline"
                  >
                    <span>{p.title}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </SafeLink>
                  {p.subtitle && <p className="mt-1 text-xs opacity-75">{p.subtitle}</p>}
                </div>
              ))}
            </div>
            {featuredBindings.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-4">
                {featuredBindings.map((b) => (
                  <SafeLink
                    key={b.id}
                    url={b.pageUrl}
                    onNavigate={onNavigate}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
                  >
                    <span>{b.pageName}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </SafeLink>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Google AdSense (Below News Slot — renders ONLY when enabled and configured) */}
        <GoogleAdSenseSlot
          config={db.adsenseConfig}
          siteId={site.id}
          theme={theme}
          isDark={isDark}
          placement="below-news"
        />

        {/* Subscription Section */}
        <div className="mt-12">
          <SubscriptionBox
            siteId={site.id}
            siteName={site.name}
            theme={theme}
            isDark={isDark}
            onSubscribed={onRefreshDb}
          />
        </div>

        {/* Google AdSense (Above Footer Slot — renders ONLY when enabled and configured) */}
        <GoogleAdSenseSlot
          config={db.adsenseConfig}
          siteId={site.id}
          theme={theme}
          isDark={isDark}
          placement="above-footer"
        />
      </main>

      {/* Clean Footer — ZERO admin links visible on public sites */}
      <footer
        className={`mt-12 border-t py-8 ${
          effectiveDark
            ? 'border-slate-800 bg-[#070B14] text-slate-400'
            : theme === 'sports'
            ? 'border-slate-800 bg-[#12151A] text-slate-300'
            : 'border-current/15 opacity-90'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold">{site.name}</p>
            <p className="mt-1 text-xs opacity-75">{site.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
            {footerPages.map((p) => (
              <SafeLink
                key={p.id}
                url={getPageRouteForSite(p, site)}
                onNavigate={onNavigate}
                className="underline-offset-4 hover:underline"
              >
                {p.title}
              </SafeLink>
            ))}
            {footerBindings.map((b) => (
              <SafeLink
                key={b.id}
                url={b.pageUrl}
                onNavigate={onNavigate}
                className="underline-offset-4 hover:underline"
              >
                {b.pageName}
              </SafeLink>
            ))}
            {site.navLinks.map((lnk) => (
              <SafeLink
                key={lnk.id}
                url={lnk.url}
                openInNewTab={lnk.openInNewTab}
                onNavigate={onNavigate}
                className="underline-offset-4 hover:underline"
              >
                {lnk.label}
              </SafeLink>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
