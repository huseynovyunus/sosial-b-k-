import {
  ArrowUpRight,
  Bell,
  Flame,
  Home,
  LayoutGrid,
  Menu,
  MessageSquare,
  Moon,
  Newspaper,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  computeActiveAuthors,
  computeCategoryCounts,
  filterAndSortConnectPosts,
} from '../../lib/connectAlgorithms';
import {
  addConnectComment,
  createConnectPost,
  deleteConnectPost,
  fetchConnectBootstrap,
  incrementConnectShare,
  markAllConnectNotificationsRead,
  submitConnectReport,
  toggleConnectBookmark,
  toggleConnectLike,
  toggleConnectRepost,
  updateConnectProfile,
} from '../../lib/connectApi';
import { useColorMode } from '../../lib/useColorMode';
import type {
  ConnectAvatarTone,
  ConnectCategory,
  ConnectDatabase,
  ConnectFeedTab,
  ConnectPost,
} from '../../types/connect';
import {
  ComposeModal,
  MenuDrawer,
  NotificationsModal,
  ReportModal,
} from './ConnectModals';
import { ConnectProfileView } from './ConnectProfileView';
import {
  CONNECT_CATEGORY_LIST,
  CategoryIcon,
  ConnectAvatar,
  VerifiedBadge,
} from './connectUi';
import { GlobeLogo } from './GlobeLogo';
import { PostCard } from './PostCard';
import { PostComposer } from './PostComposer';

type NavDestination = 'home' | 'search' | 'popular' | 'profile';

export function ConnectApp({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { isDark, toggleColorMode } = useColorMode();
  const [data, setData] = useState<ConnectDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [navView, setNavView] = useState<NavDestination>('home');
  const [feedTab, setFeedTab] = useState<ConnectFeedTab>('latest');
  const [selectedCategory, setSelectedCategory] = useState<ConnectCategory | 'all'>('all');
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [composeOpen, setComposeOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportingPost, setReportingPost] = useState<ConnectPost | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadData = useCallback(async () => {
    try {
      const next = await fetchConnectBootstrap();
      setData(next);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Məlumatlar yüklənmədi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (navView === 'search') {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [navView]);

  const posts = data?.posts ?? [];
  const notifications = data?.notifications ?? [];
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const visiblePosts = useMemo(
    () =>
      filterAndSortConnectPosts(posts, {
        tab: navView === 'popular' ? 'popular' : feedTab,
        category: selectedCategory,
        searchQuery,
      }),
    [posts, navView, feedTab, selectedCategory, searchQuery]
  );

  const categoryCounts = useMemo(() => computeCategoryCounts(posts), [posts]);
  const activeAuthors = useMemo(() => computeActiveAuthors(posts).slice(0, 5), [posts]);

  const replacePost = useCallback((updated: ConnectPost) => {
    setData((prev) =>
      prev
        ? { ...prev, posts: prev.posts.map((item) => (item.id === updated.id ? updated : item)) }
        : prev
    );
  }, []);

  const handleCreatePost = async (payload: { content: string; category: ConnectCategory }) => {
    const created = await createConnectPost(payload);
    setData((prev) => (prev ? { ...prev, posts: [created, ...prev.posts] } : prev));
    setNavView('home');
    setFeedTab('latest');
    setSelectedCategory('all');
    showToast('Paylaşımınız dərc olundu!');
    void loadData();
  };

  const handleLike = async (id: string) => {
    try {
      const updated = await toggleConnectLike(id);
      replacePost(updated);
      void loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xəta baş verdi.');
    }
  };

  const handleRepost = async (id: string) => {
    try {
      const updated = await toggleConnectRepost(id);
      replacePost(updated);
      showToast(updated.repostedByMe ? 'Yenidən paylaşıldı!' : 'Geri alındı.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xəta baş verdi.');
    }
  };

  const handleShare = async (id: string) => {
    try {
      const updated = await incrementConnectShare(id);
      replacePost(updated);
      const url = `${window.location.origin}/?post=${encodeURIComponent(id)}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => undefined);
      }
      showToast('Paylaşım linki kopyalandı.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xəta baş verdi.');
    }
  };

  const handleBookmark = async (id: string) => {
    try {
      const updated = await toggleConnectBookmark(id);
      replacePost(updated);
      showToast(updated.bookmarkedByMe ? 'Yadda saxlanıldı.' : 'Yaddaşdan çıxarıldı.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xəta baş verdi.');
    }
  };

  const handleCopyLink = async (post: ConnectPost) => {
    const url = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url).catch(() => undefined);
    }
    showToast('Link kopyalandı.');
  };

  const handleComment = async (postId: string, text: string) => {
    const res = await addConnectComment(postId, text);
    replacePost(res.post);
    showToast('Şərhiniz əlavə edildi.');
    void loadData();
  };

  const handleReportSubmit = async (postId: string, reason: string, details: string) => {
    await submitConnectReport(postId, reason, details);
    showToast('Şikayətiniz qəbul olundu. Təşəkkür edirik.');
  };

  const handleDeletePost = async (id: string) => {
    try {
      await deleteConnectPost(id);
      setData((prev) =>
        prev ? { ...prev, posts: prev.posts.filter((p) => p.id !== id) } : prev
      );
      showToast('Paylaşım silindi.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Paylaşım silinmədi.');
    }
  };

  const handleMarkAllRead = async () => {
    const updated = await markAllConnectNotificationsRead();
    setData((prev) => (prev ? { ...prev, notifications: updated } : prev));
  };

  const handleSaveProfile = async (payload: {
    name: string;
    handle: string;
    bio: string;
    avatarTone: ConnectAvatarTone;
  }) => {
    const updatedProfile = await updateConnectProfile(payload);
    setData((prev) =>
      prev
        ? {
            ...prev,
            profile: updatedProfile,
            posts: prev.posts.map((p) =>
              p.isMine
                ? {
                    ...p,
                    authorName: updatedProfile.name,
                    authorHandle: updatedProfile.handle,
                    authorInitials: updatedProfile.initials,
                    authorTone: updatedProfile.avatarTone,
                  }
                : p
            ),
          }
        : prev
    );
    showToast('Profil yeniləndi.');
  };

  const handleSelectNav = (dest: NavDestination) => {
    setNavView(dest);
    if (dest === 'home') {
      setFeedTab('latest');
      setSelectedCategory('all');
      setSearchQuery('');
    } else if (dest === 'popular') {
      setFeedTab('popular');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#083EA8] text-white">
        <div className="flex flex-col items-center gap-3">
          <GlobeLogo size={56} />
          <p className="text-sm font-semibold tracking-wide text-blue-100">24Connect yüklənir...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#EDF3FC] p-6 text-center text-[#0B1730]">
        <GlobeLogo size={56} />
        <p className="text-base font-bold text-rose-700">{error ?? 'Sosial lent yüklənmədi.'}</p>
        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadData();
          }}
          className="min-h-[42px] rounded-full bg-[#0B4EC2] px-6 text-sm font-semibold text-white"
        >
          Yenidən cəhd et
        </button>
      </div>
    );
  }

  const filterButtons: { id: ConnectFeedTab; label: string; icon: typeof Flame }[] = [
    { id: 'latest', label: 'Ən sonlar', icon: Flame },
    { id: 'popular', label: 'Populyar', icon: Star },
    { id: 'discussed', label: 'Müzakirə', icon: MessageSquare },
    { id: 'categories', label: 'Kateqoriyalar', icon: LayoutGrid },
  ];

  const activeFilter = navView === 'popular' ? 'popular' : feedTab;

  return (
    <div
      className={`min-h-screen pb-24 transition-colors lg:pb-12 ${
        isDark
          ? 'bg-[#081022] text-slate-100'
          : 'bg-gradient-to-b from-[#DDE9FC] via-[#EEF4FE] to-[#F4F8FF] text-[#0B1730]'
      }`}
    >
      {/* Royal Blue Hero Header (faithful to 24Connect design) */}
      <header
        className={`relative overflow-hidden ${
          isDark
            ? 'bg-gradient-to-br from-[#061A4C] via-[#0A2F82] to-[#083B9C]'
            : 'bg-gradient-to-br from-[#042678] via-[#0A48BD] to-[#0E64DE]'
        } pb-14 pt-5 text-white sm:pb-16 sm:pt-6`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 bottom-0 h-52 w-52 rounded-full bg-blue-300/20 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-2.5 px-3.5 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            className="flex min-w-0 items-center gap-2.5 rounded-2xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 sm:gap-3"
          >
            <div className="hidden sm:block">
              <GlobeLogo size={54} />
            </div>
            <div className="sm:hidden">
              <GlobeLogo size={44} />
            </div>
            <div className="min-w-0">
              <div className="text-[24px] font-extrabold leading-none tracking-tight sm:text-[32px]">
                <span className="text-white">24</span>
                <span className="text-[#1FE4C7]">Connect</span>
              </div>
              <p className="mt-1 text-[11px] font-medium leading-tight text-blue-100/95 sm:text-sm">
                Fikrinizi paylaşın, müzakirəyə qoşulun!
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleColorMode}
              aria-label={isDark ? 'Gündüz rejiminə keç' : 'Gecə rejiminə keç'}
              data-testid="connect-color-mode-toggle"
              className="hidden h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 sm:inline-flex"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Bildirişlər (${unreadCount} oxunmamış)`}
              data-testid="connect-notifications-btn"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-sm transition-colors hover:bg-white/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Bell className="h-5 w-5 fill-white" aria-hidden="true" />
              {unreadCount > 0 && (
                <span
                  data-testid="connect-unread-badge"
                  className="font-mono-tabular absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#FF2E54] px-1 text-[11px] font-bold text-white shadow-sm"
                >
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Menyunu aç"
              data-testid="connect-menu-btn"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-sm transition-colors hover:bg-white/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Layout (Mobile stack + Desktop 3-column) */}
      <main className="relative mx-auto -mt-9 max-w-6xl px-3.5 sm:px-6 lg:grid lg:grid-cols-[230px_minmax(0,1fr)_270px] lg:items-start lg:gap-6">
        {/* Desktop Left Sidebar */}
        <aside className="sticky top-6 hidden space-y-4 lg:block">
          <nav
            aria-label="Əsas naviqasiya"
            className={`rounded-[26px] border p-3 ${
              isDark
                ? 'border-slate-800 bg-[#101C36]'
                : 'border-white/90 bg-white/95 shadow-[0_12px_30px_rgba(7,46,134,0.1)]'
            }`}
          >
            <ul className="space-y-1">
              {[
                { id: 'home' as const, label: 'Ana səhifə', icon: Home },
                { id: 'search' as const, label: 'Axtarış', icon: Search },
                { id: 'popular' as const, label: 'Populyar', icon: Flame },
                { id: 'profile' as const, label: 'Profil', icon: User },
              ].map((item) => {
                const Icon = item.icon;
                const active = navView === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-semibold transition-colors ${
                        active
                          ? 'bg-[#0B4EC2] text-white shadow-sm'
                          : isDark
                            ? 'text-slate-200 hover:bg-slate-800'
                            : 'text-[#1D355E] hover:bg-[#EEF4FE]'
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(true)}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl px-3.5 text-sm font-semibold transition-colors ${
                    isDark
                      ? 'text-slate-200 hover:bg-slate-800'
                      : 'text-[#1D355E] hover:bg-[#EEF4FE]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Bell className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span>Bildirişlər</span>
                  </span>
                  {unreadCount > 0 && (
                    <span className="font-mono-tabular rounded-full bg-[#FF2E54] px-2 py-0.5 text-[11px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </li>
            </ul>

            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1274FF] to-[#084BBF] px-4 text-sm font-bold text-white shadow-[0_8px_18px_rgba(11,78,194,0.28)] transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Yeni paylaşım</span>
            </button>
          </nav>

          <div
            className={`rounded-[26px] border p-3.5 ${
              isDark ? 'border-slate-800 bg-[#101C36]' : 'border-[#E1EBFB] bg-white/90'
            }`}
          >
            <p className={`px-2 text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>
              Xəbər sistemi
            </p>
            <div className="mt-2 space-y-1">
              <button
                type="button"
                onClick={() => onNavigate('/site/daily-dispatch')}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                  isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-[#1D355E] hover:bg-[#EEF4FE]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Newspaper className="h-3.5 w-3.5 text-[#0B63F6]" aria-hidden="true" />
                  <span>Daily Dispatch</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                  isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-[#1D355E] hover:bg-[#EEF4FE]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Settings className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span>İdarəetmə Paneli</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* Center Primary Feed Column */}
        <section className="min-w-0 space-y-4">
          {navView === 'profile' ? (
            <ConnectProfileView
              profile={data.profile}
              posts={posts}
              isDark={isDark}
              onSaveProfile={handleSaveProfile}
              onLike={(id) => void handleLike(id)}
              onRepost={(id) => void handleRepost(id)}
              onShare={(id) => void handleShare(id)}
              onBookmark={(id) => void handleBookmark(id)}
              onComment={handleComment}
              onReport={(post) => setReportingPost(post)}
              onCopyLink={(post) => void handleCopyLink(post)}
              onDelete={(id) => void handleDeletePost(id)}
            />
          ) : (
            <>
              {/* Composer Card */}
              <PostComposer
                profile={data.profile}
                isDark={isDark}
                onSubmit={handleCreatePost}
              />

              {/* Search Panel when active */}
              {navView === 'search' && (
                <div
                  className={`flex items-center gap-2 rounded-[22px] border px-4 py-2 ${
                    isDark
                      ? 'border-slate-700 bg-[#101C36]'
                      : 'border-[#DCE7FA] bg-white shadow-[0_8px_22px_rgba(12,56,145,0.06)]'
                  }`}
                >
                  <Search className="h-4 w-4 shrink-0 text-[#0B63F6]" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Paylaşım, müəllif və ya mövzu axtar..."
                    aria-label="Axtarış"
                    data-testid="connect-search-input"
                    className="h-9 min-w-0 flex-1 bg-transparent text-sm focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Axtarışı təmizlə"
                      className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              {/* Filter Pill Strip */}
              <div
                role="tablist"
                aria-label="Lent filtrləri"
                className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar sm:gap-2"
              >
                {filterButtons.map((tab) => {
                  const Icon = tab.icon;
                  const isActive =
                    tab.id === 'categories'
                      ? categoriesExpanded || selectedCategory !== 'all'
                      : activeFilter === tab.id && !categoriesExpanded;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-testid={`filter-tab-${tab.id}`}
                      onClick={() => {
                        if (tab.id === 'categories') {
                          setCategoriesExpanded((prev) => !prev);
                        } else {
                          setCategoriesExpanded(false);
                          setFeedTab(tab.id);
                          if (navView === 'popular' && tab.id !== 'popular') {
                            setNavView('home');
                          }
                        }
                      }}
                      className={`inline-flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[12.5px] font-bold transition-all active:scale-95 sm:min-h-[40px] sm:gap-1.5 sm:px-4 sm:text-[13.5px] ${
                        isActive
                          ? 'bg-gradient-to-r from-[#0B55CC] to-[#083D9F] text-white shadow-[0_6px_16px_rgba(11,78,194,0.28)]'
                          : isDark
                            ? 'border border-slate-700 bg-[#101C36] text-slate-200 hover:bg-slate-800'
                            : 'border border-white bg-white/95 text-[#142544] shadow-[0_4px_12px_rgba(12,56,145,0.08)] hover:bg-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Expandable Categories Bar */}
              {(categoriesExpanded || selectedCategory !== 'all') && (
                <div
                  className={`flex flex-wrap items-center gap-2 rounded-2xl border p-3 ${
                    isDark
                      ? 'border-slate-800 bg-[#101C36]'
                      : 'border-[#DCE7FA] bg-white/90'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-[#0B4EC2] text-white'
                        : isDark
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-[#EEF4FE] text-[#1D355E] hover:bg-[#DCE9FC]'
                    }`}
                  >
                    <span>Hamısı</span>
                    <span className="font-mono-tabular opacity-80">{posts.length}</span>
                  </button>
                  {CONNECT_CATEGORY_LIST.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      data-testid={`cat-chip-${cat}`}
                      onClick={() => setSelectedCategory(cat)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                        selectedCategory === cat
                          ? 'bg-[#0B4EC2] text-white'
                          : isDark
                            ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                            : 'bg-[#EEF4FE] text-[#1D355E] hover:bg-[#DCE9FC]'
                      }`}
                    >
                      <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                      <span>{cat}</span>
                      <span className="font-mono-tabular opacity-75">
                        {categoryCounts[cat] ?? 0}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Feed Posts Stream */}
              {visiblePosts.length === 0 ? (
                <div
                  className={`rounded-[26px] border px-6 py-12 text-center ${
                    isDark
                      ? 'border-slate-800 bg-[#101C36] text-slate-400'
                      : 'border-[#E1EBFB] bg-white/95 text-[#556987]'
                  }`}
                >
                  <p className="text-sm font-semibold">Uyğun paylaşım tapılmadı.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setFeedTab('latest');
                    }}
                    className="mt-3 text-xs font-bold text-[#0B63F6] hover:underline"
                  >
                    Bütün paylaşımları göstər
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {visiblePosts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      profile={data.profile}
                      isDark={isDark}
                      onLike={(id) => void handleLike(id)}
                      onRepost={(id) => void handleRepost(id)}
                      onShare={(id) => void handleShare(id)}
                      onBookmark={(id) => void handleBookmark(id)}
                      onComment={handleComment}
                      onReport={(p) => setReportingPost(p)}
                      onCopyLink={(p) => void handleCopyLink(p)}
                      onDelete={(id) => void handleDeletePost(id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {/* Desktop Right Sidebar */}
        <aside className="sticky top-6 hidden space-y-4 lg:block">
          <div
            className={`rounded-[26px] border p-4 ${
              isDark
                ? 'border-slate-800 bg-[#101C36]'
                : 'border-white/90 bg-white/95 shadow-[0_12px_30px_rgba(7,46,134,0.1)]'
            }`}
          >
            <h2 className="text-sm font-extrabold">Kateqoriyalar</h2>
            <ul className="mt-3 space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setNavView('home');
                    setSelectedCategory('all');
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    selectedCategory === 'all' && navView !== 'profile'
                      ? isDark
                        ? 'bg-blue-950/60 text-blue-300'
                        : 'bg-[#EAF2FF] text-[#0B4EC2]'
                      : isDark
                        ? 'text-slate-300 hover:bg-slate-800'
                        : 'text-[#2C3E5E] hover:bg-[#F2F6FE]'
                  }`}
                >
                  <span>Hamısı</span>
                  <span className="font-mono-tabular opacity-75">{posts.length}</span>
                </button>
              </li>
              {CONNECT_CATEGORY_LIST.map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => {
                      setNavView('home');
                      setSelectedCategory(cat);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      selectedCategory === cat && navView !== 'profile'
                        ? isDark
                          ? 'bg-blue-950/60 text-blue-300'
                          : 'bg-[#EAF2FF] text-[#0B4EC2]'
                        : isDark
                          ? 'text-slate-300 hover:bg-slate-800'
                          : 'text-[#2C3E5E] hover:bg-[#F2F6FE]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <CategoryIcon category={cat} className="h-3.5 w-3.5" />
                      <span>{cat}</span>
                    </span>
                    <span className="font-mono-tabular opacity-75">
                      {categoryCounts[cat] ?? 0}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div
            className={`rounded-[26px] border p-4 ${
              isDark
                ? 'border-slate-800 bg-[#101C36]'
                : 'border-[#E1EBFB] bg-white/95 shadow-[0_10px_28px_rgba(12,56,145,0.08)]'
            }`}
          >
            <h2 className="text-sm font-extrabold">Aktiv müəlliflər</h2>
            <ul className="mt-3 space-y-3">
              {activeAuthors.map((author) => (
                <li key={author.handle} className="flex items-center gap-2.5">
                  <ConnectAvatar initials={author.initials} tone={author.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-xs font-bold">{author.name}</p>
                      {author.verified && <VerifiedBadge />}
                    </div>
                    <p
                      className={`font-mono-tabular text-[11px] ${
                        isDark ? 'text-slate-400' : 'text-[#5A6E8C]'
                      }`}
                    >
                      {author.postsCount} paylaşım · {author.likesReceived} bəyənmə
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (matches screenshot exactly) */}
      <nav
        aria-label="Mobil naviqasiya"
        className={`fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md lg:hidden ${
          isDark
            ? 'border-slate-800 bg-[#0B1428]/95 text-slate-300'
            : 'border-[#D5E4FA] bg-white/95 text-[#1A2E52] shadow-[0_-8px_24px_rgba(7,46,134,0.08)]'
        }`}
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-2">
          <button
            type="button"
            onClick={() => handleSelectNav('home')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              navView === 'home' ? 'text-[#0B63F6]' : ''
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Ana səhifə</span>
            {navView === 'home' && (
              <span className="absolute bottom-1 h-1 w-10 rounded-full bg-[#0B63F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('search')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              navView === 'search' ? 'text-[#0B63F6]' : ''
            }`}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
            <span>Axtarış</span>
            {navView === 'search' && (
              <span className="absolute bottom-1 h-1 w-10 rounded-full bg-[#0B63F6]" />
            )}
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              aria-label="Yeni paylaşım yarat"
              data-testid="mobile-fab-compose"
              className="flex h-14 w-14 -translate-y-4 items-center justify-center rounded-full bg-gradient-to-br from-[#1B7FFF] to-[#0844B4] text-white ring-4 ring-white shadow-[0_10px_24px_rgba(11,78,194,0.42)] transition-transform active:scale-95 dark:ring-[#0B1428]"
            >
              <Plus className="h-7 w-7 stroke-[2.5]" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSelectNav('popular')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              navView === 'popular' ? 'text-[#0B63F6]' : ''
            }`}
          >
            <Flame className="h-5 w-5" aria-hidden="true" />
            <span>Populyar</span>
            {navView === 'popular' && (
              <span className="absolute bottom-1 h-1 w-10 rounded-full bg-[#0B63F6]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSelectNav('profile')}
            className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${
              navView === 'profile' ? 'text-[#0B63F6]' : ''
            }`}
          >
            <User className="h-5 w-5" aria-hidden="true" />
            <span>Profil</span>
            {navView === 'profile' && (
              <span className="absolute bottom-1 h-1 w-10 rounded-full bg-[#0B63F6]" />
            )}
          </button>
        </div>
      </nav>

      {/* Modals & Drawers */}
      <ComposeModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        profile={data.profile}
        isDark={isDark}
        onSubmit={handleCreatePost}
      />

      <ReportModal
        post={reportingPost}
        isDark={isDark}
        onClose={() => setReportingPost(null)}
        onSubmit={handleReportSubmit}
      />

      <NotificationsModal
        open={notificationsOpen}
        notifications={notifications}
        isDark={isDark}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() => void handleMarkAllRead()}
      />

      <MenuDrawer
        open={menuOpen}
        isDark={isDark}
        onToggleColorMode={toggleColorMode}
        onClose={() => setMenuOpen(false)}
        onSelectCategory={(cat) => {
          setNavView('home');
          setSelectedCategory(cat);
        }}
        onNavigate={onNavigate}
      />

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="connect-toast"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#0B1F4B] px-5 py-2.5 text-xs font-semibold text-white shadow-xl lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
