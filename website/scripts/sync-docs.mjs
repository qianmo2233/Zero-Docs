#!/usr/bin/env node
// Only replace derived files. Fumadocs merges these with content/docs by virtual path.
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { posix as path } from 'node:path';
import { fileURLToPath } from 'node:url';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { loader } from 'fumadocs-core/source';
import { flattenTree } from 'fumadocs-core/page-tree';
import { validateReaderContent } from './validate-content.mjs';
import { apiCatalogs, archiveModules, modules, readingOrder } from '../docs.config.mjs';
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
const files = [];
const output = new Map();
const articles = new Map();
const latestFolder = '(latest)';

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

const index = JSON.parse(read('reference/api-index.json'));
const currentVersion = index.version;
if (!isReleaseVersion(currentVersion)) throw Error('Invalid version in reference/api-index.json');
const archived = archivedVersions();

function register(file, data, body) {
  const type = body === undefined ? 'meta' : 'page';
  files.push({ type, path: file, data });
  if (type === 'meta') return;
  if (!data.title || !data.description || !body.trim()) throw Error(`Incomplete article: ${file}`);
  if (articles.has(file)) throw Error(`Duplicate page: ${file}`);
  articles.set(file, { data, body });
}

function generate(file, data, body, source) {
  register(file, data, body);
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
    register(file, data, body);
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
  const byModule = new Map(modules.map(id => [id, []]));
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
  for (const locale of siteI18n.languages) {
    const zh = locale === 'zh-CN';
    const dir = `generated-assets/api-catalog/${locale}`;
    const topics = new Map();
    for (const [slug, group] of groups) {
      const spec = apiCatalogs[slug];
      const article = articles.get(`${locale}/${latestFolder}/api/${spec.module}/${slug}.mdx`);
      if (!article?.body.includes(`<include cwd>content/${dir}/${slug}.md</include>`)) {
        throw Error(`Missing type catalog include: ${locale}/${slug}`);
      }
      // Only use a heading when its slug is unambiguous. Other types
      // jump to the topic's complete catalog, including nested types.
      const headings = new Set(Array.from(article.body.matchAll(/^## `@?(\w+)`$/gm), m => m[1]));
      topics.set(slug, {
        title: article.data.title,
        path: `/docs/api/${spec.module}/${slug}`,
        types: group.map(t => ({
          name: t.simpleName,
          label: t.kind === 'annotation' ? '@' + t.simpleName : t.simpleName,
          package: t.package,
          kind: zh ? kinds[t.kind] ?? t.kind : t.kind,
          anchor: headings.has(t.simpleName) ? t.simpleName.toLowerCase() : zh ? '类型目录' : 'type-catalog',
          source: t.source,
        })),
      });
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
    const moduleIndex = [];
    for (const moduleId of modules) {
      const entries = byModule.get(moduleId);
      const overview = articles.get(`${locale}/${latestFolder}/api/${moduleId}/index.mdx`);
      if (!overview?.body.includes(`<include cwd>content/${dir}/${moduleId}-summary.md</include>`)) {
        throw Error(`Missing module summary: ${locale}/${moduleId}`);
      }
      moduleIndex.push({
        id: moduleId,
        title: overview.data.title,
        topics: entries.map(({ slug }) => topics.get(slug)),
      });
      const summary = [zh ? '## 参考目录' : '## Reference map', '',
        zh ? '| 分类 | 公开类型 |' : '| Area | Public types |', '| --- | --- |'];
      let total = 0;
      for (const { slug, group } of entries) {
        const article = articles.get(`${locale}/${latestFolder}/api/${moduleId}/${slug}.mdx`);
        summary.push(`| [${article.data.title}](./${slug}.mdx) | ${group.length} |`);
        total += group.length;
      }
      summary.push(`| **${zh ? '合计' : 'Total'}** | **${total}** |`, '');
      output.set(`${dir}/${moduleId}-summary.md`, summary.join('\n'));
    }
    output.set(`${dir}/topics.json`, JSON.stringify(moduleIndex));
  }
  console.log(`[docs] ${covered.size} API types in ${groups.size} catalogs across ${modules.length} modules`);
}

function generateNavigation() {
  for (const locale of siteI18n.languages) {
    const zh = locale === 'zh-CN';
    generate(`${locale}/meta.json`, { title: 'Zero', pages: [latestFolder, ...archived] });
    for (const folder of [latestFolder, ...archived]) {
      const latest = folder === latestFolder;
      const classic = folder === '0.10.0';
      const version = latest ? currentVersion : folder;
      const prefix = `${locale}/${folder}`;
      if (classic) {
        // These two root metadata files were never part of the original snapshot.
        for (const module of archiveModules) {
          generate(`${prefix}/${module.id}/meta.json`, {
            title: module.title, description: module.description[locale],
            root: true, pagesIndex: 'index', pages: module.pages[locale],
          });
        }
      }
      // Future snapshots carry their own section order, independent of latest.
      if (latest || classic) {
        generate(`${prefix}/meta.json`, {
          title: latest ? (zh ? `${version}（最新）` : `${version} (latest)`) : version,
          root: 'version', pagesIndex: 'index',
          pages: classic ? archiveModules.map(module => module.id) : readingOrder(locale),
        });
      }
      const target = (zh ? '/zh-CN' : '') + '/docs/' + (latest ? '' : version + '/')
        + (classic ? 'zero-core' : 'getting-started');
      generate(`${prefix}/index.mdx`, {
        title: zh ? '打开文档' : 'Open documentation',
        description: zh ? `查看 Zero ${version} 文档。` : `Read the Zero ${version} documentation.`,
      }, `<VersionLanding href="${target}" />`, 'version index');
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
  let order;
  for (const locale of siteI18n.languages) {
    const tree = site.getPageTree(locale);
    const counts = new Map();
    for (const { url } of flattenTree(tree.children)) counts.set(url, (counts.get(url) ?? 0) + 1);
    const versions = tree.children.filter((node) => node.type === 'folder' && node.root === 'version');
    if (versions.length !== archived.length + 1 || tree.children.length !== versions.length) {
      throw Error(`Expected only version root folders at the top of ${locale} docs`);
    }
    const latestPaths = flattenTree(versions[0].children)
      .map(page => page.url.replace(/^\/zh-CN\//, '/'));
    if (order && order.join() !== latestPaths.join()) throw Error('Bilingual navigation order differs');
    order = latestPaths;
    const expected = [currentVersion, ...archived];
    versions.forEach((version, i) => {
      if (!String(version.name).startsWith(expected[i])) throw Error(`Unexpected version: ${version.name}`);
      const roots = version.children.filter(node => node.type === 'folder' && node.root === true);
      if (expected[i] === '0.10.0') {
        if (roots.map(node => node.name).join() !== archiveModules.map(m => m.title).join()) {
          throw Error(`Historical module order changed in ${locale}`);
        }
      } else if (roots.length) throw Error(`Unexpected module switcher: ${version.name}`);
    });
    const seen = new Set();
    for (const page of site.getPages(locale)) {
      if (seen.has(page.url)) throw Error(`Duplicate route: ${page.url}`);
      seen.add(page.url);
      const [first, moduleId, section] = page.slugs;
      const classic = first === '0.10.0';
      if (page.slugs.length === 0 || (page.slugs.length === 1 && archived.includes(first))) continue;
      if (classic && !archiveModules.some(module => module.id === moduleId)) throw Error(`Unknown archived module: ${moduleId}`);
      if (classic && page.slugs.join('/').endsWith('getting-started/zh')) continue;
      if (counts.get(page.url) !== 1) throw Error(`Missing or repeated navigation: ${page.url}`);
      if (!(classic && section === 'development') && !page.path.startsWith(locale + '/')) {
        throw Error(`Missing translation: ${page.url}`);
      }
    }
  }
  console.log(`[docs] latest ${currentVersion}; archived versions: ${archived.join(', ') || 'none'}`);
}

authoredPages();
archivedPages();
validateReaderContent(articles, read, currentVersion);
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
