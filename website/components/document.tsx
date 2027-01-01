import { Sprite, type SpriteName } from '@/components/sprites';
import { getMDXComponents } from '@/components/mdx';
import { RedirectPage } from '@/components/redirect-page';
import {
  legacyAliasSlugs,
  legacySections,
  targetSlugForLegacy,
  versionLandingHref,
} from '@/lib/docs-navigation';
import {
  contentLanguage,
  isLegacy,
  isVersionLanding,
  pageSection,
  pageVersion,
  source,
} from '@/lib/source';
import { localize, type Locale } from '@/lib/shared';
import { Callout } from 'fumadocs-ui/components/callout';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

function legacyTarget(slug: string[] | undefined, locale: Locale) {
  if (!slug?.length || !legacySections.has(slug[0])) return undefined;
  return source.getPage(targetSlugForLegacy(slug), locale);
}

export function docParams(locale: Locale) {
  const seen = new Set<string>();
  const params: Array<{ slug: string[] }> = [];
  const add = (slug: string[]) => {
    const key = slug.join('/');
    if (seen.has(key)) return;
    seen.add(key);
    params.push({ slug });
  };
  for (const page of source.getPages(locale)) {
    add(page.slugs);
    if (pageVersion(page)) continue;
    const alias = legacyAliasSlugs(page.slugs);
    if (alias) add(alias);
  }
  return params;
}

export function docMetadata(slug: string[] | undefined, locale: Locale): Metadata {
  const page = source.getPage(slug, locale);
  if (!page) {
    const target = legacyTarget(slug, locale);
    if (!target) notFound();
    return {
      title: locale === 'zh-CN' ? '正在跳转' : 'Redirecting',
      robots: { index: false, follow: true },
      alternates: { canonical: target.url },
    };
  }
  const english = source.getPage(slug, 'en');
  const translated =
    (pageSection(page) !== 'development' || page.path.startsWith('zh-CN/'))
    && !isLegacy(page);
  const redirectTarget = isVersionLanding(page)
    ? versionLandingHref(locale, pageVersion(page))
    : undefined;
  const canonical = redirectTarget
    ?? (translated ? page.url : english?.url ?? page.url);
  const englishPath = english?.url;
  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical,
      languages: translated && englishPath && !redirectTarget
        ? { en: englishPath, 'zh-CN': localize(englishPath, 'zh-CN') }
        : undefined,
    },
    robots: isLegacy(page) || isVersionLanding(page) ? { index: false } : undefined,
    openGraph: { title: page.data.title, description: page.data.description, url: page.url },
  };
}

export async function Document({ slug, locale }: { slug?: string[]; locale: Locale }) {
  const page = source.getPage(slug, locale);
  if (!page) {
    const target = legacyTarget(slug, locale);
    if (!target) notFound();
    return <RedirectPage href={target.url} locale={locale} />;
  }
  if (isVersionLanding(page)) {
    return (
      <RedirectPage
        href={versionLandingHref(locale, pageVersion(page))}
        locale={locale}
        label={locale === 'zh-CN' ? '正在打开 Zero Core 文档…' : 'Opening the Zero Core documentation…'}
      />
    );
  }
  const { body: MDX, toc } = await page.data.load();
  const section = pageSection(page);
  let icon: SpriteName = 'book';
  if (page.slugs.includes('zero-database')) icon = 'chest';
  else if (section === 'api-reference') icon = 'crystal';
  else if (!section || section === 'getting-started') icon = 'grass';
  const original = contentLanguage(page);
  const legacy = isLegacy(page);
  // Chinese ADRs are served by English fallback under /docs and by the same
  // Chinese content under /zh-CN. Only the English-locale URL needs a notice.
  const historical =
    section === 'development'
    && original === 'zh-CN'
    && locale !== 'zh-CN';
  const notice = historical
    ? locale === 'en'
      ? 'This record is in Chinese. Architecture decisions include an English summary.'
      : '本页保留中文原文。架构决策记录附有英文摘要。'
    : !legacy && original !== locale
      ? '本页保留英文原文，暂未提供简体中文译文。'
      : null;

  return (
    <DocsPage toc={toc} full={page.data.full} footer={{ enabled: !legacy, className: 'article-links' }}>
      <header className="article-intro">
        <div className="article-title">
          <Sprite name={icon} />
          <DocsTitle>{page.data.title}</DocsTitle>
        </div>
        <DocsDescription>{page.data.description}</DocsDescription>
      </header>
      {notice && <Callout type="info">{notice}</Callout>}
      <DocsBody lang={legacy ? 'zh-CN' : original}>
        <MDX components={getMDXComponents(page, locale)} />
      </DocsBody>
    </DocsPage>
  );
}
