import { isArchivedVersion, isReleaseVersion } from './versions.mjs';
import type { Locale } from './shared';

type ParsedDocsPath = {
  locale: Locale;
  segments: string[];
  suffix: string;
  hasLocale: boolean;
};

const localePrefixes: Array<[Locale, string]> = [
  ['zh-CN', '/zh-CN'],
  ['en', ''],
];

function localeOf(prefix: string): Locale | undefined {
  return localePrefixes.find(([, value]) => value === prefix)?.[0];
}

function splitSuffix(path: string) {
  const index = path.search(/[?#]/);
  return index === -1
    ? { pathname: path, suffix: '' }
    : { pathname: path.slice(0, index), suffix: path.slice(index) };
}

export function parseDocsPath(path: string): ParsedDocsPath | null {
  const { pathname, suffix } = splitSuffix(path);
  for (const [locale, prefix] of [...localePrefixes].reverse()) {
    const base = `${prefix}/docs`;
    if (pathname !== base && !pathname.startsWith(`${base}/`)) continue;
    const rest = pathname.slice(base.length).replace(/^\/+|\/+$/g, '');
    return {
      locale,
      segments: rest ? rest.split('/') : [],
      suffix,
      hasLocale: prefix !== '',
    };
  }
  return null;
}

function contentSegments(segments: string[]) {
  let rest = segments;
  if (rest[0] && isArchivedVersion(rest[0])) rest = rest.slice(1);
  if (segments[0] === '0.10.0') rest = rest.slice(1);
  return rest;
}

/** Slugs without a version or the historical module prefix. */
export function contentSlugs(segments: string[]) {
  return contentSegments(segments);
}

export function versionOfSlugs(segments: string[]) {
  return segments[0] && isArchivedVersion(segments[0]) ? segments[0] : undefined;
}

export function versionOfPath(pathname: string | null | undefined) {
  if (!pathname) return undefined;
  const parsed = parseDocsPath(pathname);
  return parsed ? versionOfSlugs(parsed.segments) : undefined;
}

export function searchResultMatchesVersion(url: string, version: string | undefined) {
  const parsed = parseDocsPath(url);
  return Boolean(parsed) && versionOfSlugs(parsed?.segments ?? []) === version;
}

export function isVersionLandingSlugs(segments: string[]) {
  // The latest version root has no URL segment, while an archived version
  // root only has its version. A module root such as `zero-database` also has
  // no content segments below the module, but it is a real landing page.
  return segments.length === 0
    || (segments.length === 1 && isArchivedVersion(segments[0]));
}

export function docsHref(
  locale: Locale,
  version: string | undefined,
  path: string,
) {
  return [locale === 'en' ? '' : `/${locale}`, 'docs', version, path]
    .filter(part => part !== undefined).join('/');
}

export function versionLandingHref(locale: Locale, version: string | undefined) {
  return docsHref(locale, version, version === '0.10.0' ? 'zero-core' : 'getting-started');
}

/** Bind versionless links in a snapshot to that snapshot, including query strings and fragments. */
export function scopeDocsHref(href: string, pageUrl: string, locale: Locale) {
  const target = parseDocsPath(href);
  if (!target?.segments.length) return href;
  const version = isReleaseVersion(target.segments[0]) ? undefined : versionOfPath(pageUrl);
  const path = target.segments.join('/');
  return docsHref(target.hasLocale ? target.locale : locale, version, path) + target.suffix;
}

// Only used by the version selector. These are topics inside the frozen tree,
// not redirect aliases on the current site.
const archivedTopics: Record<string, string> = {
  'zero-core': 'getting-started',
  'zero-core/getting-started/troubleshooting': 'troubleshooting/first-run',
  'zero-core/guides/errors': 'troubleshooting/errors',
  'zero-core/guides/query-dsl': 'guides/data/queries',
  'zero-core/guides/migration-from-ultitools': 'migration/ultitools',
  'zero-core/advanced/folia-and-regions': 'guides/folia',
  'zero-core/advanced/custom-platform': 'guides/platforms',
  'zero-core/advanced/spi-and-adapters': 'guides/adapters',
  'zero-core/advanced/performance-and-capacity': 'api/capacity',
  'zero-core/advanced/compatibility': 'api/compatibility',
  'zero-core/cookbook': 'examples',
  'zero-core/cookbook/sample-plugin': 'examples/demo',
  'zero-core/cookbook/libraries-sample': 'examples/libraries',
  'zero-core/cookbook/plain-plugin-sample': 'examples/plain',
  'zero-core/development/error-codes': 'troubleshooting/codes',
  'zero-core/development/deprecation': 'migration/upgrade',
  'zero-core/development/changelog': 'migration/changes',
};

export function topicOf(path: string) {
  const parsed = parseDocsPath(path);
  if (!parsed) return;
  const [first, ...rest] = parsed.segments;
  if (first !== '0.10.0') return (isReleaseVersion(first) ? rest : parsed.segments).join('/');
  const key = rest.join('/');
  if (archivedTopics[key]) return archivedTopics[key];
  return key
    .replace(/^(zero-core|zero-database)\/api-reference\b/, 'api/$1')
    .replace(/^zero-database\/guides\//, 'guides/data/')
    .replace(/^zero-core\/core-concepts\b/, 'concepts')
    .replace(/^zero-core\//, '');
}
