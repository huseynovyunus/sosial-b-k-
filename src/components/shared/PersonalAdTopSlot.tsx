import { ArrowUpRight } from 'lucide-react';
import type { PersonalAd, SiteTheme } from '../../types/cms';
import { sanitizeSafeUrl } from '../../lib/newsAlgorithms';
import { SafeLink } from './SafeLink';

interface PersonalAdTopSlotProps {
  ads: PersonalAd[];
  theme: SiteTheme;
  isDark?: boolean;
  onNavigate?: (path: string) => void;
}

export function PersonalAdTopSlot({ ads, theme, isDark = false, onNavigate }: PersonalAdTopSlotProps) {
  if (ads.length === 0) {
    return null;
  }

  const effectiveDark = isDark || theme === 'tech';

  const cardSurface = effectiveDark
    ? 'border-slate-700/80 bg-[#131C31] text-slate-100'
    : theme === 'editorial'
    ? 'border-stone-300 bg-white text-stone-900'
    : theme === 'finance'
    ? 'border-slate-200 bg-slate-50 text-[#0F2942]'
    : theme === 'culture'
    ? 'border-stone-300 bg-[#FBF9F4] text-stone-900'
    : 'border-slate-200 bg-white text-slate-900';

  const badgeStyle = effectiveDark
    ? theme === 'tech'
      ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
      : 'bg-red-500/15 text-red-300 border-red-500/30'
    : theme === 'editorial'
    ? 'bg-red-50 text-[#B91C1C] border-red-200'
    : theme === 'finance'
    ? 'bg-emerald-50 text-[#047857] border-emerald-200'
    : theme === 'culture'
    ? 'bg-[#EAE3D5] text-[#2D5A27] border-stone-300'
    : 'bg-amber-50 text-amber-800 border-amber-200';

  const ctaStyle =
    theme === 'tech'
      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
      : theme === 'editorial'
      ? 'bg-[#B91C1C] text-white hover:bg-red-800'
      : theme === 'finance'
      ? 'bg-[#047857] text-white hover:bg-emerald-800'
      : theme === 'culture'
      ? 'bg-[#2D5A27] text-white hover:bg-[#22461D]'
      : 'bg-[#F59E0B] text-slate-950 hover:bg-amber-400';

  return (
    <section
      aria-label="Sponsored promotions"
      data-testid="personal-ad-top-slot"
      className="mx-auto w-full max-w-7xl px-4 pt-5 sm:px-6"
    >
      <div className="space-y-3">
        {ads.map((ad) => {
          const safeImg = ad.imageUrl ? sanitizeSafeUrl(ad.imageUrl) : null;
          const isExternal = /^https?:\/\//i.test(ad.linkUrl);
          return (
            <div
              key={ad.id}
              data-testid={`personal-ad-${ad.id}`}
              className={`overflow-hidden rounded-lg border transition-colors ${cardSurface}`}
            >
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  {safeImg && (
                    <SafeLink
                      url={ad.linkUrl}
                      openInNewTab={isExternal}
                      onNavigate={onNavigate}
                      className="h-16 w-28 shrink-0 overflow-hidden rounded border border-current/10 bg-black/5 sm:h-20 sm:w-36"
                    >
                      <img
                        src={safeImg}
                        alt={ad.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </SafeLink>
                  )}
                  <div className="min-w-0 flex-1">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badgeStyle}`}
                    >
                      Sponsored
                    </span>
                    <h2 className="mt-1.5 text-base font-bold leading-snug sm:text-lg">
                      <SafeLink
                        url={ad.linkUrl}
                        openInNewTab={isExternal}
                        onNavigate={onNavigate}
                        className="underline-offset-4 hover:underline"
                      >
                        {ad.title}
                      </SafeLink>
                    </h2>
                    {ad.subtitle && (
                      <p className="mt-0.5 text-xs opacity-75 line-clamp-2 sm:text-sm">
                        {ad.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <SafeLink
                  url={ad.linkUrl}
                  openInNewTab={isExternal}
                  onNavigate={onNavigate}
                  className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${ctaStyle}`}
                >
                  <span>{ad.ctaLabel || 'Learn More'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </SafeLink>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
