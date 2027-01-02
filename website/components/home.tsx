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
    name: 'Essentials',
    zh: '基础',
    slugs: ['guides/commands', 'guides/configuration', 'guides/messages', 'guides/listeners'],
  },
  {
    name: 'Player interaction',
    zh: '游戏交互',
    slugs: ['guides/items', 'guides/menus-and-dialogs', 'guides/recipes', 'guides/particles'],
  },
  {
    name: 'Data and runtime',
    zh: '数据与运行时',
    slugs: ['guides/data', 'guides/scheduling', 'guides/folia', 'guides/signals'],
  },
];

export function Home({ locale }: { locale: Locale }) {
  const zh = locale === 'zh-CN';
  const { version, latestRelease } = projectInfo();
  const docs = (path: string) => localize('/docs/' + path, locale);
  const tabs = samples.map((item) => (zh ? item.zh : item.name));
  const cards = [
    {
      sprite: 'grass',
      title: zh ? '认识 Zero' : 'Introduction',
      href: docs('getting-started'),
      text: zh ? '了解 Zero 如何在插件内运行，选择适合你的接入方式。'
        : 'See how Zero runs inside a plugin and choose where to start.',
    },
    {
      sprite: 'book',
      title: zh ? '指南' : 'Guide',
      href: docs('guides'),
      text: zh ? '从第一条命令出发，逐步学习事件、界面、存储与调度。'
        : 'Go from your first command to events, menus, storage and scheduling.',
    },
    {
      sprite: 'crystal',
      title: zh ? 'API 参考' : 'API reference',
      href: docs('api'),
      text: zh ? '按名称查找类型，查看用法、线程要求和 Java 源码。'
        : 'Find a type by name, check its threading rules and open the source.',
    },
    {
      sprite: 'chest',
      title: zh ? '完整示例' : 'Examples',
      href: docs('examples'),
      text: zh ? '构建一个可运行的插件，在测试服验证命令、配方或粒子效果。'
        : 'Build a working plugin and test commands, recipes or particles on a server.',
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
              <Link className="game-button primary" href={docs('getting-started/requirements')}>
                {zh ? '新建插件' : 'New plugin'} <Icon name="arrow" size={18} />
              </Link>
              <Link className="game-button secondary" href={docs('getting-started/progressive-adoption')}>
                {zh ? '接入已有插件' : 'Existing plugin'}
              </Link>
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
              <Link className="text-link" href={docs('troubleshooting')}>
                {zh ? '排错与诊断' : 'Troubleshooting'} <Icon name="arrow" size={16} />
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
              <Link className="text-link" href={docs('getting-started/requirements')}>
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
