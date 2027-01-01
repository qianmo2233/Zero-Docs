# 0.11.0 文档归属清单

本次改写以 Zero-Docs 的 `bbe61dd` 和 Zero 的 `b1aa974` 为起点。旧目录名只用于核查内容去向。新版不创建历史跳转。

## 维护边界

- 面向读者的文章在 Zero-Docs 中英文目录各维护一份。站点首页和搜索入口指向同一组页面。类型目录的事实来自 Zero 的 API 索引。
- Zero 保留 Java 示例、技术契约、错误码、发布记录、[维护者发布清单](https://github.com/qianmo2233/Zero/blob/main/docs/release-checklist.md)和配方测试记录。[站点手册](../website/README.md)留在文档仓库。最新版不再发布构建说明、架构规则、仓库树、基准报告、贡献者目录和 ADR。
- `docs/quickstart*` 的五个文件示例分布在安装和第一个插件两篇中。`docs/database*` 按连接、表结构迁移、查询与事务限制拆分。`docs/cookbook.md` 的完整工程进入实战案例，短片段由对应功能指南承接。合成配方与 UltiTools 迁移在新目录内直接维护。
- 原「贡献与项目」面向读者的内容由错误码、新版本记录和升级指南承接。技术选型和平台约束由概念与参考页承接。0.10.0 按原模块导航读取原文件，不参与改写。

## 原 60 对常规页面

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

## 新设栏目、案例与从贡献区转入的内容

| 归属 | English | 简体中文 |
| --- | --- | --- |
| `examples/ultraft` | [Crafting costs and tool wear](../website/content/docs/en/%28latest%29/examples/ultraft.mdx) | [合成消耗与工具耐久](../website/content/docs/zh-CN/%28latest%29/examples/ultraft.mdx) |
| `migration/changes` | [Version history](../website/content/docs/en/%28latest%29/migration/changes.mdx) | [版本与变更记录](../website/content/docs/zh-CN/%28latest%29/migration/changes.mdx) |
| `migration` | [Upgrades and migration](../website/content/docs/en/%28latest%29/migration/index.mdx) | [升级与迁移](../website/content/docs/zh-CN/%28latest%29/migration/index.mdx) |
| `migration/upgrade` | [Upgrade Zero](../website/content/docs/en/%28latest%29/migration/upgrade.mdx) | [升级 Zero](../website/content/docs/zh-CN/%28latest%29/migration/upgrade.mdx) |
| `troubleshooting/codes` | [Error codes](../website/content/docs/en/%28latest%29/troubleshooting/codes.mdx) | [错误码目录](../website/content/docs/zh-CN/%28latest%29/troubleshooting/codes.mdx) |
| `troubleshooting` | [Troubleshooting](../website/content/docs/en/%28latest%29/troubleshooting/index.mdx) | [排错与诊断](../website/content/docs/zh-CN/%28latest%29/troubleshooting/index.mdx) |
