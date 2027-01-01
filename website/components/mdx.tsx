import type { Locale } from '@/lib/shared';
import { localize } from '@/lib/shared';
import { scopeDocsHref } from '@/lib/docs-navigation';
import { source } from '@/lib/source';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import { File, Files, Folder } from 'fumadocs-ui/components/files';
import { Step, Steps } from 'fumadocs-ui/components/steps';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { TypeTable } from 'fumadocs-ui/components/type-table';
import defaults, { createRelativeLink } from 'fumadocs-ui/mdx';
import { RedirectPage } from '@/components/redirect-page';
import type { MDXComponents } from 'mdx/types';

export function getMDXComponents(page: typeof source.$inferPage, locale: Locale) {
  // Resolve relative links first, then keep versionless documentation links in
  // the current version. The latter matters for archived snapshots, whose
  // content was authored before the version segment existed.
  const resolve = (href?: string) => {
    if (!href) return href;
    const resolved = source.resolveHref(href, page);
    return localize(scopeDocsHref(resolved, page.url, locale), locale);
  };
  return {
    ...defaults,
    Accordion,
    Accordions,
    File,
    Files,
    Folder,
    Step,
    Steps,
    Tab,
    Tabs,
    TypeTable,
    a: createRelativeLink(source, page, ({ href, ...props }) => (
      <defaults.a {...props} href={resolve(href)} />
    )),
    VersionLanding: ({ href }: { href: string }) => (
      <RedirectPage href={href} locale={locale} />
    ),
    Card: ({ href, ...props }: React.ComponentProps<typeof defaults.Card>) => (
      <defaults.Card {...props} href={resolve(href)} className={`guide-card ${props.className ?? ''}`} />
    ),
  } satisfies MDXComponents;
}

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
