// Blog data, as baked by scripts/blog.mjs (the `virtual:blog` module).
import { posts, bodies, categories, searchIndexUrl } from 'virtual:blog';
import type { Category, Post, PostMeta } from 'virtual:blog';

export type { Category, Post, PostMeta };

/** Every published post, newest first. */
export const POSTS: readonly PostMeta[] = posts;

/** Every category, in the admin's order. */
export const CATEGORIES: readonly Category[] = categories;

/** The label of a category value (the build rejects unknown values). */
export const categoryLabel = (value: string) =>
  CATEGORIES.find(c => c.value === value)?.label ?? value;

/** The rendered post, or null when no post has that slug. */
export async function loadPost(slug: string): Promise<Post | null> {
  const load = bodies[slug];
  return load ? (await load()).default : null;
}

export const BLOG_PATH = '/blog/';
export const postPath = (slug: string) => `/blog/${slug}/`;
/** The post list filtered to one category. */
export const categoryPath = (value: string) => `${BLOG_PATH}?category=${encodeURIComponent(value)}`;

export const SEARCH_INDEX_URL = searchIndexUrl;

/** Lowercase, accents and extra spaces dropped, so "Démarrage" finds
 *  "demarrage". Same function as normalizeSearch() in scripts/blog.mjs,
 *  which builds the body index with it. */
export const normalizeSearch = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** "December 13, 2026". UTC both ways: the server and the browser must
 *  print the same day, or hydration mismatches west of Greenwich. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

/** GitHub serves any account's avatar at this address, no API call. */
export const avatarUrl = (login: string, size = 64) =>
  `https://github.com/${encodeURIComponent(login)}.png?size=${size}`;
