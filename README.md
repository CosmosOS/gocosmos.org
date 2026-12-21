# gocosmos.org

React 18 + TypeScript + Vite. The Docker container (php:8.2-apache) serves the
static build output from `html/`.

## Develop

```bash
npm install
npm run dev        # Vite dev server with HMR
```

## Build & deploy

```bash
npm run build      # fetch projects + tsc --noEmit + vite build + prerender → html/
docker compose up -d
```

`html/` is generated — never edit it by hand (it is gitignored). Sources live
in `src/`, static assets in `public/assets/`.

## Build-time GitHub data

Visitors never call api.github.com: its unauthenticated limits (60 requests
per hour, 10 searches per minute, per IP) would empty the page for everyone
after the first few visits. Two scripts bake the data into `src/data/` instead:

- `npm run projects` (`scripts/fetch-projects.mjs`, also the first step of
  `npm run build`) writes `projects.json`: every repository under the
  `cosmos-os`, `cosmosos` or `cosmos-gen3` topic, most starred first. When
  GitHub is unreachable the committed file stands in, with a warning.
- `npm run contributors` (`scripts/fetch-contributors.mjs`) writes
  `contributors.json` from the gen2 and gen3 commit history. It needs ~140
  requests, so run it with `GITHUB_TOKEN=...`; it is not part of the build.

Both files are committed so a fresh clone builds offline.

## Languages

The site is served in English (`/`), French (`/fr/`) and Simplified Chinese
(`/zh/`). Every visible string lives in `src/i18n/<locale>.ts`, typed by
`src/i18n/types.ts` so a missing translation fails `tsc`. `scripts/prerender.mjs`
writes one prerendered `index.html` per locale with its own `<html lang>`,
title, description, canonical and `hreflang` links; there is no automatic
redirect, the visitor picks a language from the nav or footer switcher.
Terminal output (prompts, commands, readout keys) stays as the shell prints it.
The dev server serves `/fr/` and `/zh/` from the English template and the
client picks the locale from the URL, so translations can be previewed with
`npm run dev` too.

## Blog

`/blog/` lists the posts, `/blog/<slug>/` shows one, `/blog/feed.xml` is the
RSS feed. The blog is in English only; the nav, the hero's buttons and the
footer of every language link to it.

Posts are Markdown files with YAML front matter in `content/blog/<slug>.md`:

```markdown
---
title: Cosmos Gen3 boots on ARM64
description: One or two sentences, shown in the list, link previews and RSS.
date: 2026-12-13
authors:
  - valentinbreiz        # GitHub usernames
cover: /assets/blog/arm64-boot.webp   # optional
cover_alt: QEMU booting the HelloWorld kernel on ARM64
category: devlogs
---

The body, in Markdown. Code blocks are highlighted at build time.
```

`scripts/blog.mjs` turns them into HTML at build time (Markdown with `marked`,
code with Shiki, both palettes so the theme toggle recolors code), and
`scripts/prerender.mjs` writes one static page per post. Visitors download
neither a Markdown parser nor a highlighter, and each post body is its own
small chunk. A post with a missing title, description or date, a category
that isn't in the list, an image without a description (alt text), or a
cover without `cover_alt` fails the build with the file name, rather than
deploying a broken page.

An image drawn once per theme (a chart, a diagram) is two files,
`chart-dark.webp` and `chart-light.webp`. Name the dark one in the post: the
page shows the one that matches the reader's theme, and the feed gets the
dark one.

Every post has one category. The list lives in one place, the `category`
field's `options` in `public/admin/config.yml`: the admin offers them, and
the build reads them for the filter on `/blog/` and checks each post against
them. A category's `value` shows in URLs (`/blog/?category=devlogs`), so
rename a category by changing its `label` only.

`/blog/` has a search and a filter by category (several can be on: a post
shows if it is in any of them), both kept in the address
(`/blog/?q=gc&category=releases,devlogs`), so a filtered list can be linked.
The search looks at titles, summaries, categories and authors in the page,
and at the posts' text in `/blog/search.json`, built with the site and
fetched the first time someone searches.

### Writing in the admin

<https://gocosmos.org/admin/> is [Sveltia CMS](https://sveltiacms.app), a
Git-based editor configured in `public/admin/config.yml`. It has no server of
its own: it reads and commits to this repository through the GitHub API, so
anyone with write access to `CosmosOS/gocosmos.org` can use it.

- **Sign in**: "Sign In Using Access Token", with a
  [fine-grained token](https://github.com/settings/personal-access-tokens/new)
  limited to this repository with *Contents* and *Pull requests* read/write
  (or a classic token with the `repo` scope). The token stays in that
  browser's local storage.
- **Drafts are pull requests.** Saving a post commits it to a
  `cms/posts/<slug>` branch and opens a pull request, so nothing deploys
  while it is written and other maintainers can comment on it on GitHub.
  Move it to *In Review* / *Ready* on the Workflow page, then *Publish*: the
  pull request is merged, and that push to `master` runs the Deploy workflow
  (about a minute). *Save and Publish* skips the review for quick fixes.
- The **Check** workflow builds every pull request, the CMS's drafts
  included. A red check means the post would break the build: fix it before
  publishing, or the Deploy workflow fails on `master` and the site stays on
  the previous version.
- Images dropped in the editor are converted to WebP (at most 2400 px) and
  stored in `public/assets/blog/`.
- The CMS commits on GitHub, not in your clone: `git pull` before editing
  posts by hand. To try the admin locally, run `npm run dev`, open
  <http://localhost:5173/admin/> in a Chromium-based browser and pick *Work
  with Local Repository*: it edits the files in your clone and the dev server
  reloads. The button doesn't show in Firefox and its forks (LibreWolf):
  it relies on the File System Access API, which only Chromium has. Brave
  needs `brave://flags/#file-system-access-api` turned on first.

### Comments

Each post has a comment thread through [giscus](https://giscus.app): the
thread is a GitHub Discussion, visitors sign in with GitHub to comment or
react, and moderation happens on GitHub (hide, delete, lock a discussion,
block a user from the organization). The settings are in
`src/blog/config.ts`. A post's thread is matched by its slug
(`blog/<slug>`), so renaming a post's title, or the discussion itself on
GitHub, keeps the thread.

Until `categoryId` is filled in there, posts say comments are not open yet.
To open them:

1. Install the [giscus app](https://github.com/apps/giscus) on the
   repository that holds the discussions (`CosmosOS/Cosmos` in the config).
2. In that repository's Discussions, create a `Blog` category with the
   *Announcement* format: only maintainers and giscus can start a thread
   there, everyone can reply.
3. Put the category id in `src/blog/config.ts`:
   `gh api graphql -f query='{repository(owner:"CosmosOS",name:"Cosmos"){discussionCategories(first:20){nodes{id name}}}}'`
