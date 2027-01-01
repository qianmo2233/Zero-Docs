import Link from 'next/link';
import type { Locale } from '@/lib/shared';
import { Landscape } from './brand';
import { Icon } from './icons';

export function MissingPage({ locale }: { locale?: Locale }) {
  return (
    <main className="hero missing-page">
      <Landscape />
      <div className="hero-copy">
        <h1>
          <span className="sr-only">404</span>
          <svg viewBox="0 0 34 12" fill="currentColor" fillRule="evenodd" aria-hidden="true">
            <path d="M5 0h4v7h1v2H9v3H6V9H0V5h1V4h1V3h1V2h1V1h1zM5 4v1H4v1H3v1h3V4z" />
            <path d="M13 0h8v1h1v10h-1v1h-8v-1h-1V1h1zM15 2v8h4V2z" />
            <path d="M29 0h4v7h1v2h-1v3h-3V9h-6V5h1V4h1V3h1V2h1V1h1zM29 4v1h-1v1h-1v1h3V4z" />
          </svg>
        </h1>
        <p>
          {locale === 'zh-CN' ? (
            '未找到页面'
          ) : locale === 'en' ? (
            'Page not found'
          ) : (
            <>
              Page not found · <span lang="zh-CN">未找到页面</span>
            </>
          )}
        </p>
        <div className="hero-actions">
          {locale !== 'zh-CN' && (
            <Link className="game-button primary" href="/docs/getting-started">
              Docs <Icon name="arrow" size={17} />
            </Link>
          )}
          {locale !== 'en' && (
            <Link className="game-button primary" lang="zh-CN" href="/zh-CN/docs/getting-started">
              中文文档 <Icon name="arrow" size={17} />
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
