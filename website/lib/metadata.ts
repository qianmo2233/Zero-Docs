import type { Metadata } from 'next';
import { appName, localize, siteDescription, siteUrl, type Locale } from './shared';

export function siteMetadata(locale: Locale): Metadata {
  const title = locale === 'zh-CN' ? 'Zero 文档 · Paper 与 Folia' : 'Zero Docs · Paper and Folia';
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s | ${appName}` },
    description: siteDescription[locale],
    applicationName: appName,
    alternates: {
      canonical: localize('/', locale),
      languages: { en: '/', 'zh-CN': '/zh-CN/' },
    },
    openGraph: {
      title, siteName: appName, type: 'website',
      description: siteDescription[locale], url: localize('/', locale),
    },
  };
}
