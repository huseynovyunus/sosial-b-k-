import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeActiveAuthors,
  computeCategoryCounts,
  filterAndSortConnectPosts,
  formatRelativeAz,
  getInitials,
  MAX_POST_LENGTH,
  validatePostContent,
} from './connectAlgorithms.js';
import type { ConnectPost } from '../types/connect.js';

const samplePosts: ConnectPost[] = [
  {
    id: 'p1',
    authorName: 'John Miller',
    authorHandle: '@johnmiller',
    authorInitials: 'JM',
    authorTone: 'blue',
    authorVerified: true,
    category: 'Dünya',
    content: 'Dünya dəyişir',
    createdAt: '2026-12-25T10:00:00.000Z',
    likesCount: 10,
    likedByMe: false,
    repostsCount: 2,
    repostedByMe: false,
    sharesCount: 1,
    bookmarkedByMe: false,
    comments: [
      {
        id: 'c1',
        authorName: 'Aysel',
        authorHandle: '@aysel',
        authorInitials: 'AY',
        authorTone: 'teal',
        text: 'Razıyam',
        createdAt: '2026-12-25T10:01:00.000Z',
      },
      {
        id: 'c2',
        authorName: 'Kamran',
        authorHandle: '@kamran',
        authorInitials: 'KA',
        authorTone: 'indigo',
        text: 'Maraqlıdır',
        createdAt: '2026-12-25T10:02:00.000Z',
      },
    ],
  },
  {
    id: 'p2',
    authorName: 'Tech Review',
    authorHandle: '@techreview',
    authorInitials: 'TR',
    authorTone: 'purple',
    authorVerified: true,
    category: 'Texnologiya',
    content: 'Süni intellekt gələcəyimizdir',
    createdAt: '2026-12-25T11:00:00.000Z',
    likesCount: 40,
    likedByMe: true,
    repostsCount: 8,
    repostedByMe: false,
    sharesCount: 4,
    bookmarkedByMe: true,
    comments: [
      {
        id: 'c3',
        authorName: 'Leyla',
        authorHandle: '@leyla',
        authorInitials: 'LR',
        authorTone: 'emerald',
        text: 'Əla fikir',
        createdAt: '2026-12-25T11:05:00.000Z',
      },
    ],
  },
];

test('getInitials handles single and multi-word Azerbaijani names', () => {
  assert.equal(getInitials('John Miller'), 'JM');
  assert.equal(getInitials('Elvin'), 'EL');
  assert.equal(getInitials('  '), 'İS');
});

test('validatePostContent rejects empty and overly long text', () => {
  assert.equal(validatePostContent('   ').ok, false);
  assert.equal(validatePostContent('a'.repeat(MAX_POST_LENGTH + 1)).ok, false);
  const ok = validatePostContent('  Salam 24Connect!  ');
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.value, 'Salam 24Connect!');
});

test('formatRelativeAz returns clean Azerbaijani labels', () => {
  const now = Date.parse('2026-12-25T12:00:00.000Z');
  assert.equal(formatRelativeAz('2026-12-25T11:59:40.000Z', now), 'İndi');
  assert.equal(formatRelativeAz('2026-12-25T11:55:00.000Z', now), '5 dəqiqə əvvəl');
  assert.equal(formatRelativeAz('2026-12-25T09:00:00.000Z', now), '3 saat əvvəl');
  assert.equal(formatRelativeAz('2026-12-23T12:00:00.000Z', now), '2 gün əvvəl');
});

test('filterAndSortConnectPosts sorts by latest, popular, discussed and filters by search/category', () => {
  assert.deepEqual(
    filterAndSortConnectPosts(samplePosts, { tab: 'latest', category: 'all', searchQuery: '' }).map((p) => p.id),
    ['p2', 'p1']
  );
  assert.deepEqual(
    filterAndSortConnectPosts(samplePosts, { tab: 'popular', category: 'all', searchQuery: '' }).map((p) => p.id),
    ['p2', 'p1']
  );
  assert.deepEqual(
    filterAndSortConnectPosts(samplePosts, { tab: 'discussed', category: 'all', searchQuery: '' }).map((p) => p.id),
    ['p1', 'p2']
  );
  assert.deepEqual(
    filterAndSortConnectPosts(samplePosts, { tab: 'latest', category: 'Texnologiya', searchQuery: '' }).map((p) => p.id),
    ['p2']
  );
  assert.deepEqual(
    filterAndSortConnectPosts(samplePosts, { tab: 'latest', category: 'all', searchQuery: 'miller' }).map((p) => p.id),
    ['p1']
  );
});

test('computeCategoryCounts and computeActiveAuthors aggregate accurately', () => {
  assert.deepEqual(computeCategoryCounts(samplePosts), { Dünya: 1, Texnologiya: 1 });
  const authors = computeActiveAuthors(samplePosts);
  assert.equal(authors[0]?.name, 'Tech Review');
  assert.equal(authors[0]?.likesReceived, 40);
  assert.equal(authors[1]?.name, 'John Miller');
});
