'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { githubBlobUrl, localize, type Locale } from '@/lib/shared';

type Topic = {
  title: string;
  path: string;
  types: { name: string; label: string; package: string; kind: string; anchor: string; source: string }[];
};

type ApiModule = { id: string; title: string; topics: Topic[] };

function typeCount(topics: Topic[]) {
  return topics.reduce((n, topic) => n + topic.types.length, 0);
}

export function TypeIndex({ modules, locale }: { modules: ApiModule[]; locale: Locale }) {
  const zh = locale === 'zh-CN';
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const groups = modules
    .filter(module => !selected || selected === module.id)
    .map(({ id, title, topics }) => ({
      id, title,
      topics: topics.map(topic => ({
        ...topic,
        types: topic.types.filter(type =>
          [type.label, type.package + '.' + type.name, type.kind, topic.title, id, title]
            .some(value => value.toLowerCase().includes(term)),
        ),
      })).filter(topic => topic.types.length),
    })).filter(module => module.topics.length);
  const count = groups.reduce((n, group) => n + typeCount(group.topics), 0);

  function clearFilter() {
    setQuery('');
    input.current?.focus();
  }

  return (
    <section className="type-index not-prose" aria-label={zh ? '公开类型索引' : 'Public type index'}>
      <div className="module-filter" role="group" aria-label={zh ? '按模块筛选' : 'Filter by module'}>
        <button type="button" aria-pressed={!selected} onClick={() => setSelected('')}>
          {zh ? '全部' : 'All'}
        </button>
        {modules.map(({ id, title, topics }) => (
          <button type="button" key={id} aria-pressed={selected === id} onClick={() => setSelected(id)}>
            {title} <small>{typeCount(topics)}</small>
          </button>
        ))}
      </div>
      <div className="type-filter">
        <input
          ref={input}
          type="search"
          value={query}
          aria-label={zh ? '筛选 API' : 'Filter APIs'}
          placeholder={zh ? '按类型、包名或主题筛选…' : 'Filter by type, package or topic…'}
          onChange={event => setQuery(event.target.value)}
        />
        {query && <button type="button" onClick={clearFilter}>{zh ? '清除' : 'Clear'}</button>}
        <span role="status">{zh ? `${count} 个类型` : `${count} ${count === 1 ? 'type' : 'types'}`}</span>
      </div>
      {!count && <p>{zh ? '没有匹配的类型。请更换模块或清除关键词。' : 'No matches. Try another module or clear the search.'}</p>}
      {groups.map(({ id, title, topics }) => (
        <section key={id} className="type-module" data-api-module={id}>
          <h2><Link href={localize('/docs/api/' + id, locale)}>{title}</Link></h2>
          {topics.map(topic => {
            const href = localize(topic.path, locale);
            return (
              <section key={href} className="type-topic">
                <h3><Link href={href}>{topic.title}</Link></h3>
                <ul className={term ? 'filtered' : undefined}>
                  {topic.types.map(type => {
                    const fullName = type.package + '.' + type.name;
                    return (
                      <li key={fullName} data-api-type={fullName}>
                        <Link href={href + '#' + type.anchor} prefetch={false} title={fullName}>
                          <code>{type.label}</code>
                        </Link>
                        {term && (
                          <>
                            <span>{type.kind} · {type.package}</span>
                            <a href={githubBlobUrl(type.source)} aria-label={zh ? `查看 ${fullName} 源码` : `Source for ${fullName}`}>
                              {zh ? '源码' : 'Source'} ↗
                            </a>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </section>
      ))}
    </section>
  );
}
