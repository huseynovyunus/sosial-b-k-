import { useEffect, useRef } from 'react';
import type { AdSenseConfig, SiteTheme } from '../../types/cms';
import { normalizeAdSenseClientId, shouldRenderAdSenseForSite } from '../../lib/newsAlgorithms';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface GoogleAdSenseSlotProps {
  config?: AdSenseConfig;
  siteId: string;
  theme: SiteTheme;
  isDark?: boolean;
  placement: AdSenseConfig['placement'];
}

export function GoogleAdSenseSlot({
  config,
  siteId,
  theme,
  isDark = false,
  placement,
}: GoogleAdSenseSlotProps) {
  const pushedKeyRef = useRef<string>('');

  const visible = Boolean(
    config && config.placement === placement && shouldRenderAdSenseForSite(config, siteId)
  );
  const clientId = config ? normalizeAdSenseClientId(config.clientId) : '';
  const slotId = config ? config.slotId.trim() : '';
  const format = config?.format ?? 'auto';

  useEffect(() => {
    if (!visible || !clientId || !slotId) return;

    const scriptId = 'google-adsense-script';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.async = true;
      scriptEl.crossOrigin = 'anonymous';
      scriptEl.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        clientId
      )}`;
      document.head.appendChild(scriptEl);
    }

    const pushKey = `${clientId}:${slotId}:${placement}:${siteId}`;
    if (pushedKeyRef.current !== pushKey) {
      pushedKeyRef.current = pushKey;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore adblocker or script-loading errors cleanly
      }
    }
  }, [visible, clientId, slotId, placement, siteId]);

  if (!visible || !config) {
    return null;
  }

  const containerClass =
    isDark || theme === 'tech'
      ? 'border-slate-800 bg-[#131C31]/70 text-slate-400'
      : 'border-current/15 bg-black/[0.02] text-current/60';

  return (
    <aside
      aria-label="Advertisement"
      data-testid={`adsense-slot-${placement}`}
      className={`my-8 rounded-lg border p-3 text-center ${containerClass}`}
    >
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest opacity-70">
        Advertisement
      </p>
      <div className="min-h-[90px] w-full overflow-hidden">
        <ins
          className="adsbygoogle block"
          style={{ display: 'block' }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
