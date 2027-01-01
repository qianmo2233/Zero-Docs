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
import { ExtensionBadge } from './extension-badge';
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
  const sectionExtensions = page.data.sectionExtensions;
  const heading = (tag: 'h2' | 'h3') => {
    const Heading = defaults[tag];
    return function SectionHeading(props: React.HTMLAttributes<HTMLHeadingElement>) {
      const id = props.id;
      if (!id || !sectionExtensions || !Object.hasOwn(sectionExtensions, id)) {
        return <Heading {...props} />;
      }
      return (
        <div className="heading-with-badge">
          <Heading {...props} />
          <ExtensionBadge id={sectionExtensions[id]} locale={locale} />
        </div>
      );
    };
  };

  return {
    ...defaults,
    h2: heading('h2'),
    h3: heading('h3'),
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
