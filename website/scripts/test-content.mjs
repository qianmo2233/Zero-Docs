// Exercise real bilingual files in memory. No checkout, release or snapshot is modified.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { frontmatter } from 'fumadocs-core/content/md/frontmatter';
import { validateReaderContent } from './validate-content.mjs';

const read = file => readFileSync(join('..', file), 'utf8');
const version = JSON.parse(read('reference/api-index.json')).version;
const content = new Map();
for (const locale of ['en', 'zh-CN']) {
  const folder = locale + '/(latest)/';
  const path = 'website/content/docs/' + folder;
  for (const filename of readdirSync(join('..', path), { recursive: true })) {
    if (!/\.mdx?$/.test(filename)) continue;
    const { data, content: body } = frontmatter(read(path + filename));
    content.set(folder + filename, { data, body });
  }
}
const check = pages => validateReaderContent(pages, read, version);
check(content);

function rejects(file, change, pattern) {
  const copy = new Map(content);
  const key = 'zh-CN/(latest)/' + file;
  const article = copy.get(key);
  assert(article, `Missing test fixture ${key}`);
  if (change) copy.set(key, { ...article, body: change(article.body) });
  else copy.delete(key);
  assert.throws(() => check(copy), pattern);
}

rejects('guides/commands.mdx', null, /Missing original translation/);
rejects('guides/commands.mdx', body => '# Extra title\n' + body, /duplicate H1/);
rejects('getting-started/first-plugin.md', body => body.replace('public ', 'private '), /HelloZero code differs/);
const codes = 'troubleshooting/codes.mdx';
rejects(codes, body => body.replace(/### ZERO-3107[^]*?(?=### ZERO-3108)/, ''), /missing or stale ZERO-3107/);
rejects(codes, body => body + '\n' + body, /duplicate ZERO-/);
rejects(codes, body => body.replace('`active` ·', '`planned` ·'), /missing or stale ZERO-/);
rejects(codes, body => body.replace('**修复方法**', ''), /missing cause or remedy/);
rejects('migration/changes.mdx', body => body.replace('[#v0-10-0]', ''), /Missing zh-CN release/);
rejects('guides/recipes.md', body => body.replace('[#ultraft]', ''), /missing or duplicate extension anchor/);
rejects('guides/recipes.md', body => body.replace(' [#ultraft]', '（需安装 Zero Ultraft） [#ultraft]'), /installation notice in heading/);
function rejectsMetadata(file, changes, pattern) {
  const copy = new Map(content);
  const article = copy.get(file);
  copy.set(file, { ...article, data: { ...article.data, ...changes } });
  assert.throws(() => check(copy), pattern);
}
rejectsMetadata('en/(latest)/guides/machines.md', { extension: undefined }, /incorrect page extension/);
rejects('migration/changes.mdx', body => body.replace('[#v0-12-0]', ''), /Missing zh-CN release/);
rejects(codes, body => body.replace(/### ZERO-4305[^]*?(?=### ZERO-5001)/, ''), /missing or stale ZERO-4305/);
const migration = 'en/(latest)/guides/data/migrations.md';
rejectsMetadata(migration, { extension: undefined }, /incorrect page extension/);
rejectsMetadata(migration, { title: 'Migration (Requires Zero Database)' }, /out of the title/);
rejectsMetadata('zh-CN/(latest)/guides/recipes.md', { sectionExtensions: {} }, /incorrect section extensions/);
rejects('api/zero-core/data.mdx', body => body.replace('.limit(5).list()', '.limit(4).list()'), /Minimum API example differs/);
rejectsMetadata('en/(latest)/examples/particles.md', { extension: undefined }, /incorrect page extension/);
rejects('guides/particles.mdx', body => body.replace('[#animated]', ''), /missing or duplicate extension anchor/);
rejects('migration/changes.mdx', body => body.replace('[#v0-13-0]', ''), /Missing zh-CN release/);
rejects('getting-started/progressive-adoption.mdx', body => body.replaceAll('Hello, Alex!', 'Wrong greeting'), /Missing tutorial result/);
rejects('guides/commands.mdx', body => body.replace('Welcome to the shop.', 'Different output.'), /Bilingual examples differ/);
rejects('api/zero-core/entry.mdx', body => body.replace('Zero enable()', 'void enable()'), /Bilingual examples differ/);
rejectsMetadata('en/(latest)/api/zero-particle/animations.mdx', { extension: undefined }, /incorrect page extension/);
rejectsMetadata('zh-CN/(latest)/api/zero-ultraft/recipes.mdx', { extension: 'zero-database' }, /incorrect page extension/);
console.log('[docs] 25 invalid content fixtures rejected');
