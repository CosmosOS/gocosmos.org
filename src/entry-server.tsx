import { renderToString } from 'react-dom/server';
import { App } from './App';
import { LOCALES, STRINGS } from './i18n';
import { POSTS, loadPost } from './blog/posts';
import { BLOG } from './blog/strings';
import type { Route } from './routes';

export { LOCALES, STRINGS, POSTS, BLOG };

export async function render(route: Route): Promise<string> {
  const post = route.page === 'post' ? await loadPost(route.slug) : null;
  return renderToString(<App route={route} post={post} />);
}
