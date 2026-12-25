import { Send, Smile } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MAX_POST_LENGTH } from '../../lib/connectAlgorithms';
import type { ConnectCategory, ConnectProfile } from '../../types/connect';
import { CONNECT_CATEGORY_LIST, ConnectAvatar } from './connectUi';

const QUICK_EMOJIS = ['😊', '🔥', '❤️', '👍', '💡', '🌍', '🚀', '👏', '🤔', '✨', '🎉', '💬'];

export function PostComposer({
  profile,
  isDark,
  defaultCategory = 'Dünya',
  autoFocus = false,
  onSubmit,
  submitLabel = 'Paylaş',
  testIdPrefix = 'composer',
}: {
  profile: ConnectProfile;
  isDark: boolean;
  defaultCategory?: ConnectCategory;
  autoFocus?: boolean;
  onSubmit: (payload: { content: string; category: ConnectCategory }) => Promise<void>;
  submitLabel?: string;
  testIdPrefix?: string;
}) {
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<ConnectCategory>(defaultCategory);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const emojiWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoFocus) {
      textareaRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    if (!emojiOpen) return;
    const onOutside = (event: MouseEvent) => {
      if (emojiWrapRef.current && !emojiWrapRef.current.contains(event.target as Node)) {
        setEmojiOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [emojiOpen]);

  const charCount = content.length;
  const remaining = MAX_POST_LENGTH - charCount;

  const insertEmoji = (emoji: string) => {
    if (content.length + emoji.length > MAX_POST_LENGTH) return;
    setContent((prev) => `${prev}${emoji}`);
    setEmojiOpen(false);
    textareaRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      setError('Zəhmət olmasa fikrinizi yazın.');
      textareaRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ content: trimmed, category });
      setContent('');
      setEmojiOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Paylaşım göndərilmədi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      data-testid={`${testIdPrefix}-form`}
      className={`relative rounded-[26px] border p-4 transition-colors sm:p-5 ${
        isDark
          ? 'border-slate-700/80 bg-[#101C36]/95 shadow-[0_14px_34px_rgba(0,0,0,0.35)]'
          : 'border-white/90 bg-white/95 shadow-[0_14px_34px_rgba(7,46,134,0.14)] backdrop-blur-md'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          <ConnectAvatar initials={profile.initials} tone={profile.avatarTone} size="md" />
        </div>

        <div className="relative min-w-0 flex-1">
          <div
            className={`flex items-start gap-2 rounded-[22px] border px-4 py-2.5 transition-colors focus-within:ring-2 focus-within:ring-[#0B63F6]/35 ${
              isDark
                ? 'border-slate-700 bg-[#0B1428] focus-within:border-[#3B82F6]'
                : 'border-[#DCE7FA] bg-[#F1F5FC] focus-within:border-[#0B63F6]'
            }`}
          >
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => {
                setContent(e.target.value.slice(0, MAX_POST_LENGTH));
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  void handleSubmit(e);
                }
              }}
              rows={1}
              maxLength={MAX_POST_LENGTH}
              aria-label="Fikrini yaz"
              data-testid={`${testIdPrefix}-input`}
              placeholder="Nə düşünürsən? Fikrini yaz..."
              className={`min-h-[38px] w-full resize-none bg-transparent pt-1 text-[14.5px] leading-snug focus:outline-none sm:min-h-[44px] sm:text-[15px] ${
                isDark
                  ? 'text-slate-100 placeholder:text-slate-400'
                  : 'text-[#0F1B33] placeholder:text-[#5B6B86]'
              }`}
            />

            <div ref={emojiWrapRef} className="relative shrink-0 pt-0.5">
              <button
                type="button"
                onClick={() => setEmojiOpen((prev) => !prev)}
                aria-label="Emoji əlavə et"
                className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] ${
                  isDark
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    : 'text-[#334E7B] hover:bg-[#E1ECFC] hover:text-[#0B4EC2]'
                }`}
              >
                <Smile className="h-5 w-5" aria-hidden="true" />
              </button>

              {emojiOpen && (
                <div
                  role="menu"
                  aria-label="Emoji seçimi"
                  className={`absolute right-0 top-11 z-30 grid w-52 grid-cols-6 gap-1 rounded-2xl border p-2 shadow-xl ${
                    isDark
                      ? 'border-slate-700 bg-[#0F1A32]'
                      : 'border-[#DCE7FA] bg-white'
                  }`}
                >
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => insertEmoji(emoji)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-transform hover:scale-110 ${
                        isDark ? 'hover:bg-slate-800' : 'hover:bg-[#EEF4FE]'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {error && (
            <p className="mt-1.5 px-1 text-xs font-medium text-rose-600" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 pl-1">
        <div className="flex items-center gap-3">
          <span
            data-testid={`${testIdPrefix}-counter`}
            className={`font-mono-tabular text-[13px] font-medium ${
              remaining < 40
                ? 'text-rose-600'
                : isDark
                  ? 'text-slate-400'
                  : 'text-[#556987]'
            }`}
          >
            {charCount} / {MAX_POST_LENGTH}
          </span>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ConnectCategory)}
            aria-label="Kateqoriya seç"
            data-testid={`${testIdPrefix}-category`}
            className={`h-8 rounded-full border px-3 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/40 ${
              isDark
                ? 'border-slate-700 bg-[#0B1428] text-slate-200'
                : 'border-[#D5E3F9] bg-[#F2F6FE] text-[#1D355E]'
            }`}
          >
            {CONNECT_CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={submitting}
          data-testid={`${testIdPrefix}-submit`}
          className="inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#1274FF] to-[#084BBF] px-6 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(11,78,194,0.34)] transition-all hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B63F6] focus-visible:ring-offset-2"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? 'Göndərilir...' : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
