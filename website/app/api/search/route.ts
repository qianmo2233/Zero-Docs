import { contentLanguage, isLegacy, isVersionLanding, source } from '@/lib/source';
import { createFromSource } from 'fumadocs-core/search/server';

export const dynamic = 'force-static';

// Keep fallback pages navigable without indexing their full text twice.
export const { staticGET: GET } = createFromSource({
  ...source,
  getPages: (locale) => source.getPages(locale).filter(
    (page) => !isLegacy(page) && !isVersionLanding(page) && contentLanguage(page) === page.locale,
  ),
});
