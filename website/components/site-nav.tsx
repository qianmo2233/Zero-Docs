'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useTheme } from 'fumadocs-ui/provider/base';
import { githubUrl, localize, type Locale } from '@/lib/shared';
import { Brand } from './brand';
import { Icon } from './icons';

type SiteNavProps = {
  locale: Locale;
  version: string;
  release: string | null;
};

export function SiteNav({ locale, version, release }: SiteNavProps) {
  const zh = locale === 'zh-CN';
  const { setOpenSearch, hotKey } = useSearchContext();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const links = [
    [zh ? '简介' : 'Introduction', '/getting-started'],
    [zh ? '指南' : 'Guide', '/guides'],
    [zh ? '示例' : 'Examples', '/examples'],
    [zh ? 'API 参考' : 'API', '/api'],
    [zh ? '更新日志' : 'Changelog', '/migration/changes'],
  ];
  const docs = localize('/docs', locale);
  const changelog = docs + '/migration/changes';
  const releaseLink = release === version ? changelog + '#v' + version.replaceAll('.', '-') : changelog;
  const language = zh ? 'English' : '简体中文';

  function toggleTheme() {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => flushSync(() => setTheme(next)));
    } else {
      setTheme(next);
    }
  }

  useEffect(() => {
    if (!open) return;
    header.current?.querySelector<HTMLElement>('#site-links a')?.focus({ preventScroll: true });
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    }
    function closeOutside(event: Event) {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  return (
    <header className="site-nav" ref={header}>
      <div className="nav-inner">
        <Link className="brand-link" href={localize('/', locale)}>
          <Brand />
        </Link>
        <Link className="release-tag" href={releaseLink}>
          v{version}
        </Link>
        <nav id="site-links" data-open={open} aria-label={zh ? '主导航' : 'Main'}>
          {links.map(([label, path]) => (
            <Link key={path} href={docs + path} onClick={() => setOpen(false)}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav-controls">
          <button
            className="search-button"
            aria-label={zh ? '搜索文档' : 'Search docs'}
            onClick={() => {
              setOpen(false);
              setOpenSearch(true);
            }}
          >
            <Icon name="search" size={17} />
            <span>{zh ? '搜索文档…' : 'Search docs…'}</span>
            <kbd>
              {hotKey.map((item, i) => (
                <span key={i}>{item.display}</span>
              ))}
            </kbd>
          </button>
          <Link
            className="nav-icon language-button"
            href={zh ? '/' : '/zh-CN'}
            title={language}
            aria-label={language}
            hrefLang={zh ? 'en' : 'zh-CN'}
          >
            <Icon name="language" />
          </Link>
          <button
            className="nav-icon theme-button"
            aria-label={zh ? '切换主题' : 'Toggle theme'}
            onClick={toggleTheme}
          >
            <Icon name="sun" />
            <Icon name="moon" />
          </button>
          <a className="nav-icon repo-button" href={githubUrl()} aria-label="Zero · GitHub">
            <Icon name="github" size={21} />
          </a>
          <button
            ref={menuButton}
            className="nav-icon mobile-menu"
            aria-label={zh ? '导航菜单' : 'Menu'}
            aria-expanded={open}
            aria-controls="site-links"
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
    </header>
  );
}
