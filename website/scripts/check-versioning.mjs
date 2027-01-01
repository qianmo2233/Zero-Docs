import assert from 'node:assert/strict';
import { topicOf, docsHref, scopeDocsHref, versionLandingHref, searchResultMatchesVersion,
  isVersionLandingSlugs, contentSlugs } from '../lib/docs-navigation.ts';

for (const locale of ['en', 'zh-CN']) {
  const base = locale === 'en' ? '/docs' : '/zh-CN/docs';
  for (const version of [undefined, '0.10.0', '0.11.0']) {
    const root = version ? `${base}/${version}` : base;
    const classic = version === '0.10.0';
    const item = (classic ? 'zero-core/' : '') + 'guides/commands';
    const url = `${root}/${item}`;
    assert.equal(docsHref(locale, version, item), url);
    assert.equal(scopeDocsHref(`/docs/${item}?a=1#arg`, url, locale), url + '?a=1#arg');
    assert.equal(scopeDocsHref('/docs/0.10.0/zero-database', url, locale), base + '/0.10.0/zero-database');
    assert.equal(scopeDocsHref('#arg', url, locale), '#arg');
    assert.equal(versionLandingHref(locale, version), root + (classic ? '/zero-core' : '/getting-started'));
    assert.deepEqual(contentSlugs([...(version ? [version] : []), ...item.split('/')]), ['guides', 'commands']);
    assert(isVersionLandingSlugs(version ? [version] : []));
    assert(!isVersionLandingSlugs(item.split('/')));
    assert(searchResultMatchesVersion(url + '#arg', version));
    assert(!searchResultMatchesVersion(url, version ? undefined : '0.10.0'));
  }
}

for (const [oldPath, current] of [
  ['zero-database/guides/migrations', 'guides/data/migrations'],
  ['zero-core/guides/commands', 'guides/commands'],
  ['zero-core/api-reference/data', 'api/zero-core/data'],
  ['zero-database/api-reference/database', 'api/zero-database/database'],
]) {
  assert.equal(topicOf('/zh-CN/docs/0.10.0/' + oldPath), topicOf('/zh-CN/docs/' + current));
  assert.equal(topicOf('/docs/0.11.0/' + current), topicOf('/docs/' + current));
}

console.log('[docs] latest, classic and future snapshot URLs passed');
