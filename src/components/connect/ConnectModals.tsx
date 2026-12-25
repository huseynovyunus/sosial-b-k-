import {
  ArrowUpRight,
  Bell,
  CheckCheck,
  Flag,
  Heart,
  MessageSquare,
  Moon,
  Newspaper,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { formatRelativeAz } from '../../lib/connectAlgorithms';
import type {
  ConnectCategory,
  ConnectNotification,
  ConnectPost,
  ConnectProfile,
} from '../../types/connect';
import { CONNECT_CATEGORY_LIST, CategoryIcon } from './connectUi';
import { PostComposer } from './PostComposer';

const REPORT_REASONS = [
  'Spam və ya reklam',
  'Yalan və ya aldadıcı məlumat',
  'Təhqir və ya nifrət nitqi',
  'Mövzudan kənar paylaşım',
  'Digər səbəb',
];

export function ComposeModal({
  open,
  onClose,
  profile,
  isDark,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  profile: ConnectProfile;
  isDark: boolean;
  onSubmit: (payload: { content: string; category: ConnectCategory }) => Promise<void>;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#041538]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Yeni paylaşım yarat"
    >
      <div className="w-full max-w-xl">
        <div
          className={`rounded-t-[28px] border p-4 shadow-2xl sm:rounded-[28px] sm:p-5 ${
            isDark ? 'border-slate-700 bg-[#0B1428]' : 'border-[#DCE7FA] bg-[#F2F6FE]'
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className={`text-base font-bold ${isDark ? 'text-white' : 'text-[#0B1730]'}`}>
              Yeni paylaşım
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className={`flex h-9 w-9 items-center justify-center rounded-full ${
                isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-[#334E7B] hover:bg-white'
              }`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <PostComposer
            profile={profile}
            isDark={isDark}
            autoFocus
            testIdPrefix="modal-composer"
            onSubmit={async (payload) => {
              await onSubmit(payload);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function ReportModal({
  post,
  isDark,
  onClose,
  onSubmit,
}: {
  post: ConnectPost | null;
  isDark: boolean;
  onClose: () => void;
  onSubmit: (postId: string, reason: string, details: string) => Promise<void>;
}) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  if (!post) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit(post.id, reason, details);
      setDetails('');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#041538]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Paylaşımdan şikayət et"
    >
      <form
        onSubmit={(e) => void handleConfirm(e)}
        className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl ${
          isDark ? 'border-slate-700 bg-[#0F1A32] text-slate-100' : 'border-[#DCE7FA] bg-white text-[#0B1730]'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-rose-600" aria-hidden="true" />
            <h2 className="text-base font-bold">Şikayət et</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Bağla"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <p className={`mt-2 text-xs ${isDark ? 'text-slate-400' : 'text-[#556987]'}`}>
          <strong>{post.authorName}</strong> adlı istifadəçinin paylaşımı üçün səbəb seçin:
        </p>

        <div className="mt-4 space-y-2">
          {REPORT_REASONS.map((item) => (
            <label
              key={item}
              className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                reason === item
                  ? isDark
                    ? 'border-rose-500 bg-rose-950/30 text-white'
                    : 'border-rose-300 bg-rose-50 text-rose-900'
                  : isDark
                    ? 'border-slate-700 hover:bg-slate-800/60'
                    : 'border-[#DCE7FA] hover:bg-[#F3F7FE]'
              }`}
            >
              <input
                type="radio"
                name="report-reason"
                checked={reason === item}
                onChange={() => setReason(item)}
                className="accent-rose-600"
              />
              <span>{item}</span>
            </label>
          ))}
        </div>

        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value.slice(0, 400))}
          rows={2}
          placeholder="Əlavə qeyd (istəyə bağlı)..."
          className={`mt-3 w-full resize-none rounded-2xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/35 ${
            isDark
              ? 'border-slate-700 bg-[#091124] text-slate-100 placeholder:text-slate-500'
              : 'border-[#DCE7FA] bg-[#F3F7FE] text-[#0F1B33]'
          }`}
        />

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[40px] rounded-full px-4 text-sm font-semibold ${
              isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-[#4F617D] hover:bg-[#EEF4FE]'
            }`}
          >
            Ləğv et
          </button>
          <button
            type="submit"
            disabled={busy}
            data-testid="submit-report-btn"
            className="min-h-[40px] rounded-full bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
          >
            {busy ? 'Göndərilir...' : 'Şikayəti göndər'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function NotificationsModal({
  open,
  notifications,
  isDark,
  onClose,
  onMarkAllRead,
}: {
  open: boolean;
  notifications: ConnectNotification[];
  isDark: boolean;
  onClose: () => void;
  onMarkAllRead: () => void;
}) {
  if (!open) return null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#041538]/55 p-4 pt-16 backdrop-blur-sm sm:items-center sm:pt-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bildirişlər"
    >
      <div
        className={`max-h-[80vh] w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl ${
          isDark ? 'border-slate-700 bg-[#0F1A32] text-slate-100' : 'border-[#DCE7FA] bg-white text-[#0B1730]'
        }`}
      >
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
            isDark ? 'border-slate-800' : 'border-[#EBF2FD]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[#0B63F6]" aria-hidden="true" />
            <h2 className="text-base font-bold">Bildirişlər</h2>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#0B63F6] hover:bg-blue-50 dark:hover:bg-blue-950/50"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hamısını oxu</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Bağla"
              className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <ul className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
          {notifications.length === 0 ? (
            <li className="px-5 py-10 text-center text-sm text-slate-500">
              Yeni bildiriş yoxdur.
            </li>
          ) : (
            notifications.map((item) => (
              <li
                key={item.id}
                className={`flex items-start gap-3 px-5 py-3.5 ${
                  !item.read
                    ? isDark
                      ? 'bg-blue-950/30'
                      : 'bg-[#F0F6FF]'
                    : ''
                }`}
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[#0B63F6] dark:bg-blue-950 dark:text-blue-300">
                  {item.type === 'like' ? (
                    <Heart className="h-4 w-4 text-rose-500" aria-hidden="true" />
                  ) : item.type === 'comment' ? (
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-snug">
                    <span className="font-bold">{item.actorName}</span>{' '}
                    <span className={isDark ? 'text-slate-300' : 'text-[#334E7B]'}>{item.message}</span>
                  </p>
                  <p className={`mt-1 text-xs ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
                    {formatRelativeAz(item.createdAt)}
                  </p>
                </div>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

export function MenuDrawer({
  open,
  isDark,
  onToggleColorMode,
  onClose,
  onSelectCategory,
  onNavigate,
}: {
  open: boolean;
  isDark: boolean;
  onToggleColorMode: () => void;
  onClose: () => void;
  onSelectCategory: (cat: ConnectCategory | 'all') => void;
  onNavigate: (path: string) => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#041538]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Menyu"
    >
      <div
        className={`flex h-full w-full max-w-xs flex-col border-l p-5 shadow-2xl ${
          isDark ? 'border-slate-800 bg-[#0D1730] text-slate-100' : 'border-[#DCE7FA] bg-white text-[#0B1730]'
        }`}
      >
        <div className="flex items-center justify-between">
          <p className="text-lg font-extrabold tracking-tight">
            24<span className="text-[#10B9A8]">Connect</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Menyunu bağla"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6">
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>
            Kateqoriyalar
          </p>
          <ul className="mt-2 space-y-1">
            <li>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('all');
                  onClose();
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F1F6FE]'
                }`}
              >
                <span>Bütün paylaşımlar</span>
              </button>
            </li>
            {CONNECT_CATEGORY_LIST.map((cat) => (
              <li key={cat}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory(cat);
                    onClose();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F1F6FE]'
                  }`}
                >
                  <CategoryIcon category={cat} className="h-4 w-4" />
                  <span>{cat}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className={`mt-6 border-t pt-5 ${isDark ? 'border-slate-800' : 'border-[#EBF2FD]'}`}>
          <button
            type="button"
            onClick={onToggleColorMode}
            className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-sm font-semibold ${
              isDark
                ? 'border-slate-700 bg-[#0B1428] hover:bg-slate-800'
                : 'border-[#DCE7FA] bg-[#F3F7FE] hover:bg-[#E7F0FD]'
            }`}
          >
            <span>{isDark ? 'Gündüz rejimi' : 'Gecə rejimi'}</span>
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#0B4EC2]" />}
          </button>
        </div>

        <div className={`mt-auto space-y-2 border-t pt-5 ${isDark ? 'border-slate-800' : 'border-[#EBF2FD]'}`}>
          <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>
            Digər bölmələr
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/site/daily-dispatch');
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F1F6FE]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Newspaper className="h-4 w-4 text-[#0B63F6]" aria-hidden="true" />
              <span>Daily Dispatch</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigate('/admin');
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold ${
              isDark ? 'hover:bg-slate-800' : 'hover:bg-[#F1F6FE]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 text-slate-500" aria-hidden="true" />
              <span>İdarəetmə Paneli</span>
            </span>
            <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
