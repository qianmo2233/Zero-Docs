# 0.13.0 文档站验收记录

2027-01-02，依据 [Zero 0.13.0](https://github.com/qianmo2233/Zero/tree/0.13.0) 和 Zero-Docs 的 `bb1ccc4` 快照。使用 JDK 25、Node.js 26.11.1、pnpm 10.33.0 进行本地验证。GitHub Actions 使用 Node.js 24。此版本仅在 GitHub 发布。

## 文档与构建

| 检查 | 结果 |
| --- | --- |
| 归档 | 从独立的 0.12.0 干净检出运行 `pnpm docs:archive 0.12.0`，中英文各 76 个文件。此前的 0.10.0 和 0.11.0 归档未改动。 |
| 导入 | `pnpm import:zero` 同步 17 份记录和 181 个公开类型，核对 HelloZero 的 5 个源文件。 |
| 正文 | 68 对中英文文章、13 组 API 目录、每种语言 47 个错误码。补充粒子指南、API、示例、查询窗口和命令参数顺序说明。 |
| 自动检查 | `pnpm types:check` 通过，`pnpm test:content` 拒绝 20 个异常样例。以 `/Zero-Docs` 为前缀的 `pnpm build` 检查了 622 个 HTML 页面、33,388 条链接和中英文搜索。 |
| 浏览器 | Chrome 桌面英文页和 390 像素宽的中文移动页均可搜索到 `EditablePlayback`。切换语言保留粒子指南，切换到没有该页的 0.12.0 则进入旧版快速入门。中文移动端可从侧边栏找到粒子指南。 |
| 示例 | 粒子指南和 API 的四段 Java 代码在两种语言中一致。补齐外围类型与回调上下文后，使用发布附件编译通过。六个示例和 JMH 冒烟测试均成功。 |

## 实服范围

Paper 26.3 build 258 和 Folia 26.3 build 31 都输出了 `ZERO-SMOKE OK` 和 `ZERO-PARTICLE OK`，随后正常停服。
控制台覆盖单次绘制、指令解析、时间线、未加载区块边界、取消和远端目标。没有玩家连接，未验证客户端画面。
分页修复有自动化测试，未另行部署外部 MySQL、PostgreSQL 或 MongoDB 服务。
