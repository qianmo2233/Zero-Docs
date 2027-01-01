#!/usr/bin/env node
// Refresh only inputs published by the site. Normal builds use the reviewed snapshot.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, statSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import { sharedPages } from '../docs.config.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
if (process.argv.length !== 3) throw Error('Usage: pnpm import:zero /path/to/Zero');
const zero = resolve(process.argv[2]);
const read = (file) => readFileSync(join(zero, file), 'utf8').replaceAll('\r\n', '\n');
const index = JSON.parse(read('compatibility/api-index.json'));
const version = /<version>([^<]+)<\/version>/.exec(read('pom.xml'))?.[1].replace('-SNAPSHOT', '');
assert.equal(index.project, 'Zero');
assert.equal(index.version, version, 'Refresh compatibility/api-index.json in Zero first');

// Resolve nested types to the outer Java declaration without copying the source tree.
const modules = readdirSync(zero).filter(name => name.startsWith('zero-'));
for (const type of index.types) {
  const file = 'src/main/java/' + type.package.replaceAll('.', '/') + '/' + type.simpleName.split('.')[0] + '.java';
  const owners = modules.filter(name => existsSync(join(zero, name, file)));
  assert.equal(owners.length, 1, 'Expected one source file for ' + type.name);
  type.source = owners[0] + '/' + file;
}

// The runnable sample belongs to Zero. Fail the import if a tutorial file has drifted.
const tutorial = readFileSync(join(root, 'docs/quickstart.md'), 'utf8');
const files = [...tutorial.matchAll(/^<!-- hello-zero: (\S+) -->\n\n```(?:java|xml|yaml)\n([\s\S]+?\n)^```$/gm)];
assert.equal(new Set(files.map(match => match[1])).size, 5, 'Expected all five HelloZero files');
for (const [, file, text] of files) {
  assert.equal(text, read('examples/hello-zero/' + file), 'Update the quick start for ' + file);
}

const published = new Set(sharedPages.map(page => page.source)
  .filter(file => file.startsWith('reference/')).map(file => file.slice('reference/'.length)));
for (const [dir, pattern] of [['docs/adr', /^\d{4}-.+\.md$/], ['docs/releases', /^\d+\.\d+\.\d+\.md$/]]) {
  for (const name of readdirSync(join(zero, dir))) {
    if (pattern.test(name)) published.add(dir + '/' + name);
  }
}
// GitHub readers of the snapshot can still open files that stay exclusively in Zero.
const markdown = remark().use(remarkGfm);
function publishedText(file) {
  const body = read(file);
  const edits = [];
  visit(markdown.parse(body), ['link', 'definition', 'image'], node => {
    if (/^(?:[a-z]+:|\/|#)/i.test(node.url)) return;
    const [, path, suffix] = /^([^?#]+)(.*)$/.exec(node.url);
    const target = posix.join(posix.dirname(file), decodeURIComponent(path)).replace(/\/$/, '');
    if (published.has(target)) return;
    const info = statSync(join(zero, target));
    const url = 'https://github.com/qianmo2233/Zero/' + (info.isDirectory() ? 'tree' : 'blob')
      + '/main/' + target + suffix;
    const { start, end } = node.position;
    const offset = body.slice(start.offset, end.offset).lastIndexOf(node.url);
    assert(offset >= 0, 'Cannot rewrite ' + node.url);
    edits.push({ start: start.offset + offset, original: node.url, url });
  });
  return edits.reverse().reduce((text, { start, original, url }) =>
    text.slice(0, start) + url + text.slice(start + original.length), body);
}

const staging = join(root, '.reference-build');
rmSync(staging, { recursive: true, force: true });
for (const file of published) {
  const target = join(staging, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, publishedText(file));
}
writeFileSync(join(staging, 'api-index.json'), JSON.stringify(index, null, 2) + '\n');
const target = join(root, 'reference');
rmSync(target, { recursive: true, force: true });
renameSync(staging, target);
console.log('Imported Zero ' + version + ' with ' + published.size + ' published records and ' + index.types.length + ' types.');
