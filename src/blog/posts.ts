// Blog data, as baked by scripts/blog.mjs (the `virtual:blog` module).
import { posts, bodies } from 'virtual:blog';
import type { Post, PostMeta } from 'virtual:blog';

export type { Post, PostMeta };

/** Every published post, newest first. */
export const POSTS: readonly PostMeta[] = posts;

/** The rendered post, or null when no post has that slug. */
export async function loadPost(slug: string): Promise<Post | null> {
  const load = bodies[slug];
  return load ? (await load()).default : null;
}

export const BLOG_PATH = '/blog/';
export const postPath = (slug: string) => `/blog/${slug}/`;

/** "December 13, 2026". UTC both ways: the server and the browser must
 *  print the same day, or hydration mismatches west of Greenwich. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

/** GitHub serves any account's avatar at this address, no API call. */
export const avatarUrl = (login: string, size = 64) =>
  `https://github.com/${encodeURIComponent(login)}.png?size=${size}`;
