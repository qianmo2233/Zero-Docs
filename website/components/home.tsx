import Link from 'next/link';
import { ServerCodeBlock } from 'fumadocs-ui/components/codeblock.rsc';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { docsModules } from '../docs.config.mjs';
import { baseOptions } from '@/lib/layout.shared';
import { projectInfo } from '@/lib/project';
import { githubUrl, localize, type Locale } from '@/lib/shared';
import { source } from '@/lib/source';

const commandExample = `@Command(name = "hello", description = "Say hello")
public final class HelloCommand {
    @Subcommand("<name>")
    public void hello(CommandSender sender,
                      @Arg("name") String name) {
        sender.sendMessage("Hello, " + name + "!");
    }
}`;

const configExample = `@ConfigFile("config.yml")
public final class ShopConfig extends ConfigModel {
    @Entry(path = "shop.max-items",
           comment = "Largest order in one /shop buy.")
    @Range(min = 1, max = 64)
    private int maxItems = 16;
}`;

const foliaExample = `zero.executors().async(() -> loadProfile(playerId))
        .thenOn(player, profile -> messages.send(
                player, "shop.profile", Arg.string("name", profile.name())))
        .onError(error -> zero.logger()
                .warning("Profile load failed: " + error));`;

const featuredGuides = [
  ['commands', 'commands'],
  ['configuration', 'configuration'],
  ['messages', 'messages'],
  ['items', 'items'],
  ['menus-and-dialogs', 'menus-and-dialogs'],
  ['listeners', 'listeners'],
  ['data', 'data'],
  ['query-dsl', 'query-dsl'],
  ['scheduling', 'scheduling'],
  ['signals', 'signals'],
  ['scopes', 'scopes'],
  ['selection', 'selection'],
  ['errors', 'errors'],
] as const;

const features = [
  {
    title: { en: 'Typed commands', 'zh-CN': '类型安全的命令' },
    description: {
      en: 'Annotate a class, get routes, argument parsers, tab completion, permissions, cooldowns, usage limits and generated help.',
      'zh-CN': '给类加上注解，即可获得路由、参数解析、Tab 补全、权限、冷却、使用限制和自动生成的帮助。',
    },
    href: ['zero-core', 'guides', 'commands'],
  },
  {
    title: { en: 'Validated configuration', 'zh-CN': '带校验的配置' },
    description: {
      en: 'Bind YAML to typed models with constraints and converters. Saves preserve comments, unknown keys and formatting.',
      'zh-CN': '把 YAML 绑定到带约束和转换器的模型；保存时保留注释、未知键和原有排版。',
    },
    href: ['zero-core', 'guides', 'configuration'],
  },
  {
    title: { en: 'Localized messages', 'zh-CN': '本地化消息' },
    description: {
      en: 'MiniMessage catalogs per player locale, deferred arguments, titles, action bars and item text that never throw.',
      'zh-CN': '按玩家语言渲染 MiniMessage 目录、延迟参数、标题、动作栏和物品文本，渲染不会抛出异常。',
    },
    href: ['zero-core', 'guides', 'messages'],
  },
  {
    title: { en: 'Items, menus and dialogs', 'zh-CN': '物品、菜单与对话框' },
    description: {
      en: 'Immutable item specs with data components, markers and typed PDC, paged menus, confirmations and typed forms.',
      'zh-CN': '不可变物品描述、数据组件、标记与类型化 PDC，以及分页菜单、确认框和类型化表单。',
    },
    href: ['zero-core', 'guides', 'menus-and-dialogs'],
  },
  {
    title: { en: 'Data and databases', 'zh-CN': '数据与数据库' },
    description: {
      en: 'A zero-setup JSON store with repositories, queries and transactions, plus optional SQL and MongoDB backends.',
      'zh-CN': '开箱即用的 JSON 存储、仓储、查询与事务，并可选接入 SQL 与 MongoDB 后端。',
    },
    href: ['zero-core', 'guides', 'data'],
  },
  {
    title: { en: 'Folia-ready runtime', 'zh-CN': '面向 Folia 的运行时' },
    description: {
      en: 'Explicit global, async, region and entity contexts, reactive signals, selection and resource scopes that clean up together.',
      'zh-CN': '显式的全局、异步、区域与实体上下文，响应式信号、选择器，以及成组清理的资源作用域。',
    },
    href: ['zero-core', 'advanced', 'folia-and-regions'],
  },
];

export function Home({ locale }: { locale: Locale }) {
  const zh = locale === 'zh-CN';
  const otherLocale: Locale = zh ? 'en' : 'zh-CN';
  const { version, latestRelease } = projectInfo();
  const pageUrl = (slugs: string[], fallback: string) =>
    source.getPage(slugs, locale)?.url ?? fallback;
  const start = pageUrl(['zero-core', 'getting-started', 'installation'], '/docs/zero-core/getting-started/installation');
  const intro = pageUrl(['zero-core', 'getting-started'], '/docs/zero-core/getting-started');
  const adoption = pageUrl(['zero-core', 'getting-started', 'progressive-adoption'], '/docs/zero-core/getting-started/progressive-adoption');
  const guides = pageUrl(['zero-core', 'guides'], '/docs/zero-core/guides');
  const api = pageUrl(['zero-core', 'api-reference'], '/docs/zero-core/api-reference');
  const database = pageUrl(['zero-database'], '/docs/zero-database');
  const examples = pageUrl(['zero-core', 'cookbook'], '/docs/zero-core/cookbook');
  const migration = pageUrl(['zero-core', 'guides', 'migration-from-ultitools'], '/docs/zero-core/guides/migration-from-ultitools');
  const latestReleaseUrl = latestRelease
    ? source.getPage(['zero-core', 'development', 'releases', latestRelease], locale)?.url
    : undefined;
  const tabLabels = zh ? ['命令', '配置', 'Folia 执行'] : ['Command', 'Config', 'Folia execution'];
  const modules = docsModules.flatMap((module) => {
    const page = source.getPage([module.id], locale);
    return page ? [{ text: module.title, url: page.url, description: module.description[locale] }] : [];
  });

  const links = [
    { type: 'main' as const, text: zh ? '快速入门' : 'Getting Started', url: intro },
    { type: 'main' as const, text: zh ? '开发指南' : 'Guides', url: guides },
    { type: 'main' as const, text: 'API', url: api },
    { type: 'main' as const, text: 'Zero Database', url: database },
    { type: 'main' as const, text: zh ? 'English' : '简体中文', url: localize('/', otherLocale) },
  ];

  return (
    <HomeLayout {...baseOptions(locale)} links={links}>
      <main className="mx-auto w-full max-w-6xl px-6 pb-16">
        <section className="grid grid-cols-1 items-center gap-10 py-14 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-fd-muted-foreground">
              <span className="rounded-full border bg-fd-card px-3 py-1 font-mono text-xs">
                {version} · {zh ? '实验性' : 'experimental'}
              </span>
              <span>Java 25 · Paper 26.3 · Folia</span>
              {latestRelease && latestReleaseUrl && (
                <Link href={latestReleaseUrl} className="underline underline-offset-4">
                  {zh ? '发布说明' : 'Release notes'}
                </Link>
              )}
            </div>
            <h1 className="mt-6 text-balance text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
              {zh ? '用 Zero 开发 Paper 与 Folia 插件' : 'Build Paper and Folia plugins with Zero'}
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-fd-muted-foreground">
              {zh
                ? '一套面向 Paper 与 Folia 插件的类型安全工具箱：命令、配置、消息、物品、界面、数据与运行时。每个插件拥有自己的实例，不需要伴随插件、全局注册表或额外的运行时依赖。'
                : 'A typed toolkit for Paper and Folia plugins: commands, configuration, messages, items, UI, data and runtime. Each plugin owns its own instance — no companion plugin, global registry or extra runtime dependencies.'}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3 text-sm font-medium">
              <Link href={start} className="rounded-lg bg-fd-primary px-5 py-3 text-fd-primary-foreground hover:opacity-90">
                {zh ? '创建第一个插件' : 'Build your first plugin'}
              </Link>
              <Link href={adoption} className="rounded-lg border bg-fd-card px-5 py-3 hover:bg-fd-accent">
                {zh ? '接入现有插件' : 'Adopt in an existing plugin'}
              </Link>
              <Link href={guides} className="px-2 py-3 text-fd-muted-foreground hover:text-fd-foreground">
                {zh ? '浏览开发指南' : 'Browse the guides'} →
              </Link>
            </div>
          </div>
          <div className="min-w-0 max-w-full">
            <div className="min-w-0 max-w-full overflow-x-auto pb-1">
              <Tabs items={tabLabels}>
                <Tab value={tabLabels[0]}>
                  <ServerCodeBlock code={commandExample} lang="java" codeblock={{ title: 'HelloCommand.java' }} />
                </Tab>
                <Tab value={tabLabels[1]}>
                  <ServerCodeBlock code={configExample} lang="java" codeblock={{ title: 'ShopConfig.java' }} />
                </Tab>
                <Tab value={tabLabels[2]}>
                  <ServerCodeBlock code={foliaExample} lang="java" codeblock={{ title: 'ProfileLoader.java' }} />
                </Tab>
              </Tabs>
            </div>
            <p className="mt-4 text-sm text-fd-muted-foreground">
              <code>/hello Alex</code> → <strong>Hello, Alex!</strong>{' · '}
              <Link className="underline underline-offset-4" href={pageUrl(['zero-core', 'getting-started', 'first-plugin'], '/docs/zero-core/getting-started/first-plugin')}>
                {zh ? '从 YAML 读取问候语' : 'Load this greeting from YAML'}
              </Link>
            </p>
          </div>
        </section>

        <section className="border-t pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{zh ? '从入门到上线' : 'From first command to production'}</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                {zh ? '按当前任务选择起点。' : 'Pick the path that matches what you are doing now.'}
              </p>
            </div>
            <Link href={intro} className="text-sm text-fd-primary underline-offset-4 hover:underline">
              {zh ? '查看全部入口' : 'See all starting points'}
            </Link>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[
              { title: zh ? '新建插件' : 'New plugin', body: zh ? '用 Maven Shade 或 Paper libraries 打包，运行第一个命令。' : 'Package with Maven Shade or Paper libraries and run your first command.', href: start, cta: zh ? '开始构建' : 'Start building' },
              { title: zh ? '接入现有插件' : 'Existing JavaPlugin', body: zh ? '保留原有生命周期，只声明需要的命令、配置或服务。' : 'Keep your lifecycle and declare only the commands, configs or services you need.', href: adoption, cta: zh ? '渐进接入' : 'Adopt incrementally' },
              { title: zh ? '使用 SQL 或 MongoDB' : 'Use SQL or MongoDB', body: zh ? '用显式迁移接入可选数据库后端，替代内置 JSON 存储。' : 'Add the optional database artifact with explicit migrations instead of the JSON store.', href: database, cta: 'Zero Database' },
              { title: zh ? '从 UltiTools 迁移' : 'Coming from UltiTools', body: zh ? '逐项对照注解与 API，规划数据迁移和验证步骤。' : 'Map annotations and APIs, then plan a safe data migration and verification.', href: migration, cta: zh ? '迁移指南' : 'Migration guide' },
            ].map((item) => (
              <Link key={item.href} href={item.href} className="group flex flex-col rounded-xl border bg-fd-card p-5 transition-colors hover:bg-fd-accent">
                <h3 className="font-medium">{item.title}<span className="float-end text-fd-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden>→</span></h3>
                <p className="mt-2 flex-1 text-sm leading-6 text-fd-muted-foreground">{item.body}</p>
                <span className="mt-4 text-xs font-medium text-fd-primary">{item.cta}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold">{zh ? '文档模块' : 'Documentation modules'}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {modules.map((module) => (
              <Link key={module.url} href={module.url} className="rounded-xl border bg-fd-card p-5 transition-colors hover:bg-fd-accent">
                <h3 className="font-medium">{module.text}<span className="float-end" aria-hidden>→</span></h3>
                <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">{module.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-semibold">{zh ? '核心能力' : 'What Zero covers'}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const href = source.getPage(feature.href, locale)?.url ?? pageUrl(feature.href, '#');
              return (
                <Link key={feature.href.join('/')} href={href} className="rounded-xl border bg-fd-card p-5 transition-colors hover:bg-fd-accent">
                  <h3 className="font-medium">{feature.title[locale]}</h3>
                  <p className="mt-2 text-sm leading-6 text-fd-muted-foreground">{feature.description[locale]}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">{zh ? '按功能查找指南' : 'Find a guide by feature'}</h2>
              <p className="mt-1 text-sm text-fd-muted-foreground">
                {zh ? '每篇指南都配有 API 参考和可运行示例。' : 'Every guide pairs working examples with the API reference.'}
              </p>
            </div>
            <Link href={guides} className="text-sm text-fd-primary underline-offset-4 hover:underline">
              {zh ? '全部指南' : 'All guides'} →
            </Link>
          </div>
          <div className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {featuredGuides.map(([slug]) => {
              const page = source.getPage(['zero-core', 'guides', slug], locale);
              if (!page) return null;
              return (
                <Link key={slug} href={page.url} className="border-b py-4 text-sm hover:text-fd-primary">
                  <h3 className="font-medium">{page.data.title}</h3>
                  <p className="mt-1 leading-6 text-fd-muted-foreground">{page.data.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-12 grid gap-4 rounded-xl border bg-fd-card p-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <h2 className="text-lg font-semibold">{zh ? `当前版本 ${version}` : `Current release: ${version}`}</h2>
            <p className="mt-1 text-sm leading-6 text-fd-muted-foreground">
              {zh
                ? '公共 API 在 1.0 之前仍属实验性。升级前请查看发布说明、弃用记录和兼容性策略。'
                : 'The public API is experimental before 1.0. Review release notes, the upgrade ledger and the compatibility policy before upgrading.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            {latestReleaseUrl && (
              <Link href={latestReleaseUrl} className="rounded-lg border bg-fd-background px-4 py-2 hover:bg-fd-accent">
                {zh ? '发布说明' : 'Release notes'}
              </Link>
            )}
            <Link href={pageUrl(['zero-core', 'development', 'deprecation'], '/docs/zero-core/development/deprecation')} className="rounded-lg border bg-fd-background px-4 py-2 hover:bg-fd-accent">
              {zh ? '升级记录' : 'Upgrade ledger'}
            </Link>
            <Link href={pageUrl(['zero-core', 'advanced', 'compatibility'], '/docs/zero-core/advanced/compatibility')} className="rounded-lg border bg-fd-background px-4 py-2 hover:bg-fd-accent">
              {zh ? '兼容性策略' : 'Compatibility'}
            </Link>
          </div>
        </section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t pt-6 text-sm text-fd-muted-foreground">
          <p>
            {zh
              ? 'Zero 采用 MIT 许可证。面向 Paper 26.3 与 Folia，需要 Java 25。'
              : 'Zero is MIT licensed. Targets Paper 26.3 and Folia on Java 25.'}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href={api} className="hover:text-fd-foreground">{zh ? 'API 参考' : 'API reference'}</Link>
            <Link href={examples} className="hover:text-fd-foreground">{zh ? '示例与配方' : 'Examples'}</Link>
            <a href={githubUrl()} className="hover:text-fd-foreground">Zero</a>
            <a href="https://github.com/qianmo2233/Zero-Docs" className="hover:text-fd-foreground">Zero-Docs</a>
            <a href={githubUrl('/blob/main/LICENSE')} className="hover:text-fd-foreground">MIT</a>
          </div>
        </footer>
      </main>
    </HomeLayout>
  );
}
