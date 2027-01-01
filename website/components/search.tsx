'use client';

import { basePath, withBasePath } from '@/lib/base-path';
import { searchResultMatchesVersion, versionOfPath } from '@/lib/docs-navigation';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { useStaticSearch, type SearchResultItem } from 'fumadocs-core/search/client';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search';

export default function DefaultSearchDialog(props: SharedProps) {
  const { locale } = useI18n();
  const rawPathname = usePathname();
  const pathname = basePath && rawPathname.startsWith(basePath)
    ? rawPathname.slice(basePath.length) || '/'
    : rawPathname;
  const version = versionOfPath(pathname);
  const search = useStaticSearch({
    locale,
    from: withBasePath('/api/search'),
  });
  // Saved pages keep their URL in the static index. Scope results to the
  // version currently being read so archived pages never duplicate latest hits.
  const data = useMemo(() => {
    if (!search.data) return search.data;
    const items = search.data.items.flatMap((item): SearchResultItem[] => {
      if (item.type !== 'table') {
        return searchResultMatchesVersion(item.url, version) ? [item] : [];
      }
      const rows = item.rows.filter((row) => searchResultMatchesVersion(row.url, version));
      return rows.length ? [{ ...item, rows }] : [];
    });
    return { ...search.data, items };
  }, [search.data, version]);

  return (
    <SearchDialog {...search} {...props} data={data}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
