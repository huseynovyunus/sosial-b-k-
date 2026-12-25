import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react';
import type { Article, CmsDatabase, SiteConfig } from '../../types/cms';
import { recordView } from '../../lib/api';
import {
  filterArticlesBySiteAndCategory,
  formatEnDate,
  getActivePersonalAdsForSite,
  getArticleRouteForSite,
  getPageRouteForSite,
  getPagesForSite,
  getTickerItemsForSite,
} from '../../lib/newsAlgorithms';
import { useColorMode } from '../../lib/useColorMode';
import { ArticleImage } from '../shared/ArticleImage';
import { GoogleAdSenseSlot } from '../shared/GoogleAdSenseSlot';
import { MovingTicker } from '../shared/MovingTicker';
import { PersonalAdTopSlot } from '../shared/PersonalAdTopSlot';
import { SafeLink } from '../shared/SafeLink';
import { SubscriptionBox } from '../shared/SubscriptionBox';
import { ThemeToggleButton } from '../shared/ThemeToggleButton';

interface ArticleDetailViewProps {
  article: Article;
  site: SiteConfig;
  db: CmsDatabase;
  onNavigate: (path: string) => void;
  onRefreshDb: () => void;
}

export function ArticleDetailView({
  article,
  site,
  db,
  onNavigate,
  onRefreshDb,
}: ArticleDetailViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggleColorMode } = useColorMode();

  useEffect(() => {
    document.title = `${article.title} — ${site.name}`;
    void recordView({ type: 'article', siteId: site.id, articleId: article.id });
  }, [article.id, article.title, site.id, site.name]);

  const siteHomePath = site.customLink || `/site/${site.slug}`;
  const theme = site.theme;
  const effectiveDark = isDark || theme === 'tech';

  const category = useMemo(
    () => db.categories.find((c) => c.id === article.categoryId),
    [db.categories, article.categoryId]
  );

  const tickerEntries = useMemo(
    () => getTickerItemsForSite(db.tickerItems, db.articles, site.id),
    [db.tickerItems, db.articles, site.id]
  );

  const sitePages = useMemo(() => getPagesForSite(db.pages, site.id), [db.pages, site.id]);
  const activePersonalAds = useMemo(
    () => getActivePersonalAdsForSite(db.personalAds, site.id),
    [db.personalAds, site.id]
  );
  const headerPages = sitePages.filter((p) => p.placement === 'header');
  const footerPages = sitePages.filter((p) => p.placement === 'footer');

  const siteBindings = useMemo(
    () => db.pageBindings.filter((b) => b.siteId === site.id),
    [db.pageBindings, site.id]
  );
  const headerBindings = siteBindings.filter((b) => b.placement === 'header');
  const footerBindings = siteBindings.filter((b) => b.placement === 'footer');

  const otherArticles = useMemo(
    () =>
      filterArticlesBySiteAndCategory(db.articles, site.id)
        .filter((a) => a.id !== article.id)
        .slice(0, 5),
    [db.articles, site.id, article.id]
  );

  const combinedNavLinks = [
    ...site.navLinks.map((l) => ({
      id: l.id,
      label: l.label,
      url: l.url.startsWith('#') ? `${siteHomePath}${l.url}` : l.url,
      openInNewTab: l.openInNewTab,
    })),
    ...headerPages.map((p) => ({
      id: p.id,
      label: p.title,
      url: getPageRouteForSite(p, site),
      openInNewTab: false,
    })),
    ...headerBindings.map((b) => ({
      id: b.id,
      label: b.pageName,
      url: b.pageUrl,
      openInNewTab: false,
    })),
  ].slice(0, 5);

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

  const cardSurface = effectiveDark
    ? 'bg-[#131C31] border border-slate-700/80 text-slate-100 rounded-xl'
    : theme === 'editorial'
    ? 'bg-white border border-stone-200 text-stone-900 rounded-lg shadow-sm'
    : theme === 'finance'
    ? 'bg-white border border-slate-200 text-slate-900 rounded-md'
    : theme === 'culture'
    ? 'bg-[#FBF9F4] border border-stone-200/90 text-stone-900 rounded-lg'
    : 'bg-white border border-slate-200 text-slate-900 rounded-lg shadow-sm';

  const accentTextClass = effectiveDark
    ? theme === 'tech'
      ? 'text-sky-400'
      : 'text-red-400'
    : theme === 'editorial'
    ? 'text-[#B91C1C]'
    : theme === 'finance'
    ? 'text-[#047857]'
    : theme === 'culture'
    ? 'text-[#2D5A27]'
    : 'text-[#B45309]';

  const titleClass = effectiveDark
    ? `${theme === 'editorial' ? 'font-editorial-serif' : theme === 'culture' ? 'font-culture-serif' : theme === 'sports' ? 'font-sports-display uppercase tracking-wide' : 'font-tech-display'} text-3xl sm:text-4xl font-bold text-slate-50 leading-tight`
    : theme === 'editorial'
    ? 'font-editorial-serif text-3xl sm:text-4xl font-bold text-stone-950 leading-tight'
    : theme === 'finance'
    ? 'text-3xl sm:text-4xl font-bold text-[#0F2942] leading-tight'
    : theme === 'culture'
    ? 'font-culture-serif text-3xl sm:text-5xl font-semibold text-stone-900 leading-tight'
    : 'font-sports-display text-3xl sm:text-5xl font-bold uppercase tracking-wide text-slate-950 leading-none';

  const paragraphs = article.content
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className={`min-h-screen flex flex-col transition-colors ${pageBg}`} data-site-theme={theme} data-color-mode={isDark ? 'dark' : 'light'}>
      <header className={`sticky top-0 z-30 ${headerClass}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <SafeLink
            url={siteHomePath}
            onNavigate={onNavigate}
            className={`whitespace-nowrap shrink-0 ${brandClass}`}
          >
            {site.name}
          </SafeLink>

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
            <SafeLink
              url={siteHomePath}
              onNavigate={(p) => {
                setMobileMenuOpen(false);
                onNavigate(p);
              }}
              className="py-2 text-sm font-medium"
            >
              Home
            </SafeLink>
            {combinedNavLinks.map((lnk) => (
              <SafeLink
                key={lnk.id}
                url={lnk.url}
                openInNewTab={lnk.openInNewTab}
                onNavigate={(p) => {
                  setMobileMenuOpen(false);
                  onNavigate(p);
                }}
                className="py-2 text-sm font-medium"
              >
                {lnk.label}
              </SafeLink>
            ))}
          </nav>
        )}
      </header>

      <MovingTicker items={tickerEntries} theme={theme} onNavigate={onNavigate} />

      <PersonalAdTopSlot ads={activePersonalAds} theme={theme} isDark={isDark} onNavigate={onNavigate} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-6">
          <SafeLink
            url={siteHomePath}
            onNavigate={onNavigate}
            className={`inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${accentTextClass}`}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{site.name} — Back to all news</span>
          </SafeLink>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Full Article Reading Card */}
          <div className="lg:col-span-8">
            <article className={`overflow-hidden ${cardSurface}`} data-testid={`article-detail-${article.id}`}>
              {article.imageUrl && (
                <ArticleImage
                  imageUrl={article.imageUrl}
                  caption={article.imageCaption}
                  title={article.title}
                  theme={theme}
                  isDark={isDark}
                  aspectClass="aspect-[16/9]"
                />
              )}

              <div className="p-6 sm:p-8">
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className={`font-semibold ${accentTextClass}`}>
                    {category?.name ?? 'General'}
                  </span>
                  {article.isWeekly && (
                    <>
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <span className={`font-semibold ${accentTextClass}`}>Weekly Feature</span>
                    </>
                  )}
                  {article.isBreaking && (
                    <>
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <span className={`font-semibold ${accentTextClass}`}>Breaking</span>
                    </>
                  )}
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <time dateTime={article.publishedAt} className="font-mono-tabular opacity-70">
                    {formatEnDate(article.publishedAt)}
                  </time>
                </div>

                <h1 className={`text-balance ${titleClass}`}>{article.title}</h1>

                <div className="mt-6 space-y-4 text-base leading-relaxed opacity-90 sm:text-[17px]">
                  {paragraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>

                {article.links.length > 0 && (
                  <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-current/15 pt-5">
                    {article.links.map((lnk) => (
                      <SafeLink
                        key={lnk.id}
                        url={lnk.url}
                        openInNewTab={lnk.openInNewTab}
                        onNavigate={onNavigate}
                        className={`inline-flex items-center gap-1 text-sm font-semibold underline-offset-4 hover:underline ${accentTextClass}`}
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </SafeLink>
                    ))}
                  </div>
                )}
              </div>
            </article>
          </div>

          {/* Sidebar: Other Articles & Site Pages */}
          <aside className="space-y-6 lg:col-span-4">
            {otherArticles.length > 0 && (
              <section className={`p-5 ${cardSurface}`}>
                <h2 className="text-sm font-bold uppercase tracking-wider opacity-80">
                  More Latest News
                </h2>
                <ul className="mt-4 divide-y divide-current/10">
                  {otherArticles.map((art) => (
                    <li key={art.id} className="py-3 first:pt-0 last:pb-0">
                      <time
                        dateTime={art.publishedAt}
                        className="block font-mono-tabular text-[11px] opacity-65"
                      >
                        {formatEnDate(art.publishedAt)}
                      </time>
                      <SafeLink
                        url={getArticleRouteForSite(art, site)}
                        onNavigate={onNavigate}
                        className="mt-1 block text-sm font-semibold leading-snug underline-offset-4 hover:underline"
                      >
                        {art.title}
                      </SafeLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {sitePages.length > 0 && (
              <section className={`p-5 ${cardSurface}`}>
                <h2 className="text-sm font-bold uppercase tracking-wider opacity-80">
                  {site.name} — Pages
                </h2>
                <ul className="mt-4 divide-y divide-current/10">
                  {sitePages.map((p) => (
                    <li key={p.id} className="py-2.5 first:pt-0 last:pb-0">
                      <SafeLink
                        url={getPageRouteForSite(p, site)}
                        onNavigate={onNavigate}
                        className={`flex items-center justify-between gap-2 text-sm font-semibold underline-offset-4 hover:underline ${accentTextClass}`}
                      >
                        <span>{p.title}</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </SafeLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>

        <GoogleAdSenseSlot
          config={db.adsenseConfig}
          siteId={site.id}
          theme={theme}
          isDark={isDark}
          placement="below-news"
        />

        <div className="mt-12">
          <SubscriptionBox
            siteId={site.id}
            siteName={site.name}
            theme={theme}
            isDark={isDark}
            onSubscribed={onRefreshDb}
          />
        </div>

        <GoogleAdSenseSlot
          config={db.adsenseConfig}
          siteId={site.id}
          theme={theme}
          isDark={isDark}
          placement="above-footer"
        />
      </main>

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
            <SafeLink
              url={siteHomePath}
              onNavigate={onNavigate}
              className="underline-offset-4 hover:underline"
            >
              Home
            </SafeLink>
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
          </div>
        </div>
      </footer>
    </div>
  );
}
