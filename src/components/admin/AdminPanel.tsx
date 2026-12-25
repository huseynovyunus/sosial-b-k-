import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Copy,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderPlus,
  Link2,
  Megaphone,
  Newspaper,
  Plus,
  Radio,
  RotateCcw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import type {
  AdSenseConfig,
  Article,
  Category,
  CmsDatabase,
  PersonalAd,
  SiteConfig,
  SitePage,
  SiteTheme,
  TickerItem,
  TransitionLink,
} from '../../types/cms';
import {
  createArticle,
  createCategory,
  createPage,
  createPageBinding,
  createPersonalAd,
  createSite,
  createTickerItem,
  deleteArticle,
  deleteCategory,
  deletePage,
  deletePageBinding,
  deletePersonalAd,
  deleteSite,
  deleteSubscriber,
  deleteTickerItem,
  resetViewStats,
  updateAdSenseConfig,
  updateArticle,
  updateCategory,
  updatePage,
  updatePersonalAd,
  updateSiteConfig,
  updateTickerItem,
  uploadImageDataUrl,
} from '../../lib/api';
import {
  createDefaultAdSenseConfig,
  formatAzDate,
  getPageRouteForSite,
  getTopSiteByViews,
  getTotalArticleViews,
  resolveSiteByNameOrLink,
  sortArticlesLatestFirst,
} from '../../lib/newsAlgorithms';

interface AdminPanelProps {
  db: CmsDatabase;
  onRefreshDb: () => Promise<void>;
  onNavigate: (path: string) => void;
}

type AdminTab =
  | 'articles'
  | 'pages'
  | 'ticker'
  | 'categories'
  | 'sites'
  | 'ads'
  | 'views'
  | 'subscribers';

const PRESET_IMAGES = [
  {
    label: 'Bakı şəhər panoraması',
    url: '/src/assets/images/news_gundem_baku_1796031776805.jpg',
  },
  {
    label: 'Süni intellekt və çip',
    url: '/src/assets/images/news_texno_ai_1796031777477.jpg',
  },
  {
    label: 'Maliyyə mərkəzi',
    url: '/src/assets/images/news_iqtisad_finance_1796031777446.jpg',
  },
  {
    label: 'Mədəniyyət qalereyası',
    url: '/src/assets/images/news_medeniyyet_art_1796031778590.jpg',
  },
  {
    label: 'İdman stadionu',
    url: '/src/assets/images/news_idman_stadium_1796031778013.jpg',
  },
];

export function AdminPanel({ db, onRefreshDb, onNavigate }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('articles');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Article form state
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [artTitle, setArtTitle] = useState('');
  const [artContent, setArtContent] = useState('');
  const [artImageUrl, setArtImageUrl] = useState(PRESET_IMAGES[0].url);
  const [artImageCaption, setArtImageCaption] = useState('');
  const [artCategoryId, setArtCategoryId] = useState(db.categories[0]?.id ?? '');
  const [artSiteIds, setArtSiteIds] = useState<string[]>([db.sites[0]?.id ?? 'site-1']);
  const [artSiteNameOrLink, setArtSiteNameOrLink] = useState('');
  const [artIsBreaking, setArtIsBreaking] = useState(true);
  const [artShowInTicker, setArtShowInTicker] = useState(false);
  const [artIsWeekly, setArtIsWeekly] = useState(false);
  const [artLinks, setArtLinks] = useState<TransitionLink[]>([]);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [filterSiteId, setFilterSiteId] = useState<string>('all');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('all');

  // Moving news (ticker) state
  const [editingTickerId, setEditingTickerId] = useState<string | null>(null);
  const [tickerText, setTickerText] = useState('');
  const [tickerLinkUrl, setTickerLinkUrl] = useState('');
  const [tickerSiteIds, setTickerSiteIds] = useState<string[]>([db.sites[0]?.id ?? 'site-1']);
  const [tickerSiteQuery, setTickerSiteQuery] = useState('');
  const [tickerIsActive, setTickerIsActive] = useState(true);

  // Category state
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Prepared Pages CRUD state
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageTitle, setPageTitle] = useState('');
  const [pageSubtitle, setPageSubtitle] = useState('');
  const [pageCustomLink, setPageCustomLink] = useState('');
  const [pageContent, setPageContent] = useState('');
  const [pageImageUrl, setPageImageUrl] = useState(PRESET_IMAGES[0].url);
  const [pageImageCaption, setPageImageCaption] = useState('');
  const [pageSiteIds, setPageSiteIds] = useState<string[]>([db.sites[0]?.id ?? 'site-1']);
  const [pageSiteQuery, setPageSiteQuery] = useState('');
  const [pagePlacement, setPagePlacement] = useState<'header' | 'featured' | 'footer'>('header');
  const [pageLinks, setPageLinks] = useState<TransitionLink[]>([]);
  const [newPageLinkLabel, setNewPageLinkLabel] = useState('');
  const [newPageLinkUrl, setNewPageLinkUrl] = useState('');
  const [pageFilterSiteId, setPageFilterSiteId] = useState<string>('all');

  // Page binding state
  const [bindPageName, setBindPageName] = useState('');
  const [bindPageUrl, setBindPageUrl] = useState('');
  const [bindTargetNameOrLink, setBindTargetNameOrLink] = useState(db.sites[0]?.name ?? '');
  const [bindPlacement, setBindPlacement] = useState<'header' | 'featured' | 'footer'>('header');

  // New site creation state (unlimited sites)
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteCustomLink, setNewSiteCustomLink] = useState('');
  const [newSiteTheme, setNewSiteTheme] = useState<SiteTheme>('editorial');
  const [newSiteTagline, setNewSiteTagline] = useState('');
  const [newSiteDescription, setNewSiteDescription] = useState('');

  // Site editing state
  const [editingSiteId, setEditingSiteId] = useState<string | null>(null);
  const [siteForm, setSiteForm] = useState<{
    name: string;
    slug: string;
    customLink: string;
    theme: SiteTheme;
    tagline: string;
    description: string;
    navLinks: TransitionLink[];
  } | null>(null);
  const [siteNavLabel, setSiteNavLabel] = useState('');
  const [siteNavUrl, setSiteNavUrl] = useState('');

  // Subscribers filter
  const [subSiteFilter, setSubSiteFilter] = useState<string>('all');

  // Personal Ads state
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('');
  const [adImageUrl, setAdImageUrl] = useState('');
  const [adLinkUrl, setAdLinkUrl] = useState('');
  const [adCtaLabel, setAdCtaLabel] = useState('Learn More');
  const [adSiteIds, setAdSiteIds] = useState<string[]>([db.sites[0]?.id ?? 'site-1']);
  const [adIsActive, setAdIsActive] = useState(true);

  // Google AdSense state
  const initialAdSense = db.adsenseConfig ?? createDefaultAdSenseConfig();
  const [adsenseEnabled, setAdsenseEnabled] = useState(initialAdSense.enabled);
  const [adsenseClientId, setAdsenseClientId] = useState(initialAdSense.clientId);
  const [adsenseSlotId, setAdsenseSlotId] = useState(initialAdSense.slotId);
  const [adsenseFormat, setAdsenseFormat] = useState<AdSenseConfig['format']>(initialAdSense.format);
  const [adsensePlacement, setAdsensePlacement] = useState<AdSenseConfig['placement']>(
    initialAdSense.placement
  );
  const [adsenseSiteIds, setAdsenseSiteIds] = useState<string[]>(
    initialAdSense.siteIds.length > 0 ? initialAdSense.siteIds : db.sites.map((s) => s.id)
  );

  const siteMap = useMemo(() => new Map(db.sites.map((s) => [s.id, s])), [db.sites]);
  const categoryMap = useMemo(() => new Map(db.categories.map((c) => [c.id, c])), [db.categories]);

  const sortedArticles = useMemo(() => {
    const sorted = sortArticlesLatestFirst(db.articles);
    return sorted.filter((a) => {
      if (filterSiteId !== 'all' && !a.siteIds.includes(filterSiteId)) return false;
      if (filterCategoryId !== 'all' && a.categoryId !== filterCategoryId) return false;
      return true;
    });
  }, [db.articles, filterSiteId, filterCategoryId]);

  const filteredPages = useMemo(() => {
    const pages = db.pages ?? [];
    if (pageFilterSiteId === 'all') return pages;
    return pages.filter((p) => p.siteIds.includes(pageFilterSiteId));
  }, [db.pages, pageFilterSiteId]);

  const filteredSubscribers = useMemo(() => {
    if (subSiteFilter === 'all') return db.subscribers;
    return db.subscribers.filter((s) => s.siteId === subSiteFilter);
  }, [db.subscribers, subSiteFilter]);

  const notify = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
  };

  const resetArticleForm = () => {
    setEditingArticleId(null);
    setArtTitle('');
    setArtContent('');
    setArtImageUrl(PRESET_IMAGES[0].url);
    setArtImageCaption('');
    setArtCategoryId(db.categories[0]?.id ?? '');
    setArtSiteIds([db.sites[0]?.id ?? 'site-1']);
    setArtSiteNameOrLink('');
    setArtIsBreaking(true);
    setArtShowInTicker(false);
    setArtIsWeekly(false);
    setArtLinks([]);
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const startEditArticle = (art: Article) => {
    setEditingArticleId(art.id);
    setArtTitle(art.title);
    setArtContent(art.content);
    setArtImageUrl(art.imageUrl);
    setArtImageCaption(art.imageCaption);
    setArtCategoryId(art.categoryId);
    setArtSiteIds(art.siteIds);
    setArtSiteNameOrLink('');
    setArtIsBreaking(art.isBreaking);
    setArtShowInTicker(art.showInTicker);
    setArtIsWeekly(Boolean(art.isWeekly));
    setArtLinks(art.links);
    setActiveTab('articles');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBusy(true);
      try {
        const res = await uploadImageDataUrl(reader.result, file.name);
        setArtImageUrl(res.url);
        notify('ok', 'Şəkil yükləndi.');
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Şəkil yüklənə bilmədi.');
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddTransitionLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) {
      notify('err', 'Keçid linki üçün ad və URL daxil edin.');
      return;
    }
    setArtLinks((prev) => [
      ...prev,
      {
        id: `lnk-${Date.now()}`,
        label: newLinkLabel.trim(),
        url: newLinkUrl.trim(),
        openInNewTab: newLinkUrl.trim().startsWith('http'),
      },
    ]);
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title: artTitle,
        content: artContent,
        imageUrl: artImageUrl,
        imageCaption: artImageCaption,
        categoryId: artCategoryId,
        siteIds: artSiteIds,
        targetSiteQuery: artSiteNameOrLink,
        links: artLinks,
        isBreaking: artIsBreaking,
        showInTicker: artShowInTicker,
        isWeekly: artIsWeekly,
      };
      if (editingArticleId) {
        await updateArticle(editingArticleId, payload);
        notify('ok', 'Məqalə uğurla yeniləndi.');
      } else {
        await createArticle(payload);
        notify('ok', 'Yeni xəbər yaradıldı və ən yuxarıda yerləşdirildi.');
      }
      await onRefreshDb();
      resetArticleForm();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Əməliyyat zamanı xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteArticle = async (id: string) => {
    setBusy(true);
    try {
      await deleteArticle(id);
      await onRefreshDb();
      if (editingArticleId === id) resetArticleForm();
      notify('ok', 'Məqalə silindi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Silinmə zamanı xəta.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingTickerId) {
        await updateTickerItem(editingTickerId, {
          text: tickerText,
          linkUrl: tickerLinkUrl,
          siteIds: tickerSiteIds,
          targetSiteQuery: tickerSiteQuery,
          isActive: tickerIsActive,
        });
        notify('ok', 'Hərəkətli xəbər yeniləndi.');
      } else {
        await createTickerItem({
          text: tickerText,
          linkUrl: tickerLinkUrl,
          siteIds: tickerSiteIds,
          targetSiteQuery: tickerSiteQuery,
          isActive: tickerIsActive,
        });
        notify('ok', 'Hərəkətli xəbər əlavə edildi.');
      }
      await onRefreshDb();
      setEditingTickerId(null);
      setTickerText('');
      setTickerLinkUrl('');
      setTickerSiteQuery('');
      setTickerIsActive(true);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const startEditTicker = (item: TickerItem) => {
    setEditingTickerId(item.id);
    setTickerText(item.text);
    setTickerLinkUrl(item.linkUrl ?? '');
    setTickerSiteIds(item.siteIds);
    setTickerIsActive(item.isActive);
  };

  const handleDeleteTicker = async (id: string) => {
    setBusy(true);
    try {
      await deleteTickerItem(id);
      await onRefreshDb();
      notify('ok', 'Hərəkətli xəbər silindi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setBusy(true);
    try {
      await createCategory(newCatName.trim());
      setNewCatName('');
      await onRefreshDb();
      notify('ok', 'Kateqoriya əlavə edildi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategoryEdit = async (cat: Category) => {
    if (!editingCatName.trim()) return;
    setBusy(true);
    try {
      await updateCategory(cat.id, editingCatName.trim());
      setEditingCatId(null);
      setEditingCatName('');
      await onRefreshDb();
      notify('ok', 'Kateqoriya yeniləndi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const resetPageForm = () => {
    setEditingPageId(null);
    setPageTitle('');
    setPageSubtitle('');
    setPageCustomLink('');
    setPageContent('');
    setPageImageUrl(PRESET_IMAGES[0].url);
    setPageImageCaption('');
    setPageSiteIds([db.sites[0]?.id ?? 'site-1']);
    setPageSiteQuery('');
    setPagePlacement('header');
    setPageLinks([]);
    setNewPageLinkLabel('');
    setNewPageLinkUrl('');
  };

  const startEditPage = (pg: SitePage) => {
    setEditingPageId(pg.id);
    setPageTitle(pg.title);
    setPageSubtitle(pg.subtitle);
    setPageCustomLink(pg.customLink);
    setPageContent(pg.content);
    setPageImageUrl(pg.imageUrl);
    setPageImageCaption(pg.imageCaption);
    setPageSiteIds(pg.siteIds);
    setPageSiteQuery('');
    setPagePlacement(pg.placement);
    setPageLinks(pg.links);
    setActiveTab('pages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBusy(true);
      try {
        const res = await uploadImageDataUrl(reader.result, file.name);
        setPageImageUrl(res.url);
        notify('ok', 'Səhifə şəkli yükləndi.');
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Şəkil yüklənə bilmədi.');
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddPageTransitionLink = () => {
    if (!newPageLinkLabel.trim() || !newPageLinkUrl.trim()) {
      notify('err', 'Keçid linki üçün ad və URL daxil edin.');
      return;
    }
    setPageLinks((prev) => [
      ...prev,
      {
        id: `pgl-${Date.now()}`,
        label: newPageLinkLabel.trim(),
        url: newPageLinkUrl.trim(),
        openInNewTab: newPageLinkUrl.trim().startsWith('http'),
      },
    ]);
    setNewPageLinkLabel('');
    setNewPageLinkUrl('');
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title: pageTitle,
        subtitle: pageSubtitle,
        customLink: pageCustomLink.trim() || undefined,
        content: pageContent,
        imageUrl: pageImageUrl,
        imageCaption: pageImageCaption,
        siteIds: pageSiteIds,
        targetSiteQuery: pageSiteQuery,
        placement: pagePlacement,
        links: pageLinks,
      };
      if (editingPageId) {
        await updatePage(editingPageId, payload);
        notify('ok', 'Səhifə uğurla yeniləndi.');
      } else {
        await createPage(payload);
        notify('ok', 'Yeni səhifə yaradıldı və seçilmiş saytlara bağlandı.');
      }
      await onRefreshDb();
      resetPageForm();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Səhifə yadda saxlanılmadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePage = async (pg: SitePage) => {
    setBusy(true);
    try {
      await deletePage(pg.id);
      await onRefreshDb();
      if (editingPageId === pg.id) resetPageForm();
      notify('ok', `"${pg.title}" səhifəsi silindi.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Səhifə silinə bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setBusy(true);
    try {
      await deleteCategory(id);
      await onRefreshDb();
      notify('ok', 'Kateqoriya silindi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateBinding = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const resolved = resolveSiteByNameOrLink(db.sites, bindTargetNameOrLink);
      await createPageBinding({
        pageName: bindPageName,
        pageUrl: bindPageUrl,
        siteId: resolved?.id,
        siteNameOrLink: bindTargetNameOrLink,
        placement: bindPlacement,
      });
      setBindPageName('');
      setBindPageUrl('');
      await onRefreshDb();
      notify('ok', 'Səhifə hədəf sayta bağlandı.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Bağlantı zamanı xəta.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBinding = async (id: string) => {
    setBusy(true);
    try {
      await deletePageBinding(id);
      await onRefreshDb();
      notify('ok', 'Səhifə bağlantısı silindi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Xəta baş verdi.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteName.trim()) return;
    setBusy(true);
    try {
      await createSite({
        name: newSiteName.trim(),
        customLink: newSiteCustomLink.trim() || undefined,
        theme: newSiteTheme,
        tagline: newSiteTagline.trim() || undefined,
        description: newSiteDescription.trim() || undefined,
      });
      setNewSiteName('');
      setNewSiteCustomLink('');
      setNewSiteTagline('');
      setNewSiteDescription('');
      await onRefreshDb();
      notify('ok', 'Yeni sayt yaradıldı və vahid mənbəyə qoşuldu.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Sayt yaradıla bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const startEditSite = (site: SiteConfig) => {
    setEditingSiteId(site.id);
    setSiteForm({
      name: site.name,
      slug: site.slug,
      customLink: site.customLink,
      theme: site.theme,
      tagline: site.tagline,
      description: site.description,
      navLinks: [...site.navLinks],
    });
  };

  const handleSaveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSiteId || !siteForm) return;
    setBusy(true);
    try {
      await updateSiteConfig(editingSiteId, siteForm);
      await onRefreshDb();
      setEditingSiteId(null);
      setSiteForm(null);
      notify('ok', 'Sayt parametrləri yeniləndi.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Sayt yenilənə bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteSite = async (site: SiteConfig) => {
    setBusy(true);
    try {
      await deleteSite(site.id);
      await onRefreshDb();
      if (editingSiteId === site.id) {
        setEditingSiteId(null);
        setSiteForm(null);
      }
      notify('ok', `"${site.name}" saytı silindi.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Sayt silinə bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const resetAdForm = () => {
    setEditingAdId(null);
    setAdTitle('');
    setAdSubtitle('');
    setAdImageUrl('');
    setAdLinkUrl('');
    setAdCtaLabel('Learn More');
    setAdSiteIds([db.sites[0]?.id ?? 'site-1']);
    setAdIsActive(true);
  };

  const startEditAd = (ad: PersonalAd) => {
    setEditingAdId(ad.id);
    setAdTitle(ad.title);
    setAdSubtitle(ad.subtitle ?? '');
    setAdImageUrl(ad.imageUrl);
    setAdLinkUrl(ad.linkUrl);
    setAdCtaLabel(ad.ctaLabel ?? 'Learn More');
    setAdSiteIds(ad.siteIds);
    setAdIsActive(ad.isActive);
    setActiveTab('ads');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setBusy(true);
      try {
        const res = await uploadImageDataUrl(reader.result, file.name);
        setAdImageUrl(res.url);
        notify('ok', 'Reklam şəkli yükləndi.');
      } catch (err) {
        notify('err', err instanceof Error ? err.message : 'Reklam şəkli yüklənə bilmədi.');
      } finally {
        setBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePersonalAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        title: adTitle.trim(),
        subtitle: adSubtitle.trim(),
        imageUrl: adImageUrl.trim(),
        linkUrl: adLinkUrl.trim(),
        ctaLabel: adCtaLabel.trim() || 'Learn More',
        siteIds: adSiteIds,
        isActive: adIsActive,
      };
      if (editingAdId) {
        await updatePersonalAd(editingAdId, payload);
        notify('ok', 'Şəxsi reklam yeniləndi. Yalnız yuxarı reklam bölməsində görünəcək.');
      } else {
        await createPersonalAd(payload);
        notify('ok', 'Şəxsi reklam əlavə edildi və yuxarı reklam bölməsində yayımlandı.');
      }
      await onRefreshDb();
      resetAdForm();
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Şəxsi reklam yadda saxlanılmadı.');
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePersonalAd = async (ad: PersonalAd) => {
    setBusy(true);
    try {
      await updatePersonalAd(ad.id, { isActive: !ad.isActive });
      await onRefreshDb();
      notify('ok', !ad.isActive ? 'Şəxsi reklam aktivləşdirildi.' : 'Şəxsi reklam dayandırıldı.');
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Status dəyişdirilə bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePersonalAd = async (ad: PersonalAd) => {
    setBusy(true);
    try {
      await deletePersonalAd(ad.id);
      await onRefreshDb();
      if (editingAdId === ad.id) resetAdForm();
      notify('ok', `"${ad.title}" reklamı silindi.`);
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Reklam silinə bilmədi.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAdSense = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await updateAdSenseConfig({
        enabled: adsenseEnabled,
        clientId: adsenseClientId.trim(),
        slotId: adsenseSlotId.trim(),
        format: adsenseFormat,
        placement: adsensePlacement,
        siteIds: adsenseSiteIds,
      });
      setAdsenseEnabled(saved.enabled);
      setAdsenseClientId(saved.clientId);
      setAdsenseSlotId(saved.slotId);
      setAdsenseFormat(saved.format);
      setAdsensePlacement(saved.placement);
      setAdsenseSiteIds(saved.siteIds);
      await onRefreshDb();
      notify(
        'ok',
        saved.enabled
          ? 'Google AdSense parametrləri yadda saxlanıldı və aktivləşdirildi.'
          : 'Google AdSense deaktiv olaraq yadda saxlanıldı.'
      );
    } catch (err) {
      notify('err', err instanceof Error ? err.message : 'Google AdSense parametrləri saxlanılmadı.');
    } finally {
      setBusy(false);
    }
  };

  const toggleSelection = (list: string[], id: string, setter: (next: string[]) => void) => {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  const activePersonalAdCount = (db.personalAds ?? []).filter((ad) => ad.isActive).length;

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'articles',
      label: 'Xəbərlər və Məqalələr',
      icon: <Newspaper className="h-4 w-4" aria-hidden="true" />,
      count: db.articles.length,
    },
    {
      id: 'pages',
      label: 'Səhifələr',
      icon: <FileText className="h-4 w-4" aria-hidden="true" />,
      count: (db.pages ?? []).length,
    },
    {
      id: 'ticker',
      label: 'Hərəkətli Xəbərlər',
      icon: <Radio className="h-4 w-4" aria-hidden="true" />,
      count: db.tickerItems.length,
    },
    {
      id: 'categories',
      label: 'Kateqoriyalar',
      icon: <FolderPlus className="h-4 w-4" aria-hidden="true" />,
      count: db.categories.length,
    },
    {
      id: 'sites',
      label: 'Saytlar və Səhifə Bağlantısı',
      icon: <Link2 className="h-4 w-4" aria-hidden="true" />,
      count: db.sites.length,
    },
    {
      id: 'ads',
      label: 'Reklamlar və AdSense',
      icon: <Megaphone className="h-4 w-4" aria-hidden="true" />,
      count: activePersonalAdCount + (db.adsenseConfig?.enabled ? 1 : 0),
    },
    {
      id: 'views',
      label: 'Baxış Sayları',
      icon: <BarChart3 className="h-4 w-4" aria-hidden="true" />,
      count: db.viewStats?.totalViews ?? 0,
    },
    {
      id: 'subscribers',
      label: 'Abunəçilər',
      icon: <Users className="h-4 w-4" aria-hidden="true" />,
      count: db.subscribers.length,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full border-b border-slate-200 bg-white lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-sm font-bold text-slate-950">Kənar İdarəetmə Paneli</p>
            <p className="text-xs text-slate-500">İstənilən sayda sayt · Vahid mənbə</p>
          </div>
        </div>

        <nav className="flex overflow-x-auto gap-1 p-3 lg:flex-col" aria-label="Panel bölmələri">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span
                    className={`font-mono-tabular text-xs ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-4 py-3 lg:p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {db.sites.length === 1 ? 'Saytı Birbaşa Aç' : 'Saytları Birbaşa Aç'}
          </p>
          <ul className="mt-2.5 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:pb-0">
            {db.sites.map((s) => {
              const sitePath = s.customLink || `/site/${s.slug}`;
              return (
                <li
                  key={s.id}
                  className="flex shrink-0 items-center justify-between gap-1 rounded-md border border-slate-200 bg-slate-50/70 lg:border-0 lg:bg-transparent"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate(sitePath)}
                    className="flex flex-1 items-center justify-between gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 hover:bg-slate-100"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Eye className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="font-mono-tabular shrink-0 text-[11px] text-slate-400">
                      {db.viewStats?.siteViews[s.id] ?? 0}
                    </span>
                  </button>
                  <a
                    href={sitePath}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${s.name} saytını yeni vərəqdə aç`}
                    title="Yeni vərəqdə aç"
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-3 flex w-full items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-2 text-left text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
          >
            <span className="truncate">24Connect Sosial Lent</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-slate-950 sm:text-xl">
              {navItems.find((i) => i.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="font-mono-tabular">{db.sites.length} sayt</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{(db.pages ?? []).length} səhifə</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{db.articles.length} xəbər</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-slate-800">
              {db.viewStats?.totalViews ?? 0} baxış
            </span>
            <a
              href="/api/export-zip"
              download="azmedia-cms-paket.zip"
              title="Bütün proqramı, işəsalma skriptlərini (Windows/Mac/Linux) və məlumatları ZIP paket kimi kompüterinizə yükləyin"
              className="ml-2 inline-flex items-center gap-1.5 rounded-md border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Proqramı Paket Kimi Yüklə (ZIP)</span>
            </a>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-8">
          {feedback && (
            <div
              role={feedback.type === 'err' ? 'alert' : 'status'}
              className={`mb-6 flex items-center justify-between rounded-lg border px-4 py-3 text-sm font-medium ${
                feedback.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-xs underline"
              >
                Bağla
              </button>
            </div>
          )}

          {/* TAB 1: ARTICLES CRUD */}
          {activeTab === 'articles' && (
            <div className="space-y-8">
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-950">
                    {editingArticleId ? 'Məqaləni Redaktə Et' : 'Yeni Xəbər / Məqalə Əlavə Et'}
                  </h2>
                  {editingArticleId && (
                    <button
                      type="button"
                      onClick={resetArticleForm}
                      className="text-xs font-semibold text-slate-600 underline"
                    >
                      Redaktəni ləğv et
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveArticle} className="mt-5 space-y-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label htmlFor="art-title" className="block text-xs font-semibold text-slate-700">
                        Xəbər / Məqalə Başlığı
                      </label>
                      <input
                        id="art-title"
                        type="text"
                        required
                        value={artTitle}
                        onChange={(e) => setArtTitle(e.target.value)}
                        placeholder="Məs: Yeni texnologiya mərkəzi açıldı"
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="art-category" className="block text-xs font-semibold text-slate-700">
                        Kateqoriya üzrə seçin
                      </label>
                      <select
                        id="art-category"
                        value={artCategoryId}
                        onChange={(e) => setArtCategoryId(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      >
                        {db.categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="art-content" className="block text-xs font-semibold text-slate-700">
                      Məqalə Mətni (Başlıqla eyni kartda görünəcək)
                    </label>
                    <textarea
                      id="art-content"
                      rows={4}
                      required
                      value={artContent}
                      onChange={(e) => setArtContent(e.target.value)}
                      placeholder="Məqalənin ətraflı mətnini daxil edin..."
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>

                  {/* Image + Image Caption */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label htmlFor="art-image-url" className="block text-xs font-semibold text-slate-700">
                        Şəkil Linki və ya Hazır/Yüklənmiş Şəkil
                      </label>
                      <input
                        id="art-image-url"
                        type="text"
                        value={artImageUrl}
                        onChange={(e) => setArtImageUrl(e.target.value)}
                        placeholder="/src/assets/images/... və ya https://..."
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Hazır şəkil seç"
                          value={
                            PRESET_IMAGES.some((p) => p.url === artImageUrl) ? artImageUrl : ''
                          }
                          onChange={(e) => {
                            if (e.target.value) setArtImageUrl(e.target.value);
                          }}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Hazır editorial şəkil seç...</option>
                          {PRESET_IMAGES.map((img) => (
                            <option key={img.url} value={img.url}>
                              {img.label}
                            </option>
                          ))}
                        </select>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Fayl yüklə</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleImageUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="art-caption" className="block text-xs font-semibold text-slate-700">
                        Şəklin Alt Yazısı (Şəkillə eyni kartda görünəcək)
                      </label>
                      <input
                        id="art-caption"
                        type="text"
                        value={artImageCaption}
                        onChange={(e) => setArtImageCaption(e.target.value)}
                        placeholder="Məs: Bakıda keçirilən tədbirdən foto"
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Target Sites (Select checkboxes OR enter Site Name / Link) */}
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Hansı saytlarda dərc olunsun? (Adı və ya linki ilə bağlaya bilərsiniz)
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {db.sites.map((site) => (
                        <label
                          key={site.id}
                          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={artSiteIds.includes(site.id)}
                            onChange={() => toggleSelection(artSiteIds, site.id, setArtSiteIds)}
                          />
                          <span>{site.name}</span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-3">
                      <label htmlFor="art-site-query" className="block text-xs text-slate-600">
                        Və ya saytın adını / linkini yazaraq əlavə edin (məs: Daily Dispatch və ya /site/daily-dispatch)
                      </label>
                      <input
                        id="art-site-query"
                        type="text"
                        value={artSiteNameOrLink}
                        onChange={(e) => setArtSiteNameOrLink(e.target.value)}
                        placeholder="Sayt adı və ya linki (vergüllə bir neçə sayt olar)"
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  {/* Transition Links (Keçid linkləri) */}
                  <div className="rounded-lg border border-slate-200 p-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Keçid Linkləri (Məqalə kartında görünən linklər)
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={newLinkLabel}
                        onChange={(e) => setNewLinkLabel(e.target.value)}
                        placeholder="Link adı (məs: Ətraflı bax)"
                        aria-label="Keçid linkinin adı"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                      <input
                        type="text"
                        value={newLinkUrl}
                        onChange={(e) => setNewLinkUrl(e.target.value)}
                        placeholder="URL (/site/daily-dispatch və ya https://...)"
                        aria-label="Keçid linkinin URL-i"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                      <button
                        type="button"
                        onClick={handleAddTransitionLink}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Link əlavə et</span>
                      </button>
                    </div>
                    {artLinks.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {artLinks.map((lnk) => (
                          <li
                            key={lnk.id}
                            className="inline-flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                          >
                            <span className="font-medium">{lnk.label}</span>
                            <span className="text-slate-500">({lnk.url})</span>
                            <button
                              type="button"
                              aria-label={`Linki sil: ${lnk.label}`}
                              onClick={() =>
                                setArtLinks((prev) => prev.filter((item) => item.id !== lnk.id))
                              }
                              className="text-red-600 hover:text-red-800"
                            >
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Flags & Submit */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex flex-wrap items-center gap-5">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={artIsBreaking}
                          onChange={(e) => setArtIsBreaking(e.target.checked)}
                        />
                        <span>Son xəbər kimi işarələ (yuxarıda görünsün)</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={artShowInTicker}
                          onChange={(e) => setArtShowInTicker(e.target.checked)}
                        />
                        <span>Hərəkətli xəbərlər lentinə əlavə et</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer">
                        <input
                          id="art-is-weekly"
                          type="checkbox"
                          checked={artIsWeekly}
                          onChange={(e) => setArtIsWeekly(e.target.checked)}
                        />
                        <span>Həftəlik xəbər məqaləsi (yalnız olanda kart görünsün)</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                    >
                      {editingArticleId ? 'Dəyişiklikləri Yadda Saxla' : 'Xəbəri Dərc Et'}
                    </button>
                  </div>
                </form>
              </section>

              {/* Articles List */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-950">
                    Bütün Xəbərlər (Son xəbər yuxarıda) — {sortedArticles.length}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Sayta görə süz"
                      value={filterSiteId}
                      onChange={(e) => setFilterSiteId(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="all">Bütün saytlar</option>
                      {db.sites.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Kateqoriyaya görə süz"
                      value={filterCategoryId}
                      onChange={(e) => setFilterCategoryId(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="all">Bütün kateqoriyalar</option>
                      {db.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {sortedArticles.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Seçilmiş filtrə uyğun məqalə yoxdur.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {sortedArticles.map((art) => (
                      <div
                        key={art.id}
                        className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-semibold text-slate-700">
                              {categoryMap.get(art.categoryId)?.name ?? 'Ümumi'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{formatAzDate(art.publishedAt)}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {art.siteIds.map((id) => siteMap.get(id)?.name ?? id).join(', ')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular font-medium text-slate-700">
                              {db.viewStats?.articleViews[art.id] ?? 0} oxunuş
                            </span>
                          </div>
                          <p className="mt-1 flex flex-wrap items-center gap-2 font-semibold text-slate-950">
                            <span>{art.title}</span>
                            {art.isWeekly && (
                              <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                                Həftəlik
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">{art.content}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditArticle(art)}
                            aria-label={`Redaktə et: ${art.title}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Redaktə</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(art.id)}
                            aria-label={`Sil: ${art.title}`}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Sil</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 2: PAGES CRUD */}
          {activeTab === 'pages' && (
            <div className="space-y-8">
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-950">
                    {editingPageId ? 'Səhifəni Redaktə Et' : 'Yeni Səhifə Hazırla və Sayta Bağla'}
                  </h2>
                  {editingPageId && (
                    <button
                      type="button"
                      onClick={resetPageForm}
                      className="text-xs font-semibold text-slate-600 underline"
                    >
                      Redaktəni ləğv et
                    </button>
                  )}
                </div>

                <form onSubmit={handleSavePage} className="mt-5 space-y-5">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label htmlFor="pg-title" className="block text-xs font-semibold text-slate-700">
                        Səhifənin Başlığı
                      </label>
                      <input
                        id="pg-title"
                        type="text"
                        required
                        value={pageTitle}
                        onChange={(e) => setPageTitle(e.target.value)}
                        placeholder="Məs: Haqqımızda və ya Xüsusi Layihə"
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="pg-link" className="block text-xs font-semibold text-slate-700">
                        Səhifənin Linki / Yolu (istəyə bağlı)
                      </label>
                      <input
                        id="pg-link"
                        type="text"
                        value={pageCustomLink}
                        onChange={(e) => setPageCustomLink(e.target.value)}
                        placeholder="/page/haqqimizda (boş qalsa avtomatik yaranar)"
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label htmlFor="pg-subtitle" className="block text-xs font-semibold text-slate-700">
                        Qısa Alt Başlıq
                      </label>
                      <input
                        id="pg-subtitle"
                        type="text"
                        value={pageSubtitle}
                        onChange={(e) => setPageSubtitle(e.target.value)}
                        placeholder="Səhifənin qısa izahı..."
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>

                    <div>
                      <label htmlFor="pg-placement" className="block text-xs font-semibold text-slate-700">
                        Saytda Yerləşmə
                      </label>
                      <select
                        id="pg-placement"
                        value={pagePlacement}
                        onChange={(e) =>
                          setPagePlacement(e.target.value as 'header' | 'featured' | 'footer')
                        }
                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                      >
                        <option value="header">Üst Menyu (Header)</option>
                        <option value="featured">Seçilmiş Səhifələr Bloku</option>
                        <option value="footer">Alt Menyu (Footer)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="pg-content" className="block text-xs font-semibold text-slate-700">
                      Səhifə Mətni (Başlıqla eyni kartda görünəcək)
                    </label>
                    <textarea
                      id="pg-content"
                      rows={5}
                      required
                      value={pageContent}
                      onChange={(e) => setPageContent(e.target.value)}
                      placeholder="Səhifənin ətraflı məzmununu daxil edin..."
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label htmlFor="pg-image-url" className="block text-xs font-semibold text-slate-700">
                        Şəkil Linki və ya Hazır/Yüklənmiş Şəkil
                      </label>
                      <input
                        id="pg-image-url"
                        type="text"
                        value={pageImageUrl}
                        onChange={(e) => setPageImageUrl(e.target.value)}
                        placeholder="/src/assets/images/... və ya https://..."
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Səhifə üçün hazır şəkil seç"
                          value={
                            PRESET_IMAGES.some((p) => p.url === pageImageUrl) ? pageImageUrl : ''
                          }
                          onChange={(e) => {
                            if (e.target.value) setPageImageUrl(e.target.value);
                          }}
                          className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Hazır editorial şəkil seç...</option>
                          {PRESET_IMAGES.map((img) => (
                            <option key={img.url} value={img.url}>
                              {img.label}
                            </option>
                          ))}
                        </select>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Fayl yüklə</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handlePageImageUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="pg-caption" className="block text-xs font-semibold text-slate-700">
                        Şəklin Alt Yazısı
                      </label>
                      <input
                        id="pg-caption"
                        type="text"
                        value={pageImageCaption}
                        onChange={(e) => setPageImageCaption(e.target.value)}
                        placeholder="Şəkilaltı izah mətni..."
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Səhifəni hansı saytlara bağlayaq? (Adı və ya linki ilə də yaza bilərsiniz)
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-3">
                      {db.sites.map((site) => (
                        <label
                          key={site.id}
                          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={pageSiteIds.includes(site.id)}
                            onChange={() => toggleSelection(pageSiteIds, site.id, setPageSiteIds)}
                          />
                          <span>{site.name}</span>
                        </label>
                      ))}
                    </div>

                    <div className="mt-3">
                      <label htmlFor="pg-site-query" className="block text-xs text-slate-600">
                        Və ya saytın adını / linkini yazın (məs: Daily Dispatch və ya /site/daily-dispatch)
                      </label>
                      <input
                        id="pg-site-query"
                        type="text"
                        value={pageSiteQuery}
                        onChange={(e) => setPageSiteQuery(e.target.value)}
                        placeholder="Sayt adı və ya linki"
                        className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-4">
                    <p className="text-xs font-semibold text-slate-800">
                      Səhifənin Keçid Linkləri
                    </p>
                    <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={newPageLinkLabel}
                        onChange={(e) => setNewPageLinkLabel(e.target.value)}
                        placeholder="Link adı"
                        aria-label="Səhifə keçid linkinin adı"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                      <input
                        type="text"
                        value={newPageLinkUrl}
                        onChange={(e) => setNewPageLinkUrl(e.target.value)}
                        placeholder="URL (/site/... və ya https://...)"
                        aria-label="Səhifə keçid linkinin URL-i"
                        className="flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                      />
                      <button
                        type="button"
                        onClick={handleAddPageTransitionLink}
                        className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Link əlavə et</span>
                      </button>
                    </div>
                    {pageLinks.length > 0 && (
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {pageLinks.map((lnk) => (
                          <li
                            key={lnk.id}
                            className="inline-flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                          >
                            <span className="font-medium">{lnk.label}</span>
                            <span className="text-slate-500">({lnk.url})</span>
                            <button
                              type="button"
                              aria-label={`Linki sil: ${lnk.label}`}
                              onClick={() =>
                                setPageLinks((prev) => prev.filter((item) => item.id !== lnk.id))
                              }
                              className="text-red-600 hover:text-red-800"
                            >
                              ×
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                    >
                      {editingPageId ? 'Səhifəni Yenilə' : 'Səhifəni Yarat'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-950">
                    Hazır Səhifələr ({filteredPages.length})
                  </h2>
                  <select
                    aria-label="Səhifələri sayta görə süz"
                    value={pageFilterSiteId}
                    onChange={(e) => setPageFilterSiteId(e.target.value)}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">Bütün saytlar</option>
                    {db.sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {filteredPages.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Seçilmiş sayt üçün hazırlanmış səhifə yoxdur.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredPages.map((pg) => {
                      const primarySite = db.sites.find((s) => pg.siteIds.includes(s.id));
                      const openUrl = getPageRouteForSite(pg, primarySite);
                      return (
                        <div
                          key={pg.id}
                          className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-700">
                                {pg.placement === 'header'
                                  ? 'Üst Menyu'
                                  : pg.placement === 'featured'
                                  ? 'Seçilmiş Blok'
                                  : 'Alt Menyu'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{openUrl}</span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {pg.siteIds.map((id) => siteMap.get(id)?.name ?? id).join(', ')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular font-medium text-slate-700">
                                {db.viewStats?.pageViews[pg.id] ?? 0} baxış
                              </span>
                            </div>
                            <p className="mt-1 font-semibold text-slate-950">{pg.title}</p>
                            {pg.subtitle && (
                              <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">{pg.subtitle}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const fullUrl = `${window.location.origin}${openUrl}`;
                                navigator.clipboard?.writeText(fullUrl).catch(() => {});
                                notify('ok', `Səhifə linki kopyalandı: ${fullUrl}`);
                              }}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Linki kopyala</span>
                            </button>
                            <a
                              href={`/api/pages/${encodeURIComponent(pg.id)}/export`}
                              download={`${pg.slug}.html`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>HTML Endir</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => startEditPage(pg)}
                              aria-label={`Səhifəni redaktə et: ${pg.title}`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Redaktə</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePage(pg)}
                              aria-label={`Səhifəni sil: ${pg.title}`}
                              className="inline-flex items-center gap-1 rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sil</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate(openUrl)}
                              className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Birbaşa aç</span>
                            </button>
                            <a
                              href={openUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${pg.title} səhifəsini yeni vərəqdə aç`}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              <span>Yeni vərəq</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: MOVING NEWS (TICKER) */}
          {activeTab === 'ticker' && (
            <div className="space-y-8">
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  {editingTickerId ? 'Hərəkətli Xəbəri Redaktə Et' : 'Yeni Hərəkətli Xəbər Əlavə Et'}
                </h2>
                <form onSubmit={handleSaveTicker} className="mt-4 space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="ticker-text" className="block text-xs font-semibold text-slate-700">
                        Hərəkətli Xəbər Mətni
                      </label>
                      <input
                        id="ticker-text"
                        type="text"
                        required
                        value={tickerText}
                        onChange={(e) => setTickerText(e.target.value)}
                        placeholder="Məs: TƏCİLİ: Yeni layihə təsdiqləndi"
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="ticker-link" className="block text-xs font-semibold text-slate-700">
                        Keçid Linki (istəyə bağlı)
                      </label>
                      <input
                        id="ticker-link"
                        type="text"
                        value={tickerLinkUrl}
                        onChange={(e) => setTickerLinkUrl(e.target.value)}
                        placeholder="/site/daily-dispatch və ya https://..."
                        className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-700">Hədəf Saytlar</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {db.sites.map((s) => (
                        <label
                          key={s.id}
                          className="inline-flex items-center gap-2 rounded border border-slate-300 px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={tickerSiteIds.includes(s.id)}
                            onChange={() => toggleSelection(tickerSiteIds, s.id, setTickerSiteIds)}
                          />
                          <span>{s.name}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={tickerSiteQuery}
                      onChange={(e) => setTickerSiteQuery(e.target.value)}
                      placeholder="Və ya sayt adı/linki daxil edin..."
                      aria-label="Hərəkətli xəbər üçün sayt adı və ya linki"
                      className="mt-2 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-900"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tickerIsActive}
                        onChange={(e) => setTickerIsActive(e.target.checked)}
                      />
                      <span>Saytlarda aktiv göstər</span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      {editingTickerId ? 'Yenilə' : 'Əlavə et'}
                    </button>
                  </div>
                </form>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  Hərəkətli Xəbər Lenti ({db.tickerItems.length})
                </h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {db.tickerItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.text}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.isActive ? 'Aktiv' : 'Deaktiv'} ·{' '}
                          {item.siteIds.map((id) => siteMap.get(id)?.name ?? id).join(', ')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditTicker(item)}
                          aria-label={`Redaktə et: ${item.text}`}
                          className="rounded border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-100"
                        >
                          Redaktə
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTicker(item.id)}
                          aria-label={`Sil: ${item.text}`}
                          className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: CATEGORIES CRUD */}
          {activeTab === 'categories' && (
            <div className="space-y-8">
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">Yeni Kateqoriya Əlavə Et</h2>
                <form onSubmit={handleCreateCategory} className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Kateqoriya adı (məs: Ekologiya)"
                    aria-label="Yeni kateqoriya adı"
                    className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-md bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                  >
                    Əlavə et
                  </button>
                </form>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  Mövcud Kateqoriyalar ({db.categories.length})
                </h2>
                <div className="mt-4 divide-y divide-slate-100">
                  {db.categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      {editingCatId === cat.id ? (
                        <div className="flex flex-1 items-center gap-2">
                          <input
                            type="text"
                            value={editingCatName}
                            onChange={(e) => setEditingCatName(e.target.value)}
                            aria-label="Kateqoriya adını yenilə"
                            className="rounded border border-slate-300 px-3 py-1 text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveCategoryEdit(cat)}
                            className="rounded bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                          >
                            Yadda saxla
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCatId(null)}
                            className="text-xs text-slate-500 underline"
                          >
                            Ləğv et
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                          <p className="text-xs font-mono-tabular text-slate-500">{cat.slug}</p>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setEditingCatName(cat.name);
                          }}
                          aria-label={`Redaktə et: ${cat.name}`}
                          className="rounded border border-slate-300 px-3 py-1 text-xs font-medium hover:bg-slate-100"
                        >
                          Redaktə
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          aria-label={`Sil: ${cat.name}`}
                          className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: SITES & PAGE BINDING */}
          {activeTab === 'sites' && (
            <div className="space-y-8">
              {/* Page Binding Form: bind page to a site by site name OR link */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  Səhifəni Sayta Bağla (Saytın adı və ya linki ilə)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  İstənilən səhifənin adını və linkini daxil edib hədəf saytı adı (məs: Daily Dispatch)
                  yaxud linki (məs: /site/daily-dispatch) ilə bağlayın.
                </p>

                <form onSubmit={handleCreateBinding} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="bind-page-name" className="block text-xs font-semibold text-slate-700">
                      Bağlanacaq Səhifənin Adı
                    </label>
                    <input
                      id="bind-page-name"
                      type="text"
                      required
                      value={bindPageName}
                      onChange={(e) => setBindPageName(e.target.value)}
                      placeholder="Məs: Xüsusi Arxiv Səhifəsi"
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="bind-page-url" className="block text-xs font-semibold text-slate-700">
                      Səhifənin Linki
                    </label>
                    <input
                      id="bind-page-url"
                      type="text"
                      required
                      value={bindPageUrl}
                      onChange={(e) => setBindPageUrl(e.target.value)}
                      placeholder="/site/texno-dalga və ya https://..."
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="bind-target-site" className="block text-xs font-semibold text-slate-700">
                      Hədəf Saytın Adı və ya Linki
                    </label>
                    <input
                      id="bind-target-site"
                      type="text"
                      list="site-name-link-suggestions"
                      required
                      value={bindTargetNameOrLink}
                      onChange={(e) => setBindTargetNameOrLink(e.target.value)}
                      placeholder="Sayt adı və ya /site/... linki yazın"
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                    <datalist id="site-name-link-suggestions">
                      {db.sites.map((s) => (
                        <option key={s.id} value={s.name} />
                      ))}
                      {db.sites.map((s) => (
                        <option key={`${s.id}-lnk`} value={s.customLink || `/site/${s.slug}`} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label htmlFor="bind-placement" className="block text-xs font-semibold text-slate-700">
                      Saytda Yerləşmə
                    </label>
                    <select
                      id="bind-placement"
                      value={bindPlacement}
                      onChange={(e) =>
                        setBindPlacement(e.target.value as 'header' | 'featured' | 'footer')
                      }
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                    >
                      <option value="header">Üst Menyu (Header)</option>
                      <option value="featured">Seçilmiş Səhifələr Bloku</option>
                      <option value="footer">Alt Menyu (Footer)</option>
                    </select>
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-md bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      Səhifəni Sayta Bağla
                    </button>
                  </div>
                </form>

                {db.pageBindings.length > 0 && (
                  <div className="mt-6 border-t border-slate-100 pt-4 divide-y divide-slate-100">
                    {db.pageBindings.map((b) => (
                      <div key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{b.pageName}</p>
                          <p className="text-xs text-slate-500">
                            {b.pageUrl} → {siteMap.get(b.siteId)?.name ?? b.siteId} ({b.placement})
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteBinding(b.id)}
                          aria-label={`Bağlantını sil: ${b.pageName}`}
                          className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          Sil
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Unlimited Sites Creation & Management */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  Yeni Sayt Əlavə Et (İstənilən Sayda Sayt İdarəetməsi)
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Kənar paneldən istədiyiniz qədər yeni sayt yarada, dizayn şablonu seçə və vahid mənbədən idarə edə bilərsiniz.
                </p>
                <form onSubmit={handleCreateSite} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="new-site-name" className="block text-xs font-semibold text-slate-700">
                      Yeni Saytın Adı
                    </label>
                    <input
                      id="new-site-name"
                      type="text"
                      required
                      value={newSiteName}
                      onChange={(e) => setNewSiteName(e.target.value)}
                      placeholder="Məs: Elm və Kosmos Portalı"
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-site-theme" className="block text-xs font-semibold text-slate-700">
                      Dizayn Şablonu
                    </label>
                    <select
                      id="new-site-theme"
                      value={newSiteTheme}
                      onChange={(e) => setNewSiteTheme(e.target.value as SiteTheme)}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900"
                    >
                      <option value="editorial">Klassik Qəzet Üslubu</option>
                      <option value="tech">Qaranlıq Texnologiya Portalı</option>
                      <option value="finance">Korporativ Maliyyə Jurnalı</option>
                      <option value="culture">Mədəniyyət və Sərgi Jurnalı</option>
                      <option value="sports">Dinamik İdman Arenası</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-site-link" className="block text-xs font-semibold text-slate-700">
                      Saytın Bağlı Linki / Yolu (istəyə bağlı)
                    </label>
                    <input
                      id="new-site-link"
                      type="text"
                      value={newSiteCustomLink}
                      onChange={(e) => setNewSiteCustomLink(e.target.value)}
                      placeholder="/site/elm-kosmos (boş qalsa avtomatik yaranar)"
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-site-tagline" className="block text-xs font-semibold text-slate-700">
                      Başlıq Şüarı
                    </label>
                    <input
                      id="new-site-tagline"
                      type="text"
                      value={newSiteTagline}
                      onChange={(e) => setNewSiteTagline(e.target.value)}
                      placeholder="Məs: Elmi kəşflər və kosmik xəbərlər"
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label htmlFor="new-site-desc" className="block text-xs font-semibold text-slate-700">
                      Qısa Təsvir
                    </label>
                    <input
                      id="new-site-desc"
                      type="text"
                      value={newSiteDescription}
                      onChange={(e) => setNewSiteDescription(e.target.value)}
                      placeholder="Saytın mövzu istiqaməti..."
                      className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Yeni Sayt Yarat</span>
                    </button>
                  </div>
                </form>
              </section>

              {/* All Sites Configuration */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-950">
                  Bütün Saytlar ({db.sites.length}) — Ad, Link, Dizayn və Kənar API Mənbəyi
                </h2>

                {editingSiteId && siteForm && (
                  <form
                    onSubmit={handleSaveSite}
                    className="mt-4 rounded-lg border border-slate-300 bg-slate-50 p-4 space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <label htmlFor="edit-site-name" className="block text-xs font-semibold text-slate-700">
                          Saytın Adı
                        </label>
                        <input
                          id="edit-site-name"
                          type="text"
                          required
                          value={siteForm.name}
                          onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-site-link" className="block text-xs font-semibold text-slate-700">
                          Saytın Bağlı Linki / URL
                        </label>
                        <input
                          id="edit-site-link"
                          type="text"
                          required
                          value={siteForm.customLink}
                          onChange={(e) => setSiteForm({ ...siteForm, customLink: e.target.value })}
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-site-theme" className="block text-xs font-semibold text-slate-700">
                          Dizayn Şablonu
                        </label>
                        <select
                          id="edit-site-theme"
                          value={siteForm.theme}
                          onChange={(e) =>
                            setSiteForm({ ...siteForm, theme: e.target.value as SiteTheme })
                          }
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                        >
                          <option value="editorial">Klassik Qəzet Üslubu</option>
                          <option value="tech">Qaranlıq Texnologiya Portalı</option>
                          <option value="finance">Korporativ Maliyyə Jurnalı</option>
                          <option value="culture">Mədəniyyət və Sərgi Jurnalı</option>
                          <option value="sports">Dinamik İdman Arenası</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="edit-site-tagline" className="block text-xs font-semibold text-slate-700">
                        Başlıq Şüarı
                      </label>
                      <input
                        id="edit-site-tagline"
                        type="text"
                        value={siteForm.tagline}
                        onChange={(e) => setSiteForm({ ...siteForm, tagline: e.target.value })}
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Saytın Üst Keçid Linkləri</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {siteForm.navLinks.map((nl) => (
                          <span
                            key={nl.id}
                            className="inline-flex items-center gap-2 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          >
                            <span>
                              {nl.label} ({nl.url})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setSiteForm({
                                  ...siteForm,
                                  navLinks: siteForm.navLinks.filter((x) => x.id !== nl.id),
                                })
                              }
                              className="text-red-600"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={siteNavLabel}
                          onChange={(e) => setSiteNavLabel(e.target.value)}
                          placeholder="Menyu link adı"
                          className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="text"
                          value={siteNavUrl}
                          onChange={(e) => setSiteNavUrl(e.target.value)}
                          placeholder="URL"
                          className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!siteNavLabel.trim() || !siteNavUrl.trim()) return;
                            setSiteForm({
                              ...siteForm,
                              navLinks: [
                                ...siteForm.navLinks,
                                {
                                  id: `nl-${Date.now()}`,
                                  label: siteNavLabel.trim(),
                                  url: siteNavUrl.trim(),
                                },
                              ],
                            });
                            setSiteNavLabel('');
                            setSiteNavUrl('');
                          }}
                          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                        >
                          Menyuya əlavə et
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSiteId(null);
                          setSiteForm(null);
                        }}
                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium"
                      >
                        Ləğv et
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="rounded bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        Yadda saxla
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-4 divide-y divide-slate-100">
                  {db.sites.map((site) => {
                    const sitePath = site.customLink || `/site/${site.slug}`;
                    return (
                      <div
                        key={site.id}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-950">{site.name}</p>
                          <p className="text-xs font-mono-tabular text-slate-500">
                            {sitePath} · {site.theme} · {db.viewStats?.siteViews[site.id] ?? 0} baxış · API: /api/public/sites/{site.slug}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const fullUrl = `${window.location.origin}${sitePath}`;
                              navigator.clipboard?.writeText(fullUrl).catch(() => {});
                              notify('ok', `Link kopyalandı: ${fullUrl}`);
                            }}
                            aria-label={`Linki kopyala: ${site.name}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Linki kopyala</span>
                          </button>
                          <a
                            href={`/api/sites/${encodeURIComponent(site.id)}/export`}
                            download={`${site.slug}.html`}
                            aria-label={`HTML fayl kimi endir: ${site.name}`}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                          >
                            <Download className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>HTML Endir</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => startEditSite(site)}
                            aria-label={`Saytı redaktə et: ${site.name}`}
                            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-100"
                          >
                            Redaktə
                          </button>
                          {db.sites.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSite(site)}
                              aria-label={`Saytı sil: ${site.name}`}
                              className="rounded border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              Sil
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigate(sitePath)}
                            className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Birbaşa aç</span>
                          </button>
                          <a
                            href={sitePath}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${site.name} saytını yeni vərəqdə aç`}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <span>Yeni vərəq</span>
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: VIEW STATS */}
          {activeTab === 'views' && (() => {
            const stats = db.viewStats;
            const totalViews = stats?.totalViews ?? 0;
            const topSiteInfo = getTopSiteByViews(db.sites, stats);
            const totalArticleReads = getTotalArticleViews(stats);
            const sortedSitesByViews = [...db.sites].sort(
              (a, b) => (stats?.siteViews[b.id] ?? 0) - (stats?.siteViews[a.id] ?? 0)
            );
            const maxSiteViews = Math.max(
              1,
              ...sortedSitesByViews.map((s) => stats?.siteViews[s.id] ?? 0)
            );
            const sortedPagesByViews = [...(db.pages ?? [])].sort(
              (a, b) => (stats?.pageViews[b.id] ?? 0) - (stats?.pageViews[a.id] ?? 0)
            );
            const sortedArticlesByViews = [...db.articles].sort(
              (a, b) => (stats?.articleViews[b.id] ?? 0) - (stats?.articleViews[a.id] ?? 0)
            );
            const dailyEntries = Object.entries(stats?.dailyViews ?? {}).sort((a, b) =>
              b[0].localeCompare(a[0])
            );

            return (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    Sayt və səhifə ziyarətləri, eləcə də məqalə oxunuşları real vaxtda qeydə alınır.
                    {stats?.lastViewedAt && (
                      <span className="ml-2 font-mono-tabular text-slate-600">
                        Son baxış: {formatAzDate(stats.lastViewedAt)}
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await resetViewStats();
                        await onRefreshDb();
                        notify('ok', 'Baxış statistikası sıfırlandı.');
                      } catch (err) {
                        notify('err', err instanceof Error ? err.message : 'Sıfırlama xətası.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Baxış sayğacını sıfırla</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ümumi Baxış Sayı
                    </p>
                    <p className="mt-2 font-mono-tabular text-3xl font-bold text-slate-950">
                      {totalViews}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Bütün sayt və səhifələr üzrə</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Ən Çox Baxılan Sayt
                    </p>
                    <p className="mt-2 truncate text-xl font-bold text-slate-950">
                      {topSiteInfo.site?.name ?? '—'}
                    </p>
                    <p className="mt-1 font-mono-tabular text-xs text-slate-500">
                      {topSiteInfo.views} baxış
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Məqalə Oxunuşları
                    </p>
                    <p className="mt-2 font-mono-tabular text-3xl font-bold text-slate-950">
                      {totalArticleReads}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Tam mətn açılışları</p>
                  </div>
                </div>

                <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                  <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-950">
                    Saytlar üzrə Baxış Sayı
                  </h2>
                  <div className="mt-4 space-y-4">
                    {sortedSitesByViews.map((site) => {
                      const count = stats?.siteViews[site.id] ?? 0;
                      const pct = Math.round((count / maxSiteViews) * 100);
                      const sitePath = site.customLink || `/site/${site.slug}`;
                      return (
                        <div key={site.id} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-semibold text-slate-900">{site.name}</span>
                              <span className="font-mono-tabular text-xs text-slate-500">
                                ({sitePath})
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono-tabular text-xs font-bold text-slate-900">
                                {count} baxış
                              </span>
                              <button
                                type="button"
                                onClick={() => onNavigate(sitePath)}
                                className="inline-flex items-center gap-1 rounded border border-slate-300 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                              >
                                <Eye className="h-3 w-3" aria-hidden="true" />
                                <span>Birbaşa aç</span>
                              </button>
                            </div>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded bg-slate-100">
                            <div
                              className="h-full rounded bg-slate-900 transition-all"
                              style={{ width: `${count > 0 ? Math.max(pct, 4) : 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-950">
                      Səhifələr üzrə Baxış Sayı
                    </h2>
                    {sortedPagesByViews.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">Səhifə yoxdur.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {sortedPagesByViews.map((pg) => {
                          const primarySite = db.sites.find((s) => pg.siteIds.includes(s.id));
                          const openUrl = getPageRouteForSite(pg, primarySite);
                          return (
                            <div
                              key={pg.id}
                              className="flex items-center justify-between gap-3 py-3 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">{pg.title}</p>
                                <p className="truncate font-mono-tabular text-slate-500">{openUrl}</p>
                              </div>
                              <span className="font-mono-tabular shrink-0 font-bold text-slate-800">
                                {stats?.pageViews[pg.id] ?? 0} baxış
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-950">
                      Xəbərlər üzrə Oxunuş Sayı
                    </h2>
                    {sortedArticlesByViews.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">Xəbər yoxdur.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {sortedArticlesByViews.slice(0, 12).map((art) => (
                          <div
                            key={art.id}
                            className="flex items-center justify-between gap-3 py-3 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900">{art.title}</p>
                              <p className="font-mono-tabular text-slate-500">
                                {formatAzDate(art.publishedAt)}
                              </p>
                            </div>
                            <span className="font-mono-tabular shrink-0 font-bold text-slate-800">
                              {stats?.articleViews[art.id] ?? 0} oxunuş
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                {dailyEntries.length > 0 && (
                  <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h2 className="border-b border-slate-100 pb-3 text-base font-bold text-slate-950">
                      Günlük Baxış Dinamikası
                    </h2>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
                      {dailyEntries.map(([day, count]) => (
                        <div
                          key={day}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                        >
                          <p className="font-mono-tabular text-[11px] text-slate-500">{day}</p>
                          <p className="font-mono-tabular text-base font-bold text-slate-900">
                            {count} baxış
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            );
          })()}

          {/* TAB 6: SUBSCRIBERS */}
          {activeTab === 'subscribers' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <h2 className="text-base font-bold text-slate-950">
                  Sayt Abunəçiləri ({filteredSubscribers.length})
                </h2>
                <select
                  aria-label="Abunəçiləri sayta görə süz"
                  value={subSiteFilter}
                  onChange={(e) => setSubSiteFilter(e.target.value)}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="all">Bütün saytlar</option>
                  {db.sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {filteredSubscribers.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">Hələ abunəçi yoxdur.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {filteredSubscribers.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{sub.email}</p>
                        <p className="text-xs text-slate-500">
                          {sub.name} · {siteMap.get(sub.siteId)?.name ?? sub.siteId} ·{' '}
                          <span className="font-mono-tabular">{formatAzDate(sub.subscribedAt)}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteSubscriber(sub.id);
                          await onRefreshDb();
                          notify('ok', 'Abunəçi silindi.');
                        }}
                        aria-label={`Abunəçini sil: ${sub.email}`}
                        className="rounded border border-red-200 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                      >
                        Sil
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 7: PERSONAL ADS & GOOGLE ADSENSE */}
          {activeTab === 'ads' && (
            <div className="space-y-6">
              {/* Personal Ads Section */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-950">
                        {editingAdId ? 'Şəxsi Reklamı Redaktə Et' : 'Şəxsi Reklamlar (Yuxarı Xüsusi Yer)'}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Şəxsi reklamlar saytın ən yuxarı hissəsində, yalnız öz xüsusi bölməsində görünür. Aktiv reklam olmadıqda heç bir boş yer və ya çərçivə göstərilmir.
                      </p>
                    </div>
                    {editingAdId && (
                      <button
                        type="button"
                        onClick={resetAdForm}
                        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Ləğv et
                      </button>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSavePersonalAd} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="ad-title" className="block text-xs font-semibold text-slate-700">
                        Reklam Başlığı *
                      </label>
                      <input
                        id="ad-title"
                        type="text"
                        required
                        value={adTitle}
                        onChange={(e) => setAdTitle(e.target.value)}
                        placeholder="Məsələn: Global Finance Summit 2026"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ad-subtitle" className="block text-xs font-semibold text-slate-700">
                        Qısa Açıqlama (İstəyə bağlı)
                      </label>
                      <input
                        id="ad-subtitle"
                        type="text"
                        value={adSubtitle}
                        onChange={(e) => setAdSubtitle(e.target.value)}
                        placeholder="Məsələn: Register today for early access."
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="ad-link" className="block text-xs font-semibold text-slate-700">
                        Keçid Linki (URL) *
                      </label>
                      <input
                        id="ad-link"
                        type="text"
                        required
                        value={adLinkUrl}
                        onChange={(e) => setAdLinkUrl(e.target.value)}
                        placeholder="https://example.com"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ad-cta" className="block text-xs font-semibold text-slate-700">
                        Düymə Mətni (Saytda ingiliscə görünür)
                      </label>
                      <input
                        id="ad-cta"
                        type="text"
                        value={adCtaLabel}
                        onChange={(e) => setAdCtaLabel(e.target.value)}
                        placeholder="Learn More"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ad-image-url" className="block text-xs font-semibold text-slate-700">
                      Reklam Şəkli (URL və ya Kompüterdən Yüklə)
                    </label>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <input
                        id="ad-image-url"
                        type="text"
                        value={adImageUrl}
                        onChange={(e) => setAdImageUrl(e.target.value)}
                        placeholder="https://... və ya boş saxlayın"
                        className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      />
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Şəkil Yüklə</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAdImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-700">Görünəcəyi Saytlar</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {db.sites.map((s) => {
                        const checked = adSiteIds.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => toggleSelection(adSiteIds, s.id, setAdSiteIds)}
                            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                              checked
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adIsActive}
                        onChange={(e) => setAdIsActive(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900"
                      />
                      <span>Reklam aktivdir (Yuxarı şəxsi yerdə göstər)</span>
                    </label>

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{editingAdId ? 'Reklamı Yenilə' : 'Şəxsi Reklamı Yayımla'}</span>
                    </button>
                  </div>
                </form>

                {/* Personal Ads List */}
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Mövcud Şəxsi Reklamlar ({(db.personalAds ?? []).length})
                  </h3>
                  {(db.personalAds ?? []).length === 0 ? (
                    <p className="py-6 text-center text-sm text-slate-500">
                      Hələ şəxsi reklam əlavə edilməyib. Yuxarı xüsusi reklam yeri hazırda saytda görünmür.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100">
                      {(db.personalAds ?? []).map((ad) => (
                        <div
                          key={ad.id}
                          className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {ad.imageUrl && (
                              <img
                                src={ad.imageUrl}
                                alt={ad.title}
                                className="h-12 w-16 shrink-0 rounded border border-slate-200 object-cover"
                              />
                            )}
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-sm font-semibold text-slate-950">
                                  {ad.title}
                                </p>
                                <span
                                  className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                    ad.isActive
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                                  }`}
                                >
                                  {ad.isActive ? 'Aktiv' : 'Dayandırılıb'}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {ad.linkUrl} · {ad.ctaLabel || 'Learn More'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleTogglePersonalAd(ad)}
                              className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {ad.isActive ? 'Dayandır' : 'Aktiv et'}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditAd(ad)}
                              className="inline-flex items-center gap-1 rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Edit3 className="h-3 w-3" aria-hidden="true" />
                              <span>Redaktə</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePersonalAd(ad)}
                              className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                              <span>Sil</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Google AdSense Configuration Section */}
              <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="border-b border-slate-100 pb-4">
                  <h2 className="text-base font-bold text-slate-950">
                    Google AdSense İnteqrasiyası
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Google AdSense reklamları yuxarıdakı şəxsi reklam bölməsindən ayrıdır — xəbər lentinin altında və ya footer üzərində görünür. Aktiv olmadıqda saytda görünmür.
                  </p>
                </div>

                <form onSubmit={handleSaveAdSense} className="mt-5 space-y-4">
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-900 cursor-pointer">
                    <input
                      id="adsense-enabled"
                      type="checkbox"
                      checked={adsenseEnabled}
                      onChange={(e) => setAdsenseEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-slate-900"
                    />
                    <span>Google AdSense aktiv edilsin</span>
                  </label>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="adsense-client" className="block text-xs font-semibold text-slate-700">
                        Publisher Client ID (ca-pub-...)
                      </label>
                      <input
                        id="adsense-client"
                        type="text"
                        value={adsenseClientId}
                        onChange={(e) => setAdsenseClientId(e.target.value)}
                        placeholder="ca-pub-1234567890123456"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono-tabular text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adsense-slot" className="block text-xs font-semibold text-slate-700">
                        Ad Slot ID (Rəqəmsal)
                      </label>
                      <input
                        id="adsense-slot"
                        type="text"
                        value={adsenseSlotId}
                        onChange={(e) => setAdsenseSlotId(e.target.value)}
                        placeholder="1234567890"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono-tabular text-sm focus:border-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="adsense-format" className="block text-xs font-semibold text-slate-700">
                        Reklam Formatı
                      </label>
                      <select
                        id="adsense-format"
                        value={adsenseFormat}
                        onChange={(e) => setAdsenseFormat(e.target.value as AdSenseConfig['format'])}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      >
                        <option value="auto">Avtomatik (Auto Responsive)</option>
                        <option value="horizontal">Üfüqi Banner (Horizontal)</option>
                        <option value="rectangle">Düzbucaqlı Blok (Rectangle)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="adsense-placement" className="block text-xs font-semibold text-slate-700">
                        Yerləşmə Bölməsi (Şəxsi reklamdan ayrı)
                      </label>
                      <select
                        id="adsense-placement"
                        value={adsensePlacement}
                        onChange={(e) =>
                          setAdsensePlacement(e.target.value as AdSenseConfig['placement'])
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-slate-900 focus:outline-none"
                      >
                        <option value="below-news">Xəbərlərdən aşağıda (Abunə qutusunun üstü)</option>
                        <option value="above-footer">Footer-dən yuxarıda</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-700">AdSense Aktiv Olan Saytlar</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {db.sites.map((s) => {
                        const checked = adsenseSiteIds.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => toggleSelection(adsenseSiteIds, s.id, setAdsenseSiteIds)}
                            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                              checked
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-slate-100 pt-4">
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      AdSense Parametrlərini Saxla
                    </button>
                  </div>
                </form>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
