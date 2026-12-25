import { useCallback, useEffect, useState } from 'react';
import type { ColorMode } from '../types/cms';

const STORAGE_KEY = 'daily-dispatch-color-mode';

function readInitialMode(): ColorMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return 'light';
}

export function useColorMode() {
  const [colorMode, setColorMode] = useState<ColorMode>(readInitialMode);

  useEffect(() => {
    document.documentElement.dataset.colorMode = colorMode;
    try {
      window.localStorage.setItem(STORAGE_KEY, colorMode);
    } catch {
      // Ignore storage access errors
    }
  }, [colorMode]);

  const toggleColorMode = useCallback(() => {
    setColorMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    colorMode,
    isDark: colorMode === 'dark',
    setColorMode,
    toggleColorMode,
  };
}
