import Link from 'next/link';
import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { projectInfo } from '@/lib/project';
import { githubUrl, localize, type Locale } from '@/lib/shared';
import { source } from '@/lib/source';
import { Brand, Landscape, Spark } from './brand';
import { Icon } from './icons';
import { SiteNav } from './site-nav';
import { Sprite } from './sprites';

const samples = [
  {
    name: 'Command',
    zh: '命令',
    file: 'HelloCommand.java',
    path: 'commands',
    code: `@Command(name = "hello")
public final class HelloCommand {
    @Subcommand("<name>")
    public void hello(CommandSender sender,
                      @Arg("name") String name) {
        sender.sendMessage("Hello, " + name + "!");
    }
}`,
    summary: 'Type /hello Alex to receive “Hello, Alex!”',
    translation: '输入 /hello Alex，服务器会回复「Hello, Alex!」',
  },
  {
    name: 'Config',
    zh: '配置',
    file: 'ShopConfig.java',
    path: 'configuration',
    code: `@ConfigFile("config.yml")
public final class ShopConfig extends ConfigModel {
    @Entry(path = "shop.max-items")
    @Range(min = 1, max = 64)
    private int maxItems = 16;
}`,
    summary: 'Limit the number of items in a single order.',
    translation: '限制玩家每次下单可购买的物品数量。',
  },
  {
    name: 'Folia',
    zh: 'Folia',
    file: 'ProfileLoader.java',
    path: 'scheduling',
    code: `var id = player.getUniqueId();
zero.executors()
    .async(() -> loadProfile(id))
    .thenOn(player, profile -> messages.send(
        player, "shop.profile",
        Arg.string("name", profile.name())))
    .onError(error -> zero.logger().warning(error.toString()));`,
    summary: 'Load a profile off-thread and reply on the player’s thread.',
    translation: '异步读取档案，再回到玩家所属的线程发送消息。',
  },
];

const groups = [
  {
    name: 'Player interaction',
    zh: '玩家交互',
    slugs: ['guides/commands', 'guides/messages', 'guides/items', 'guides/menus-and-dialogs', 'guides/listeners'],
  },
  {
    name: 'Data and settings',
    zh: '数据与配置',
    slugs: ['guides/configuration', 'guides/data', 'guides/data/queries', 'guides/signals'],
  },
  { name: 'Runtime', zh: '运行时', slugs: ['guides/scheduling', 'guides/scopes', 'guides/selection', 'troubleshooting/errors'] },
];

export function Home({ locale }: { locale: Locale }) {
  const zh = locale === 'zh-CN';
  const { version, latestRelease } = projectInfo();
  const docs = (path: string) => localize('/docs/' + path, locale);
  const tabs = samples.map((item) => (zh ? item.zh : item.name));
  const cards = [
    {
      sprite: 'grass',
      title: zh ? '快速入门' : 'Getting started',
      href: docs('getting-started'),
      text: zh
        ? '安装 Zero，在 Paper 上运行第一条命令。'
        : 'Install Zero and run your first command on Paper.',
    },
    {
      sprite: 'book',
      title: zh ? '开发指南' : 'Guides',
      href: docs('guides'),
      text: zh
        ? '先从命令和配置入手，再学习菜单和监听器。'
        : 'Build commands, menus, listeners and more with examples.',
    },
    {
      sprite: 'crystal',
      title: zh ? '技术参考' : 'Technical reference',
      href: docs('api'),
      text: zh
        ? '查阅类型和方法签名，了解线程约定和用法。'
        : 'Look up types, method signatures and thread requirements.',
    },
    {
      sprite: 'chest',
      title: zh ? '数据库连接' : 'Connect a database',
      href: localize('/docs/guides/data/backends', locale),
      text: zh
        ? '需安装 Zero Database。连接 SQL 或 MongoDB 并管理表结构。'
        : 'Requires Zero Database. Connect SQL or MongoDB and apply migrations.',
    },
  ] as const;

  return (
    <>
      <a className="skip-link" href="#home">
        {zh ? '跳转到正文' : 'Skip to content'}
      </a>
      <SiteNav locale={locale} version={version} release={latestRelease} />
      <main id="home" className="home">
        <section className="hero">
          <Landscape />
          <div className="hero-copy">
            <h1>
              <Brand />
            </h1>
            <p>
              {zh ? (
                <>
                  <span>面向 Paper 与 Folia 的</span> <span>Java 插件开发工具库</span>
                </>
              ) : (
                'A Java toolkit for Paper and Folia plugins'
              )}
            </p>
            <div className="hero-actions">
              <Link className="game-button primary" href={docs('getting-started')}>
                {zh ? '快速开始' : 'Get started'} <Icon name="arrow" size={18} />
              </Link>
              <a className="game-button secondary" href={githubUrl()}>
                <Icon name="github" size={19} />
                {zh ? '查看源码' : 'GitHub'}
              </a>
            </div>
          </div>
        </section>

        <div className="home-content">
          <section className="explore">
            <div className="section-heading">
              <h2>
                <Spark />
                {zh ? '探索文档' : 'Explore the docs'}
              </h2>
              <Link className="text-link" href={docs('examples')}>
                {zh ? '示例与配方' : 'Examples & recipes'} <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="routes">
              {cards.map((card) => (
                <Link key={card.sprite} href={card.href} className={'route route-' + card.sprite}>
                  <div className="route-art">
                    <Sprite name={card.sprite} />
                    <Icon name="outbound" size={17} />
                  </div>
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </Link>
              ))}
            </div>
          </section>
          <section className="workbench">
            <div className="sample-intro">
              <h2>
                <Spark />
                {zh ? '从一条命令开始' : 'Start with one command'}
              </h2>
              <p>
                {zh
                  ? '每个插件都拥有独立的 Zero 实例，无需安装前置插件。继承 ZeroPlugin 自动发现命令，或在现有的 JavaPlugin 里逐个注册。'
                  : 'Each plugin owns its own Zero instance. Extend ZeroPlugin to discover commands automatically or register them in your existing JavaPlugin.'}
              </p>
              <Link className="text-link" href={docs('getting-started/first-plugin')}>
                {zh ? '编写第一个插件' : 'Build your first plugin'} <Icon name="arrow" size={16} />
              </Link>
              <Link className="text-link" href={docs('getting-started/progressive-adoption')}>
                {zh ? '接入现有插件' : 'Add Zero to an existing plugin'} <Icon name="arrow" size={16} />
              </Link>
            </div>
            <Tabs className="samples" items={tabs}>
              {samples.map((item, i) => (
                <Tab key={item.name} value={tabs[i]}>
                  <ServerCodeBlock code={item.code} lang="java" codeblock={{ title: item.file }} />
                  <div className="sample-note">
                    <span>{zh ? item.translation : item.summary}</span>
                    <Link href={docs('guides/' + item.path)} className="text-link">
                      {zh ? '阅读指南' : 'Read guide'} <Icon name="arrow" size={15} />
                    </Link>
                  </div>
                </Tab>
              ))}
            </Tabs>
          </section>

          <section className="directory">
            <div className="section-heading">
              <h2>
                <Spark />
                {zh ? '按功能查看' : 'Browse by topic'}
              </h2>
              <Link href={docs('guides')} className="text-link">
                {zh ? '全部指南' : 'All guides'} <Icon name="arrow" size={16} />
              </Link>
            </div>
            <div className="topics">
              {groups.map((group) => (
                <div key={group.name}>
                  <h3>{zh ? group.zh : group.name}</h3>
                  {group.slugs.map((slug) => {
                    const page = source.getPage(slug.split('/'), locale);
                    return (
                      page && (
                        <Link key={slug} href={page.url}>
                          {page.data.title}
                          <Icon name="arrow" size={16} />
                        </Link>
                      )
                    );
                  })}
                </div>
              ))}
            </div>
          </section>

          <section className="versions">
            <h2>{zh ? '版本与兼容性' : 'Versions & compatibility'}</h2>
            <p>
              {zh ? '当前版本' : 'Zero'} {version} · Java 25 · Paper 26.3 · Folia
            </p>
            <p>
              {zh ? '1.0 之前的公开 API 仍处于实验阶段。' : 'The public API is experimental until 1.0.'}
            </p>
            <div className="footer-links">
              {latestRelease && (
                <Link href={docs('migration/changes#v' + latestRelease.replaceAll('.', '-'))}>
                  {zh ? '发布说明' : 'Release notes'}
                </Link>
              )}
              <Link href={docs('api/compatibility')}>{zh ? '兼容性策略' : 'Compatibility'}</Link>
              <Link href={docs('migration/upgrade')}>{zh ? '升级记录' : 'Upgrade notes'}</Link>
              <Link href={docs('migration/ultitools')}>
                {zh ? '从 UltiTools 迁移' : 'Migrate from UltiTools'}
              </Link>
            </div>
          </section>
          <footer className="home-footer">
            <Link href={localize('/', locale)}>
              <Brand />
            </Link>
            <div className="footer-links">
              <Link href={docs('concepts')}>{zh ? '核心概念' : 'Core concepts'}</Link>
              <Link href={docs('troubleshooting')}>{zh ? '排错与诊断' : 'Troubleshooting'}</Link>
              <a href="https://github.com/qianmo2233/Zero-Docs">Zero-Docs</a>
              <a href={githubUrl('/blob/main/LICENSE')}>MIT</a>
            </div>
          </footer>
        </div>
      </main>
    </>
  );
}
