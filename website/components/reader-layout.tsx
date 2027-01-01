'use client';

import { flattenTree } from 'fumadocs-core/page-tree';
import { DocsLayout, type DocsLayoutProps } from 'fumadocs-ui/layouts/docs';
import { getLayoutTabs } from 'fumadocs-ui/layouts/shared';
import { usePathname } from 'next/navigation';
import { useMemo } from 'react';
import { topicOf } from '@/lib/docs-navigation';

export function ReaderLayout({ tree, ...props }: DocsLayoutProps) {
  const topic = topicOf(usePathname());
  const tabs = useMemo(() => getLayoutTabs(tree, {
    transform(tab, folder) {
      // Fumadocs projects identical relative paths automatically. When the
      // two structures differ, pick an existing counterpart or the version home.
      if (!topic || folder.root !== 'version') return tab;
      const match = flattenTree(folder.children).find(page => topicOf(page.url) === topic);
      return match ? { ...tab, url: match.url } : tab;
    },
  }), [tree, topic]);

  return <DocsLayout {...props} tree={tree} tabs={tabs} />;
}
