import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import { siteI18n } from '../lib/locales.mjs';

const prefix = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/$/, '');
const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const origin = 'https://docs.test';
const apiIndex = JSON.parse(readFileSync('../reference/api-index.json', 'utf8'));
const projectVersion = apiIndex.version;
assert(projectVersion, 'Missing Zero version in the imported API index');
const pages = new Map();
const errors = new Set();
const targets = [];
const normalized = path => path.replace(/\/$/, '') || '/';

function inspect(node, page) {
  if (node.attrs) {
    const { id, href, lang, src } = Object.fromEntries(node.attrs.map(attr => [attr.name, attr.value]));
    if (id) page.ids.add(id);
    if (node.tagName === 'html' && page.locale !== lang) errors.add(`${page.path}: unexpected lang="${lang}"`);
    if (node.tagName === 'a' && href) targets.push([page, href]);
    if (node.tagName === 'img' && src?.startsWith('/')) {
      if (!src.startsWith(prefix + '/') || !existsSync('out' + src.slice(prefix.length))) {
        errors.add(`${page.path}: missing image ${src}`);
      }
    }
    if (node.tagName === 'script' && src && (!src.startsWith(prefix + '/_next/') || !existsSync('out' + src.slice(prefix.length)))) {
      errors.add(`Missing script ${src}`);
    }
  }
  for (const child of node.childNodes ?? []) inspect(child, page);
}

for (const name of readdirSync('out', { recursive: true })) {
  if (!/(^|\/)index\.html$/.test(name) || name.startsWith('_') || name === '404/index.html') continue;
  const path = normalized('/' + name.slice(0, -'index.html'.length));
  const page = {
    path,
    locale: path.startsWith('/zh-CN') ? 'zh-CN' : 'en',
    docsVersion: /^\/(?:zh-CN\/)?docs\/(\d+\.\d+\.\d+)(?:\/|$)/.exec(path)?.[1],
    ids: new Set(),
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
for (const [page, href] of targets) {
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
  if (page.docsVersion && versionPath.startsWith('/docs')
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
for (const route of ['index.html', 'zh-CN/index.html', 'docs/zero-core/index.html', '404.html']) {
  const body = readFileSync('out/' + route, 'utf8');
  for (const asset of ['valley.svg', 'valley-day.svg', 'clouds.svg']) {
    assert(body.includes(`src="${prefix}/${asset}"`), `${route}: missing ${asset} or base path`);
  }
}
assert.match(html('docs/zero-core/getting-started/zh'), /zh-CN\/docs\/zero-core\/getting-started/);
assert.match(html('zh-CN/docs/zero-core/development/contributing'), /本页保留英文原文/);
assert.match(html('docs/zero-core/development/adrs/0019-progressive-adoption'), /This record is in Chinese/);
assert.match(html('zh-CN/docs/zero-core/getting-started/first-plugin'), /构建与验证/);
assert.match(html('zh-CN/docs/zero-core/api-reference/commands'), /类型目录/);
assert.match(html('docs/zero-core/api-reference/commands'), /CommandInstaller\.java/);
assert.match(html('docs/zero-core/api-reference/items'), /ItemSpec\.Builder/);
assert.match(html('zh-CN/docs/zero-core/api-reference/items'), /ItemSpec\.Builder/);
for (const base of ['docs', 'zh-CN/docs']) {
  assert.match(html(`${base}/zero-core/guides/recipes`), /RegisterRecipe/);
  assert.match(html(`${base}/zero-core/api-reference/items`), /UltraftBuilder/);
  assert.doesNotMatch(html(`${base}/0.10.0/zero-core/api-reference/items`), /UltraftBuilder/);
}
assert.match(html('docs/zero-core/api-reference/ui'), /Form\.TextField/);
assert.match(html('docs/zero-database'), /Zero Database/);
assert.match(html('docs/zero-database/api-reference'), /ZeroDatabase/);
assert.match(html('docs/zero-database/api-reference/database'), /MongoZeroDatabase/);
for (const route of ['docs/zero-core', 'docs/zero-database', 'zh-CN/docs/zero-core', 'zh-CN/docs/zero-database']) {
  assert.doesNotMatch(html(route), /http-equiv="refresh"/, `${route} must be a real module landing page`);
  assert.doesNotMatch(html(route), /Opening the new documentation address|正在打开新的文档地址/, `${route} must not redirect`);
}
assert.match(html('docs'), new RegExp(`<meta http-equiv="refresh" content="0;url=${escapedPrefix}/docs/zero-core/"`));
assert.match(html('docs/zero-database'), /<h1[^>]*>Zero Database<\/h1>|<title>Zero Database \| Zero<\/title>/);
assert.match(html('docs/guides/commands'), /\/docs\/zero-core\/guides\/commands/);
assert.match(html('docs/guides/commands'), new RegExp(
  `<meta http-equiv="refresh" content="0;url=${escapedPrefix}/docs/zero-core/guides/commands/"`,
));
const commandsPage = html('docs/zero-core/guides/commands');
assert.match(commandsPage, new RegExp(projectVersion.replaceAll('.', '\\.') + ' \\(latest\\)'));
assert.match(commandsPage, /Zero Database/);
const versionLabelAt = commandsPage.indexOf(`${projectVersion} (latest)`);
const moduleLabelAt = commandsPage.indexOf('>Zero Core</p>', versionLabelAt);
assert(versionLabelAt !== -1 && moduleLabelAt > versionLabelAt, 'version tab must precede the module tab');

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
  for (const moduleId of ['zero-core', 'zero-database']) {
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
    const client = staticClient({ locale });
    const base = locale === 'en' ? '/docs/' : '/zh-CN/docs/';
    for (const [term, slug] of [['RegisterRecipe', 'zero-core/guides/recipes'], ['ZeroBuilder', 'zero-core/api-reference/entry'], [locale === 'en' ? 'Commands' : '命令', 'zero-core/guides/commands']]) {
      const hits = await client.search(term);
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
