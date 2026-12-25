import { Moon, Sun } from 'lucide-react';
import type { SiteTheme } from '../../types/cms';

interface ThemeToggleButtonProps {
  isDark: boolean;
  theme: SiteTheme;
  onToggle: () => void;
}

export function ThemeToggleButton({ isDark, theme, onToggle }: ThemeToggleButtonProps) {
  const isHeaderDark = isDark || theme === 'tech' || theme === 'sports';

  const buttonClass = isHeaderDark
    ? 'border-slate-700 bg-slate-800/80 text-amber-300 hover:bg-slate-700 hover:text-amber-200'
    : 'border-stone-300 bg-white/80 text-stone-700 hover:bg-stone-100 hover:text-stone-950';

  return (
    <button
      type="button"
      onClick={onToggle}
      data-testid="color-mode-toggle"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${buttonClass}`}
    >
      {isDark ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
