import { siteI18n } from './locales.mjs';

export type Locale = typeof siteI18n.languages[number];

export const appName = 'Zero';

export const siteDescription = {
  en: 'Build Paper and Folia plugins with Zero. Explore the Java API, follow step-by-step guides and try complete example plugins.',
  'zh-CN': '使用 Zero 开发 Paper 与 Folia 插件，查阅 Java API、开发指南和可运行的插件示例。',
};

export const docsRoute = '/docs';

export function localize(href: string, locale: Locale): string {
  if (locale === siteI18n.defaultLanguage || !/^\/(?:docs(?:[/?#]|$)|$)/.test(href)) return href;
  return href === '/' ? '/' + locale : '/' + locale + href;
}

export const gitConfig = {
  user: 'qianmo2233',
  repo: 'Zero',
  branch: 'main',
} as const;

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export function githubUrl(path = ''): string {
  const clean = path.replace(/^\/+/, '');
  return `https://github.com/${gitConfig.user}/${gitConfig.repo}${clean ? `/${clean}` : ''}`;
}

export function githubBlobUrl(path: string, line?: number): string {
  const clean = path.replace(/^\/+/, '');
  return `${githubUrl(`blob/${gitConfig.branch}/${clean}`)}${line ? `#L${line}` : ''}`;
}
