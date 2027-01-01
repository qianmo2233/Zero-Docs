import { docsModules } from '../docs.config.mjs';
import { isArchivedVersion, isReleaseVersion } from './versions.mjs';
import type { Locale } from './shared';

export const docsModuleIds = docsModules.map((module) => module.id);
export const defaultDocsModule = docsModules[0].id;

// Sections that existed before the module tab was introduced. Old unversioned
// URLs for these sections redirect to the equivalent page in Zero Core.
export const legacySections = new Set([
  'getting-started',
  'guides',
  'core-concepts',
  'cookbook',
  'advanced',
  'api-reference',
  'development',
]);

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
  if (rest[0] && docsModuleIds.includes(rest[0])) rest = rest.slice(1);
  return rest;
}

/** Slugs below the active module, without a version or module prefix. */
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
  moduleId: string,
  rest = '',
) {
  const localePrefix = locale === 'en' ? '' : `/${locale}`;
  const versionPrefix = version ? `/${version}` : '';
  const suffix = rest ? `/${rest.replace(/^\/+|\/+$/g, '')}` : '';
  return `${localePrefix}/docs${versionPrefix}/${moduleId}${suffix}`;
}

export function versionLandingHref(locale: Locale, version: string | undefined) {
  return docsHref(locale, version, defaultDocsModule);
}

/**
 * Keep site-internal documentation links inside the version and module the
 * reader is already in. Explicit version links are left untouched.
 */
export function scopeDocsHref(href: string, pageUrl: string, locale: Locale) {
  if (!href.startsWith('/')) return href;
  const target = parseDocsPath(href);
  if (!target || target.segments.length === 0) return href;

  const current = parseDocsPath(pageUrl);
  const currentVersion = current && isArchivedVersion(current.segments[0] ?? '')
    ? current.segments[0]
    : undefined;
  const explicitVersion = isReleaseVersion(target.segments[0] ?? '');
  let segments = target.segments;

  if (!explicitVersion) {
    const first = segments[0];
    if (docsModuleIds.includes(first)) {
      segments = [first, ...segments.slice(1)];
    } else if (legacySections.has(first)) {
      segments = [defaultDocsModule, ...segments];
    } else {
      segments = [defaultDocsModule, ...segments];
    }
    if (currentVersion) segments = [currentVersion, ...segments];
  }

  const targetLocale = target.hasLocale ? target.locale : locale;
  const localePrefix = targetLocale === 'en' ? '' : `/${targetLocale}`;
  return `${localePrefix}/docs/${segments.join('/')}${target.suffix}`;
}

/** A pre-module URL for a current Zero Core page, if one existed. */
export function legacyAliasSlugs(segments: string[]) {
  if (segments[0] !== defaultDocsModule) return null;
  if (!segments[1] || !legacySections.has(segments[1])) return null;
  return segments.slice(1);
}

export function targetSlugForLegacy(aliasSlugs: string[]) {
  return [defaultDocsModule, ...aliasSlugs];
}
