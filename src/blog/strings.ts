/* The blog's own copy. Posts are written in English and the blog pages exist
   in English only (no /fr/blog/, /zh/blog/), so these strings live here
   rather than in src/i18n: three locale files would carry two translations
   no page ever renders. The nav and footer link to the blog ("Blog", "博客")
   are in src/i18n, since they show on every landing page. */
export const BLOG = {
  meta: {
    title: 'Blog | Cosmos',
    description: 'News, release notes and devlogs from Cosmos, the open-source C# operating system framework.',
    /** <title> of a post page. */
    postTitle: (title: string) => `${title} | Cosmos blog`,
  },
  eyebrow: '// blog',
  title: 'News from the kernel.',
  sub: 'Release notes, devlogs and deep dives, written by the people who build Cosmos.',
  rss: 'RSS feed',
  /** The list's accessible name (the terminal prompt above it is decorative). */
  list: 'Posts, newest first',
  empty: 'No posts yet. The first one is on its way.',
  readingTime: (minutes: number) => `${minutes} min read`,
  /** Description of the language switch on blog pages: its links lead to
   *  the landing pages, since the blog has no translation. */
  langNote: 'The blog is in English only. These links open the home page in each language.',
  search: {
    /** Name of the search landmark (the form around the field and the
     *  category buttons). */
    region: 'Search the blog',
    label: 'Search',
    /** Short: it has to fit a 320px screen beside the label. */
    placeholder: 'kernel, ARM64, GC',
    categories: 'Category',
    all: 'All',
    clear: 'Clear filters',
    /** The line above the list, read out after each change: "3 posts",
     *  "1 post in Releases matches “GC”", "No posts match “GC”." */
    status: (count: number, category: string | null, query: string) => {
      const where = category ? ` in ${category}` : '';
      const what = query ? ` ${count === 1 ? 'matches' : 'match'} “${query}”` : '';
      return count === 0
        ? `No posts${where}${what}.`
        : `${count} ${count === 1 ? 'post' : 'posts'}${where}${what}`;
    },
  },
  back: 'All posts',
  authors: 'Authors',
  /** The post page's link to the list filtered to its category. */
  categoryLink: (label: string) => `All ${label} posts`,
  /** Link name of an author: the visible login plus where it goes. */
  authorProfile: (login: string) => `${login} on GitHub`,
  notFound: {
    title: 'Post not found.',
    sub: 'This post does not exist, or it was moved.',
  },
  comments: {
    title: 'Comments',
    sub: 'Sign in with GitHub to comment or react. The thread lives in GitHub Discussions on the Cosmos repository.',
    /** Shown until the giscus category is configured (src/blog/config.ts). */
    closed: 'Comments are not open yet.',
  },
};
