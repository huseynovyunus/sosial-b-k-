import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ConnectAvatarTone,
  ConnectCategory,
  ConnectDatabase,
  ConnectNotification,
  ConnectPost,
  ConnectProfile,
} from '../src/types/connect.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const CONNECT_DB_PATH = path.join(DATA_DIR, 'connect-db.json');

export const CONNECT_CATEGORIES: ConnectCategory[] = [
  'Dünya',
  'Azərbaycan',
  'Texnologiya',
  'Cəmiyyət',
  'İdman',
  'Mədəniyyət',
];

export const CONNECT_AVATAR_TONES: ConnectAvatarTone[] = [
  'blue',
  'emerald',
  'purple',
  'indigo',
  'rose',
  'teal',
];

function minutesAgoIso(minutes: number): string {
  return new Date(Date.now() - minutes * 60 * 1000).toISOString();
}

export function createInitialConnectDb(): ConnectDatabase {
  const posts: ConnectPost[] = [
    {
      id: 'post-john-miller',
      authorName: 'John Miller',
      authorHandle: '@johnmiller',
      authorInitials: 'JM',
      authorTone: 'blue',
      authorVerified: true,
      category: 'Dünya',
      content:
        'Bu gün dünya necə dəyişir? Texnologiya həyatımızı daha rahat etsə də, bəzi problemlər də yaradır. Sizin bu barədə fikirləriniz nədir?',
      createdAt: minutesAgoIso(5),
      likesCount: 24,
      likedByMe: false,
      repostsCount: 6,
      repostedByMe: false,
      sharesCount: 3,
      bookmarkedByMe: false,
      isMine: false,
      comments: [
        {
          id: 'cmt-1',
          authorName: 'Aysel Həsənova',
          authorHandle: '@aysel',
          authorInitials: 'AH',
          authorTone: 'teal',
          text: 'Məncə balans vacibdir. Texnologiya bizə xidmət etməlidir, əksinə olmamalıdır.',
          createdAt: minutesAgoIso(4),
        },
        {
          id: 'cmt-2',
          authorName: 'Kamran Əliyev',
          authorHandle: '@kamran',
          authorInitials: 'KƏ',
          authorTone: 'indigo',
          text: 'Ən böyük üstünlüyü sürətli məlumat mübadiləsidir, amma real ünsiyyəti də unutmayaq.',
          createdAt: minutesAgoIso(2),
        },
      ],
    },
    {
      id: 'post-sarah-adams',
      authorName: 'Sarah Adams',
      authorHandle: '@sarahadams',
      authorInitials: 'SA',
      authorTone: 'emerald',
      authorVerified: true,
      category: 'Azərbaycan',
      content: 'Kiçik xoşbəxtliklər həyatı daha gözəl edir. 😊',
      createdAt: minutesAgoIso(12),
      likesCount: 18,
      likedByMe: false,
      repostsCount: 4,
      repostedByMe: false,
      sharesCount: 1,
      bookmarkedByMe: false,
      isMine: false,
      comments: [
        {
          id: 'cmt-3',
          authorName: 'Nigar Məmmədova',
          authorHandle: '@nigar',
          authorInitials: 'NM',
          authorTone: 'rose',
          text: 'Tamamilə razıyam! Səhər qəhvəsi və yaxşı xəbər günü dəyişir.',
          createdAt: minutesAgoIso(9),
        },
      ],
    },
    {
      id: 'post-tech-review',
      authorName: 'Tech Review',
      authorHandle: '@techreview',
      authorInitials: 'TR',
      authorTone: 'purple',
      authorVerified: true,
      category: 'Texnologiya',
      content:
        'Gələcəyin texnologiyaları haqqında nə düşünürsünüz? Süni intellekt həyatımızı necə dəyişəcək?',
      createdAt: minutesAgoIso(20),
      likesCount: 32,
      likedByMe: false,
      repostsCount: 8,
      repostedByMe: false,
      sharesCount: 5,
      bookmarkedByMe: false,
      isMine: false,
      comments: [
        {
          id: 'cmt-4',
          authorName: 'Rəşad Quliyev',
          authorHandle: '@rashadq',
          authorInitials: 'RQ',
          authorTone: 'blue',
          text: 'Təhsil və tibb sahəsində böyük irəliləyişlər olacaq. Hər şey maraqlı görünür.',
          createdAt: minutesAgoIso(16),
        },
        {
          id: 'cmt-5',
          authorName: 'Leyla Rzayeva',
          authorHandle: '@leylar',
          authorInitials: 'LR',
          authorTone: 'emerald',
          text: 'Yeni peşələr yaranacaq, əsas olan öyrənməyə açıq olmaqdır.',
          createdAt: minutesAgoIso(14),
        },
        {
          id: 'cmt-6',
          authorName: 'John Miller',
          authorHandle: '@johnmiller',
          authorInitials: 'JM',
          authorTone: 'blue',
          authorVerified: true,
          text: 'Yaxşı sualdır — bu mövzuda ayrıca müzakirə açmaq olar!',
          createdAt: minutesAgoIso(10),
        },
      ],
    },
    {
      id: 'post-elvin-karimov',
      authorName: 'Elvin Kərimov',
      authorHandle: '@elvink',
      authorInitials: 'EK',
      authorTone: 'indigo',
      authorVerified: false,
      category: 'Cəmiyyət',
      content:
        'Həftə sonu kitab oxumaq üçün sakit məkan axtarıram. Bakıda tövsiyə edə biləcəyiniz rahat yerlər varmı?',
      createdAt: minutesAgoIso(47),
      likesCount: 15,
      likedByMe: false,
      repostsCount: 2,
      repostedByMe: false,
      sharesCount: 2,
      bookmarkedByMe: false,
      isMine: false,
      comments: [
        {
          id: 'cmt-7',
          authorName: 'Sarah Adams',
          authorHandle: '@sarahadams',
          authorInitials: 'SA',
          authorTone: 'emerald',
          authorVerified: true,
          text: 'Dənizkənarı bulvar ətrafındakı sakit kafelər çox rahat olur.',
          createdAt: minutesAgoIso(35),
        },
      ],
    },
  ];

  const notifications: ConnectNotification[] = [
    {
      id: 'ntf-1',
      type: 'comment',
      actorName: 'John Miller',
      message: '“Dünya” bölməsində yeni müzakirə başladıb.',
      postId: 'post-john-miller',
      createdAt: minutesAgoIso(5),
      read: false,
    },
    {
      id: 'ntf-2',
      type: 'like',
      actorName: 'Tech Review',
      message: 'Süni intellekt haqqında paylaşım populyarlaşır.',
      postId: 'post-tech-review',
      createdAt: minutesAgoIso(18),
      read: false,
    },
    {
      id: 'ntf-3',
      type: 'system',
      actorName: '24Connect',
      message: 'Xoş gəldiniz! İlk fikrinizi paylaşın və müzakirəyə qoşulun.',
      createdAt: minutesAgoIso(60),
      read: false,
    },
  ];

  const profile: ConnectProfile = {
    name: 'İstifadəçi',
    handle: '@men',
    bio: 'Fikirlərimi paylaşır və maraqlı müzakirələrə qoşuluram.',
    initials: 'İS',
    avatarTone: 'blue',
    joinedAt: new Date().toISOString(),
  };

  return {
    posts,
    notifications,
    reports: [],
    profile,
  };
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readConnectDb(): ConnectDatabase {
  ensureDataDir();
  if (!fs.existsSync(CONNECT_DB_PATH)) {
    const seeded = createInitialConnectDb();
    writeConnectDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(CONNECT_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<ConnectDatabase>;
    const fallback = createInitialConnectDb();
    return {
      posts: Array.isArray(parsed.posts) ? parsed.posts : fallback.posts,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : fallback.notifications,
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      profile: parsed.profile && typeof parsed.profile === 'object' ? parsed.profile : fallback.profile,
    };
  } catch {
    const seeded = createInitialConnectDb();
    writeConnectDb(seeded);
    return seeded;
  }
}

export function writeConnectDb(db: ConnectDatabase): void {
  ensureDataDir();
  const tempPath = `${CONNECT_DB_PATH}.${crypto.randomUUID().slice(0, 6)}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, CONNECT_DB_PATH);
}

export function sanitizeConnectCategory(value: unknown): ConnectCategory {
  if (typeof value === 'string' && CONNECT_CATEGORIES.includes(value as ConnectCategory)) {
    return value as ConnectCategory;
  }
  return 'Dünya';
}

export function sanitizeAvatarTone(value: unknown): ConnectAvatarTone {
  if (typeof value === 'string' && CONNECT_AVATAR_TONES.includes(value as ConnectAvatarTone)) {
    return value as ConnectAvatarTone;
  }
  return 'blue';
}

export function createNotification(
  type: ConnectNotification['type'],
  actorName: string,
  message: string,
  postId?: string
): ConnectNotification {
  return {
    id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
    type,
    actorName,
    message,
    postId,
    createdAt: new Date().toISOString(),
    read: false,
  };
}
