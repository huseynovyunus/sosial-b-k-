import type {
  AdSenseConfig,
  Article,
  Category,
  CmsDatabase,
  PageBinding,
  PersonalAd,
  SiteConfig,
  SitePage,
  Subscriber,
  TickerItem,
  TransitionLink,
  ViewStats,
} from '../types/cms';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : 'Server xətası baş verdi.');
  }
  return data as T;
}

export function fetchBootstrap(): Promise<CmsDatabase> {
  return requestJson<CmsDatabase>('/api/bootstrap');
}

export function uploadImageDataUrl(dataUrl: string, filename: string): Promise<{ url: string }> {
  return requestJson<{ url: string }>('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, filename }),
  });
}

export interface ArticlePayload {
  title: string;
  content: string;
  imageUrl: string;
  imageCaption: string;
  categoryId: string;
  siteIds: string[];
  targetSiteQuery?: string;
  links: TransitionLink[];
  isBreaking: boolean;
  showInTicker: boolean;
  isWeekly?: boolean;
  publishedAt?: string;
}

export function createArticle(payload: ArticlePayload): Promise<Article> {
  return requestJson<Article>('/api/articles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateArticle(id: string, payload: Partial<ArticlePayload>): Promise<Article> {
  return requestJson<Article>(`/api/articles/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteArticle(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createCategory(name: string): Promise<Category> {
  return requestJson<Category>('/api/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
}

export function updateCategory(id: string, name: string): Promise<Category> {
  return requestJson<Category>(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

export function deleteCategory(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface CreateSitePayload {
  name: string;
  slug?: string;
  customLink?: string;
  theme: SiteConfig['theme'];
  tagline?: string;
  description?: string;
}

export function createSite(payload: CreateSitePayload): Promise<SiteConfig> {
  return requestJson<SiteConfig>('/api/sites', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateSiteConfig(
  id: string,
  payload: Partial<
    Pick<SiteConfig, 'name' | 'slug' | 'customLink' | 'theme' | 'tagline' | 'description' | 'navLinks'>
  >
): Promise<SiteConfig> {
  return requestJson<SiteConfig>(`/api/sites/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteSite(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/sites/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface TickerPayload {
  text: string;
  linkUrl?: string;
  siteIds: string[];
  targetSiteQuery?: string;
  isActive: boolean;
}

export function createTickerItem(payload: TickerPayload): Promise<TickerItem> {
  return requestJson<TickerItem>('/api/ticker', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateTickerItem(id: string, payload: Partial<TickerPayload>): Promise<TickerItem> {
  return requestJson<TickerItem>(`/api/ticker/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteTickerItem(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/ticker/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface PageBindingPayload {
  pageName: string;
  pageUrl: string;
  siteId?: string;
  siteNameOrLink?: string;
  placement: 'header' | 'footer' | 'featured';
}

export function createPageBinding(payload: PageBindingPayload): Promise<PageBinding> {
  return requestJson<PageBinding>('/api/bindings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deletePageBinding(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/bindings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface PagePayload {
  title: string;
  slug?: string;
  customLink?: string;
  subtitle?: string;
  content: string;
  imageUrl?: string;
  imageCaption?: string;
  siteIds: string[];
  targetSiteQuery?: string;
  placement: 'header' | 'footer' | 'featured';
  links: TransitionLink[];
}

export function createPage(payload: PagePayload): Promise<SitePage> {
  return requestJson<SitePage>('/api/pages', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePage(id: string, payload: Partial<PagePayload>): Promise<SitePage> {
  return requestJson<SitePage>(`/api/pages/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deletePage(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/pages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function subscribeToSite(payload: {
  siteId: string;
  email: string;
  name?: string;
}): Promise<{ subscriber: Subscriber; alreadySubscribed: boolean }> {
  return requestJson<{ subscriber: Subscriber; alreadySubscribed: boolean }>('/api/subscribers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteSubscriber(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/subscribers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

const RECENT_VIEW_TIMESTAMPS = new Map<string, number>();

export function recordView(payload: {
  type: 'site' | 'page' | 'article';
  siteId?: string;
  pageId?: string;
  articleId?: string;
}): Promise<{ viewStats: ViewStats } | null> {
  const dedupeKey = `${payload.type}:${payload.siteId ?? ''}:${payload.pageId ?? ''}:${payload.articleId ?? ''}`;
  const now = Date.now();
  const prev = RECENT_VIEW_TIMESTAMPS.get(dedupeKey) ?? 0;
  if (now - prev < 1000) {
    return Promise.resolve(null);
  }
  RECENT_VIEW_TIMESTAMPS.set(dedupeKey, now);
  return requestJson<{ viewStats: ViewStats }>('/api/views', {
    method: 'POST',
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => null);
}

export function resetViewStats(): Promise<{ viewStats: ViewStats }> {
  return requestJson<{ viewStats: ViewStats }>('/api/views/reset', {
    method: 'POST',
  });
}

export interface PersonalAdPayload {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  linkUrl: string;
  ctaLabel?: string;
  siteIds: string[];
  targetSiteQuery?: string;
  isActive: boolean;
}

export function createPersonalAd(payload: PersonalAdPayload): Promise<PersonalAd> {
  return requestJson<PersonalAd>('/api/ads/personal', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePersonalAd(id: string, payload: Partial<PersonalAdPayload>): Promise<PersonalAd> {
  return requestJson<PersonalAd>(`/api/ads/personal/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deletePersonalAd(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/ads/personal/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function updateAdSenseConfig(payload: AdSenseConfig): Promise<AdSenseConfig> {
  return requestJson<AdSenseConfig>('/api/ads/adsense', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
