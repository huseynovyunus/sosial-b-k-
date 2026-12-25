import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/admin/AdminPanel';
import { ConnectApp } from './components/connect/ConnectApp';
import { ArticleDetailView } from './components/sites/ArticleDetailView';
import { FiveSitesView } from './components/sites/FiveSitesView';
import { PageDetailView } from './components/sites/PageDetailView';
import { fetchBootstrap } from './lib/api';
import { resolvePageAndSiteFromPath } from './lib/newsAlgorithms';
import type { CmsDatabase } from './types/cms';

function getCurrentPath(): string {
  return window.location.pathname || '/';
}

function isConnectPath(pathname: string): boolean {
  return pathname === '/' || pathname === '/24connect' || pathname === '/connect';
}

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname === '/panel';
}

export default function App() {
  const [path, setPath] = useState<string>(getCurrentPath);
  const [db, setDb] = useState<CmsDatabase | null>(null);
  const [loading, setLoading] = useState(() => !isConnectPath(getCurrentPath()));
  const [error, setError] = useState<string | null>(null);

  const loadDb = useCallback(async () => {
    try {
      const data = await fetchBootstrap();
      setDb(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Məlumatlar yüklənmədi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isConnectPath(path) && !db) {
      setLoading(true);
      void loadDb();
    }
  }, [path, db, loadDb]);

  useEffect(() => {
    const connect = isConnectPath(path);
    const admin = isAdminPath(path);
    document.documentElement.lang = connect || admin ? 'az' : 'en';
    if (connect) {
      document.title = '24Connect — Fikrinizi paylaşın, müzakirəyə qoşulun!';
    } else if (admin) {
      document.title = 'İdarəetmə Paneli — Daily Dispatch CMS';
    }
  }, [path]);

  useEffect(() => {
    const onPopState = () => {
      const next = getCurrentPath();
      setPath(next);
      if (isAdminPath(next)) {
        void loadDb();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [loadDb]);

  const navigate = useCallback(
    (nextPath: string) => {
      const normalized = nextPath.startsWith('/') ? nextPath : `/${nextPath}`;
      if (normalized !== window.location.pathname) {
        window.history.pushState({}, '', normalized);
        setPath(normalized);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (isAdminPath(normalized)) {
          void loadDb();
        }
      }
    },
    [loadDb]
  );

  // Primary text-based social network view: 24Connect
  if (isConnectPath(path)) {
    return <ConnectApp onNavigate={navigate} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-700">
        <p className="text-sm font-medium">Yüklənir...</p>
      </div>
    );
  }

  if (error || !db) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center text-slate-900">
        <p className="text-base font-semibold text-red-700">{error ?? 'Məlumat bazası əlçatan deyil.'}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadDb();
          }}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
        >
          Yenidən cəhd et
        </button>
      </div>
    );
  }

  // Standalone public site, page & article views (completely separate with zero panel UI)
  if (!isAdminPath(path)) {
    const match = resolvePageAndSiteFromPath(db.sites, db.pages ?? [], path, db.articles ?? []);
    if (match.article && match.site) {
      return (
        <ArticleDetailView
          article={match.article}
          site={match.site}
          db={db}
          onNavigate={navigate}
          onRefreshDb={loadDb}
        />
      );
    }
    if (match.page && match.site) {
      return (
        <PageDetailView
          page={match.page}
          site={match.site}
          db={db}
          onNavigate={navigate}
          onRefreshDb={loadDb}
        />
      );
    }
    if (match.site) {
      return (
        <FiveSitesView
          site={match.site}
          db={db}
          onNavigate={navigate}
          onRefreshDb={loadDb}
        />
      );
    }
  }

  // Central Multi-Site Management Panel at /admin (and /panel)
  return <AdminPanel db={db} onRefreshDb={loadDb} onNavigate={navigate} />;
}
