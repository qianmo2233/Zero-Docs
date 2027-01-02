#!/usr/bin/env node
// Freeze the complete documentation for the release currently named in reference/api-index.json.
// The snapshot is intentionally self-contained: generated sections are copied
// and includes are expanded so later repository/site changes cannot alter it.
import { execFileSync, spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readingOrder, sections } from '../docs.config.mjs';
import { siteI18n } from '../lib/locales.mjs';
import {
  MIN_ARCHIVED_VERSION,
  isArchivedVersion,
  isReleaseVersion,
} from '../lib/versions.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const content = 'website/content';
const latestFolder = '(latest)';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const versionArg = args.find((arg) => !arg.startsWith('--'));

function read(file) {
  return readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
}

function sourceFiles(dir) {
  if (!existsSync(join(root, dir))) return [];
  return readdirSync(join(root, dir), { recursive: true })
    .filter((name) => {
      try {
        readdirSync(join(root, dir, name));
        return false;
      } catch {
        return true;
      }
    })
    .sort();
}

function fail(message) {
  console.error(`[docs:archive] ${message}`);
  process.exit(1);
}

const { version: current } = JSON.parse(read('reference/api-index.json'));
if (!current || !isReleaseVersion(current)) fail('reference/api-index.json does not name a released version');
const version = versionArg ?? current;
if (!isReleaseVersion(version) || !isArchivedVersion(version)) {
  fail(`Target version must be a released version at or after ${MIN_ARCHIVED_VERSION}: ${version}`);
}
if (version !== current) {
  fail(`Only the release named in reference/api-index.json can be archived. Expected ${current}, got ${version}.`);
}
if (!existsSync(join(root, `reference/docs/releases/${version}.md`))) {
  fail(`Write reference/docs/releases/${version}.md before archiving the documentation.`);
}
for (const locale of siteI18n.languages) {
  if (existsSync(join(root, `${content}/docs/${locale}/${version}`))) {
    fail(`Archive already exists: ${content}/docs/${locale}/${version}`);
  }
}

if (!dryRun) {
  const status = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim();
  if (status) fail('The working tree must be clean before archiving a release.');
}

function expandIncludes(body, source) {
  let result = body;
  let guard = 0;
  while (result.includes('<include')) {
    if (guard++ > 10) fail(`Include expansion did not converge in ${source}`);
    result = result.replace(/<include(?:\s+[^>]*)?>([^<]+)<\/include>/g, (_, include) => {
      const includeFile = include.trim();
      if (!existsSync(join(root, 'website', includeFile))) {
        fail(`Missing include ${includeFile} referenced by ${source}`);
      }
      return read(join('website', includeFile)).trimEnd();
    });
  }
  return result;
}

function collect(dir, locale) {
  const prefix = `${content}/${dir}/${locale}/${latestFolder}`;
  const result = new Map();
  for (const name of sourceFiles(prefix)) {
    if (name === 'index.mdx' || name === 'index.md' || name === 'meta.json') {
      // Freeze section order separately. The version landing page is generated
      // at build time because its URL gains a version segment.
      continue;
    }
    const parts = name.split('/');
    if (!sections.includes(parts[0])) {
      fail(`Unexpected file outside a reader section: ${prefix}/${name}`);
    }
    if (result.has(name)) fail(`Duplicate archive source ${locale}/${version}/${name}`);
    result.set(name, { source: `${prefix}/${name}`, path: name });
  }
  return result;
}

function plannedFiles(locale) {
  const files = new Map();
  for (const [name, entry] of collect(`docs`, locale)) files.set(name, entry);
  for (const [name, entry] of collect(`generated`, locale)) {
    if (files.has(name)) fail(`Current page exists in both authored and generated content: ${locale}/${name}`);
    files.set(name, entry);
  }
  return files;
}

if (dryRun) {
  console.log(`[docs:archive] dry run: would freeze ${version}`);
  for (const locale of siteI18n.languages) {
    const files = plannedFiles(locale);
    console.log(`[docs:archive] ${locale}: ${files.size + 1} files (including section order)`);
  }
  process.exit(0);
}

const sync = spawnSync(process.execPath, ['scripts/sync-docs.mjs'], { cwd: join(root, 'website'), stdio: 'inherit' });
if (sync.status !== 0) fail('Documentation sync failed; nothing was archived');

const staging = `${content}/.archive-build`;
rmSync(join(root, staging), { recursive: true, force: true });
for (const locale of siteI18n.languages) {
  const files = plannedFiles(locale);
  const dir = join(root, staging, locale, version);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({
    title: version, root: 'version', pagesIndex: 'index', pages: readingOrder(locale),
  }, null, 2) + '\n');
  for (const [name, entry] of files) {
    const target = `${staging}/${locale}/${version}/${name}`;
    const destination = join(root, target);
    mkdirSync(dirname(destination), { recursive: true });
    if (/\.mdx?$/.test(name)) {
      writeFileSync(destination, `${expandIncludes(read(entry.source), entry.source).trimEnd()}\n`);
    } else {
      copyFileSync(join(root, entry.source), destination);
    }
  }
}

for (const locale of siteI18n.languages) {
  const source = join(root, staging, locale, version);
  const destination = join(root, `${content}/docs/${locale}`, version);
  mkdirSync(dirname(destination), { recursive: true });
  if (existsSync(destination)) fail(`Archive appeared while writing: ${destination}`);
  renameSync(source, destination);
}
rmSync(join(root, staging), { recursive: true, force: true });
console.log(`[docs:archive] Archived ${version} for ${siteI18n.languages.join(', ')}.`);
console.log(`[docs:archive] Import the next Zero version before building so ${version} becomes an archived tab.`);
