import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type { SiteTheme } from '../../types/cms';
import { sanitizeSafeUrl } from '../../lib/newsAlgorithms';

interface ArticleImageProps {
  imageUrl: string;
  caption: string;
  title: string;
  theme: SiteTheme;
  isDark?: boolean;
  aspectClass?: string;
}

export function ArticleImage({
  imageUrl,
  caption,
  title,
  theme,
  isDark = false,
  aspectClass = 'aspect-[16/10]',
}: ArticleImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeSafeUrl(imageUrl);
  const effectiveDark = isDark || theme === 'tech';

  const captionStyle = effectiveDark
    ? 'text-slate-400 border-slate-800 bg-slate-950/60 italic'
    : theme === 'editorial'
    ? 'text-stone-600 border-stone-200 bg-stone-50 font-editorial-body italic'
    : theme === 'culture'
    ? 'text-stone-600 border-stone-200/80 bg-[#ECE6DA]/60 italic'
    : theme === 'finance'
    ? 'text-slate-600 border-slate-200 bg-slate-50'
    : 'text-slate-600 border-slate-200 bg-slate-50';

  const fallbackBg = effectiveDark
    ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-slate-300'
    : theme === 'editorial'
    ? 'bg-gradient-to-br from-stone-200 to-stone-100 text-stone-700'
    : theme === 'culture'
    ? 'bg-gradient-to-br from-[#E7E0D3] to-[#D8CEBE] text-stone-700'
    : theme === 'finance'
    ? 'bg-gradient-to-br from-slate-100 to-emerald-50 text-slate-700'
    : 'bg-gradient-to-br from-slate-900 to-slate-800 text-amber-400';

  return (
    <figure className="overflow-hidden">
      <div className={`relative w-full overflow-hidden ${aspectClass} ${fallbackBg}`}>
        {safeSrc && !failed ? (
          <img
            src={safeSrc}
            alt={caption || title}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center">
            <ImageIcon className="h-8 w-8 opacity-60" aria-hidden="true" />
            <span className="max-w-xs text-sm font-medium opacity-80 line-clamp-2">{title}</span>
          </div>
        )}
      </div>
      <figcaption
        className={`border-t px-3.5 py-2 text-xs leading-relaxed ${captionStyle}`}
      >
        {caption || title}
      </figcaption>
    </figure>
  );
}
