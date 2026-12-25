export type SiteTheme = 'editorial' | 'tech' | 'finance' | 'culture' | 'sports';
export type ColorMode = 'light' | 'dark';

export interface TransitionLink {
  id: string;
  label: string;
  url: string;
  openInNewTab?: boolean;
}

export interface SiteConfig {
  id: string;
  name: string;
  slug: string;
  customLink: string;
  tagline: string;
  description: string;
  theme: SiteTheme;
  navLinks: TransitionLink[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface Article {
  id: string;
  title: string;
  content: string;
  imageUrl: string;
  imageCaption: string;
  categoryId: string;
  siteIds: string[];
  links: TransitionLink[];
  isBreaking: boolean;
  showInTicker: boolean;
  isWeekly?: boolean;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface TickerItem {
  id: string;
  text: string;
  linkUrl?: string;
  siteIds: string[];
  publishedAt: string;
  isActive: boolean;
}

export interface PageBinding {
  id: string;
  pageName: string;
  pageUrl: string;
  siteId: string;
  placement: 'header' | 'footer' | 'featured';
  createdAt: string;
}

export interface SitePage {
  id: string;
  title: string;
  slug: string;
  customLink: string;
  subtitle: string;
  content: string;
  imageUrl: string;
  imageCaption: string;
  siteIds: string[];
  placement: 'header' | 'footer' | 'featured';
  links: TransitionLink[];
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  name: string;
  siteId: string;
  subscribedAt: string;
}

export interface ViewStats {
  totalViews: number;
  siteViews: Record<string, number>;
  pageViews: Record<string, number>;
  articleViews: Record<string, number>;
  dailyViews: Record<string, number>;
  lastViewedAt?: string;
}

export interface PersonalAd {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  linkUrl: string;
  ctaLabel?: string;
  siteIds: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdSenseConfig {
  enabled: boolean;
  clientId: string;
  slotId: string;
  format: 'auto' | 'horizontal' | 'rectangle';
  placement: 'below-news' | 'above-footer';
  siteIds: string[];
  updatedAt?: string;
}

export interface CmsDatabase {
  sites: SiteConfig[];
  categories: Category[];
  articles: Article[];
  tickerItems: TickerItem[];
  pageBindings: PageBinding[];
  pages: SitePage[];
  subscribers: Subscriber[];
  viewStats: ViewStats;
  personalAds?: PersonalAd[];
  adsenseConfig?: AdSenseConfig;
}
