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
    /** Name of the search landmark (the category buttons and the field). */
    region: 'Search the blog',
    /** The field's name; on screen it sits in the command line. */
    label: 'Search posts',
    /** Shown between grep's quotes while the field is empty. Short: it has
     *  to fit a 320px screen. */
    placeholder: 'type to search',
    /** Name of the category buttons (the output of `ls blog/`). */
    categories: 'Categories',
    clear: 'clear filters',
    /** The listing's footer, read out after each change: "3 posts",
     *  "1 post in Releases matches “GC”", "2 posts in Releases or Devlogs",
     *  "0 posts match “GC”". `categories` are the selected labels. */
    status: (count: number, categories: string[], query: string) => {
      const or = categories.length > 1
        ? `${categories.slice(0, -1).join(', ')} or ${categories[categories.length - 1]}`
        : categories[0];
      const where = or ? ` in ${or}` : '';
      const what = query ? ` ${count === 1 ? 'matches' : 'match'} “${query}”` : '';
      return `${count} ${count === 1 ? 'post' : 'posts'}${where}${what}`;
    },
  },
  /** The back link's name, after its visible "blog": "blog, all posts". */
  back: 'all posts',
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
