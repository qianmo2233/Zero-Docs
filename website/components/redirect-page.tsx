'use client';

import { withBasePath } from '@/lib/base-path';
import type { Locale } from '@/lib/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function RedirectPage({
  href,
  locale,
  label,
}: {
  href: string;
  locale: Locale;
  label?: string;
}) {
  const router = useRouter();
  const text = label ?? (locale === 'zh-CN' ? '正在打开新的文档地址…' : 'Opening the new documentation address…');
  const destination = withBasePath(href.endsWith('/') ? href : `${href}/`);
  // Replace, rather than push, so a landing page never traps the Back button
  // after the reader lands on the destination page.
  useEffect(() => {
    router.replace(href);
  }, [href, router]);
  return (
    <main id="nd-page" className="mx-auto flex min-h-[60vh] max-w-xl flex-col justify-center gap-4 px-6">
      <noscript>
        <meta httpEquiv="refresh" content={`0;url=${destination}`} />
      </noscript>
      <p className="text-fd-muted-foreground">{text}</p>
      <p>
        <Link href={href} className="text-fd-primary underline underline-offset-4">
          {locale === 'zh-CN' ? '如果没有自动跳转，请点击这里' : 'Continue if you are not redirected'}
        </Link>
      </p>
    </main>
  );
}
