---
title: "ADR-0025: Public nested types join the API index, budget and catalog"
description: "from 0.10.0 the API index records public nested types as well as top-level types. kernel/api contract packages contribute public nested types (builders, registration handles, failure records, value variants) with @since, Javadoc and status; the index uses a separate budget of 100 top-level types and 40 nested public types, reports both counts and rejects public types in unassigned packages. The website catalog and the documentation describe both budgets."
---
<!-- Generated from reference/docs/adr/0025-nested-api-budget.md -->

> English summary: from `0.10.0` the API index records public nested types as well as top-level
> types. `kernel`/`api` contract packages contribute public nested types (builders, registration
> handles, failure records, value variants) with `@since`, Javadoc and status; the index uses a
> separate budget of **100 top-level types** and **40 nested public types**, reports both counts and
> rejects public types in unassigned packages. The website catalog and the documentation describe
> both budgets.

- 状态：accepted
- 日期：2026-12-16
- 决策者：API owner / architecture owner
- 关联：`docs/zero-design.md` §3.6、§6.2、§6.8、§6.10；ADR-0010；ADR-0012；`ARCH-Z07`、`GOV-Z02`

## 背景

`ADR-0010` 把公共类型预算定为 100，`ApiIndexTest` 与 `compatibility/api-index.json` 只统计
**顶层** 公共类型；`0.9.0` 的索引因此显示 94/100，看起来仍有余量。`0.10.0` 审计（AUD-GOV-04、
AUD-GOV-11、AUD-GOV-14）用源码扫描发现：

1. 实际公开面约 121 个类型：95 个顶层类型之外还有约 26 个公开嵌套类型，例如
   `ItemSpec.Builder`、`Form.TextField`/`Form.Option`、`Menu.Builder`、`Query.Condition`、
   `ZeroScope.Registration`/`ZeroScope.Failure`、`CommandInstaller.Registration`、
   `SignalScope.Failure`、`AsyncValue.Loading`/`Data`/`Error`。它们出现在公共签名、Javadoc 和
   使用示例中，但索引、预算与网站 catalog 都看不到。
2. 26 个嵌套类型中有 16 个没有 `@since`、3 个没有任何 Javadoc；`ApiIndexTest` 的
   `@since`/Javadoc/预算规则完全覆盖不到它们。
3. `ApiIndex` 明确接受 `unassigned` 层/切片的公共类型，使一个公开类型可以既逃过架构规则又
   被当作公共 API 索引。
4. 网站 `sync-docs.mjs` 的类型目录与「Uncatalogued public types」检查都以索引为准，因此
   catalog 声称「所有公共类型」却只有 95 个顶层条目。

继续只统计顶层类型等于把约 26 个真实公共契约排除在兼容性承诺之外，并让「100 个类型」的
预算数字失去意义；把全部 121 个类型塞进同一个 100 预算则会立即超限，无法区分顶层契约与
构造器细节的增长。需要一次明确的政策变更。

## 决策

1. **索引覆盖公开嵌套类型。** `compatibility/api-index.json` 从 `schemaVersion` 2 起同时记录
   `kernel` 与 `api` 中非 `.internal` 包的公开顶层类型和公开嵌套类型。每个条目保留现有字段
   （`name`、`simpleName`、`kind`、`package`、`layer`、`slice`、`status`、`since`、`source`），
   嵌套条目增加 `enclosing`，`simpleName` 使用点号形式（例如 `ItemSpec.Builder`）。
   非公开类型、`.internal` 包中的类型、以及实现模块（`data`/`bukkit`/`paper-platform`/
   `bootstrap`）的类型不计入。
2. **两个独立预算。** 顶层类型上限保持 **100**；新增嵌套公开类型上限 **40**。索引根对象报告
   `topLevelTypeCount`、`nestedTypeCount`、`maxTopLevelTypes`、`maxNestedTypes`；
   `typeCount` 等于两者之和（`0.10.0` 为 95 + 26 = 121）。任一预算超限都使 `ApiIndexTest` 失败。
   这样顶层契约的增长和构造器/句柄细节的增长分别可见，不会互相掩盖。
3. **嵌套类型同样需要文档契约。** 每个公开嵌套类型必须有 Javadoc、`@since` 和 API 状态，
   与顶层类型一致；缺失或不合法时 `ApiIndexTest` 失败。`@since` 不得晚于当前基线版本。
4. **拒绝未归属包。** `kernel`/`api` 中不属于任何已映射层或切片的生产包不再被当作公共 API
   接受；`ApiIndex.collect` 视为违规，架构规则与 `ApiIndexTest` 同步失败。新增公开类型必须
   落在已声明的 contract 包中。
5. **网站与文档使用同一口径。** 网站生成的类型目录（`website/scripts/sync-docs.mjs`）同时
   覆盖顶层与嵌套类型；`api-reference/index.mdx`、`COMPATIBILITY.md` §2、`CHANGELOG.md` 与
   0.10.0 发布说明写明双预算；`rules.md` 的 `ARCH-Z07` 状态与 `current-tree.md` 的 API 索引
   说明同步更新。
6. **不改变运行时与发布形态。** 本决策只改索引、预算、门禁与文档；不新增模块、端口、切片或
   受控平台类型，不改变任何公共类型的方法签名。

## 后果

- 正面：公共 API 的「100 个类型」预算终于对应真实公开面；嵌套类型获得 `@since`、Javadoc 和
  兼容性状态，网站 catalog 不再漏掉 `ItemSpec.Builder`、`ZeroScope.Failure` 等核心类型。
- 正面：两个预算分开，顶层契约与 builder/handle 细节的增长各自可见；`0.10.0` 的 95/100 和
  26/40 都在限制内，给 1.0 前留出明确的剩余空间。
- 正面：拒绝 `unassigned` 包消除了「公开但不受架构规则约束」的盲区。
- 负面：新增一个公开嵌套类型现在也要走 API 审查并消耗预算；`ApiIndexTest` 的失败信息需要
  同时指出预算类别和 `enclosing`，维护成本略增。
- 负面：索引 schema 升到 2，任何直接读取 `compatibility/api-index.json` 的外部脚本必须
  适配新增字段（旧字段仍保留，读取 `types` 的脚本通常无需改动）。
- 中性：不改变 Maven 坐标、模块图、JAR 内容或运行时行为；`0.10.0` 的发布物与 `0.9.0`
  保持相同的单构件形态。

## 替代方案

- **只保留顶层预算，公开承诺明确写「仅顶层类型」。** 改动最小，但 26 个真实公共嵌套类型
  仍没有 `@since`/Javadoc/兼容性状态，网站 catalog 继续漏项；等于把审计发现的问题写进文档
  而不是修复。
- **把 121 个类型全部计入一个 100 预算。** 立即超限，且让顶层契约与 builder 细节争用同一
  额度；需要先做一次破坏性裁剪，与 0.10.0 的兼容目标冲突。
- **只为嵌套类型生成 catalog，不设预算、不要求 `@since`/Javadoc。** 网页看起来完整，但
  门禁仍无法阻止公开嵌套面无序增长，治标不治本。
- **把嵌套类型全部改为顶层类型。** 会显著扩大顶层公共面并把构造器细节提升为独立契约，
  与 ADR-0010 的预算意图相反。

## 复核日期

2027-06-30（与下一次公共 API 盘点和 1.0 准入复核同步；若两个预算之一接近上限，先复核是否
需要拆分类型，而不是提高上限）。
