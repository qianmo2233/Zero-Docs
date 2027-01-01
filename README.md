# ![Zero](docs/assets/zero.svg)

<div align="center">

**Documentation for the [Zero](https://github.com/qianmo2233/Zero) Java toolkit for Paper and Folia**

[![Docs](https://github.com/qianmo2233/Zero-Docs/actions/workflows/docs.yml/badge.svg?branch=main)](https://github.com/qianmo2233/Zero-Docs/actions/workflows/docs.yml)

[English quick start](docs/quickstart.md) · [中文快速开始](docs/quickstart.zh-CN.md) · [Website development](website/README.md) · [MIT](LICENSE)

</div>

## Find a guide · 查找文档

| Topic | English | 简体中文 |
| :--- | :--- | :--- |
| HelloZero | [Build your first plugin](docs/quickstart.md) | [创建第一个插件](docs/quickstart.zh-CN.md) |
| JavaPlugin | [Adopt Zero incrementally][adopt] | [接入现有插件][adopt-zh] |
| Zero Core | [Guides][guides] · [API reference][api] | [开发指南][guides-zh] · [API 参考][api-zh] |
| Custom recipes | [Core and Ultraft](reference/docs/recipes.md) | [自定义配方](reference/docs/recipes.zh-CN.md) |
| Zero Database | [Storage and migrations](docs/database.md) | [数据存储与迁移](docs/database.zh-CN.md) |
| UltiTools | [Migration guide](docs/migration/ultitools.md) | [迁移指南][migration-zh] |

[Zero 0.11.0](https://github.com/qianmo2233/Zero/releases/tag/0.11.0) is available on GitHub only. Install it locally and shade it into your plugin.
Browse the [English site](https://qianmo2233.github.io/Zero-Docs/) or [中文文档](https://qianmo2233.github.io/Zero-Docs/zh-CN/).

## Preview the site

Use Node.js 24 and the pnpm version in [package.json](website/package.json). A clone of this
repository is enough to build the site. The Java project and a running Minecraft server are optional.

```bash
cd website
pnpm install --frozen-lockfile
pnpm dev
```

Open [English](http://localhost:3000/) or [简体中文](http://localhost:3000/zh-CN/).
Run `pnpm types:check` and `pnpm build` before submitting changes. The export check verifies
page links, redirects, anchors, search results and the public type catalogs.

## Where changes belong

- **Zero-Docs** owns [tutorials](docs/), the [bilingual articles](website/content/docs/),
  navigation, search and the Pages workflow. See the [site guide](website/README.md) for archiving and deployment.
- **[Zero](https://github.com/qianmo2233/Zero)** owns the library, examples, compatibility policy,
  API index, architecture decisions and release notes. Edit those files in Zero.
- **[reference/](reference/)** is a generated snapshot of the inputs used for published pages.
  To update it, run `pnpm import:zero /path/to/Zero` from `website/`, review the diff, then rebuild.
  The import checks the HelloZero tutorial against the example and resolves each public type to a Java source path.

[adopt]: website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx
[adopt-zh]: website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/progressive-adoption.mdx
[guides]: website/content/docs/en/%28latest%29/zero-core/guides/index.mdx
[guides-zh]: website/content/docs/zh-CN/%28latest%29/zero-core/guides/index.mdx
[api]: website/content/docs/en/%28latest%29/zero-core/api-reference/index.mdx
[api-zh]: website/content/docs/zh-CN/%28latest%29/zero-core/api-reference/index.mdx
[migration-zh]: website/content/docs/zh-CN/%28latest%29/zero-core/guides/migration-from-ultitools.mdx
