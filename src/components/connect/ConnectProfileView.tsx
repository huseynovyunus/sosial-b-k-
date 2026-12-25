import { Check } from 'lucide-react';
import { useState } from 'react';
import { getInitials } from '../../lib/connectAlgorithms';
import type { ConnectAvatarTone, ConnectPost, ConnectProfile } from '../../types/connect';
import { AVATAR_TONE_CLASSES, AVATAR_TONE_LABELS, ConnectAvatar } from './connectUi';
import { PostCard } from './PostCard';

const TONES: ConnectAvatarTone[] = ['blue', 'emerald', 'purple', 'indigo', 'rose', 'teal'];

export function ConnectProfileView({
  profile,
  posts,
  isDark,
  onSaveProfile,
  onLike,
  onRepost,
  onShare,
  onBookmark,
  onComment,
  onReport,
  onCopyLink,
  onDelete,
}: {
  profile: ConnectProfile;
  posts: ConnectPost[];
  isDark: boolean;
  onSaveProfile: (payload: {
    name: string;
    handle: string;
    bio: string;
    avatarTone: ConnectAvatarTone;
  }) => Promise<void>;
  onLike: (id: string) => void;
  onRepost: (id: string) => void;
  onShare: (id: string) => void;
  onBookmark: (id: string) => void;
  onComment: (postId: string, text: string) => Promise<void>;
  onReport: (post: ConnectPost) => void;
  onCopyLink: (post: ConnectPost) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile.name);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [tone, setTone] = useState<ConnectAvatarTone>(profile.avatarTone);
  const [saving, setSaving] = useState(false);
  const [subTab, setSubTab] = useState<'mine' | 'liked' | 'saved'>('mine');

  const myPosts = posts.filter((p) => p.isMine);
  const likedPosts = posts.filter((p) => p.likedByMe);
  const savedPosts = posts.filter((p) => p.bookmarkedByMe);
  const visiblePosts = subTab === 'mine' ? myPosts : subTab === 'liked' ? likedPosts : savedPosts;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSaveProfile({ name: name.trim(), handle: handle.trim(), bio: bio.trim(), avatarTone: tone });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section
        className={`rounded-[26px] border p-5 sm:p-6 ${
          isDark
            ? 'border-slate-800 bg-[#101C36] text-slate-100'
            : 'border-[#E1EBFB] bg-white/95 text-[#0B1730] shadow-[0_10px_28px_rgba(12,56,145,0.08)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <ConnectAvatar
              initials={editing ? getInitials(name) : profile.initials}
              tone={editing ? tone : profile.avatarTone}
              size="lg"
            />
            <div>
              <h2 className="text-xl font-extrabold">{profile.name}</h2>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-[#4F617D]'}`}>
                {profile.handle}
              </p>
              <p className={`mt-1.5 max-w-md text-sm ${isDark ? 'text-slate-300' : 'text-[#2C3E5E]'}`}>
                {profile.bio}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className={`min-h-[40px] rounded-full border px-4 text-sm font-semibold transition-colors ${
              isDark
                ? 'border-slate-700 bg-[#0B1428] text-slate-100 hover:bg-slate-800'
                : 'border-[#D5E3F9] bg-[#F2F6FE] text-[#0B4EC2] hover:bg-[#E5EFFD]'
            }`}
          >
            {editing ? 'Bağla' : 'Profili düzəlt'}
          </button>
        </div>

        <div
          className={`mt-5 grid grid-cols-3 gap-3 border-t pt-4 text-center ${
            isDark ? 'border-slate-800' : 'border-[#EBF2FD]'
          }`}
        >
          <div>
            <p className="font-mono-tabular text-lg font-extrabold">{myPosts.length}</p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>Paylaşım</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-extrabold">{likedPosts.length}</p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>Bəyənmə</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-extrabold">{savedPosts.length}</p>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-[#5A6E8C]'}`}>Yaddaşda</p>
          </div>
        </div>

        {editing && (
          <form
            onSubmit={(e) => void handleSave(e)}
            className={`mt-5 space-y-3 border-t pt-5 ${isDark ? 'border-slate-800' : 'border-[#EBF2FD]'}`}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold">
                <span className={isDark ? 'text-slate-300' : 'text-[#334E7B]'}>Ad və soyad</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 60))}
                  className={`mt-1 h-10 w-full rounded-xl border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/35 ${
                    isDark ? 'border-slate-700 bg-[#0B1428] text-white' : 'border-[#D5E3F9] bg-[#F4F8FF]'
                  }`}
                />
              </label>
              <label className="block text-xs font-semibold">
                <span className={isDark ? 'text-slate-300' : 'text-[#334E7B]'}>İstifadəçi adı</span>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.slice(0, 32))}
                  className={`mt-1 h-10 w-full rounded-xl border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/35 ${
                    isDark ? 'border-slate-700 bg-[#0B1428] text-white' : 'border-[#D5E3F9] bg-[#F4F8FF]'
                  }`}
                />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              <span className={isDark ? 'text-slate-300' : 'text-[#334E7B]'}>Haqqında</span>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 180))}
                className={`mt-1 w-full resize-none rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B63F6]/35 ${
                  isDark ? 'border-slate-700 bg-[#0B1428] text-white' : 'border-[#D5E3F9] bg-[#F4F8FF]'
                }`}
              />
            </label>
            <div>
              <p className={`text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-[#334E7B]'}`}>
                Avatar rəngi
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {TONES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTone(item)}
                    aria-label={AVATAR_TONE_LABELS[item]}
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-105 ${AVATAR_TONE_CLASSES[item]} ${
                      tone === item ? 'ring-2 ring-[#0B63F6] ring-offset-2' : ''
                    }`}
                  >
                    {tone === item && <Check className="h-4 w-4" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] rounded-full bg-gradient-to-r from-[#1274FF] to-[#084BBF] px-5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Yadda saxlanılır...' : 'Yadda saxla'}
              </button>
            </div>
          </form>
        )}
      </section>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'mine' as const, label: 'Paylaşımlarım', count: myPosts.length },
          { id: 'liked' as const, label: 'Bəyəndiklərim', count: likedPosts.length },
          { id: 'saved' as const, label: 'Yadda saxlanılanlar', count: savedPosts.length },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
              subTab === tab.id
                ? 'bg-[#0B4EC2] text-white shadow-sm'
                : isDark
                  ? 'border border-slate-700 bg-[#101C36] text-slate-300 hover:bg-slate-800'
                  : 'border border-[#DCE7FA] bg-white text-[#23385D] hover:bg-[#EEF4FE]'
            }`}
          >
            <span>{tab.label}</span>
            <span className="font-mono-tabular text-xs opacity-80">{tab.count}</span>
          </button>
        ))}
      </div>

      {visiblePosts.length === 0 ? (
        <div
          className={`rounded-[26px] border px-6 py-12 text-center ${
            isDark ? 'border-slate-800 bg-[#101C36] text-slate-400' : 'border-[#E1EBFB] bg-white/90 text-[#556987]'
          }`}
        >
          <p className="text-sm font-medium">
            {subTab === 'mine'
              ? 'Hələ paylaşım etməmisiniz. İlk fikrinizi paylaşın!'
              : subTab === 'liked'
                ? 'Hələ bəyəndiyiniz paylaşım yoxdur.'
                : 'Hələ yadda saxladığınız paylaşım yoxdur.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              profile={profile}
              isDark={isDark}
              onLike={onLike}
              onRepost={onRepost}
              onShare={onShare}
              onBookmark={onBookmark}
              onComment={onComment}
              onReport={onReport}
              onCopyLink={onCopyLink}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
