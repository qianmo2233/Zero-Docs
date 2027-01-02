import { TypeIndex } from './type-index';
import englishModules from '@/content/generated-assets/api-catalog/en/topics.json';
import chineseModules from '@/content/generated-assets/api-catalog/zh-CN/topics.json';
import { Sprite, type SpriteName } from '@/components/sprites';
import { getMDXComponents } from '@/components/mdx';
import { RedirectPage } from '@/components/redirect-page';
import { ExtensionBadge } from './extension-badge';
import { versionLandingHref } from '@/lib/docs-navigation';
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

export function docParams(locale: Locale) {
  return source.getPages(locale).map(({ slugs }) => ({ slug: slugs }));
}

export function docMetadata(slug: string[] | undefined, locale: Locale): Metadata {
  const page = source.getPage(slug, locale);
  if (!page) notFound();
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

// The two introductions are alternatives. The default linear footer would
// send a new plugin author through the existing-plugin tutorial as well.
function tutorialLinks(slugs: string[], locale: Locale) {
  const [section, lesson] = slugs;
  if (section !== 'getting-started' || !['first-plugin', 'progressive-adoption', 'next-steps'].includes(lesson)) return;
  function link(path: string) {
    const target = source.getPage(path.split('/'), locale);
    if (!target) throw new Error(`Missing ${locale} lesson: ${path}`);
    return { name: target.data.title, description: target.data.description, url: target.url };
  }
  return {
    previous: link(lesson === 'first-plugin' ? 'getting-started/installation' : 'getting-started'),
    next: link(lesson === 'next-steps' ? 'guides' : 'getting-started/next-steps'),
  };
}

export async function Document({ slug, locale }: { slug?: string[]; locale: Locale }) {
  const page = source.getPage(slug, locale);
  if (!page) notFound();
  if (isVersionLanding(page)) {
    return (
      <RedirectPage
        href={versionLandingHref(locale, pageVersion(page))}
        locale={locale}
        label={locale === 'zh-CN' ? '正在打开文档…' : 'Opening documentation…'}
      />
    );
  }
  const { body: MDX, toc } = await page.data.load();
  const section = pageSection(page);
  const extension = page.data.extension ?? page.data.advancedExtension;
  let icon: SpriteName = 'book';
  if (page.slugs.includes('zero-database')) icon = 'chest';
  else if (section === 'api' || section === 'api-reference') icon = 'crystal';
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
    <DocsPage
      toc={toc}
      full={page.data.full}
      footer={{ enabled: !legacy, className: 'article-links', items: tutorialLinks(page.slugs, locale) }}
    >
      <header className="article-intro">
        <div className="article-title">
          <Sprite name={icon} />
          <div className="heading-with-badge">
            <DocsTitle>{page.data.title}</DocsTitle>
            <ExtensionBadge id={extension} locale={locale} advanced={!!page.data.advancedExtension} />
          </div>
        </div>
        <DocsDescription>{page.data.description}</DocsDescription>
      </header>
      {notice && <Callout type="info">{notice}</Callout>}
      <DocsBody lang={legacy ? 'zh-CN' : original}>
        {page.slugs.length === 1 && section === 'api' && (
          <TypeIndex locale={locale} modules={locale === 'zh-CN' ? chineseModules : englishModules} />
        )}
        <MDX components={getMDXComponents(page, locale)} />
      </DocsBody>
    </DocsPage>
  );
}
