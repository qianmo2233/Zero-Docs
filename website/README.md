# Maintaining Zero Docs

[Writing guide](../authoring/README.md) · [Review](../authoring/review.md) · [Deployment workflow](../.github/workflows/docs.yml)

Use Node.js 24 and the pnpm release pinned in `package.json`. Run commands from `website/`. A regular checkout builds from the reviewed `../reference` snapshot. Only an upstream refresh needs the Java checkout.

## Start and verify

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [English](http://localhost:3000/docs/) and [简体中文](http://localhost:3000/zh-CN/docs/). Stop the dev server before building. Rerun `pnpm sync` after changing navigation, the snapshot or an API include.

```sh
pnpm types:check
pnpm test:content
pnpm build
pnpm preview
```

Verify the homepage, sidebar, language switch, version selector, previous/next links, and the mobile menu. Search for `ZERO-3107`, `ZeroBuilder` and a translated title. Confirm links stay in the selected language and version. Review example output separately. The site build cannot compile arbitrary snippets or validate a live server.

## Where to edit

| Source | Responsibility |
| --- | --- |
| `content/docs/{en,zh-CN}/(latest)/` | All reader pages, both translations, section and chapter `meta.json` files |
| `docs.config.mjs` | Section order, historical module metadata, imported records and public type groups |
| `scripts/sync-docs.mjs` | Builds navigation, version landing pages and type catalogs |
| `scripts/validate-content.mjs` | Reader page pairs, error IDs and status, release coverage, quick-start checks |
| `lib/docs-navigation.ts` | Language and version scope for internal links |
| `components/` and `app/` | Site entry points, layouts, navigation and search |
| `../authoring/` | Editorial guidance, templates and migration inventory |
| [Zero](https://github.com/qianmo2233/Zero) | Executable examples, code, API declarations, error definitions, compatibility and release policy |

Never edit `content/generated`, `content/generated-assets`, `out` or the imported snapshot directly. Author a new article with a title and description in both languages, register each translation once in the matching section and verify both URLs. Treat a section landing as `index`. Files with MDX components use `.mdx`. Plain Markdown can use `.md`. URLs omit the filename extension. Use versionless `/docs/…` links to let archived content resolve within its version.

## Reading order and stable URLs

The latest guide has two independent entry points. Both end at `getting-started/next-steps`. The custom footer in `components/document.tsx` keeps the two setup lessons from linking to each other as consecutive steps.

- Keep the URL and navigation order separate. `sections` identifies source folders. `readingOrder(locale)` in `docs.config.mjs` orders the chapters and gives each stage a localized label. An entry such as `...guides` expands the folder index and the pages in its `meta.json`. List a topic in exactly one place.
- Make the same change in both locales. Keep executable examples in sync, including snippets inside MDX steps. Translate the surrounding explanation. `pnpm test:content` exercises the checks with intentionally invalid fixtures.
- Add public types through the upstream index. The sync script groups them once for the local tables and the API filter. Core, Database, Ultraft and Particle are peers in the sidebar and on the API page. Use package selectors in `apiCatalogs` to distinguish Core types from extension types that share a slice. The generated `topics.json` links a type to its matching heading or the topic’s full catalog. Keep the catalog include in each API article.
- Test both views of `Arg` in the index and clear a search with no matches. Check the [chapter inventory](../authoring/inventory.md) when changing the reading order. Archive creation uses the same reading order and expands the generated catalog tables.

## Import and release

1. For a new release, archive the **previous** version first. Use a clean checkout with its existing API snapshot and release records. Run `pnpm docs:archive <previous-version> --dry-run` after `pnpm sync`, inspect the counts, then run `pnpm docs:archive <previous-version>`. Keep the archive and new version in the same change.
2. Prepare both versions of the installation tutorial for the incoming artifacts. Keep the five `hello-zero` source markers and exact file contents across `installation.md` and `first-plugin.md`. Run `pnpm import:zero /path/to/Zero`. The importer checks the project version, Java source paths and tutorial files. Review the snapshot diff. A same-version refresh starts here.
3. Update both error directories, the change history and upgrade instructions. Keep release IDs in the form `[#v0-11-0]`. Keep code headings in the form `### ZERO-3107 [#zero-3107]` followed by a status, localized trigger and remedy. Verify the article for each changed type includes its catalog. Add public types in Zero before refreshing. Follow the [maintainer checklist](https://github.com/qianmo2233/Zero/blob/main/docs/release-checklist.md).
4. Build and review locally. Check the release information against the actual artifact distribution channel. Do not assume a successful source build means an artifact is on Maven Central.

The latest version uses `/docs/guides/…` and `/docs/api/<module>/…`. Its Chinese prefix is `/zh-CN`. Old unversioned aliases are retired. The 0.10.0 snapshot keeps the original module tree and contributor-language fallback. Later archives freeze their section order, local API includes and content. The top-level version selector is rebuilt for every export.

## Preview a project path

```sh
NEXT_PUBLIC_BASE_PATH=/Zero-Docs NEXT_PUBLIC_SITE_URL=https://qianmo2233.github.io/Zero-Docs pnpm build
preview=$(mktemp -d)
ln -s "$PWD/out" "$preview/Zero-Docs"
python3 -m http.server 4100 --bind 127.0.0.1 --directory "$preview"
```

Visit [the project preview](http://127.0.0.1:4100/Zero-Docs/). Test the search dialog, not just the HTML. To rerun checks on this export, use `NEXT_PUBLIC_BASE_PATH=/Zero-Docs pnpm check:export`. Rebuild without the prefix before using `pnpm preview`.

The workflow checks pull requests and uploads a preview artifact. A push to `main` builds for the repository path and deploys to GitHub Pages. Keep Pages configured for GitHub Actions. For recovery, rebuild the last known-good combination of sources and snapshot, then verify the corresponding Zero links.

## Troubleshooting the build

- **Missing translations or duplicate pages.** Compare paths after stripping extensions and `/index`. The latest site must have original content in both locales.
- **Error-code drift.** Compare the Zero checkout, the imported table and both localized pages. Number, status, cause and remedy must agree.
- **Broken anchors or missing assets.** Inspect the reported exported URL including the project prefix, language and version. Keep anchors unique within the page.
- **Search or module failures.** Check `out/api/search`, the version tag and the visible shortcut paths. An article must appear once in the correct navigation tree.
- **Missing archive.** Restore the prior release checkout, archive it and import the new version again. Never recreate a historical snapshot from current guides.
