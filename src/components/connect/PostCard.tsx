import {
  Bookmark,
  Copy,
  Flag,
  Heart,
  MessageSquare,
  MoreHorizontal,
  Repeat2,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatRelativeAz, MAX_COMMENT_LENGTH } from '../../lib/connectAlgorithms';
import type { ConnectPost, ConnectProfile } from '../../types/connect';
import { CategoryIcon, ConnectAvatar, VerifiedBadge } from './connectUi';

export function PostCard({
  post,
  profile,
  isDark,
  onLike,
  onRepost,
  onShare,
  onBookmark,
  onComment,
  onReport,
  onCopyLink,
  onDelete,
  defaultCommentsOpen = false,
}: {
  post: ConnectPost;
  profile: ConnectProfile;
  isDark: boolean;
  onLike: (id: string) => void;
  onRepost: (id: string) => void;
  onShare: (id: string) => void;
  onBookmark: (id: string) => void;
  onComment: (postId: string, text: string) => Promise<void>;
  onReport: (post: ConnectPost) => void;
  onCopyLink: (post: ConnectPost) => void;
  onDelete?: (id: string) => void;
  defaultCommentsOpen?: boolean;
}) {
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    setCommentSubmitting(true);
    try {
      await onComment(post.id, trimmed);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const dividerColor = isDark ? 'bg-slate-700/80' : 'bg-[#D9E5F7]';

  return (
    <article
      data-testid={`connect-post-${post.id}`}
      className={`rounded-[26px] border p-4 transition-colors sm:p-5 ${
        isDark
          ? 'border-slate-800 bg-[#101C36] shadow-[0_10px_28px_rgba(0,0,0,0.3)]'
          : 'border-[#E1EBFB] bg-white/95 shadow-[0_10px_28px_rgba(12,56,145,0.08)]'
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <ConnectAvatar initials={post.authorInitials} tone={post.authorTone} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3
                className={`truncate text-[16px] font-bold leading-tight ${
                  isDark ? 'text-white' : 'text-[#0B1730]'
                }`}
              >
                {post.authorName}
              </h3>
              {post.authorVerified && <VerifiedBadge />}
            </div>
            <div
              className={`mt-1 flex flex-wrap items-center gap-1.5 text-[13px] font-medium ${
                isDark ? 'text-slate-400' : 'text-[#4F617D]'
              }`}
            >
              <span>{formatRelativeAz(post.createdAt)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <CategoryIcon category={post.category} className="h-3.5 w-3.5" />
                <span>{post.category}</span>
              </span>
            </div>
          </div>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Daha çox seçim"
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] ${
              isDark
                ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                : 'text-[#1E3B6B] hover:bg-[#EEF4FE]'
            }`}
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className={`absolute right-0 top-10 z-20 w-48 rounded-2xl border p-1.5 shadow-xl ${
                isDark ? 'border-slate-700 bg-[#0F1A32]' : 'border-[#DCE7FA] bg-white'
              }`}
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onBookmark(post.id);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  isDark
                    ? 'text-slate-200 hover:bg-slate-800'
                    : 'text-[#1D355E] hover:bg-[#F0F6FE]'
                }`}
              >
                <Bookmark
                  className={`h-4 w-4 ${post.bookmarkedByMe ? 'fill-[#0B63F6] text-[#0B63F6]' : ''}`}
                  aria-hidden="true"
                />
                <span>{post.bookmarkedByMe ? 'Yaddaşdan çıxar' : 'Yadda saxla'}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onCopyLink(post);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  isDark
                    ? 'text-slate-200 hover:bg-slate-800'
                    : 'text-[#1D355E] hover:bg-[#F0F6FE]'
                }`}
              >
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Linki kopyala</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onReport(post);
                  setMenuOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors ${
                  isDark ? 'hover:bg-rose-950/40' : 'hover:bg-rose-50'
                }`}
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
                <span>Şikayət et</span>
              </button>
              {post.isMine && onDelete && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onDelete(post.id);
                    setMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition-colors ${
                    isDark ? 'hover:bg-rose-950/40' : 'hover:bg-rose-50'
                  }`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Paylaşımı sil</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Text-only Social Content */}
      <p
        className={`mt-3.5 whitespace-pre-wrap break-words text-[16px] font-medium leading-[1.55] sm:text-[17px] ${
          isDark ? 'text-slate-100' : 'text-[#0E1A30]'
        }`}
      >
        {post.content}
      </p>

      {/* Action Bar */}
      <div
        className={`mt-4 flex items-center justify-between gap-1 border-t pt-2.5 ${
          isDark ? 'border-slate-800/80' : 'border-[#EBF2FD]'
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center justify-between pr-1">
          <button
            type="button"
            onClick={() => onLike(post.id)}
            aria-label={`Bəyən (${post.likesCount})`}
            data-testid={`like-btn-${post.id}`}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors active:scale-95 ${
              post.likedByMe
                ? 'text-[#EF234C]'
                : isDark
                  ? 'text-slate-200 hover:bg-slate-800/80 hover:text-[#FF4B6E]'
                  : 'text-[#0F1E3B] hover:bg-rose-50 hover:text-[#EF234C]'
            }`}
          >
            <Heart
              className={`h-[18px] w-[18px] shrink-0 ${
                post.likedByMe ? 'fill-[#EF234C] text-[#EF234C]' : 'fill-[#EF234C] text-[#EF234C]'
              }`}
              aria-hidden="true"
            />
            <span>{post.likesCount}</span>
          </button>

          <span className={`h-4 w-px ${dividerColor}`} aria-hidden="true" />

          <button
            type="button"
            onClick={() => onRepost(post.id)}
            aria-label={`Yenidən paylaş (${post.repostsCount})`}
            data-testid={`repost-btn-${post.id}`}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors active:scale-95 ${
              post.repostedByMe
                ? 'text-[#0B63F6]'
                : isDark
                  ? 'text-slate-200 hover:bg-slate-800/80 hover:text-[#60A5FA]'
                  : 'text-[#0F1E3B] hover:bg-blue-50 hover:text-[#0B63F6]'
            }`}
          >
            <Repeat2
              className={`h-[18px] w-[18px] shrink-0 ${
                post.repostedByMe ? 'text-[#0B63F6]' : 'text-[#1D74F5]'
              }`}
              aria-hidden="true"
            />
            <span>{post.repostsCount}</span>
          </button>

          <span className={`h-4 w-px ${dividerColor}`} aria-hidden="true" />

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            aria-expanded={commentsOpen}
            aria-label={`Şərhlər (${post.comments.length})`}
            data-testid={`comment-toggle-${post.id}`}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors active:scale-95 ${
              commentsOpen
                ? 'bg-[#EAF2FF] text-[#0B4EC2] dark:bg-blue-950/60 dark:text-blue-300'
                : isDark
                  ? 'text-slate-200 hover:bg-slate-800/80 hover:text-[#60A5FA]'
                  : 'text-[#0F1E3B] hover:bg-blue-50 hover:text-[#0B63F6]'
            }`}
          >
            <MessageSquare
              className="h-[17px] w-[17px] shrink-0 fill-[#1D74F5] text-[#1D74F5]"
              aria-hidden="true"
            />
            <span>{post.comments.length}</span>
          </button>

          <span className={`h-4 w-px ${dividerColor}`} aria-hidden="true" />

          <button
            type="button"
            onClick={() => onShare(post.id)}
            aria-label={`Paylaş (${post.sharesCount})`}
            data-testid={`share-btn-${post.id}`}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors active:scale-95 ${
              isDark
                ? 'text-slate-200 hover:bg-slate-800/80 hover:text-[#60A5FA]'
                : 'text-[#0F1E3B] hover:bg-blue-50 hover:text-[#0B63F6]'
            }`}
          >
            <Share2 className="h-[17px] w-[17px] shrink-0 text-[#1D74F5]" aria-hidden="true" />
            <span>{post.sharesCount}</span>
          </button>

          <span className={`hidden h-4 w-px sm:inline-block ${dividerColor}`} aria-hidden="true" />

          <button
            type="button"
            onClick={() => onReport(post)}
            data-testid={`report-btn-${post.id}`}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold text-[#E11D48] transition-colors active:scale-95 ${
              isDark ? 'hover:bg-rose-950/40' : 'hover:bg-rose-50'
            }`}
          >
            <Flag className="h-4 w-4 shrink-0 fill-[#E11D48] text-[#E11D48]" aria-hidden="true" />
            <span className="hidden sm:inline">Şikayət et</span>
          </button>
        </div>
      </div>

      {/* Inline Comments Thread */}
      {commentsOpen && (
        <div
          data-testid={`comments-panel-${post.id}`}
          className={`mt-3 space-y-3 border-t pt-3.5 ${
            isDark ? 'border-slate-800' : 'border-[#EBF2FD]'
          }`}
        >
          {post.comments.length === 0 ? (
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>
              Hələ şərh yoxdur. İlk fikri siz yazın!
            </p>
          ) : (
            <ul className="space-y-2.5">
              {post.comments.map((cmt) => (
                <li
                  key={cmt.id}
                  className={`flex items-start gap-2.5 rounded-2xl p-3 ${
                    isDark ? 'bg-[#0B1428]' : 'bg-[#F3F7FE]'
                  }`}
                >
                  <ConnectAvatar initials={cmt.authorInitials} tone={cmt.authorTone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#0B1730]'}`}
                      >
                        {cmt.authorName}
                      </span>
                      {cmt.authorVerified && <VerifiedBadge />}
                      <span aria-hidden="true" className="text-xs text-slate-400">
                        ·
                      </span>
                      <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#5D708E]'}`}>
                        {formatRelativeAz(cmt.createdAt)}
                      </span>
                    </div>
                    <p
                      className={`mt-1 break-words text-[13.5px] leading-relaxed ${
                        isDark ? 'text-slate-200' : 'text-[#1E2E4A]'
                      }`}
                    >
                      {cmt.text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={(e) => void handleCommentSubmit(e)} className="flex items-center gap-2">
            <ConnectAvatar initials={profile.initials} tone={profile.avatarTone} size="sm" />
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
              placeholder="Şərhini yaz..."
              aria-label="Şərh yaz"
              data-testid={`comment-input-${post.id}`}
              className={`h-10 min-w-0 flex-1 rounded-full border px-4 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/35 ${
                isDark
                  ? 'border-slate-700 bg-[#0B1428] text-slate-100 placeholder:text-slate-400'
                  : 'border-[#D5E3F9] bg-[#F2F6FE] text-[#0F1B33] placeholder:text-[#5B6B86]'
              }`}
            />
            <button
              type="submit"
              disabled={commentSubmitting || !commentText.trim()}
              aria-label="Şərhi göndər"
              data-testid={`comment-submit-${post.id}`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B63F6] text-white transition-all hover:bg-[#084BBF] disabled:opacity-45"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
