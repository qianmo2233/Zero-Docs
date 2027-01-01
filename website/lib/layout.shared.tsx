import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { Brand, Landscape } from '@/components/brand';
import { githubUrl, localize, type Locale } from './shared';

export function baseOptions(locale: Locale): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Landscape />
          <Brand />
        </>
      ),
      url: localize('/', locale),
    },
    githubUrl: githubUrl(),
  };
}
