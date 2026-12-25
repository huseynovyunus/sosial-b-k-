export type ConnectCategory =
  | 'Dünya'
  | 'Azərbaycan'
  | 'Texnologiya'
  | 'Cəmiyyət'
  | 'İdman'
  | 'Mədəniyyət';

export type ConnectFeedTab = 'latest' | 'popular' | 'discussed' | 'categories';

export type ConnectAvatarTone = 'blue' | 'emerald' | 'purple' | 'indigo' | 'rose' | 'teal';

export interface ConnectComment {
  id: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorTone: ConnectAvatarTone;
  authorVerified?: boolean;
  text: string;
  createdAt: string;
}

export interface ConnectPost {
  id: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorTone: ConnectAvatarTone;
  authorVerified: boolean;
  category: ConnectCategory;
  content: string;
  createdAt: string;
  likesCount: number;
  likedByMe: boolean;
  repostsCount: number;
  repostedByMe: boolean;
  sharesCount: number;
  bookmarkedByMe: boolean;
  isMine?: boolean;
  comments: ConnectComment[];
}

export interface ConnectNotification {
  id: string;
  type: 'like' | 'comment' | 'repost' | 'system';
  actorName: string;
  message: string;
  postId?: string;
  createdAt: string;
  read: boolean;
}

export interface ConnectReport {
  id: string;
  postId: string;
  reason: string;
  details: string;
  createdAt: string;
}

export interface ConnectProfile {
  name: string;
  handle: string;
  bio: string;
  initials: string;
  avatarTone: ConnectAvatarTone;
  joinedAt: string;
}

export interface ConnectDatabase {
  posts: ConnectPost[];
  notifications: ConnectNotification[];
  reports: ConnectReport[];
  profile: ConnectProfile;
}

export interface ConnectAuthorSummary {
  name: string;
  handle: string;
  initials: string;
  tone: ConnectAvatarTone;
  verified: boolean;
  postsCount: number;
  likesReceived: number;
}
