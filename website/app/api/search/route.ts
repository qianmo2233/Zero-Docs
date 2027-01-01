import { contentLanguage, isLegacy, isVersionLanding, pageVersion, source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const dynamic = 'force-static';

// Keep fallback pages navigable without indexing their full text twice.
export const { staticGET: GET } = createFromSource({
  ...source,
  getPages: (locale) => source.getPages(locale).filter(
    (page) => !isLegacy(page) && !isVersionLanding(page) && contentLanguage(page) === page.locale,
  ),
}, {
  async buildIndex(page) {
    const { structuredData } = await page.data.load();
    return {
      id: `${page.locale}:${page.url}`,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      tag: pageVersion(page) ?? 'latest',
      structuredData,
    };
  },
});
