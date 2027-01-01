import { source } from '@/lib/source';
import { ReaderLayout } from '@/components/reader-layout';
import { baseOptions } from '@/lib/layout.shared';
import type { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ReaderLayout tree={source.getPageTree('zh-CN')} tabMode="auto" {...baseOptions('zh-CN')}>
      {children}
    </ReaderLayout>
  );
}
