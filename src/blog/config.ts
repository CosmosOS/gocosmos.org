/* Comments: giscus (https://giscus.app) keeps each post's thread in a GitHub
   Discussion, so visitors sign in with their GitHub account and maintainers
   moderate from GitHub itself (hide, delete, lock, block). It needs the giscus
   GitHub App installed on the repository and a discussion category for the
   threads. Announcement-type is best: only maintainers and giscus can open a
   thread there, anyone can reply.

   The ids come from https://giscus.app (fill in the repository and category)
   or from the GraphQL API:
     gh api graphql -f query='{repository(owner:"CosmosOS",name:"Cosmos"){id discussionCategories(first:20){nodes{id name}}}}'
   While categoryId is empty, posts say comments aren't open instead of
   loading a widget that would only show an error. */
// Typed as plain strings (no `as const`): a literal categoryId would make the
// `categoryId !== ''` check in Comments.tsx a type error once it is filled in.
export const GISCUS: { repo: string; repoId: string; category: string; categoryId: string } = {
  repo: 'CosmosOS/Cosmos',
  repoId: 'MDEwOlJlcG9zaXRvcnkyNzU1MTY5Mw==',
  category: 'Blog',
  categoryId: '',
};

/** The discussion a post's thread maps to. The slug, not the title or the
 *  URL: a title can be reworded after publication and the thread follows.
 *  With strict matching, giscus finds it by the SHA-1 of this term (stored in
 *  the discussion body), so the discussion itself can be renamed on GitHub. */
export const discussionTerm = (slug: string) => `blog/${slug}`;
