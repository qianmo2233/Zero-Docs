'use client';

import { basePath, withBasePath } from '@/lib/base-path';
import { docsHref, searchResultMatchesVersion, versionOfPath } from '@/lib/docs-navigation';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { useStaticSearch, type SearchResultItem } from 'fumadocs-core/search/client';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogFooter,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search';

export default function DefaultSearchDialog(props: SharedProps) {
  const { locale } = useI18n();
  const rawPathname = usePathname();
  const pathname =
    basePath && rawPathname.startsWith(basePath)
      ? rawPathname.slice(basePath.length) || '/'
      : rawPathname;
  const version = versionOfPath(pathname);
  const zh = locale === 'zh-CN';
  const suggestions = useMemo(() => {
    const language = zh ? 'zh-CN' : 'en';
    return [
      ['zero-core/getting-started', zh ? '快速入门' : 'Getting started'],
      ['zero-core/guides/commands', zh ? '命令' : 'Commands'],
      ['zero-core/api-reference', zh ? 'API 参考' : 'API reference'],
      ['zero-database', 'Zero Database'],
    ].map(([id, content]) => {
      const [module, ...path] = id.split('/');
      return {
        type: 'page' as const,
        id,
        content,
        url: docsHref(language, version, module, path.join('/')),
      };
    });
  }, [zh, version]);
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
      <SearchDialogOverlay className="search-shade" />
      <SearchDialogContent className="search-panel">
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput
            placeholder={zh ? '搜索命令、类型或指南…' : 'Search commands, types and guides…'}
          />
          <SearchDialogClose />
        </SearchDialogHeader>
        {!search.search.trim() && <p className="search-label">{zh ? '常用页面' : 'Quick links'}</p>}
        <SearchDialogList defaultItems={search.search.trim() ? null : suggestions} />
        <SearchDialogFooter className="search-help">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {zh ? '选择' : 'Navigate'}
          </span>
          <span>
            <kbd>↵</kbd> {zh ? '打开' : 'Open'}
          </span>
          <span>
            <kbd>Esc</kbd> {zh ? '关闭' : 'Close'}
          </span>
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
