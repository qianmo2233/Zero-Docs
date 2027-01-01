#!/usr/bin/env node
// Only replace derived files. Fumadocs merges these with content/docs by virtual path.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { posix as path } from 'node:path';
import { fileURLToPath } from 'node:url';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { getSlugs, loader } from 'fumadocs-core/source';
import { flattenTree } from 'fumadocs-core/page-tree';
import Slugger from 'github-slugger';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import { apiCatalogs, docsModules, sharedPages } from '../docs.config.mjs';
import { siteI18n } from '../lib/locales.mjs';
import {
  MIN_ARCHIVED_VERSION,
  compareVersions,
  isArchivedVersion,
  isReleaseVersion,
  sortVersionsDescending,
} from '../lib/versions.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const content = 'website/content';
const github = 'https://github.com/qianmo2233/Zero';
const read = (file) => readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
const list = (dir, recursive = false) => readdirSync(path.join(root, dir), { recursive }).sort();
const markdown = remark().use(remarkGfm);
const files = [];
const output = new Map();
const bySource = new Map();
const articles = new Map();
const latestFolder = '(latest)';
const moduleIds = docsModules.map((module) => module.id);

function versionFolders(locale) {
  const dir = `${content}/docs/${locale}`;
  return readdirSync(path.join(root, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function archivedVersions() {
  const versions = new Map();
  for (const locale of siteI18n.languages) {
    const found = versionFolders(locale).filter((name) => name !== latestFolder);
    for (const name of found) {
      if (!isArchivedVersion(name)) {
        throw Error(`Unexpected documentation version folder ${locale}/${name}; archived versions start at ${MIN_ARCHIVED_VERSION}`);
      }
    }
    versions.set(locale, sortVersionsDescending(found));
  }
  const [first, ...rest] = [...versions.values()];
  for (const other of rest) {
    if (JSON.stringify(first) !== JSON.stringify(other)) {
      throw Error('Archived documentation versions must match in every language');
    }
  }
  return first;
}

function versionModules(locale, version) {
  const dir = `${content}/docs/${locale}/${version}`;
  const modules = readdirSync(path.join(root, dir), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  for (const module of modules) {
    if (!moduleIds.includes(module)) throw Error(`Unknown documentation module ${locale}/${version}/${module}`);
  }
  return docsModules.map((module) => module.id).filter((id) => modules.includes(id));
}

const index = JSON.parse(read('reference/api-index.json'));
const currentVersion = index.version;
if (!isReleaseVersion(currentVersion)) throw Error('Invalid version in reference/api-index.json');
const archived = archivedVersions();

function register(file, data, body, source) {
  const type = body === undefined ? 'meta' : 'page';
  files.push({ type, path: file, data });
  if (type === 'meta') return;
  if (!data.title || !data.description || !body.trim()) throw Error(`Incomplete article: ${file}`);
  if (articles.has(file)) throw Error(`Duplicate page: ${file}`);
  articles.set(file, { data, body });
  const pages = bySource.get(source) ?? [];
  pages.push({ file, body });
  bySource.set(source, pages);
}

function generate(file, data, body, source) {
  register(file, data, body, source);
  const header = Object.entries(data).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
  output.set('generated/' + file, body === undefined
    ? JSON.stringify(data, null, 2) + '\n'
    : `---\n${header}\n---\n${file.endsWith('.mdx') ? `{/* Generated from ${source} */}` : `<!-- Generated from ${source} -->`}\n\n${body}\n`);
}

function authoredPages() {
  for (const file of list(content + '/docs', true)) {
    const source = `${content}/docs/${file}`;
    const [locale, top] = file.split('/');
    if (siteI18n.languages.includes(locale) && archived.includes(top)) continue;
    if (file.endsWith('meta.json')) register(file, JSON.parse(read(source)));
    if (!/\.mdx?$/.test(file)) continue;
    const { data, content: body } = frontmatter(read(source));
    register(file, data, body, source);
  }
}

// Archived snapshots are complete pages. They participate in routing and
// navigation checks but are never regenerated from the current repository.
function archivedPages() {
  for (const locale of siteI18n.languages) {
    for (const version of archived) {
      for (const name of list(`${content}/docs/${locale}/${version}`, true)) {
        const file = `${locale}/${version}/${name}`;
        const source = `${content}/docs/${file}`;
        if (name.endsWith('meta.json')) {
          const data = JSON.parse(read(source));
          files.push({ type: 'meta', path: file, data });
          continue;
        }
        if (!/\.mdx?$/.test(name)) continue;
        const { data, content: body } = frontmatter(read(source));
        if (!data.title || !data.description || !body.trim()) throw Error(`Incomplete archived article: ${file}`);
        files.push({ type: 'page', path: file, data, body });
      }
    }
  }
}

function collection(dir, folder, pattern, title, zhTitle) {
  const entries = list(dir).filter((name) => pattern.test(name))
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const releases = folder === 'releases';
  if (releases) entries.reverse();
  if (!entries.length) throw Error(`Empty collection: ${dir}`);
  for (const locale of siteI18n.languages) {
    generate(`${locale}/${latestFolder}/zero-core/development/${folder}/meta.json`, {
      title: locale === 'en' ? title : zhTitle,
      defaultOpen: false, pagesIndex: 'index', pages: entries.map((name) => name.slice(0, -3)),
    });
  }
  return entries.map((file) => ({
    source: `${dir}/${file}`, path: `${latestFolder}/zero-core/development/${folder}/${file}`,
    locale: undefined,
    title: releases ? file.slice(0, -3) : undefined,
  }));
}

function splitSection(body, heading) {
  // Extract only real H2 sections. Code fences can also contain Markdown headings.
  const headings = markdown.parse(body).children.filter((n) => n.type === 'heading' && n.depth === 2);
  const i = headings.findIndex((n) => toString(n).replace(/^\d+\.\s*/, '') === heading);
  if (i < 0) throw Error(`Missing quick-start section: ${heading}`);
  return body.slice(headings[i].position.end.offset, headings[i+1]?.position.start.offset)
    .trim().replace(/^### /gm, '## ');
}

function sharedDocuments() {
  const pages = [
    ...sharedPages,
    ...collection('reference/docs/adr', 'adrs', /^\d{4}-.+\.md$/, 'Architecture decisions', '架构决策'),
    ...collection('reference/docs/releases', 'releases', /^\d+\.\d+\.\d+\.md$/, 'Releases', '发布记录'),
  ];
  const snippets = (file) => markdown.parse(read(file)).children.filter(n => n.type === 'code').map(n => n.value);
  if (JSON.stringify(snippets('docs/quickstart.md')) !== JSON.stringify(snippets('docs/quickstart.zh-CN.md'))) {
    throw Error('Quick-start examples differ between en and zh-CN');
  }
  const guide = read('docs/quickstart.md');
  for (const text of [`<version>${currentVersion}</version>`, `dev.akinova:zero-paper:${currentVersion}`, "api-version: '1.21'"]) {
    if (!guide.includes(text)) throw Error('Quick start needs ' + text);
  }
  if (!read('docs/migration/ultitools.md').includes('Entity<String>')) throw Error('Missing migration example');
  for (const entry of pages) {
    const { source, split, note } = entry;
    const raw = read(source);
    const h1 = /^# (.+)$/m.exec(raw);
    if (!h1) throw Error(`Missing H1: ${source}`);
    let body = split ? splitSection(raw, split) : raw.replace(h1[0], '').trim();
    const title = entry.title ?? h1[1];
    const description = entry.description ?? toString(markdown.parse(body).children[0])
      .replace(/^English summary:\s*/, '').replace(/\s+/g, ' ').trim();
    if (note) body = `> **Note.** ${note}\n\n${body}`;
    generate(`${entry.locale ?? 'en'}/${entry.path}`, { title, description }, body, source);
    if (split) {
      const h2 = markdown.parse(raw).children.find(n => n.type === 'heading' && n.depth === 2
        && toString(n).replace(/^\d+\.\s*/, '') === split);
      bySource.get(source).at(-1).section = new Slugger().slug(toString(h2));
    }
  }
}

// GitHub uses the complete heading slug. On the site an H2 can become a page,
// and Fumadocs uses just the explicit [#id] suffix as the anchor.
function resolveSharedPage(pages, hash) {
  if (!hash) return [pages[0], ''];
  for (const page of pages) {
    if (hash === page.section) return [page, ''];
    const slugger = new Slugger();
    for (const n of markdown.parse(page.body).children) {
      if (n.type !== 'heading') continue;
      const text = toString(n);
      const slug = slugger.slug(text);
      const anchor = text.match(/\[#(.+)\]$/)?.[1] ?? slug;
      if (hash === anchor || hash === slug) return [page, anchor];
    }
  }
  if (pages.length === 1) return [pages[0], hash];
  throw Error(`Unknown split document heading #${hash}`);
}

function repositoryLink(source, url, image) {
  // Both repositories link to each other on GitHub. Resolve published articles to local routes.
  const remote = /^https:\/\/github\.com\/qianmo2233\/(Zero(?:-Docs)?)\/(blob|tree)\/main\/(.+)$/.exec(url);
  if (!remote && /^(?:[a-z]+:|\/)/i.test(url)) return url;
  const [, pathname, query = '', hash = ''] = /^([^?#]*)(\?[^#]*)?(?:#(.*))?$/.exec(remote?.[3] ?? url);
  const original = source.startsWith('reference/') ? source.slice('reference/'.length) : source;
  const target = path.normalize(path.join(remote ? '' : path.dirname(original), decodeURIComponent(pathname) || path.basename(original))).replace(/\/$/, '');
  if (target.startsWith('../')) throw Error(`${source}: invalid ${url}`);
  const upstream = remote ? remote[1] === 'Zero' : source.startsWith('reference/');
  const local = upstream ? 'reference/' + target : target;
  const pages = bySource.get(local) ?? bySource.get(local + '/README.md');
  if (pages) {
    const [page, anchor] = resolveSharedPage(pages, hash);
    if (!pathname && pages.length === 1) return '#' + anchor;
    // Explicit links between translations of the same guide would localize
    // back to the current page, sometimes with an anchor from the other language.
    const counterpart = bySource.get(source)?.some(({ file }) =>
      file !== page.file && file.slice(file.indexOf('/')) === page.file.slice(page.file.indexOf('/')));
    if (counterpart) {
      const repo = upstream ? 'Zero' : 'Zero-Docs';
      return `https://github.com/qianmo2233/${repo}/blob/main/${target}${query}${hash ? '#' + hash : ''}`;
    }
    const slug = getSlugs(page.file.split('/').slice(1).join('/')).join('/');
    return '/docs' + (slug ? '/' + slug : '') + query + (anchor ? '#' + anchor : '');
  }
  if (remote) return url;
  if (!upstream && !existsSync(path.join(root, local))) throw Error(`${source}: missing ${url}`);
  const repo = upstream ? 'Zero' : 'Zero-Docs';
  const directory = pathname.endsWith('/') || (!upstream && statSync(path.join(root, local)).isDirectory());
  const base = image ? 'https://raw.githubusercontent.com/qianmo2233/' + repo + '/main'
    : 'https://github.com/qianmo2233/' + repo + (directory ? '/tree/main' : '/blob/main');
  return `${base}/${target}${query}${hash ? '#' + hash : ''}`;
}

function rewriteSharedLinks() {
  for (const [source, pages] of bySource) {
    if (source.startsWith(content + '/docs/')) continue;
    for (const { file, body } of pages) {
      const changes = [];
      visit(markdown.parse(body), ['link', 'image', 'definition'], (node) => {
        const href = repositoryLink(source, node.url, node.type === 'image');
        if (href === node.url) return;
        const { start, end } = node.position;
        const at = body.slice(start.offset, end.offset).lastIndexOf(node.url);
        if (at === -1) throw Error(`Cannot rewrite ${node.url} in ${source}`);
        changes.push({ at: start.offset + at, url: node.url, href });
      });
      let text = body;
      for (const { at, url, href } of changes.reverse()) {
        text = text.slice(0, at) + href + text.slice(at + url.length);
      }
      const key = 'generated/' + file;
      output.set(key, output.get(key).replace(body, () => text));
    }
  }
}

function catalogs() {
  const { types } = index;
  const nestedCount = types.filter(t => t.enclosing).length;
  const topLevelCount = types.length - nestedCount;
  if (index.typeCount !== types.length || index.topLevelTypeCount !== topLevelCount || index.nestedTypeCount !== nestedCount) {
    throw Error('compatibility/api-index.json counts do not match its type list');
  }
  const topLevel = type => (type.simpleName.includes('.') ? type.simpleName.slice(0, type.simpleName.indexOf('.')) : type.simpleName);
  const covered = new Set();
  const groups = new Map();
  const byModule = new Map(docsModules.map((module) => [module.id, []]));
  const inPackage = (type, packages) => packages?.some(
    (pkg) => type.package === pkg || type.package.startsWith(`${pkg}.`),
  );
  for (const [slug, spec] of Object.entries(apiCatalogs)) {
    if (!byModule.has(spec.module)) throw Error(`Unknown API catalog module: ${spec.module}`);
    const slice = types.filter(t => t.slice === spec.slice);
    const group = spec.types
      ? spec.types.map(name => {
          const matches = slice.filter(t => topLevel(t) === name)
            .filter(t => !inPackage(t, spec.excludePackages));
          if (!matches.length) throw Error(`Unknown ${spec.slice} type: ${name}`);
          return matches;
        }).flat()
      : slice.filter(t => (!spec.packages || inPackage(t, spec.packages))
          && !inPackage(t, spec.excludePackages));
    for (const type of group) {
      if (covered.has(type.name)) throw Error(`Duplicate catalog entry: ${type.name}`);
      covered.add(type.name);
    }
    const sorted = [...group].sort((a, b) => a.simpleName.localeCompare(b.simpleName));
    groups.set(slug, sorted);
    byModule.get(spec.module).push({ slug, spec, group: sorted });
  }
  const missing = types.filter(t => !covered.has(t.name));
  if (missing.length) throw Error('Uncatalogued public types: ' + missing.map(t => t.name).join(', '));

  const kinds = { interface: '接口', class: '类', annotation: '注解', record: '记录类', enum: '枚举' };
  const status = { experimental: '实验性', provisional: '暂定', stable: '稳定' };
  const en = read(content + '/docs/en/(latest)/zero-core/api-reference/index.mdx');
  const zh = read(content + '/docs/zh-CN/(latest)/zero-core/api-reference/index.mdx');
  const { maxTopLevelTypes: max, maxNestedTypes: nested, typeCount: total } = index;
  for (const text of [currentVersion, max + ' top-level types', nested + ' nested public types',
    topLevelCount + ' top-level and ' + nestedCount + ' nested', 'entries (' + total + ' total)']) {
    if (!en.includes(text)) throw Error('English API overview needs ' + text);
  }
  for (const text of [currentVersion, max + ' 个顶层类型', nested + ' 个公开嵌套类型',
    topLevelCount + ' 个顶层与 ' + nestedCount + ' 个嵌套', '共 ' + total + ' 个']) {
    if (!zh.includes(text)) throw Error('Chinese API overview needs ' + text);
  }
  for (const locale of siteI18n.languages) {
    const zh = locale === 'zh-CN';
    const dir = `generated-assets/api-catalog/${locale}`;
    for (const [slug, group] of groups) {
      const spec = apiCatalogs[slug];
      const article = articles.get(`${locale}/${latestFolder}/${spec.module}/api-reference/${slug}.mdx`);
      if (!article?.body.includes(`<include cwd>content/${dir}/${slug}.md</include>`)) {
        throw Error(`Missing type catalog include: ${locale}/${slug}`);
      }
      const rows = group.map(t => {
        if (!t.source?.endsWith('/' + topLevel(t) + '.java')) throw Error('Missing Java source: ' + t.name);
        return `| [\`${t.simpleName}\`](${github}/blob/main/${t.source}) | ${zh ? kinds[t.kind] ?? t.kind : t.kind} | ${t.since ?? '—'} | ${zh ? status[t.status] ?? t.status : t.status} |`;
      });
      output.set(`${dir}/${slug}.md`, [
        zh ? '## 类型目录' : '## Type catalog', '',
        zh ? '点击类型名称查看对应的 Java 源码。' : 'Select a type to open its Java declaration.', '',
        zh ? '| 类型 | 种类 | 引入版本 | 状态 |' : '| Type | Kind | Since | Status |',
        '| --- | --- | --- | --- |', ...rows, '',
      ].join('\n'));
    }
    for (const module of docsModules) {
      const entries = byModule.get(module.id);
      const summary = [zh ? '## 参考目录' : '## Reference map', '',
        zh ? '| 分类 | 公开类型 |' : '| Area | Public types |', '| --- | --- |'];
      let total = 0;
      for (const { slug, group } of entries) {
        const article = articles.get(`${locale}/${latestFolder}/${module.id}/api-reference/${slug}.mdx`);
        summary.push(`| [${article.data.title}](./${slug}.mdx) | ${group.length} |`);
        total += group.length;
      }
      summary.push(`| **${zh ? '合计' : 'Total'}** | **${total}** |`, '');
      output.set(`${dir}/${module.id}-summary.md`, summary.join('\n'));
    }
  }
  console.log(`[docs] ${covered.size} API types in ${groups.size} catalogs across ${docsModules.length} modules`);
}

function localizedDocsTarget(locale, version, moduleId) {
  const localePrefix = locale === siteI18n.defaultLanguage ? '' : `/${locale}`;
  const versionPrefix = version === currentVersion ? '' : `/${version}`;
  return `${localePrefix}/docs${versionPrefix}/${moduleId}`;
}

function versionLabel(version, locale) {
  if (version !== currentVersion) return version;
  return locale === 'zh-CN' ? `${version}（最新）` : `${version} (latest)`;
}

function sectionExists(locale, versionFolder, moduleId, name) {
  const base = `${content}/docs/${locale}/${versionFolder}/${moduleId}`;
  return [`${base}/${name}`, `${base}/${name}.md`, `${base}/${name}.mdx`]
    .some((candidate) => existsSync(path.join(root, candidate)));
}

function modulePageOrder(locale, versionFolder, module, strict) {
  const pages = module.pages[locale];
  if (!Array.isArray(pages)) throw Error(`Missing ${locale} navigation for module ${module.id}`);
  const result = [];
  let pendingSeparator;
  const guide = read('docs/quickstart.md');
  for (const text of [`<version>${currentVersion}</version>`, `dev.akinova:zero-paper:${currentVersion}`, "api-version: '1.21'"]) {
    if (!guide.includes(text)) throw Error('Quick start needs ' + text);
  }
  if (!read('docs/migration/ultitools.md').includes('Entity<String>')) throw Error('Missing migration example');
  for (const entry of pages) {
    if (entry.startsWith('---') && entry.endsWith('---')) {
      pendingSeparator = entry;
      continue;
    }
    if (!sectionExists(locale, versionFolder, module.id, entry)) {
      if (strict) throw Error(`Missing ${locale} section ${module.id}/${entry} in ${versionFolder}`);
      continue;
    }
    if (pendingSeparator) {
      result.push(pendingSeparator);
      pendingSeparator = undefined;
    }
    result.push(entry);
  }
  return result;
}

function versionEntries() {
  return [
    { folder: latestFolder, version: currentVersion, latest: true },
    ...archived.map((version) => ({ folder: version, version, latest: false })),
  ];
}

function generateNavigation() {
  const entries = versionEntries();
  for (const locale of siteI18n.languages) {
    generate(`${locale}/meta.json`, {
      title: 'Zero',
      pages: entries.map((entry) => entry.folder),
    }, undefined, 'documentation module configuration');

    for (const entry of entries) {
      const modules = versionModules(locale, entry.folder);
      if (entry.latest && modules.length !== moduleIds.length) {
        const missing = moduleIds.filter((id) => !modules.includes(id));
        throw Error(`Latest documentation is missing modules for ${locale}: ${missing.join(', ')}`);
      }
      if (!modules.length) throw Error(`Documentation version has no modules: ${locale}/${entry.version}`);

      generate(`${locale}/${entry.folder}/meta.json`, {
        title: versionLabel(entry.version, locale),
        description: entry.latest
          ? (locale === 'zh-CN' ? '当前发布的 Zero 文档。' : 'The current Zero documentation.')
          : (locale === 'zh-CN' ? `${entry.version} 的归档文档。` : `Archived documentation for ${entry.version}.`),
        root: 'version',
        pagesIndex: 'index',
        pages: modules,
      }, undefined, 'documentation module configuration');

      const defaultModule = docsModules.find((module) => module.id === modules[0]);
      const landingTitle = locale === 'zh-CN' ? '正在打开文档' : 'Opening documentation';
      generate(`${locale}/${entry.folder}/index.mdx`, {
        title: landingTitle,
        description: locale === 'zh-CN'
          ? `转到 ${defaultModule.title} 的文档。`
          : `Continue to the ${defaultModule.title} documentation.`,
      }, `<VersionLanding href="${localizedDocsTarget(locale, entry.version, defaultModule.id)}" />`,
      'documentation module configuration');

      for (const module of docsModules.filter((item) => modules.includes(item.id))) {
        generate(`${locale}/${entry.folder}/${module.id}/meta.json`, {
          title: module.title,
          description: module.description[locale],
          root: true,
          pagesIndex: 'index',
          pages: modulePageOrder(locale, entry.folder, module, entry.latest),
        }, undefined, 'documentation module configuration');
      }
    }
  }
}

function verifyArchiveCoverage() {
  for (const version of archived) {
    if (compareVersions(version, currentVersion) >= 0) {
      throw Error(`Documentation archive ${version} must be older than project version ${currentVersion}`);
    }
  }
  const released = list('reference/docs/releases')
    .filter((name) => /^\d+\.\d+\.\d+\.md$/.test(name))
    .map((name) => name.slice(0, -3))
    .filter((version) => compareVersions(version, MIN_ARCHIVED_VERSION) >= 0
      && compareVersions(version, currentVersion) < 0);
  const missing = released.filter((version) => !archived.includes(version));
  if (missing.length) {
    throw Error(`Missing archived documentation for released version(s): ${missing.join(', ')}. `
      + `Run pnpm docs:archive ${missing.join(' and ')} before changing the project version.`);
  }
}

function verifyNavigation() {
  const site = loader({ source: { files }, baseUrl: '/docs', i18n: siteI18n });
  for (const locale of siteI18n.languages) {
    const tree = site.getPageTree(locale);
    const urls = flattenTree(tree.children).map(item => item.url);
    const versions = tree.children.filter((node) => node.type === 'folder' && node.root === 'version');
    if (versions.length !== versionEntries().length || tree.children.length !== versionEntries().length) {
      throw Error(`Expected only version root folders at the top of ${locale} docs`);
    }
    const latest = versions.find((folder) => folder.name === versionLabel(currentVersion, locale));
    if (!latest || !latest.children.every((node) => node.type === 'folder' && node.root === true)) {
      throw Error(`Expected nested module root folders in the latest ${locale} documentation`);
    }
    if (versions[0] !== latest) throw Error(`Latest version is not first for ${locale}`);
    for (const version of versions) {
      const expectedModules = versionModules(locale, version === latest ? latestFolder : version.name);
      const actualModules = version.children
        .filter((node) => node.type === 'folder' && node.root === true)
        .map((node) => node.name);
      const expectedTitles = docsModules
        .filter((module) => expectedModules.includes(module.id))
        .map((module) => module.title);
      if (JSON.stringify(actualModules) !== JSON.stringify(expectedTitles)) {
        throw Error(`Unexpected modules in ${locale}/${version.name}: ${actualModules.join(', ')}`);
      }
    }
    for (const page of site.getPages(locale)) {
      const [maybeVersion, maybeModule, ...rest] = page.slugs;
      const archivedPage = archived.includes(maybeVersion);
      const moduleId = archivedPage ? maybeModule : maybeVersion;
      const section = archivedPage ? rest[0] : maybeModule;
      const versionLanding = page.slugs.length === 0 || (page.slugs.length === 1 && archivedPage);
      if (!versionLanding && !moduleIds.includes(moduleId)) {
        throw Error(`Page is outside a documentation module: ${page.url}`);
      }
      if (page.slugs.join('/').endsWith('getting-started/zh')) continue;
      if (urls.filter(url => url === page.url).length !== 1) throw Error(`Missing or repeated navigation: ${page.url}`);
      if (!versionLanding && section !== 'development' && !page.path.startsWith(locale + '/')) {
        throw Error(`Missing translation: ${page.url}`);
      }
    }
  }
  console.log(`[docs] latest ${currentVersion}; archived versions: ${archived.join(', ') || 'none'}`);
  console.log('[docs] ' + site.getLanguages().map(({language, pages}) =>
    `${language}: ${pages.length} routes (${pages.filter(p => p.path.startsWith(language+'/')).length} originals)`).join(', '));
}

authoredPages();
archivedPages();
sharedDocuments();
rewriteSharedLinks();
catalogs();
generateNavigation();
verifyArchiveCoverage();
verifyNavigation();

const staging = path.join(root, content, '.generated-build');
rmSync(staging, { recursive: true, force: true });
for (const [name, text] of output) {
  const target = path.join(staging, name);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, text);
}
for (const dir of ['generated', 'generated-assets']) {
  const dest = path.join(root, content, dir);
  rmSync(dest, { recursive: true, force: true });
  renameSync(path.join(staging, dir), dest);
}
rmSync(staging, { recursive: true });
