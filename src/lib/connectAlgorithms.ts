import type {
  ConnectAuthorSummary,
  ConnectCategory,
  ConnectFeedTab,
  ConnectPost,
} from '../types/connect.js';

export const MAX_POST_LENGTH = 500;
export const MAX_COMMENT_LENGTH = 300;

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'İS';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toLocaleUpperCase('az');
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toLocaleUpperCase('az');
}

export function validatePostContent(content: string): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = content.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paylaşım mətni boş ola bilməz.' };
  }
  if (trimmed.length > MAX_POST_LENGTH) {
    return { ok: false, error: `Maksimum ${MAX_POST_LENGTH} simvol yaza bilərsiniz.` };
  }
  return { ok: true, value: trimmed };
}

export function formatRelativeAz(isoDate: string, nowMs: number = Date.now()): string {
  const targetMs = Date.parse(isoDate);
  if (Number.isNaN(targetMs)) return 'İndi';
  const diffSec = Math.max(0, Math.floor((nowMs - targetMs) / 1000));
  if (diffSec < 45) return 'İndi';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dəqiqə əvvəl`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} saat əvvəl`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} gün əvvəl`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} ay əvvəl`;
}

export function filterAndSortConnectPosts(
  posts: ConnectPost[],
  options: {
    tab: ConnectFeedTab;
    category: ConnectCategory | 'all';
    searchQuery: string;
  }
): ConnectPost[] {
  const query = options.searchQuery.trim().toLocaleLowerCase('az');
  const filtered = posts.filter((post) => {
    if (options.category !== 'all' && post.category !== options.category) {
      return false;
    }
    if (query) {
      const hay = `${post.content} ${post.authorName} ${post.authorHandle} ${post.category}`.toLocaleLowerCase('az');
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (options.tab === 'popular') {
    sorted.sort((a, b) => {
      const scoreA = a.likesCount * 2 + a.repostsCount * 3 + a.comments.length * 2 + a.sharesCount;
      const scoreB = b.likesCount * 2 + b.repostsCount * 3 + b.comments.length * 2 + b.sharesCount;
      return scoreB - scoreA || Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  } else if (options.tab === 'discussed') {
    sorted.sort(
      (a, b) =>
        b.comments.length - a.comments.length ||
        b.likesCount - a.likesCount ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
  } else {
    sorted.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }
  return sorted;
}

export function computeCategoryCounts(posts: ConnectPost[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const post of posts) {
    counts[post.category] = (counts[post.category] ?? 0) + 1;
  }
  return counts;
}

export function computeActiveAuthors(posts: ConnectPost[]): ConnectAuthorSummary[] {
  const map = new Map<string, ConnectAuthorSummary>();
  for (const post of posts) {
    const key = post.authorHandle.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.postsCount += 1;
      existing.likesReceived += post.likesCount;
    } else {
      map.set(key, {
        name: post.authorName,
        handle: post.authorHandle,
        initials: post.authorInitials,
        tone: post.authorTone,
        verified: post.authorVerified,
        postsCount: 1,
        likesReceived: post.likesCount,
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => b.likesReceived - a.likesReceived || b.postsCount - a.postsCount
  );
}
