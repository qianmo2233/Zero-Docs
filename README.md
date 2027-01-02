# ![Zero](docs/assets/zero.svg)

Bilingual documentation for the [Zero](https://github.com/qianmo2233/Zero) Java toolkit for Paper and Folia. Use the task guides to build a plugin and the module reference to look up a contract.

[English documentation](https://qianmo2233.github.io/Zero-Docs/) · [简体中文文档](https://qianmo2233.github.io/Zero-Docs/zh-CN/)

| English | 简体中文 |
| --- | --- |
| [Getting started](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/) | [快速入门](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/getting-started/) |
| [Development guides](https://qianmo2233.github.io/Zero-Docs/docs/guides/) | [开发指南](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/guides/) |
| [Core concepts](https://qianmo2233.github.io/Zero-Docs/docs/concepts/) | [核心概念](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/concepts/) |
| [Example projects](https://qianmo2233.github.io/Zero-Docs/docs/examples/) | [实战案例](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/examples/) |
| [Technical reference](https://qianmo2233.github.io/Zero-Docs/docs/api/) | [技术参考](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/) |
| [Troubleshooting](https://qianmo2233.github.io/Zero-Docs/docs/troubleshooting/) | [排错与诊断](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/troubleshooting/) |
| [Upgrades and migration](https://qianmo2233.github.io/Zero-Docs/docs/migration/) | [升级与迁移](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/migration/) |

## Zero 0.13.0

[Download the GitHub release](https://github.com/qianmo2233/Zero/releases/tag/0.13.0) · [Upgrade from 0.12.0](https://qianmo2233.github.io/Zero-Docs/docs/migration/upgrade/) · [升级说明](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/migration/upgrade/)

- [Draw and animate particles](https://qianmo2233.github.io/Zero-Docs/docs/guides/particles/) · [绘制粒子与编排动画](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/guides/particles/)
- [Switch player inventories](https://qianmo2233.github.io/Zero-Docs/docs/guides/scoped-inventories/) · [切换玩家背包](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/guides/scoped-inventories/)
- [Bind recipes to machines](https://qianmo2233.github.io/Zero-Docs/docs/guides/machines/) · [绑定设备配方](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/guides/machines/)

## Edit the site · 参与编写

Use the [writing guide](authoring/README.md), [templates](authoring/templates/), [terminology](authoring/terms.md) and [review checklist](authoring/review.md).
Update both [English](website/content/docs/en/%28latest%29/) and [简体中文](website/content/docs/zh-CN/%28latest%29/) in the same change.
See the [content inventory](authoring/inventory.md) for what moved and the [0.13.0 verification notes](authoring/verification-0.13.0.md) for tested environments and limits.

Use Node.js 24 and the pnpm version in [package.json](website/package.json).

```sh
cd website
pnpm install --frozen-lockfile
pnpm dev
```

[Build, test and archive](website/README.md) · [Framework contribution guide](https://github.com/qianmo2233/Zero/blob/main/CONTRIBUTING.md) · [MIT](LICENSE)

**URL change.** The latest site uses task paths. Old module-first links and bookmarks may stop working. The 0.10.0 archive keeps its original paths.

**网址变更。** 最新版按任务组织网址，旧版模块入口和章节书签可能失效。0.10.0 历史归档保留原有路径。
