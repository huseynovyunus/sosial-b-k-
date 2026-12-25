import { ArrowUpRight, CalendarDays } from 'lucide-react';
import type { Article, Category, SiteConfig, SiteTheme } from '../../types/cms';
import { formatEnDate, getArticleRouteForSite } from '../../lib/newsAlgorithms';
import { ArticleImage } from '../shared/ArticleImage';
import { SafeLink } from '../shared/SafeLink';

interface WeeklyNewsSectionProps {
  articles: Article[];
  site: SiteConfig;
  categoryMap: Map<string, Category>;
  theme: SiteTheme;
  isDark?: boolean;
  onNavigate?: (path: string) => void;
}

export function WeeklyNewsSection({
  articles,
  site,
  categoryMap,
  theme,
  isDark = false,
  onNavigate,
}: WeeklyNewsSectionProps) {
  // Strictly render nothing when there are no weekly articles
  if (articles.length === 0) {
    return null;
  }

  const primary = articles[0];
  const secondary = articles.slice(1);
  const effectiveDark = isDark || theme === 'tech';

  const cardSurface = effectiveDark
    ? 'border-slate-700/80 bg-[#131C31] text-slate-100 shadow-lg shadow-black/20'
    : theme === 'editorial'
    ? 'border-stone-300 bg-white text-stone-900 shadow-sm'
    : theme === 'finance'
    ? 'border-slate-200 bg-white text-slate-900 shadow-sm'
    : theme === 'culture'
    ? 'border-stone-300/90 bg-[#FBF9F4] text-stone-900 shadow-sm'
    : 'border-slate-200 bg-white text-slate-900 shadow-sm';

  const accentBadge = effectiveDark
    ? theme === 'tech'
      ? 'border-sky-500/30 bg-sky-500/15 text-sky-300'
      : 'border-red-500/30 bg-red-500/15 text-red-300'
    : theme === 'finance'
    ? 'border-emerald-200 bg-emerald-50 text-[#047857]'
    : theme === 'culture'
    ? 'border-stone-300 bg-[#EAE3D5] text-[#2D5A27]'
    : theme === 'sports'
    ? 'border-amber-300 bg-amber-50 text-amber-800'
    : 'border-red-200 bg-red-50 text-[#B91C1C]';

  const accentText = effectiveDark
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

  const titleFont =
    theme === 'editorial'
      ? 'font-editorial-serif'
      : theme === 'tech'
      ? 'font-tech-display'
      : theme === 'culture'
      ? 'font-culture-serif'
      : theme === 'sports'
      ? 'font-sports-display uppercase tracking-wide'
      : '';

  const primaryUrl = getArticleRouteForSite(primary, site);
  const primaryCategory = categoryMap.get(primary.categoryId);
  const primaryExcerpt =
    primary.content.length > 260
      ? `${primary.content.slice(0, 250).trimEnd()}...`
      : primary.content;

  return (
    <section
      aria-labelledby="weekly-news-heading"
      data-testid="weekly-news-section"
      className="mb-10"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${accentBadge}`}
            aria-hidden="true"
          >
            <CalendarDays className="h-4 w-4" />
          </span>
          <div>
            <h2
              id="weekly-news-heading"
              className={`text-sm font-bold uppercase tracking-wider ${accentText}`}
            >
              Weekly Edition
            </h2>
            <p className={`text-xs ${effectiveDark ? 'text-slate-400' : 'opacity-65'}`}>
              Featured weekly news article
            </p>
          </div>
        </div>
      </div>

      {/* Primary Weekly Feature Card */}
      <article
        data-testid={`weekly-card-${primary.id}`}
        className={`group overflow-hidden rounded-xl border transition-colors ${cardSurface}`}
      >
        <div className="flex flex-col lg:flex-row lg:items-stretch">
          {primary.imageUrl && (
            <div className="shrink-0 lg:w-[46%]">
              <SafeLink url={primaryUrl} onNavigate={onNavigate} className="block h-full">
                <ArticleImage
                  imageUrl={primary.imageUrl}
                  caption={primary.imageCaption}
                  title={primary.title}
                  theme={theme}
                  isDark={effectiveDark}
                  aspectClass="aspect-[16/10] lg:h-full lg:min-h-[280px]"
                />
              </SafeLink>
            </div>
          )}

          <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${accentBadge}`}
                >
                  Weekly Feature
                </span>
                {primaryCategory && (
                  <span className={`font-semibold ${accentText}`}>{primaryCategory.name}</span>
                )}
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <time dateTime={primary.publishedAt} className="font-mono-tabular opacity-70">
                  {formatEnDate(primary.publishedAt)}
                </time>
              </div>

              <h3
                className={`text-balance text-2xl font-bold leading-tight sm:text-3xl ${titleFont}`}
              >
                <SafeLink
                  url={primaryUrl}
                  onNavigate={onNavigate}
                  className="underline-offset-4 hover:underline"
                >
                  {primary.title}
                </SafeLink>
              </h3>

              <p
                className={`mt-3 text-sm leading-relaxed sm:text-[15px] ${
                  effectiveDark ? 'text-slate-300' : 'opacity-80'
                } ${theme === 'editorial' ? 'font-editorial-body' : ''}`}
              >
                {primaryExcerpt}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-current/10 pt-4">
              <SafeLink
                url={primaryUrl}
                onNavigate={onNavigate}
                className={`inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline ${accentText}`}
              >
                <span>Read weekly article</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </SafeLink>
              {primary.links.map((lnk) => (
                <SafeLink
                  key={lnk.id}
                  url={lnk.url}
                  openInNewTab={lnk.openInNewTab}
                  onNavigate={onNavigate}
                  className="inline-flex items-center gap-1 text-xs font-medium opacity-75 underline-offset-4 hover:opacity-100 hover:underline"
                >
                  <span>{lnk.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </SafeLink>
              ))}
            </div>
          </div>
        </div>
      </article>

      {/* Additional Weekly Articles (if more than one exists) */}
      {secondary.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {secondary.map((art) => {
            const url = getArticleRouteForSite(art, site);
            const cat = categoryMap.get(art.categoryId);
            const excerpt =
              art.content.length > 150 ? `${art.content.slice(0, 145).trimEnd()}...` : art.content;
            return (
              <article
                key={art.id}
                data-testid={`weekly-card-${art.id}`}
                className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${cardSurface}`}
              >
                {art.imageUrl && (
                  <SafeLink url={url} onNavigate={onNavigate} className="block">
                    <ArticleImage
                      imageUrl={art.imageUrl}
                      caption={art.imageCaption}
                      title={art.title}
                      theme={theme}
                      isDark={effectiveDark}
                      aspectClass="aspect-[16/9]"
                    />
                  </SafeLink>
                )}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${accentBadge}`}
                      >
                        Weekly
                      </span>
                      {cat && <span className={`font-semibold ${accentText}`}>{cat.name}</span>}
                      <span aria-hidden="true" className="opacity-40">
                        ·
                      </span>
                      <time dateTime={art.publishedAt} className="font-mono-tabular opacity-70">
                        {formatEnDate(art.publishedAt)}
                      </time>
                    </div>
                    <h3 className={`text-lg font-bold leading-snug ${titleFont}`}>
                      <SafeLink
                        url={url}
                        onNavigate={onNavigate}
                        className="underline-offset-4 hover:underline"
                      >
                        {art.title}
                      </SafeLink>
                    </h3>
                    <p
                      className={`mt-2 text-sm leading-relaxed ${
                        effectiveDark ? 'text-slate-300' : 'opacity-80'
                      }`}
                    >
                      {excerpt}
                    </p>
                  </div>
                  <SafeLink
                    url={url}
                    onNavigate={onNavigate}
                    className={`mt-4 inline-flex items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline ${accentText}`}
                  >
                    <span>Read full article</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </SafeLink>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
