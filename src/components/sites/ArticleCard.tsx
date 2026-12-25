import { ArrowUpRight } from 'lucide-react';
import type { Article, Category, SiteConfig, SiteTheme } from '../../types/cms';
import { formatEnDate, getArticleRouteForSite } from '../../lib/newsAlgorithms';
import { ArticleImage } from '../shared/ArticleImage';
import { SafeLink } from '../shared/SafeLink';

interface ArticleCardProps {
  article: Article;
  site?: SiteConfig;
  category?: Category;
  theme: SiteTheme;
  isDark?: boolean;
  featured?: boolean;
  layout?: 'vertical' | 'horizontal';
  onNavigate?: (path: string) => void;
}

export function ArticleCard({
  article,
  site,
  category,
  theme,
  isDark = false,
  featured = false,
  layout = 'vertical',
  onNavigate,
}: ArticleCardProps) {
  const articleUrl = getArticleRouteForSite(article, site);
  const isLong = article.content.length > 220;
  const effectiveDark = isDark || theme === 'tech';

  const cardSurface = effectiveDark
    ? 'bg-[#131C31] border border-slate-700/80 text-slate-100 rounded-xl'
    : theme === 'editorial'
    ? 'bg-white border border-stone-200 text-stone-900 rounded-lg shadow-sm'
    : theme === 'finance'
    ? 'bg-white border border-slate-200 text-slate-900 rounded-md'
    : theme === 'culture'
    ? 'bg-[#FBF9F4] border border-stone-200/90 text-stone-900 rounded-lg'
    : 'bg-white border border-slate-200 text-slate-900 rounded-lg shadow-sm';

  const titleClass = effectiveDark
    ? `${theme === 'editorial' ? 'font-editorial-serif' : theme === 'culture' ? 'font-culture-serif' : theme === 'sports' ? 'font-sports-display uppercase tracking-wide' : 'font-tech-display'} font-bold text-slate-50 ${featured ? 'text-2xl sm:text-3xl leading-tight' : 'text-xl leading-snug'}`
    : theme === 'editorial'
    ? `font-editorial-serif font-bold text-stone-950 ${featured ? 'text-2xl sm:text-3xl leading-tight' : 'text-xl leading-snug'}`
    : theme === 'finance'
    ? `font-bold text-[#0F2942] ${featured ? 'text-2xl sm:text-3xl leading-tight' : 'text-lg sm:text-xl leading-snug'}`
    : theme === 'culture'
    ? `font-culture-serif font-semibold text-stone-900 ${featured ? 'text-3xl sm:text-4xl leading-tight' : 'text-2xl leading-snug'}`
    : `font-sports-display font-bold uppercase tracking-wide text-slate-950 ${featured ? 'text-3xl sm:text-4xl leading-none' : 'text-2xl leading-tight'}`;

  const bodyClass = effectiveDark
    ? 'text-slate-300 text-sm sm:text-[15px] leading-relaxed'
    : theme === 'editorial'
    ? 'font-editorial-body text-stone-700 text-[15px] leading-relaxed'
    : theme === 'culture'
    ? 'font-culture-sans text-stone-700 text-sm sm:text-[15px] leading-relaxed'
    : 'text-slate-700 text-sm sm:text-[15px] leading-relaxed';

  const metaClass = effectiveDark
    ? theme === 'tech'
      ? 'text-sky-400/90'
      : 'text-red-400'
    : theme === 'editorial'
    ? 'text-[#B91C1C]'
    : theme === 'finance'
    ? 'text-[#047857]'
    : theme === 'culture'
    ? 'text-[#2D5A27]'
    : 'text-[#B45309]';

  const linkClass = effectiveDark
    ? theme === 'tech'
      ? 'text-sky-400 hover:text-sky-300 border-slate-700/80'
      : 'text-red-400 hover:text-red-300 border-slate-700/80'
    : theme === 'editorial'
    ? 'text-[#B91C1C] hover:text-red-900 border-stone-200'
    : theme === 'finance'
    ? 'text-[#047857] hover:text-emerald-900 border-slate-200'
    : theme === 'culture'
    ? 'text-[#2D5A27] hover:text-stone-900 border-stone-200'
    : 'text-slate-900 hover:text-amber-700 border-slate-200';

  const displayBody = isLong ? `${article.content.slice(0, 210).trimEnd()}...` : article.content;

  const isHorizontal = layout === 'horizontal';

  return (
    <article
      data-testid={`article-card-${article.id}`}
      className={`group flex overflow-hidden transition-colors ${cardSurface} ${
        isHorizontal ? 'flex-col lg:flex-row lg:items-stretch' : 'flex-col'
      }`}
    >
      {/* Image + Image Caption inside the same card */}
      <div className={isHorizontal ? 'lg:w-1/2 shrink-0' : 'w-full'}>
        <SafeLink url={articleUrl} onNavigate={onNavigate} className="block h-full">
          <ArticleImage
            imageUrl={article.imageUrl}
            caption={article.imageCaption}
            title={article.title}
            theme={theme}
            isDark={effectiveDark}
            aspectClass={
              theme === 'culture'
                ? 'aspect-[4/3]'
                : isHorizontal
                ? 'aspect-[16/10] lg:h-full lg:min-h-[260px]'
                : 'aspect-[16/10]'
            }
          />
        </SafeLink>
      </div>

      {/* Title + Article Body + Metadata + Transition Links inside the same card */}
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs">
            <span className={`font-semibold ${metaClass}`}>
              {category?.name ?? 'General'}
            </span>
            {article.isWeekly && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className={`font-semibold ${metaClass}`}>Weekly</span>
              </>
            )}
            {article.isBreaking && (
              <>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className={`font-semibold ${metaClass}`}>Breaking</span>
              </>
            )}
            <span aria-hidden="true" className="opacity-40">
              ·
            </span>
            <time dateTime={article.publishedAt} className="font-mono-tabular opacity-70">
              {formatEnDate(article.publishedAt)}
            </time>
          </div>

          <h3 className={`text-balance ${titleClass}`}>
            <SafeLink
              url={articleUrl}
              onNavigate={onNavigate}
              className="underline-offset-4 hover:underline"
            >
              {article.title}
            </SafeLink>
          </h3>

          <p className={`mt-3 ${bodyClass}`}>{displayBody}</p>

          <SafeLink
            url={articleUrl}
            onNavigate={onNavigate}
            className={`mt-3 inline-flex items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline ${metaClass}`}
          >
            <span>Read full article</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </SafeLink>
        </div>

        {/* Transition links (Keçid linkləri) */}
        {article.links.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-current/10 pt-3">
            {article.links.map((lnk) => (
              <SafeLink
                key={lnk.id}
                url={lnk.url}
                openInNewTab={lnk.openInNewTab}
                onNavigate={onNavigate}
                className={`inline-flex items-center gap-1 text-xs font-semibold underline-offset-4 hover:underline ${linkClass}`}
              >
                <span>{lnk.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </SafeLink>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
