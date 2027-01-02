# Zero 文档归属清单

## 0.13.0 学习顺序与原网址

最新版有 72 对文章。原有 68 对文章保留路径，新增 Zero Ultraft 与 Zero Particle 各自的模块概览和专题。下表按学习顺序列出中英文源文件。最后一列是相对于英文 `/docs/` 和中文 `/zh-CN/docs/` 的共同路径。导航配置见 [readingOrder](../website/docs.config.mjs)。

- 新建插件从环境准备、安装走到第一个插件。已有插件直接进入接入教程。两条路径共用「修改第一条命令」。
- [命令基础](../website/content/docs/zh-CN/%28latest%29/guides/commands.mdx)保留异步命令入口。完整异步导出示例移到[任务调度](../website/content/docs/zh-CN/%28latest%29/guides/scheduling.mdx)的 `#async-commands`。
- 作用域归入「深入理解 Zero」。容量和兼容性归入「最佳实践」。这些变化只影响阅读顺序。
- API 索引由 [公开类型清单](../reference/api-index.json)生成。15 个专题按 Zero Core、Zero Database、Zero Ultraft、Zero Particle 并列分组。原版配方和静态图形仍归 Core，两个旧章节书签可继续访问。

| 分组 | 中文 | English | 页面路径 |
| --- | --- | --- | --- |
| 开始 | [简介](../website/content/docs/zh-CN/%28latest%29/getting-started/index.mdx) | [Introduction](../website/content/docs/en/%28latest%29/getting-started/index.mdx) | `getting-started` |
| 开始 | [新建插件前的准备](../website/content/docs/zh-CN/%28latest%29/getting-started/requirements.mdx) | [Create a plugin: prerequisites](../website/content/docs/en/%28latest%29/getting-started/requirements.mdx) | `getting-started/requirements` |
| 开始 | [安装并打包 Zero](../website/content/docs/zh-CN/%28latest%29/getting-started/installation.md) | [Install and package Zero](../website/content/docs/en/%28latest%29/getting-started/installation.md) | `getting-started/installation` |
| 开始 | [创建第一个插件](../website/content/docs/zh-CN/%28latest%29/getting-started/first-plugin.md) | [Create your first plugin](../website/content/docs/en/%28latest%29/getting-started/first-plugin.md) | `getting-started/first-plugin` |
| 开始 | [接入已有插件](../website/content/docs/zh-CN/%28latest%29/getting-started/progressive-adoption.mdx) | [Add Zero to an existing plugin](../website/content/docs/en/%28latest%29/getting-started/progressive-adoption.mdx) | `getting-started/progressive-adoption` |
| 开始 | [修改第一条命令](../website/content/docs/zh-CN/%28latest%29/getting-started/next-steps.mdx) | [After your first command](../website/content/docs/en/%28latest%29/getting-started/next-steps.mdx) | `getting-started/next-steps` |
| 基础 | [指南导读](../website/content/docs/zh-CN/%28latest%29/guides/index.mdx) | [How to use the guide](../website/content/docs/en/%28latest%29/guides/index.mdx) | `guides` |
| 基础 | [注册命令](../website/content/docs/zh-CN/%28latest%29/guides/commands.mdx) | [Register a command](../website/content/docs/en/%28latest%29/guides/commands.mdx) | `guides/commands` |
| 基础 | [校验并重载 YAML](../website/content/docs/zh-CN/%28latest%29/guides/configuration.mdx) | [Validate and reload YAML](../website/content/docs/en/%28latest%29/guides/configuration.mdx) | `guides/configuration` |
| 基础 | [发送本地化消息](../website/content/docs/zh-CN/%28latest%29/guides/messages.mdx) | [Send localized messages](../website/content/docs/en/%28latest%29/guides/messages.mdx) | `guides/messages` |
| 基础 | [监听一次或持续响应事件](../website/content/docs/zh-CN/%28latest%29/guides/listeners.mdx) | [Handle an event once or repeatedly](../website/content/docs/en/%28latest%29/guides/listeners.mdx) | `guides/listeners` |
| 深入理解 Zero | [Zero 如何运行插件](../website/content/docs/zh-CN/%28latest%29/concepts/index.mdx) | [How Zero runs your plugin](../website/content/docs/en/%28latest%29/concepts/index.mdx) | `concepts` |
| 深入理解 Zero | [激活与关闭](../website/content/docs/zh-CN/%28latest%29/concepts/lifecycle.mdx) | [Activation and shutdown](../website/content/docs/en/%28latest%29/concepts/lifecycle.mdx) | `concepts/lifecycle` |
| 深入理解 Zero | [依赖解析](../website/content/docs/zh-CN/%28latest%29/concepts/dependency-injection.mdx) | [Dependency resolution](../website/content/docs/en/%28latest%29/concepts/dependency-injection.mdx) | `concepts/dependency-injection` |
| 深入理解 Zero | [选择插件入口](../website/content/docs/zh-CN/%28latest%29/concepts/platform-and-access-modes.mdx) | [Choose a plugin entry point](../website/content/docs/en/%28latest%29/concepts/platform-and-access-modes.mdx) | `concepts/platform-and-access-modes` |
| 深入理解 Zero | [判断操作的线程归属](../website/content/docs/zh-CN/%28latest%29/concepts/runtime-and-threading.mdx) | [Who owns this operation?](../website/content/docs/en/%28latest%29/concepts/runtime-and-threading.mdx) | `concepts/runtime-and-threading` |
| 深入理解 Zero | [失败与兼容性](../website/content/docs/zh-CN/%28latest%29/concepts/errors-and-api-stability.mdx) | [Failures and compatibility](../website/content/docs/en/%28latest%29/concepts/errors-and-api-stability.mdx) | `concepts/errors-and-api-stability` |
| 深入理解 Zero | [结束会话并释放资源](../website/content/docs/zh-CN/%28latest%29/guides/scopes.mdx) | [Close a session cleanly](../website/content/docs/en/%28latest%29/guides/scopes.mdx) | `guides/scopes` |
| 游戏交互 | [渲染与保存物品](../website/content/docs/zh-CN/%28latest%29/guides/items.mdx) | [Render and persist items](../website/content/docs/en/%28latest%29/guides/items.mdx) | `guides/items` |
| 游戏交互 | [构建交互菜单](../website/content/docs/zh-CN/%28latest%29/guides/menus-and-dialogs.mdx) | [Build an interactive menu](../website/content/docs/en/%28latest%29/guides/menus-and-dialogs.mdx) | `guides/menus-and-dialogs` |
| 游戏交互 | [切换玩家背包](../website/content/docs/zh-CN/%28latest%29/guides/scoped-inventories.md) | [Switch player inventories](../website/content/docs/en/%28latest%29/guides/scoped-inventories.md) | `guides/scoped-inventories` |
| 游戏交互 | [注册合成配方](../website/content/docs/zh-CN/%28latest%29/guides/recipes.md) | [Register crafting recipes](../website/content/docs/en/%28latest%29/guides/recipes.md) | `guides/recipes` |
| 游戏交互 | [绑定设备配方](../website/content/docs/zh-CN/%28latest%29/guides/machines.md) | [Bind recipes to machines](../website/content/docs/en/%28latest%29/guides/machines.md) | `guides/machines` |
| 游戏交互 | [绘制粒子与编排动画](../website/content/docs/zh-CN/%28latest%29/guides/particles.mdx) | [Draw and animate particles](../website/content/docs/en/%28latest%29/guides/particles.mdx) | `guides/particles` |
| 数据管理 | [数据与存储](../website/content/docs/zh-CN/%28latest%29/guides/data/index.mdx) | [Store plugin data](../website/content/docs/en/%28latest%29/guides/data/index.mdx) | `guides/data` |
| 数据管理 | [连接数据库](../website/content/docs/zh-CN/%28latest%29/guides/data/backends.md) | [Connect a database](../website/content/docs/en/%28latest%29/guides/data/backends.md) | `guides/data/backends` |
| 数据管理 | [执行表结构迁移](../website/content/docs/zh-CN/%28latest%29/guides/data/migrations.md) | [Apply a schema migration](../website/content/docs/en/%28latest%29/guides/data/migrations.md) | `guides/data/migrations` |
| 数据管理 | [筛选与分页查询](../website/content/docs/zh-CN/%28latest%29/guides/data/queries.md) | [Filter and page results](../website/content/docs/en/%28latest%29/guides/data/queries.md) | `guides/data/queries` |
| 数据管理 | [事务与持久性](../website/content/docs/zh-CN/%28latest%29/guides/data/limits.md) | [Transactions and durability](../website/content/docs/en/%28latest%29/guides/data/limits.md) | `guides/data/limits` |
| 进阶主题 | [安排周期任务](../website/content/docs/zh-CN/%28latest%29/guides/scheduling.mdx) | [Schedule recurring work](../website/content/docs/en/%28latest%29/guides/scheduling.mdx) | `guides/scheduling` |
| 进阶主题 | [在 Folia 上调度任务](../website/content/docs/zh-CN/%28latest%29/guides/folia.mdx) | [Run work on Folia](../website/content/docs/en/%28latest%29/guides/folia.mdx) | `guides/folia` |
| 进阶主题 | [用信号刷新界面](../website/content/docs/zh-CN/%28latest%29/guides/signals.mdx) | [Refresh a view when state changes](../website/content/docs/en/%28latest%29/guides/signals.mdx) | `guides/signals` |
| 进阶主题 | [选择附近玩家](../website/content/docs/zh-CN/%28latest%29/guides/selection.mdx) | [Select nearby players](../website/content/docs/en/%28latest%29/guides/selection.mdx) | `guides/selection` |
| 进阶主题 | [接入适配器](../website/content/docs/zh-CN/%28latest%29/guides/adapters.mdx) | [Connect an adapter](../website/content/docs/en/%28latest%29/guides/adapters.mdx) | `guides/adapters` |
| 进阶主题 | [包装平台实现](../website/content/docs/zh-CN/%28latest%29/guides/platforms.mdx) | [Wrap a platform](../website/content/docs/en/%28latest%29/guides/platforms.mdx) | `guides/platforms` |
| 最佳实践 | [测试插件](../website/content/docs/zh-CN/%28latest%29/guides/testing.mdx) | [Test a plugin](../website/content/docs/en/%28latest%29/guides/testing.mdx) | `guides/testing` |
| 最佳实践 | [容量规划](../website/content/docs/zh-CN/%28latest%29/api/capacity.mdx) | [Capacity planning](../website/content/docs/en/%28latest%29/api/capacity.mdx) | `api/capacity` |
| 最佳实践 | [兼容性与限制](../website/content/docs/zh-CN/%28latest%29/api/compatibility.mdx) | [Compatibility and limits](../website/content/docs/en/%28latest%29/api/compatibility.md) | `api/compatibility` |
| 最佳实践 | [排错与诊断](../website/content/docs/zh-CN/%28latest%29/troubleshooting/index.mdx) | [Troubleshooting](../website/content/docs/en/%28latest%29/troubleshooting/index.mdx) | `troubleshooting` |
| 最佳实践 | [排查首次启动](../website/content/docs/zh-CN/%28latest%29/troubleshooting/first-run.mdx) | [Diagnose startup](../website/content/docs/en/%28latest%29/troubleshooting/first-run.mdx) | `troubleshooting/first-run` |
| 最佳实践 | [从失败中恢复](../website/content/docs/zh-CN/%28latest%29/troubleshooting/errors.mdx) | [Recover from a failure](../website/content/docs/en/%28latest%29/troubleshooting/errors.mdx) | `troubleshooting/errors` |
| 最佳实践 | [错误码目录](../website/content/docs/zh-CN/%28latest%29/troubleshooting/codes.mdx) | [Error codes](../website/content/docs/en/%28latest%29/troubleshooting/codes.mdx) | `troubleshooting/codes` |
| 示例与参考 | [完整示例](../website/content/docs/zh-CN/%28latest%29/examples/index.mdx) | [Example projects](../website/content/docs/en/%28latest%29/examples/index.mdx) | `examples` |
| 示例与参考 | [Zero Demo](../website/content/docs/zh-CN/%28latest%29/examples/demo.mdx) | [Zero Demo](../website/content/docs/en/%28latest%29/examples/demo.md) | `examples/demo` |
| 示例与参考 | [Zero Plain](../website/content/docs/zh-CN/%28latest%29/examples/plain.mdx) | [Zero Plain](../website/content/docs/en/%28latest%29/examples/plain.md) | `examples/plain` |
| 示例与参考 | [Paper libraries](../website/content/docs/zh-CN/%28latest%29/examples/libraries.mdx) | [Paper libraries](../website/content/docs/en/%28latest%29/examples/libraries.md) | `examples/libraries` |
| 示例与参考 | [合成消耗与工具耐久](../website/content/docs/zh-CN/%28latest%29/examples/ultraft.mdx) | [Crafting costs and tool wear](../website/content/docs/en/%28latest%29/examples/ultraft.mdx) | `examples/ultraft` |
| 示例与参考 | [运行粒子示例](../website/content/docs/zh-CN/%28latest%29/examples/particles.md) | [Run the particle demo](../website/content/docs/en/%28latest%29/examples/particles.md) | `examples/particles` |
| 示例与参考 | [API 参考](../website/content/docs/zh-CN/%28latest%29/api/index.mdx) | [API reference](../website/content/docs/en/%28latest%29/api/index.mdx) | `api` |
| 示例与参考 | [Zero Core](../website/content/docs/zh-CN/%28latest%29/api/zero-core/index.mdx) | [Zero Core](../website/content/docs/en/%28latest%29/api/zero-core/index.mdx) | `api/zero-core` |
| 示例与参考 | [入口与构建器](../website/content/docs/zh-CN/%28latest%29/api/zero-core/entry.mdx) | [Entry points](../website/content/docs/en/%28latest%29/api/zero-core/entry.mdx) | `api/zero-core/entry` |
| 示例与参考 | [命令接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/commands.mdx) | [Commands](../website/content/docs/en/%28latest%29/api/zero-core/commands.mdx) | `api/zero-core/commands` |
| 示例与参考 | [配置接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/configuration.mdx) | [Configuration](../website/content/docs/en/%28latest%29/api/zero-core/configuration.mdx) | `api/zero-core/configuration` |
| 示例与参考 | [消息与文本](../website/content/docs/zh-CN/%28latest%29/api/zero-core/messages.mdx) | [Messages and text](../website/content/docs/en/%28latest%29/api/zero-core/messages.mdx) | `api/zero-core/messages` |
| 示例与参考 | [物品与配方接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/items.mdx) | [Items and recipes](../website/content/docs/en/%28latest%29/api/zero-core/items.mdx) | `api/zero-core/items` |
| 示例与参考 | [静态粒子图形](../website/content/docs/zh-CN/%28latest%29/api/zero-core/particles.mdx) | [Static particle shapes](../website/content/docs/en/%28latest%29/api/zero-core/particles.mdx) | `api/zero-core/particles` |
| 示例与参考 | [仓储与查询接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/data.mdx) | [Repository and query](../website/content/docs/en/%28latest%29/api/zero-core/data.mdx) | `api/zero-core/data` |
| 示例与参考 | [菜单与对话框接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/ui.mdx) | [Menus and dialogs](../website/content/docs/en/%28latest%29/api/zero-core/ui.mdx) | `api/zero-core/ui` |
| 示例与参考 | [运行时服务](../website/content/docs/zh-CN/%28latest%29/api/zero-core/runtime.mdx) | [Runtime services](../website/content/docs/en/%28latest%29/api/zero-core/runtime.mdx) | `api/zero-core/runtime` |
| 示例与参考 | [执行上下文](../website/content/docs/zh-CN/%28latest%29/api/zero-core/execution.mdx) | [Execution contexts](../website/content/docs/en/%28latest%29/api/zero-core/execution.mdx) | `api/zero-core/execution` |
| 示例与参考 | [信号接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/signals.mdx) | [Signals](../website/content/docs/en/%28latest%29/api/zero-core/signals.mdx) | `api/zero-core/signals` |
| 示例与参考 | [选择器接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/selection.mdx) | [Selections](../website/content/docs/en/%28latest%29/api/zero-core/selection.mdx) | `api/zero-core/selection` |
| 示例与参考 | [Zero Database](../website/content/docs/zh-CN/%28latest%29/api/zero-database/index.mdx) | [Zero Database](../website/content/docs/en/%28latest%29/api/zero-database/index.mdx) | `api/zero-database` |
| 示例与参考 | [后端与迁移接口](../website/content/docs/zh-CN/%28latest%29/api/zero-database/database.mdx) | [Backends and migrations](../website/content/docs/en/%28latest%29/api/zero-database/database.mdx) | `api/zero-database/database` |
| 示例与参考 | [Zero Ultraft](../website/content/docs/zh-CN/%28latest%29/api/zero-ultraft/index.mdx) | [Zero Ultraft](../website/content/docs/en/%28latest%29/api/zero-ultraft/index.mdx) | `api/zero-ultraft` |
| 示例与参考 | [配方规则与自动合成](../website/content/docs/zh-CN/%28latest%29/api/zero-ultraft/recipes.mdx) | [Recipe rules and machines](../website/content/docs/en/%28latest%29/api/zero-ultraft/recipes.mdx) | `api/zero-ultraft/recipes` |
| 示例与参考 | [Zero Particle](../website/content/docs/zh-CN/%28latest%29/api/zero-particle/index.mdx) | [Zero Particle](../website/content/docs/en/%28latest%29/api/zero-particle/index.mdx) | `api/zero-particle` |
| 示例与参考 | [动画与播放控制](../website/content/docs/zh-CN/%28latest%29/api/zero-particle/animations.mdx) | [Animation and playback](../website/content/docs/en/%28latest%29/api/zero-particle/animations.mdx) | `api/zero-particle/animations` |
| 示例与参考 | [升级与迁移](../website/content/docs/zh-CN/%28latest%29/migration/index.mdx) | [Upgrades and migration](../website/content/docs/en/%28latest%29/migration/index.mdx) | `migration` |
| 示例与参考 | [迁移 UltiTools 模块](../website/content/docs/zh-CN/%28latest%29/migration/ultitools.mdx) | [Port an UltiTools module](../website/content/docs/en/%28latest%29/migration/ultitools.md) | `migration/ultitools` |
| 示例与参考 | [版本与变更记录](../website/content/docs/zh-CN/%28latest%29/migration/changes.mdx) | [Version history](../website/content/docs/en/%28latest%29/migration/changes.mdx) | `migration/changes` |
| 示例与参考 | [升级 Zero](../website/content/docs/zh-CN/%28latest%29/migration/upgrade.mdx) | [Upgrade Zero](../website/content/docs/en/%28latest%29/migration/upgrade.mdx) | `migration/upgrade` |

## 0.11.0 迁移记录

0.11.0 的改写以 Zero-Docs 的 `bbe61dd` 和 Zero 的 `b1aa974` 为起点。旧目录名只用于核查内容去向。新版不创建历史跳转。

### 维护边界

- 面向读者的文章在 Zero-Docs 中英文目录各维护一份。站点首页和搜索入口指向同一组页面。类型目录的事实来自 Zero 的 API 索引。
- Zero 保留 Java 示例、技术契约、错误码、发布记录、[维护者发布清单](https://github.com/qianmo2233/Zero/blob/main/docs/release-checklist.md)和配方测试记录。[站点手册](../website/README.md)留在文档仓库。最新版不再发布构建说明、架构规则、仓库树、基准报告、贡献者目录和 ADR。
- `docs/quickstart*` 的五个文件示例分布在安装和第一个插件两篇中。`docs/database*` 按连接、表结构迁移、查询与事务限制拆分。`docs/cookbook.md` 的完整工程进入实战案例，短片段由对应功能指南承接。合成配方与 UltiTools 迁移在新目录内直接维护。
- 原「贡献与项目」面向读者的内容由错误码、新版本记录和升级指南承接。技术选型和平台约束由概念与参考页承接。0.10.0 按原模块导航读取原文件，不参与改写。

### 原 60 对常规页面

| 原主题 | English | 简体中文 |
| --- | --- | --- |
| `zero-core/advanced/compatibility` | [Compatibility and limits](../website/content/docs/en/%28latest%29/api/compatibility.md) | [兼容性与限制](../website/content/docs/zh-CN/%28latest%29/api/compatibility.mdx) |
| `zero-core/advanced/custom-platform` | [Wrap a platform](../website/content/docs/en/%28latest%29/guides/platforms.mdx) | [包装平台实现](../website/content/docs/zh-CN/%28latest%29/guides/platforms.mdx) |
| `zero-core/advanced/folia-and-regions` | [Run work on Folia](../website/content/docs/en/%28latest%29/guides/folia.mdx) | [在 Folia 上调度任务](../website/content/docs/zh-CN/%28latest%29/guides/folia.mdx) |
| `zero-core/advanced/index` | [Technical reference](../website/content/docs/en/%28latest%29/api/index.mdx) | [技术参考](../website/content/docs/zh-CN/%28latest%29/api/index.mdx) |
| `zero-core/advanced/performance-and-capacity` | [Capacity planning](../website/content/docs/en/%28latest%29/api/capacity.mdx) | [容量规划](../website/content/docs/zh-CN/%28latest%29/api/capacity.mdx) |
| `zero-core/advanced/spi-and-adapters` | [Connect an adapter](../website/content/docs/en/%28latest%29/guides/adapters.mdx) | [接入适配器](../website/content/docs/zh-CN/%28latest%29/guides/adapters.mdx) |
| `zero-core/api-reference/commands` | [Commands](../website/content/docs/en/%28latest%29/api/zero-core/commands.mdx) | [命令接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/commands.mdx) |
| `zero-core/api-reference/configuration` | [Configuration](../website/content/docs/en/%28latest%29/api/zero-core/configuration.mdx) | [配置接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/configuration.mdx) |
| `zero-core/api-reference/data` | [Repository and query](../website/content/docs/en/%28latest%29/api/zero-core/data.mdx) | [仓储与查询接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/data.mdx) |
| `zero-core/api-reference/entry` | [Entry points](../website/content/docs/en/%28latest%29/api/zero-core/entry.mdx) | [入口与构建器](../website/content/docs/zh-CN/%28latest%29/api/zero-core/entry.mdx) |
| `zero-core/api-reference/execution` | [Execution contexts](../website/content/docs/en/%28latest%29/api/zero-core/execution.mdx) | [执行上下文](../website/content/docs/zh-CN/%28latest%29/api/zero-core/execution.mdx) |
| `zero-core/api-reference/index` | [Zero Core](../website/content/docs/en/%28latest%29/api/zero-core/index.mdx) | [Zero Core](../website/content/docs/zh-CN/%28latest%29/api/zero-core/index.mdx) |
| `zero-core/api-reference/items` | [Items and recipes](../website/content/docs/en/%28latest%29/api/zero-core/items.mdx) | [物品与配方接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/items.mdx) |
| `zero-core/api-reference/messages` | [Messages and text](../website/content/docs/en/%28latest%29/api/zero-core/messages.mdx) | [消息与文本](../website/content/docs/zh-CN/%28latest%29/api/zero-core/messages.mdx) |
| `zero-core/api-reference/runtime` | [Runtime services](../website/content/docs/en/%28latest%29/api/zero-core/runtime.mdx) | [运行时服务](../website/content/docs/zh-CN/%28latest%29/api/zero-core/runtime.mdx) |
| `zero-core/api-reference/selection` | [Selections](../website/content/docs/en/%28latest%29/api/zero-core/selection.mdx) | [选择器接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/selection.mdx) |
| `zero-core/api-reference/signals` | [Signals](../website/content/docs/en/%28latest%29/api/zero-core/signals.mdx) | [信号接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/signals.mdx) |
| `zero-core/api-reference/ui` | [Menus and dialogs](../website/content/docs/en/%28latest%29/api/zero-core/ui.mdx) | [菜单与对话框接口](../website/content/docs/zh-CN/%28latest%29/api/zero-core/ui.mdx) |
| `zero-core/cookbook/index` | [Example projects](../website/content/docs/en/%28latest%29/examples/index.mdx) | [实战案例](../website/content/docs/zh-CN/%28latest%29/examples/index.mdx) |
| `zero-core/cookbook/libraries-sample` | [Paper libraries](../website/content/docs/en/%28latest%29/examples/libraries.md) | [Paper libraries](../website/content/docs/zh-CN/%28latest%29/examples/libraries.mdx) |
| `zero-core/cookbook/plain-plugin-sample` | [Zero Plain](../website/content/docs/en/%28latest%29/examples/plain.md) | [Zero Plain](../website/content/docs/zh-CN/%28latest%29/examples/plain.mdx) |
| `zero-core/cookbook/sample-plugin` | [Zero Demo](../website/content/docs/en/%28latest%29/examples/demo.md) | [Zero Demo](../website/content/docs/zh-CN/%28latest%29/examples/demo.mdx) |
| `zero-core/core-concepts/dependency-injection` | [Dependency resolution](../website/content/docs/en/%28latest%29/concepts/dependency-injection.mdx) | [依赖解析](../website/content/docs/zh-CN/%28latest%29/concepts/dependency-injection.mdx) |
| `zero-core/core-concepts/errors-and-api-stability` | [Failures and compatibility](../website/content/docs/en/%28latest%29/concepts/errors-and-api-stability.mdx) | [失败与兼容性](../website/content/docs/zh-CN/%28latest%29/concepts/errors-and-api-stability.mdx) |
| `zero-core/core-concepts/index` | [Core concepts](../website/content/docs/en/%28latest%29/concepts/index.mdx) | [核心概念](../website/content/docs/zh-CN/%28latest%29/concepts/index.mdx) |
| `zero-core/core-concepts/layers-and-slices` | [Choose a plugin entry point](../website/content/docs/en/%28latest%29/concepts/platform-and-access-modes.mdx) | [选择插件入口](../website/content/docs/zh-CN/%28latest%29/concepts/platform-and-access-modes.mdx) |
| `zero-core/core-concepts/lifecycle` | [Activation and shutdown](../website/content/docs/en/%28latest%29/concepts/lifecycle.mdx) | [激活与关闭](../website/content/docs/zh-CN/%28latest%29/concepts/lifecycle.mdx) |
| `zero-core/core-concepts/platform-and-access-modes` | [Choose a plugin entry point](../website/content/docs/en/%28latest%29/concepts/platform-and-access-modes.mdx) | [选择插件入口](../website/content/docs/zh-CN/%28latest%29/concepts/platform-and-access-modes.mdx) |
| `zero-core/core-concepts/runtime-and-threading` | [Who owns this operation?](../website/content/docs/en/%28latest%29/concepts/runtime-and-threading.mdx) | [判断操作的线程归属](../website/content/docs/zh-CN/%28latest%29/concepts/runtime-and-threading.mdx) |
| `zero-core/getting-started/first-plugin` | [Build HelloZero](../website/content/docs/en/%28latest%29/getting-started/first-plugin.md) | [创建第一个插件](../website/content/docs/zh-CN/%28latest%29/getting-started/first-plugin.md) |
| `zero-core/getting-started/index` | [Getting started](../website/content/docs/en/%28latest%29/getting-started/index.mdx) | [快速入门](../website/content/docs/zh-CN/%28latest%29/getting-started/index.mdx) |
| `zero-core/getting-started/installation` | [Install and package Zero](../website/content/docs/en/%28latest%29/getting-started/installation.md) | [安装并打包 Zero](../website/content/docs/zh-CN/%28latest%29/getting-started/installation.md) |
| `zero-core/getting-started/next-steps` | [After your first command](../website/content/docs/en/%28latest%29/getting-started/next-steps.mdx) | [从第一条命令继续](../website/content/docs/zh-CN/%28latest%29/getting-started/next-steps.mdx) |
| `zero-core/getting-started/progressive-adoption` | [Add Zero to a JavaPlugin](../website/content/docs/en/%28latest%29/getting-started/progressive-adoption.mdx) | [接入已有 JavaPlugin](../website/content/docs/zh-CN/%28latest%29/getting-started/progressive-adoption.mdx) |
| `zero-core/getting-started/requirements` | [Check your environment](../website/content/docs/en/%28latest%29/getting-started/requirements.mdx) | [检查开发环境](../website/content/docs/zh-CN/%28latest%29/getting-started/requirements.mdx) |
| `zero-core/getting-started/troubleshooting` | [Diagnose startup](../website/content/docs/en/%28latest%29/troubleshooting/first-run.mdx) | [排查首次启动](../website/content/docs/zh-CN/%28latest%29/troubleshooting/first-run.mdx) |
| `zero-core/guides/commands` | [Register a command](../website/content/docs/en/%28latest%29/guides/commands.mdx) | [注册命令](../website/content/docs/zh-CN/%28latest%29/guides/commands.mdx) |
| `zero-core/guides/configuration` | [Validate and reload YAML](../website/content/docs/en/%28latest%29/guides/configuration.mdx) | [校验并重载 YAML](../website/content/docs/zh-CN/%28latest%29/guides/configuration.mdx) |
| `zero-core/guides/data` | [Store plugin data](../website/content/docs/en/%28latest%29/guides/data/index.mdx) | [数据与存储](../website/content/docs/zh-CN/%28latest%29/guides/data/index.mdx) |
| `zero-core/guides/errors` | [Recover from a failure](../website/content/docs/en/%28latest%29/troubleshooting/errors.mdx) | [从失败中恢复](../website/content/docs/zh-CN/%28latest%29/troubleshooting/errors.mdx) |
| `zero-core/guides/index` | [Development guides](../website/content/docs/en/%28latest%29/guides/index.mdx) | [开发指南](../website/content/docs/zh-CN/%28latest%29/guides/index.mdx) |
| `zero-core/guides/items` | [Render and persist items](../website/content/docs/en/%28latest%29/guides/items.mdx) | [渲染与保存物品](../website/content/docs/zh-CN/%28latest%29/guides/items.mdx) |
| `zero-core/guides/listeners` | [Handle an event once or repeatedly](../website/content/docs/en/%28latest%29/guides/listeners.mdx) | [监听一次或持续响应事件](../website/content/docs/zh-CN/%28latest%29/guides/listeners.mdx) |
| `zero-core/guides/menus-and-dialogs` | [Build an interactive menu](../website/content/docs/en/%28latest%29/guides/menus-and-dialogs.mdx) | [构建交互菜单](../website/content/docs/zh-CN/%28latest%29/guides/menus-and-dialogs.mdx) |
| `zero-core/guides/messages` | [Send localized messages](../website/content/docs/en/%28latest%29/guides/messages.mdx) | [发送本地化消息](../website/content/docs/zh-CN/%28latest%29/guides/messages.mdx) |
| `zero-core/guides/migration-from-ultitools` | [Port an UltiTools module](../website/content/docs/en/%28latest%29/migration/ultitools.md) | [迁移 UltiTools 模块](../website/content/docs/zh-CN/%28latest%29/migration/ultitools.mdx) |
| `zero-core/guides/query-dsl` | [Filter and page results](../website/content/docs/en/%28latest%29/guides/data/queries.md) | [筛选与分页查询](../website/content/docs/zh-CN/%28latest%29/guides/data/queries.md) |
| `zero-core/guides/recipes` | [Register crafting recipes](../website/content/docs/en/%28latest%29/guides/recipes.md) | [注册合成配方](../website/content/docs/zh-CN/%28latest%29/guides/recipes.md) |
| `zero-core/guides/scheduling` | [Schedule recurring work](../website/content/docs/en/%28latest%29/guides/scheduling.mdx) | [安排周期任务](../website/content/docs/zh-CN/%28latest%29/guides/scheduling.mdx) |
| `zero-core/guides/scopes` | [Close a session cleanly](../website/content/docs/en/%28latest%29/guides/scopes.mdx) | [结束会话并释放资源](../website/content/docs/zh-CN/%28latest%29/guides/scopes.mdx) |
| `zero-core/guides/selection` | [Select nearby players](../website/content/docs/en/%28latest%29/guides/selection.mdx) | [选择附近玩家](../website/content/docs/zh-CN/%28latest%29/guides/selection.mdx) |
| `zero-core/guides/signals` | [Refresh a view when state changes](../website/content/docs/en/%28latest%29/guides/signals.mdx) | [用信号刷新界面](../website/content/docs/zh-CN/%28latest%29/guides/signals.mdx) |
| `zero-core/guides/testing` | [Test a plugin](../website/content/docs/en/%28latest%29/guides/testing.mdx) | [测试插件](../website/content/docs/zh-CN/%28latest%29/guides/testing.mdx) |
| `zero-core/index` | [Getting started](../website/content/docs/en/%28latest%29/getting-started/index.mdx) | [快速入门](../website/content/docs/zh-CN/%28latest%29/getting-started/index.mdx) |
| `zero-database/api-reference/database` | [Backends and migrations](../website/content/docs/en/%28latest%29/api/zero-database/database.mdx) | [后端与迁移接口](../website/content/docs/zh-CN/%28latest%29/api/zero-database/database.mdx) |
| `zero-database/api-reference/index` | [Database API](../website/content/docs/en/%28latest%29/api/zero-database/index.mdx) | [数据库 API](../website/content/docs/zh-CN/%28latest%29/api/zero-database/index.mdx) |
| `zero-database/guides/backends` | [Connect a database](../website/content/docs/en/%28latest%29/guides/data/backends.md) | [连接数据库](../website/content/docs/zh-CN/%28latest%29/guides/data/backends.md) |
| `zero-database/guides/limits` | [Transactions and durability](../website/content/docs/en/%28latest%29/guides/data/limits.md) | [事务与持久性](../website/content/docs/zh-CN/%28latest%29/guides/data/limits.md) |
| `zero-database/guides/migrations` | [Apply a schema migration](../website/content/docs/en/%28latest%29/guides/data/migrations.md) | [执行表结构迁移](../website/content/docs/zh-CN/%28latest%29/guides/data/migrations.md) |
| `zero-database/index` | [Connect a database](../website/content/docs/en/%28latest%29/guides/data/backends.md) | [连接数据库](../website/content/docs/zh-CN/%28latest%29/guides/data/backends.md) |

### 新设栏目、案例与从贡献区转入的内容

| 归属 | English | 简体中文 |
| --- | --- | --- |
| `examples/ultraft` | [Crafting costs and tool wear](../website/content/docs/en/%28latest%29/examples/ultraft.mdx) | [合成消耗与工具耐久](../website/content/docs/zh-CN/%28latest%29/examples/ultraft.mdx) |
| `migration/changes` | [Version history](../website/content/docs/en/%28latest%29/migration/changes.mdx) | [版本与变更记录](../website/content/docs/zh-CN/%28latest%29/migration/changes.mdx) |
| `migration` | [Upgrades and migration](../website/content/docs/en/%28latest%29/migration/index.mdx) | [升级与迁移](../website/content/docs/zh-CN/%28latest%29/migration/index.mdx) |
| `migration/upgrade` | [Upgrade Zero](../website/content/docs/en/%28latest%29/migration/upgrade.mdx) | [升级 Zero](../website/content/docs/zh-CN/%28latest%29/migration/upgrade.mdx) |
| `troubleshooting/codes` | [Error codes](../website/content/docs/en/%28latest%29/troubleshooting/codes.mdx) | [错误码目录](../website/content/docs/zh-CN/%28latest%29/troubleshooting/codes.mdx) |
| `troubleshooting` | [Troubleshooting](../website/content/docs/en/%28latest%29/troubleshooting/index.mdx) | [排错与诊断](../website/content/docs/zh-CN/%28latest%29/troubleshooting/index.mdx) |
