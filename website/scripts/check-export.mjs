import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import { extensionLabel } from '../lib/extension-labels.mjs';
import { required, mixed, inlineNotice } from './validate-content.mjs';
import { modules } from '../docs.config.mjs';
import { siteI18n } from '../lib/locales.mjs';

const prefix = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');
const origin = 'https://docs.test';
const apiIndex = JSON.parse(readFileSync('../reference/api-index.json', 'utf8'));
const projectVersion = apiIndex.version;
assert(projectVersion, 'Missing Zero version in the imported API index');
const pages = new Map();
const errors = new Set();
const targets = [];
const normalized = path => path.replace(/\/$/, '') || '/';

function inspect(node, page, inOutline = false, inSidebar = false, inFooter = false) {
  if (inOutline && node.nodeName === '#text' && inlineNotice.test(node.value)) {
    errors.add(`${page.path}: extension notice in outline: ${node.value}`);
  }
  if (node.attrs) {
    const { id, href, lang, src } = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
    if (id === 'nd-sidebar' || id === 'nd-sidebar-mobile') inSidebar = true;
    if (inSidebar || id === 'nd-toc' || /^(h[1-6]|title)$/.test(node.tagName)) inOutline = true;
    if (inOutline && node.attrs.some(attr => attr.name === 'data-extension')) {
      errors.add(`${page.path}: extension badge nested in a heading or navigation`);
    }
    if (node.attrs.some(attr => attr.value === 'heading-with-badge')) {
      const [heading, badge] = node.childNodes.filter(child => child.tagName);
      const anchor = heading.attrs.find(attr => attr.name === 'id')?.value ?? 'page';
      if (badge?.attrs.some(attr => attr.name === 'data-extension')) {
        page.badges.set(anchor, badge.childNodes.map(child => child.value).join(''));
      }
    }
    if (node.attrs.some(attr => attr.name === 'class' && attr.value.split(' ').includes('article-links'))) inFooter = true;
    if (inFooter && node.tagName === 'a' && href) page.footer.push(href);
    if (id) page.ids.add(id);
    if (node.tagName === 'html' && page.locale !== lang) errors.add(`${page.path}: unexpected lang="${lang}"`);
    if (node.tagName === 'a' && href) targets.push([page, href, inSidebar]);
    if (node.tagName === 'img' && src?.startsWith('/')) {
      if (!src.startsWith(prefix + '/') || !existsSync('out' + src.slice(prefix.length))) {
        errors.add(`${page.path}: missing image ${src}`);
      }
    }
    if (node.tagName === 'script' && src && (!src.startsWith(prefix + '/_next/') || !existsSync('out' + src.slice(prefix.length)))) {
      errors.add(`Missing script ${src}`);
    }
  }
  for (const child of node.childNodes ?? []) inspect(child, page, inOutline, inSidebar, inFooter);
}

for (const name of readdirSync('out', { recursive: true })) {
  if (!/(^|\/)index\.html$/.test(name) || name.startsWith('_') || name === '404/index.html') continue;
  const path = normalized('/' + name.slice(0, -'index.html'.length));
  const page = {
    path,
    locale: path.startsWith('/zh-CN') ? 'zh-CN' : 'en',
    docsVersion: /^\/(?:zh-CN\/)?docs\/(\d+\.\d+\.\d+)(?:\/|$)/.exec(path)?.[1],
    ids: new Set(),
    badges: new Map(),
    footer: [],
  };
  const html = readFileSync('out/' + name, 'utf8');
  page.refresh = /<meta http-equiv="refresh" content="0;url=([^"]+)"\s*\/?>/.exec(html)?.[1];
  inspect(parse(html), page);
  pages.set(path, page);
}
for (const [path, page] of pages) {
  if (!page.refresh) continue;
  const url = new URL(page.refresh, origin + prefix + path + '/');
  if (url.origin !== origin) {
    errors.add(`${path}: invalid redirect target ${page.refresh}`);
    continue;
  }
  const targetPath = normalized(url.pathname.slice(prefix.length));
  const target = pages.get(targetPath);
  if (!target) errors.add(`${path}: redirect target is missing ${page.refresh}`);
  else if (target.refresh) errors.add(`${path}: redirect target is itself a redirect ${page.refresh}`);
}
for (const [page, href, inSidebar] of targets) {
  const url = new URL(href, origin + prefix + page.path + '/');
  if (url.origin !== origin) continue;
  if (prefix && url.pathname !== prefix && !url.pathname.startsWith(prefix + '/')) {
    errors.add(`${page.path}: missing project prefix on ${href}`);
    continue;
  }
  const path = normalized(url.pathname.slice(prefix.length));
  const target = pages.get(path);
  if (!target) errors.add(`${page.path}: missing target ${href}`);
  else if (
    page.locale !== target.locale
    && !page.path.endsWith('/getting-started/zh')
    && !isLanguageSwitch(page.path, path)
  ) {
    errors.add(`${page.path}: cross-language link ${href}`);
  } else if (url.hash && !target.ids.has(decodeURIComponent(url.hash.slice(1)))) {
    errors.add(`${page.path}: missing anchor ${path}${decodeURIComponent(url.hash)}`);
  }
  const versionPath = path.replace(/^\/zh-CN(?=\/docs)/, '');
  // The historical language notice is excluded from the article tree. Its sidebar
  // lists version roots. Only verified landing links there may switch snapshots.
  const versionSwitch = inSidebar && page.path.endsWith('/0.10.0/zero-core/getting-started/zh')
    && target?.refresh && target.locale === page.locale
    && versionPath === `/docs/${target.docsVersion}` && !url.hash && !url.search;
  if (page.docsVersion && !versionSwitch && versionPath.startsWith('/docs')
    && versionPath !== '/docs'
    && versionPath !== `/docs/${page.docsVersion}`
    && !versionPath.startsWith(`/docs/${page.docsVersion}/`)) {
    errors.add(`${page.path}: archived page links outside version ${page.docsVersion}: ${href}`);
  }
}
// The home page language switch and the current page's translated copy are the
// only intended cross-language links; prose links must stay in one locale.
function isLanguageSwitch(pagePath, targetPath) {
  if (pagePath === '/' && (targetPath === '/zh-CN' || targetPath === '/zh-CN/')) return true;
  if ((pagePath === '/zh-CN' || pagePath === '/zh-CN/') && targetPath === '/') return true;
  if (pagePath.startsWith('/zh-CN/docs/')) return targetPath === pagePath.slice(6);
  if (pagePath.startsWith('/docs/')) return targetPath === '/zh-CN' + pagePath;
  return false;
}
for (const path of pages.keys()) {
  const paired = path.startsWith('/zh-CN') ? path.slice(6) || '/' : '/zh-CN' + (path === '/' ? '' : path);
  if (!pages.has(paired)) errors.add(`Missing language counterpart for ${path}`);
}
if (errors.size) throw Error([...errors].join('\n'));
const html = route => readFileSync('out/' + route + '/index.html', 'utf8');
// The landscape is shared by the bilingual home pages and the reader. A bare
// /valley.svg works locally but would escape the GitHub Pages project path.
for (const route of ['index.html', 'zh-CN/index.html', 'docs/getting-started/index.html', '404.html']) {
  const body = readFileSync('out/' + route, 'utf8');
  for (const asset of ['valley.svg', 'valley-day.svg', 'clouds.svg']) {
    assert(body.includes(`src="${prefix}/${asset}"`), `${route}: missing ${asset} or base path`);
  }
}
for (const base of ['docs', 'zh-CN/docs']) {
  const zh = base.startsWith('zh-CN');
  const start = html(`${base}/getting-started/first-plugin`);
  assert.match(start, /id="build-and-verify"/);
  assert.match(start, /HelloZero/);
  const bookmarks = {
    'getting-started': zh ? ['创建新插件', '接入已有项目', '启动之后']
      : ['create-a-plugin', 'bring-your-own-project', 'after-startup'],
    'api/zero-core/items': ['ultraft'],
    'api/zero-core/particles': ['animated'],
    guides: zh ? ['响应玩家操作', '跨重启保留状态', '管理工作与状态', '接入与验证']
      : ['respond-to-a-player', 'keep-state-across-restarts', 'manage-work-and-state', 'integrate-and-test'],
  };
  for (const [slug, ids] of Object.entries(bookmarks)) {
    const page = pages.get(`/${base}/${slug}`);
    for (const id of ids) assert(page.ids.has(id), `Missing bookmark ${base}/${slug}#${id}`);
  }
  const types = Array.from(html(`${base}/api`).matchAll(/data-api-type="([^"]+)"/g), m => m[1]);
  const renderedModules = Array.from(html(`${base}/api`).matchAll(/data-api-module="([^"]+)"/g), m => m[1]);
  assert.deepEqual(renderedModules, modules, `${base}: wrong API module order`);
  assert.deepEqual(types.sort(), apiIndex.types.map(t => t.name).sort(), `${base}: missing or duplicate API types`);
  assert.doesNotMatch(html(`${base}/0.12.0/api`), /data-api-type=/);
  for (const path of ['first-plugin', 'progressive-adoption']) {
    const footer = pages.get(`/${base}/getting-started/${path}`).footer;
    assert.equal(normalized(footer.at(-1) ?? ''), `${prefix}/${base}/getting-started/next-steps`);
  }
  for (const id of ['package-zero-with-maven-shade', 'paper-libraries', 'paper-plugin-loader']) {
    assert(pages.get(`/${base}/getting-started/installation`).ids.has(id), `${base}: missing installation anchor #${id}`);
  }
  assert.match(html(`${base}/api/zero-core/commands`), /CommandInstaller\.java/);
  assert.match(html(`${base}/api/zero-core/particles`), /Shape\.Sample/);
  assert.match(html(`${base}/api/zero-particle/animations`), /EditablePlayback/);
  assert.match(html(`${base}/examples/particles`), /ZERO-PARTICLE OK/);
  assert.match(html(`${base}/migration/changes`), /id="v0-13-0"/);
  assert.match(html(`${base}/0.12.0/api/zero-core/items`), /ScopedInventory/);
  assert(!pages.has(`/${base}/0.12.0/guides/particles`), 'Particles must not appear in 0.12.0');
  assert.match(html(`${base}/api/zero-core/items`), /ItemSpec\.Builder/);
  assert.match(html(`${base}/api/zero-ultraft/recipes`), /UltraftBuilder/);
  assert.match(html(`${base}/guides/recipes`), /RegisterRecipe/);
  assert.match(html(`${base}/guides/machines`), /boundInstancesOnly/);
  assert.match(html(`${base}/guides/scoped-inventories`), /retryInventoryRecovery/);
  assert.match(html(`${base}/api/zero-core/items`), /InventoryStore.Entry/);
  assert.match(html(`${base}/0.11.0/api/zero-core/items`), /UltraftBuilder/);
  assert.doesNotMatch(html(`${base}/0.11.0/api/zero-core/items`), /ScopedInventory/);
  assert.match(html(`${base}/api/zero-database/database`), /MongoZeroDatabase/);
  const locale = zh ? 'zh-CN' : 'en';
  for (const [slug, extension] of Object.entries({ ...required, 'guides/recipes': 'zero-ultraft' })) {
    assert.equal(pages.get(`/${base}/${slug}`).badges.get('page'),
      extensionLabel(extension, locale, slug === 'guides/recipes'), `Missing page badge: ${base}/${slug}`);
  }
  for (const [slug, entries] of Object.entries(mixed)) {
    const badges = pages.get(`/${base}/${slug}`).badges;
    if (slug !== 'guides/recipes') assert(!badges.has('page'), `Unexpected page badge: ${slug}`);
    for (const [id, extension] of Object.entries(entries)) {
      assert.equal(badges.get(id), extensionLabel(extension, locale), `Missing section badge: ${base}/${slug}#${id}`);
    }
  }
  assert.match(html(`${base}/troubleshooting/codes`), /ZERO-3107/);
  assert.match(html(`${base}/migration/changes`), new RegExp(projectVersion.replaceAll('.', '\\.')));
  assert.match(html(`${base}/guides/commands`), zh ? /注册命令/ : /Register a command/);
  assert.match(html(`${base}/guides/data/migrations`), zh ? /执行表结构迁移/ : /Apply a schema migration/);
  assert.doesNotMatch(html(`${base}/guides/commands`), /http-equiv="refresh"/);
  assert.match(html(`${base}/0.10.0/zero-core/guides/commands`), /Zero Database/);
  assert.doesNotMatch(html(`${base}/0.10.0/zero-core/api-reference/items`), /UltraftBuilder/);
  assert(html(base).includes(`url=${prefix}/${base}/getting-started/`));
  for (const path of pages.keys()) {
    if (!path.startsWith('/' + base + '/')) continue;
    const rest = path.slice(base.length + 2);
    assert(!/^(?:zero-core|zero-database|development)(?:\/|$)/.test(rest), `Unexpected old route: ${path}`);
  }
}

// The generated type catalogs must cover every indexed public type, including nested types.
for (const locale of siteI18n.languages) {
  const dir = `content/generated-assets/api-catalog/${locale}`;
  const files = readdirSync(dir).filter(name => name.endsWith('.md') && !name.endsWith('-summary.md'));
  const catalog = files.map(name => readFileSync(`${dir}/${name}`, 'utf8'));
  const text = catalog.join('\n');
  const rows = catalog.reduce((count, body) => count + body.split('\n').filter(line => line.startsWith('| [`')).length, 0);
  assert.equal(rows, apiIndex.typeCount, `${locale}: catalog rows must equal typeCount`);
  for (const type of apiIndex.types) {
    assert(text.includes('`' + type.simpleName + '`'), `${locale}: catalog misses ${type.name}`);
  }
  const lookup = JSON.parse(readFileSync(`${dir}/topics.json`, 'utf8'));
  assert.deepEqual(lookup.map(group => group.id), modules);
  for (const { id: moduleId, topics } of lookup) {
    const expected = apiIndex.types.filter(type => {
      const owner = type.source.split('/')[0];
      return (modules.includes(owner) ? owner : 'zero-core') === moduleId;
    });
    const names = topics.flatMap(topic => topic.types.map(t => t.package + '.' + t.name));
    assert.deepEqual(names.sort(), expected.map(t => t.name).sort(), `${locale}: wrong types in ${moduleId}`);
    const summary = readFileSync(`${dir}/${moduleId}-summary.md`, 'utf8');
    assert(summary.includes('## 参考目录') || summary.includes('## Reference map'), `${locale}/${moduleId}: summary`);
  }
}

// Query the same serialized database as the browser, without running a server.
const searchFile = readFileSync('out/api/search');
const fetch = globalThis.fetch;
try {
  globalThis.fetch = async () => new Response(searchFile);
  for (const locale of siteI18n.languages) {
    const client = staticClient({ locale, tag: 'latest', search: { limit: 120, groupBy: { properties: ['page_id'], maxResult: 3 } } });
    const base = locale === 'en' ? '/docs/' : '/zh-CN/docs/';
    const old = await staticClient({ locale, tag: '0.10.0' }).search('ZeroBuilder');
    assert(old.length && old.every(hit => hit.url.startsWith(base + '0.10.0/')), 'Snapshot search escaped version');
    const previous = await staticClient({ locale, tag: '0.11.0' }).search('RegisterRecipe');
    assert(previous.length && previous.every(hit => hit.url.startsWith(base + '0.11.0/')), '0.11.0 search escaped version');
    const inventories = await staticClient({ locale, tag: '0.12.0' }).search('ScopedInventory');
    assert(inventories.length && inventories.every(hit => hit.url.startsWith(base + '0.12.0/')), '0.12.0 search escaped version');
    for (const [term, slug] of [['EditablePlayback', 'api/zero-particle/animations'], ['UltraftBuilder', 'api/zero-ultraft/recipes'], ['RegisterRecipe', 'guides/recipes'],
      ['ZERO-4305', 'troubleshooting/codes#zero-4305'], ['boundInstancesOnly', 'guides/machines'], ['ZeroBuilder', 'api/zero-core/entry'],
      ['ZERO-3107', 'troubleshooting/codes#zero-3107'], [locale === 'en' ? 'command' : '命令', 'guides/commands']]) {
      const hits = await client.search(term);
      assert(hits.every(hit => !/^\d+\.\d+\.\d+\//.test(hit.url.slice(base.length))), 'Archived result in latest search');
      assert(hits.some(hit => hit.url.startsWith(base + slug)), `No ${locale} result for ${term}`);
      for (const hit of hits) {
        const [path, hash] = hit.url.split('#');
        assert(path.startsWith(base) || path === base.slice(0, -1), `Wrong locale: ${hit.url}`);
        assert(pages.has(path) && (!hash || pages.get(path).ids.has(hash)), `Invalid search result: ${hit.url}`);
      }
    }
  }
} finally {
  globalThis.fetch = fetch;
}
console.log(`[docs] Checked ${pages.size} HTML pages, ${targets.length} links and both search locales at ${prefix || '/'}`);
