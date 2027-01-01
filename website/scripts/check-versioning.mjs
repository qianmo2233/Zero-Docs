import assert from 'node:assert/strict';
import { loader } from 'fumadocs-core/source';
import {
  isVersionLandingSlugs,
  legacyAliasSlugs,
  parseDocsPath,
  scopeDocsHref,
  searchResultMatchesVersion,
  targetSlugForLegacy,
  versionOfPath,
  versionOfSlugs,
} from '../lib/docs-navigation.ts';
import { siteI18n } from '../lib/locales.mjs';

// A fixture tree proves that the version selector and the module selector are
// generated as nested roots even before the repository has its first archive.
const files = [];
const meta = (path, data) => files.push({ type: 'meta', path, data });
const page = (path, title) => files.push({
  type: 'page',
  path,
  data: { title, description: `${title} description` },
  body: '',
});

meta('en/meta.json', { title: 'Zero', pages: ['(latest)', '0.10.0'] });
meta('en/(latest)/meta.json', {
  title: '0.11.0 (latest)',
  description: 'Latest',
  root: 'version',
  pagesIndex: 'index',
  pages: ['zero-core', 'zero-database'],
});
page('en/(latest)/index.mdx', 'Version landing');
for (const module of [
  { id: 'zero-core', title: 'Zero Core' },
  { id: 'zero-database', title: 'Zero Database' },
]) {
  meta(`en/(latest)/${module.id}/meta.json`, {
    title: module.title,
    description: module.title,
    root: true,
    pagesIndex: 'index',
  });
  page(`en/(latest)/${module.id}/index.mdx`, module.title);
}
page('en/(latest)/zero-core/guides/commands.mdx', 'Commands');

meta('en/0.10.0/meta.json', {
  title: '0.10.0',
  description: 'Archived',
  root: 'version',
  pagesIndex: 'index',
  pages: ['zero-core', 'zero-database'],
});
page('en/0.10.0/index.mdx', 'Archived version landing');
for (const module of [
  { id: 'zero-core', title: 'Zero Core' },
  { id: 'zero-database', title: 'Zero Database' },
]) {
  meta(`en/0.10.0/${module.id}/meta.json`, {
    title: module.title,
    description: module.title,
    root: true,
    pagesIndex: 'index',
  });
  page(`en/0.10.0/${module.id}/index.mdx`, module.title);
}
page('en/0.10.0/zero-core/guides/commands.mdx', 'Commands');

const site = loader({ source: { files }, baseUrl: '/docs', i18n: siteI18n });
const tree = site.getPageTree('en');
assert.deepEqual(tree.children.map((node) => node.name), ['0.11.0 (latest)', '0.10.0']);
assert.deepEqual(tree.children.map((node) => node.root), ['version', 'version']);
for (const version of tree.children) {
  assert.deepEqual(
    version.children.filter((node) => node.type === 'folder' && node.root === true).map((node) => node.name),
    ['Zero Core', 'Zero Database'],
  );
}
assert.equal(site.getPage(['zero-core'], 'en')?.url, '/docs/zero-core');
assert.equal(site.getPage(['zero-database'], 'en')?.url, '/docs/zero-database');
assert.equal(site.getPage(['0.10.0'], 'en')?.url, '/docs/0.10.0');
assert.equal(
  site.getPage(['0.10.0', 'zero-core', 'guides', 'commands'], 'en')?.url,
  '/docs/0.10.0/zero-core/guides/commands',
);

// Module landing pages are real pages, not version redirects. This guards the
// redirect loop that appears if both are treated as "empty" content paths.
assert.equal(isVersionLandingSlugs([]), true);
assert.equal(isVersionLandingSlugs(['0.10.0']), true);
for (const segments of [['zero-core'], ['zero-database'], ['zero-core', 'guides'], ['0.10.0', 'zero-core']]) {
  assert.equal(isVersionLandingSlugs(segments), false, `not a redirect: ${segments.join('/')}`);
}

assert.equal(scopeDocsHref('/docs/guides/commands', '/docs/zero-core/guides/data', 'en'), '/docs/zero-core/guides/commands');
assert.equal(
  scopeDocsHref('/docs/zero-core/guides/commands', '/docs/0.10.0/zero-core/guides/data', 'en'),
  '/docs/0.10.0/zero-core/guides/commands',
);
assert.equal(
  scopeDocsHref('/docs/zero-database/guides/backends', '/docs/0.10.0/zero-core/guides/data', 'en'),
  '/docs/0.10.0/zero-database/guides/backends',
);
assert.equal(
  scopeDocsHref('/docs/guides/commands', '/zh-CN/docs/0.10.0/zero-core/guides/data', 'zh-CN'),
  '/zh-CN/docs/0.10.0/zero-core/guides/commands',
);
assert.equal(
  scopeDocsHref('/docs/0.10.0/zero-core/guides/commands', '/docs/zero-core/guides/data', 'en'),
  '/docs/0.10.0/zero-core/guides/commands',
);
assert.equal(
  scopeDocsHref('https://example.com/docs/guides', '/docs/zero-core/guides/data', 'en'),
  'https://example.com/docs/guides',
);
assert.deepEqual(legacyAliasSlugs(['zero-core', 'guides', 'commands']), ['guides', 'commands']);
assert.equal(legacyAliasSlugs(['zero-database', 'guides']), null);
assert.equal(legacyAliasSlugs(['0.10.0', 'zero-core', 'guides']), null);
assert.deepEqual(targetSlugForLegacy(['guides', 'commands']), ['zero-core', 'guides', 'commands']);
assert.equal(versionOfSlugs(parseDocsPath('/docs/0.10.0/zero-core')?.segments ?? []), '0.10.0');
assert.equal(versionOfSlugs(parseDocsPath('/docs/zero-core')?.segments ?? []), undefined);
assert.equal(versionOfPath('/docs/0.10.0/zero-core/guides/commands'), '0.10.0');
assert.equal(versionOfPath('/docs/zero-core/guides/commands'), undefined);
assert.equal(searchResultMatchesVersion('/docs/0.10.0/zero-core/guides/commands#x', '0.10.0'), true);
assert.equal(searchResultMatchesVersion('/docs/zero-core/guides/commands', '0.10.0'), false);
assert.equal(searchResultMatchesVersion('/docs/zero-core/guides/commands', undefined), true);

console.log('[docs] Version and module fixture check passed');
