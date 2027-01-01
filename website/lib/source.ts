import { defineDocs } from 'fumadocs-mdx/macro';
import { loader } from 'fumadocs-core/source';
import { pageSchema } from 'fumadocs-core/source/schema';
import { z } from 'zod';
import { extensions } from './extension-labels.mjs';
import { docsRoute } from './shared';
import { siteI18n } from './locales.mjs';
import {
  contentSlugs,
  isVersionLandingSlugs,
  versionOfSlugs,
} from './docs-navigation';

const extension = z.enum(Object.keys(extensions) as (keyof typeof extensions)[]);
const schema = pageSchema.extend({
  extension: extension.optional(),
  advancedExtension: extension.optional(),
  sectionExtensions: z.record(z.string(), extension).optional(),
});

const authoredDocs = defineDocs({ dir: 'content/docs', docs: { schema } });
const generatedDocs = defineDocs({ dir: 'content/generated', docs: { schema } });

export const source = loader(
  {
    authored: authoredDocs.toFumadocsSource(),
    generated: generatedDocs.toFumadocsSource(),
  },
  {
    baseUrl: docsRoute,
    i18n: siteI18n,
  },
);

export function isLegacy(page: typeof source.$inferPage) {
  return contentSlugs(page.slugs).join('/') === 'getting-started/zh';
}

// A fallback page has the requested locale but retains the path of its original file.
export function contentLanguage(page: typeof source.$inferPage) {
  const [section, folder, record] = contentSlugs(page.slugs);
  if (section === 'development' && folder === 'adrs' && record) {
    return 'zh-CN';
  }
  return page.path.startsWith('zh-CN/') ? 'zh-CN' : 'en';
}

export function pageSection(page: typeof source.$inferPage) {
  return contentSlugs(page.slugs)[0];
}

export function pageVersion(page: typeof source.$inferPage) {
  return versionOfSlugs(page.slugs);
}

export function isVersionLanding(page: typeof source.$inferPage) {
  return isVersionLandingSlugs(page.slugs);
}
