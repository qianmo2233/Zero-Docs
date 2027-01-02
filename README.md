# ![Zero](docs/assets/zero.svg)

Bilingual documentation for the [Zero](https://github.com/qianmo2233/Zero) Java toolkit for Paper and Folia. Start a plugin or add one command to an existing project. Follow the guide from fundamentals to advanced topics, or search the public API by name.

[English documentation](https://qianmo2233.github.io/Zero-Docs/) · [简体中文文档](https://qianmo2233.github.io/Zero-Docs/zh-CN/)

| English | 简体中文 |
| --- | --- |
| [Introduction](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/) | [简介](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/getting-started/) |
| [New plugin](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/requirements/) | [新建插件](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/getting-started/requirements/) |
| [Existing plugin](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/progressive-adoption/) | [接入已有插件](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/getting-started/progressive-adoption/) |
| [Guide](https://qianmo2233.github.io/Zero-Docs/docs/guides/) | [指南导读](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/guides/) |
| [Zero in depth](https://qianmo2233.github.io/Zero-Docs/docs/concepts/) | [深入理解 Zero](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/concepts/) |
| [Example projects](https://qianmo2233.github.io/Zero-Docs/docs/examples/) | [完整示例](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/examples/) |
| [API reference](https://qianmo2233.github.io/Zero-Docs/docs/api/) | [API 参考](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/) |
| [Zero Core](https://qianmo2233.github.io/Zero-Docs/docs/api/zero-core/) | [Zero Core](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/zero-core/) |
| [Zero Database](https://qianmo2233.github.io/Zero-Docs/docs/api/zero-database/) | [Zero Database](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/zero-database/) |
| [Zero Ultraft](https://qianmo2233.github.io/Zero-Docs/docs/api/zero-ultraft/) | [Zero Ultraft](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/zero-ultraft/) |
| [Zero Particle](https://qianmo2233.github.io/Zero-Docs/docs/api/zero-particle/) | [Zero Particle](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/zero-particle/) |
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

The guide keeps existing 0.13.0 URLs while grouping chapters by learning stage. In the [type index](https://qianmo2233.github.io/Zero-Docs/docs/api/), try `@Arg` or `kernel.text.Arg` to distinguish the command annotation from the message argument.

新版指南按学习阶段安排目录，保留 0.13.0 的原有页面路径。在[类型索引](https://qianmo2233.github.io/Zero-Docs/zh-CN/docs/api/)中输入 `@Arg` 或 `kernel.text.Arg`，可以分别找到命令注解和消息参数。
