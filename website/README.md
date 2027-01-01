# Zero documentation site

[Content workflow](content/docs/en/%28latest%29/zero-core/development/docs-site.mdx) · [Shared sources](docs.config.mjs) · [Docs workflow](../.github/workflows/docs.yml)

The site combines [authored pages](content/docs/) with [repository documentation](../README.md) and example READMEs. This directory builds the static site with Next.js 16 and Fumadocs.
Use Node.js 24 to match CI and the pnpm version pinned in [package.json](package.json).

## Local development

Run from `website/`. The site can be built without compiling Java.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The dev command syncs content once at startup.
Run `pnpm sync` in another terminal after changing a repository document or API index. Authored
Fumadocs pages live in `content/docs/`. Generated repository pages and API catalog fragments live
in `content/generated/` and `content/generated-assets/`. Never edit generated directories or `out/`
directly.

Authored pages use the `.mdx` extension so they can render Fumadocs components such as `Callout`,
`Cards`, `Steps`, `Tabs`, `Accordions`, `Files` and `TypeTable`. Pages generated from repository
documents remain `.md` and are compiled as plain Markdown; JSX components are not rendered in
them, so keep shared repository documents to standard Markdown.

Current pages live under `content/docs/<locale>/(latest)/<module>/`. The two modules are
`zero-core` and `zero-database`; their names, descriptions and order come from `docsModules` in
`docs.config.mjs`. Version and module selectors are generated from the tree roots. Older versions
are frozen trees under `content/docs/<locale>/<version>/`, created by the archive command.

## Refresh published inputs

Use `pnpm import:zero /path/to/Zero` from this directory after updating the Zero checkout.
Run this only to refresh the staged public records, API index and Java source links. Normal
builds and previews use the committed snapshot in `../reference/`. Review its diff before
committing. ADRs, release notes, project rules, the API index and example code are maintained
in Zero. The import also checks the five marked files in the English tutorial against
`examples/hello-zero/`. Sync checks that the English and Chinese code blocks match.

## Verify a change

```bash
pnpm types:check
pnpm build
pnpm preview
```

The preview serves `out/` at the root. For the GitHub Pages build, use the
[project path instructions](content/docs/en/%28latest%29/zero-core/development/docs-site.mdx#preview-a-project-path).
The build checks HTML targets, anchors and localized search results. Run `pnpm check:export`
to repeat those checks on an existing export with the same `NEXT_PUBLIC_BASE_PATH`.

English pages use `/docs/…` and Simplified Chinese pages use `/zh-CN/docs/…`. The latest version has
no version segment (`/docs/zero-core/…`); archived versions use `/docs/<version>/zero-core/…`.
Keep the same file path under both language directories. Section navigation uses `meta.json` inside
a module; version and module root metadata is generated. Contributor and historical pages retain
their original text with a language notice. The legacy
`/docs/zero-core/getting-started/zh/` address displays a link to the new Chinese introduction.

## Archive a release

With a clean working tree and the released version still in `reference/api-index.json`, run from `website/`:

```bash
pnpm docs:archive <version>
```

This freezes the current pages, expands API catalog includes and copies generated repository
documents into `content/docs/{en,zh-CN}/<version>/`. Import the next Zero version in the same change so that the
new release becomes the latest version and the old one becomes the archived tab. The sync check
fails if a released version at or after `0.10.0` is missing its archive.

## Where to edit

| Path | Responsibility |
| --- | --- |
| [content/docs/](content/docs/) | Authored `.mdx` pages under `(latest)/<module>/` plus frozen version snapshots |
| [docs.config.mjs](docs.config.mjs) | Module registry, shared-document sources, split headings and API catalogs |
| [scripts/sync-docs.mjs](scripts/sync-docs.mjs) | Version and module navigation, validation, shared-document generation, link rewriting and API catalogs |
| [scripts/archive-docs.mjs](scripts/archive-docs.mjs) | Frozen documentation snapshots for released versions |
| [app/](app/) | Landing page, documentation routes, search export and styles |
| [components/](components/) | MDX components, provider and static search dialog |
| [lib/](lib/) | Fumadocs loader, site URLs, navigation and project version |
| [next.config.mjs](next.config.mjs) | Static export, trailing slashes and base path |
