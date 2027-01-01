import { siteI18n } from './locales.mjs';

export type Locale = typeof siteI18n.languages[number];

export const appName = 'Zero';

export const siteDescription = {
  en: 'A typed toolkit for Paper and Folia plugins: commands, configuration, messages, items, menus, data and runtime. Each plugin owns its own instance and deploys as one JAR.',
  'zh-CN': '面向 Paper 与 Folia 插件的类型安全工具箱：命令、配置、消息、物品、菜单、数据与运行时。每个插件拥有独立实例，打包为单个 JAR 即可部署。',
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
