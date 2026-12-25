import type { ResolvedTickerEntry } from '../../lib/newsAlgorithms';
import type { SiteTheme } from '../../types/cms';
import { SafeLink } from './SafeLink';

interface MovingTickerProps {
  items: ResolvedTickerEntry[];
  theme: SiteTheme;
  onNavigate?: (path: string) => void;
}

export function MovingTicker({ items, theme, onNavigate }: MovingTickerProps) {
  if (items.length === 0) return null;

  const wrapperClass =
    theme === 'editorial'
      ? 'bg-[#B91C1C] text-white border-y border-red-900/30'
      : theme === 'tech'
      ? 'bg-[#0F172A] text-sky-300 border-y border-sky-500/20'
      : theme === 'finance'
      ? 'bg-[#0F2942] text-emerald-300 border-y border-slate-700'
      : theme === 'culture'
      ? 'bg-[#2D5A27] text-[#F5EFE6] border-y border-[#1F3F1B]'
      : 'bg-[#F59E0B] text-slate-950 border-y border-amber-600/30';

  const labelClass =
    theme === 'sports'
      ? 'bg-slate-950 text-amber-400'
      : theme === 'tech'
      ? 'bg-sky-500 text-slate-950'
      : theme === 'finance'
      ? 'bg-emerald-500 text-slate-950'
      : theme === 'culture'
      ? 'bg-[#1D3B19] text-[#F5EFE6]'
      : 'bg-red-950 text-white';

  const repeated = [...items, ...items];

  return (
    <div
      className={`marquee-container relative flex items-center overflow-hidden text-xs sm:text-sm ${wrapperClass}`}
      aria-label="Breaking news ticker"
      data-testid="moving-ticker"
    >
      <div
        className={`z-10 shrink-0 px-3.5 py-2 font-semibold tracking-wide whitespace-nowrap ${labelClass}`}
      >
        Breaking News
      </div>
      <div className="flex-1 overflow-hidden py-2">
        <div className="marquee-track items-center gap-8 px-4">
          {repeated.map((entry, idx) => (
            <div key={`${entry.id}-${idx}`} className="flex items-center gap-8 whitespace-nowrap">
              {entry.linkUrl ? (
                <SafeLink
                  url={entry.linkUrl}
                  onNavigate={onNavigate}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {entry.text}
                </SafeLink>
              ) : (
                <span className="font-medium">{entry.text}</span>
              )}
              <span aria-hidden="true" className="opacity-45">
                /
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
