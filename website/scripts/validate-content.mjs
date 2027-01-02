import assert from 'node:assert/strict';
import { extensions } from '../lib/extension-labels.mjs';
import { sections } from '../docs.config.mjs';

// Required placements are checked separately from frontmatter so a missing
// badge can't silently pass just because both translations dropped it.
export const required = {
  'guides/data/backends': 'zero-database',
  'guides/data/migrations': 'zero-database',
  'guides/data/limits': 'zero-database',
  'api/zero-database': 'zero-database',
  'api/zero-database/database': 'zero-database',
  'api/zero-ultraft': 'zero-ultraft',
  'api/zero-ultraft/recipes': 'zero-ultraft',
  'api/zero-particle': 'zero-particle',
  'api/zero-particle/animations': 'zero-particle',
  'guides/machines': 'zero-ultraft',
  'examples/ultraft': 'zero-ultraft',
  'examples/particles': 'zero-particle',
};
export const mixed = {
  'guides/particles': { animated: 'zero-particle' },
  'guides/recipes': { ultraft: 'zero-ultraft', 'station-behavior': 'zero-ultraft', 'test-ultraft': 'zero-ultraft' },
  'api/zero-core/entry': { 'database-backends': 'zero-database' },
  'guides/data': { 'shared-databases': 'zero-database' },
  'guides/data/queries': { 'database-query': 'zero-database' },
  'migration/ultitools': { 'database-import': 'zero-database' },
  'api/compatibility': { 'optional-database-backends': 'zero-database' },
};

export const inlineNotice = /需安装|requires? Zero (?:Ultraft|Database|Particle)/i;

function checkExtension(key, locale, data, body) {
  const { extension, advancedExtension, sectionExtensions = {} } = data;
  const file = `${locale}/${key}`;
  assert(!inlineNotice.test(data.title), `${file}: move installation notices out of the title`);
  assert.equal(extension, required[key], `${file}: incorrect page extension`);
  assert.equal(advancedExtension, key === 'guides/recipes' ? 'zero-ultraft' : undefined,
    `${file}: incorrect advanced extension`);
  assert.deepEqual(sectionExtensions, mixed[key] ?? {}, `${file}: incorrect section extensions`);
  const headings = body.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '').split('\n').filter(line => /^#{2,6} /.test(line));
  assert(!headings.some(line => inlineNotice.test(line)), `${file}: installation notice in heading`);
  for (const [id, value] of Object.entries(sectionExtensions)) {
    assert(Object.hasOwn(extensions, value), `${file}: unknown extension ${value}`);
    assert.equal(headings.filter(line => /^#{2,3} /.test(line) && line.endsWith(`[#${id}]`)).length,
      1, `${file}: missing or duplicate extension anchor #${id}`);
  }
}

function errorStates(text, name, reader) {
  const codes = new Map();
  if (reader) {
    for (const block of text.split(/^### /m).slice(1)) {
      const [title, details, fix] = block.split('\n\n');
      const id = title.split(' ')[0];
      const status = /^`(active|planned)` · (.+)$/.exec(details);
      assert(/^ZERO-\d{4}$/.test(id) && title.endsWith('[#' + id.toLowerCase() + ']'), `${name}: invalid code heading ${title}`);
      assert(!codes.has(id), `${name}: duplicate ${id}`);
      assert(status && /^\*\*(Remedy|修复方法)\*\* · .+/.test(fix), `${name}: missing cause or remedy ${id}`);
      codes.set(id, status[1]);
    }
    return codes;
  }
  for (const row of text.split('\n')) {
    const cells = row.split('|').map(cell => cell.trim());
    const id = /^\x60(ZERO-\d{4})\x60$/.exec(cells[1])?.[1];
    if (!id) continue;
    assert(!codes.has(id), `${name}: duplicate ${id}`);
    assert(['active', 'planned'].includes(cells[2]), `${name}: invalid status ${id}`);
    codes.set(id, cells[2]);
  }
  return codes;
}

const fences = text => Array.from(text.matchAll(/^```(?:java|xml|yaml)\n([\s\S]*?)^```/gm), m => m[1]);

// MDX steps may indent the same example by different amounts in each locale.
// Ignore the wrapper's indentation, but keep whitespace inside the code.
function readerExamples(body) {
  const blocks = body.matchAll(/^([ \t]*)```(java|xml|yaml|sql|sh|bash|text)\n([\s\S]*?)^\1```[ \t]*$/gm);
  return Array.from(blocks, ([, indent, lang, code]) => [
    lang,
    code.trimEnd().split('\n').map(line => line.startsWith(indent) ? line.slice(indent.length) : line),
  ]);
}

export function validateReaderContent(articles, read, version) {
  const catalog = errorStates(read('reference/docs/error-codes/README.md'), 'Zero', false);
  assert(catalog.size, 'Empty error-code snapshot');
  const seen = new Map();
  for (const [file, { body, data }] of articles) {
    const [locale, folder, section, ...parts] = file.split('/');
    assert.equal(folder, '(latest)', `Unexpected reader path ${file}`);
    assert(sections.includes(section), `Unexpected section ${file}`);
    const key = [section, ...parts].join('/').replace(/\.mdx?$/, '').replace(/\/index$/, '');
    assert(['en', 'zh-CN'].includes(locale), file);
    assert(data.title.trim() && data.description.trim(), `${file}: missing title or description`);
    assert(!/^# /m.test(body.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '')), `${file}: remove duplicate H1`);
    checkExtension(key, locale, data, body);
    const pair = seen.get(key) ?? {};
    assert(!pair[locale], `Duplicate page ${file}`);
    pair[locale] = body;
    seen.set(key, pair);
    if (key === 'troubleshooting/codes') {
      const local = errorStates(body, file, true);
      for (const [id, status] of catalog)
        assert.equal(local.get(id), status, `${file}: missing or stale ${id}`);
      assert.equal(local.size, catalog.size, `${file}: extra codes`);
    }
  }
  for (const [key, pair] of seen) {
    assert(pair.en && pair['zh-CN'], `Missing original translation: ${key}`);
    assert(pair.en.trim() !== pair['zh-CN'].trim(), `Untranslated page: ${key}`);
  }
  for (const key of [...sections, ...Object.keys(required), ...Object.keys(mixed), 'troubleshooting/codes', 'migration/changes', 'migration/upgrade',
    'getting-started/installation', 'getting-started/first-plugin', 'getting-started/progressive-adoption',
    'getting-started/next-steps']) {
    assert(seen.has(key), `Missing required page: ${key}`);
  }
  for (const key of ['getting-started/installation', 'getting-started/first-plugin']) {
    const pair = seen.get(key);
    assert.deepEqual(fences(pair.en), fences(pair['zh-CN']), `HelloZero code differs in ${key}`);
  }
  for (const [file, { body }] of articles) {
    if (!file.includes('/api/zero-') || !file.endsWith('.mdx') || file.endsWith('/index.mdx')) continue;
    const snippets = fences(body);
    assert(snippets.length, `Missing API example in ${file}`);
    const [lang, ...path] = file.split('/');
    if (lang === 'zh-CN') {
      const counterpart = articles.get('en/' + path.join('/'));
      assert(counterpart, `Missing API counterpart for ${file}`);
      assert.equal(snippets[0], fences(counterpart.body)[0], `Minimum API example differs for ${file}`);
    }
  }
  for (const [key, pair] of seen) {
    assert.deepEqual(readerExamples(pair.en), readerExamples(pair['zh-CN']), `Bilingual examples differ in ${key}`);
  }
  for (const locale of ['en', 'zh-CN']) {
    const first = seen.get('getting-started/first-plugin')[locale];
    const existing = seen.get('getting-started/progressive-adoption')[locale];
    // Both paths can be followed without copying a file from the other lesson.
    const shared = fences(first).filter(text => /class HelloCommand|greeting:/.test(text));
    assert.equal(shared.length, 2, `Missing greeting or command in ${locale}`);
    for (const snippet of shared) {
      assert(fences(existing).includes(snippet), `Missing shared HelloZero example in ${locale}`);
    }
    for (const body of [first, existing]) {
      assert(body.includes('Hello, Alex!') && body.includes('/docs/getting-started/next-steps'),
        `Missing tutorial result or shared continuation in ${locale}`);
    }
    const body = seen.get('getting-started/installation')[locale];
    assert(body.includes(`<version>${version}</version>`) && body.includes(`dev.akinova:zero-paper:${version}`)
      && body.includes("api-version: '1.21'"), `Stale installation example: ${locale}`);
    const changes = seen.get('migration/changes')[locale];
    const releases = [...read('reference/CHANGELOG.md').matchAll(/^## \[(\d+\.\d+\.\d+)\]/gm)];
    assert(releases.length && releases[0][1] === version, 'Changelog and API snapshot disagree');
    for (const [, number] of releases) {
      assert(changes.includes(`[#v${number.replaceAll('.', '-')}]`), `Missing ${locale} release ${number}`);
    }
  }
  console.log(`[docs] ${seen.size} bilingual articles; ${catalog.size} error codes per language`);
}
