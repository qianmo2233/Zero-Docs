---
title: "ADR-0026: 0.10.0 audit-remediation disposition of the over-design findings"
description: "0.10.0 keeps the four-layer/eight-slice single-artifact architecture, the DI container and registration ledger, ExecutionService/SelectionService (explicit Folia ownership), the signal core, ZeroScope, item data components and the ZeroListener compatibility API. It converges the duplicated scheduling/cleanup/task-handle layers, splits ItemSpec, unifies the platform-type allowlist, makes the QA self-tests per-rule, indexes public nested types (ADR-0025) and turns release facts into gates. The two JSON codecs stay for slice isolation but are hardened and contract-tested; YAML write-back becomes structured/block-aware; the remaining overlapping runtime ownership models are recorded as intentional API surface and future consolidation items. No public type is removed in 0.10.0."
---
<!-- Generated from reference/docs/adr/0026-audit-remediation-and-overdesign.md -->

> English summary: `0.10.0` keeps the four-layer/eight-slice single-artifact architecture, the DI
> container and registration ledger, `ExecutionService`/`SelectionService` (explicit Folia
> ownership), the signal core, `ZeroScope`, item data components and the `ZeroListener` compatibility
> API. It converges the duplicated scheduling/cleanup/task-handle layers, splits `ItemSpec`, unifies
> the platform-type allowlist, makes the QA self-tests per-rule, indexes public nested types
> (ADR-0025) and turns release facts into gates. The two JSON codecs stay for slice isolation but are
> hardened and contract-tested; YAML write-back becomes structured/block-aware; the remaining
> overlapping runtime ownership models are recorded as intentional API surface and future
> consolidation items. No public type is removed in `0.10.0`.

- 状态：accepted
- 日期：2026-12-16
- 决策者：architecture owner / maintainer
- 关联：`docs/zero-design.md` §0.3、§3.4、§3.5、§3.8、§4.5、§7.1、§8.5；ADR-0012；ADR-0013；ADR-0022；ADR-0023；ADR-0024；ADR-0025；`GOV-Z02`、`GOV-Z05`

## 背景

`0.10.0` 审计（`audit/AUDIT-REPORT.md`、findings 05 的 GOV-12/13/14 与各流的 OD 表）在确认
正确性缺陷之外，还指出三组"过度设计"信号：

1. **治理与重复。** 约 2,932 行 QA 测试（17.3% 测试代码）与 52/540 个测试用于门禁自身；
   两个 250 行级 JSON codec 逐字重复（`api/item/Json.java` 与 `data/internal/Json.java`）；
   平台类型 allowlist 在两处手抄 18 项；文档与生成内容约 31.7k 行，而生产代码约 23.0k 行。
2. **运行时所有权模型重叠。** runtime 切片 9,520 行（41% 生产代码）上同时存在
   `RegistrationLedger`、`ExecutionService`、`Handle#execute`、`ZeroScope`、临时监听器和
   `SignalScope` 六种生命周期/所有权表达；`AsyncSignal`/`AsyncValue` 只在自身包内被使用。
3. **物品切片逼近上限。** `api/item` 2,010 行，`ItemSpec` 597/600 行，render 优先级五阶段，
   快照新增多个字段。

这些信号是 0.10.0 发布前必须明确处置的：要么收敛，要么记录为有意接受的 API 面和后续收敛项。
如果只是把审计报告放进仓库而不作决定，下一版会在同一处继续增长。

## 决策

1. **保留架构主干，不重写。** 四层八切片、单发布构件、DI 容器 + 扫描器 + 注册台账、
   `command`/`config`/`data`/`ui` 等切片边界、零运行时依赖、`PublishArtifactIT` 的构件纪律
   保持。审计确认当前树在既有规则下干净，问题在门禁强度与事实漂移，而不是分层错误。
2. **保留显式 Folia 所有权 API。** `ExecutionService`、`SelectionService`、`Handle#execute`
   和 `SignalScope` 继续作为产品能力存在；Folia 的区域/实体边界不能通过合并成一个隐式
   跳转 API 来"简化"。相关线程契约继续写在 API 参考与 Folia 指南中。
3. **保留 `ZeroScope` 与物品组件。** ADR-0024 的资源作用域与 ADR-0023 的 typed item
   components 是 0.10.0 的功能主线，保留并完成；物品实现通过拆分 `ItemSpecDraft`/
   `ItemSnapshotReader` 等内部 helper 控制 600 行上限，不改变公开签名。
4. **保留 `ZeroListener`/`AsyncSignal`/`AsyncValue` 公开 API。** 0.9.0 的临时监听器与异步
   信号 API 不删除、不标 deprecated；`AsyncSignal`/`AsyncValue` 当前只有信号切片内部与文档
   消费者，是否在 1.0 收敛为单一类型记录为 1.0 前评估项，而不是在本版做源不兼容改动。
5. **收敛实现层重复，而不收敛公开面。** `ScopeScheduler` 的门控包装、逆序清理逻辑、任务
   handle 的取消/回收语义统一到单个实现；QA 自测按规则使用独立 fixture；平台类型 allowlist
   改为单一来源并由 index/测试共同消费。公开 API 不变，因此不需要迁移条目。
6. **索引与门禁纳入嵌套类型。** ADR-0025 把公开嵌套类型纳入 API 索引与预算（100 顶层 +
   40 嵌套），并拒绝未归属包；网站目录与发布事实由门禁校验，减少手工复制数字。
7. **保留两份 JSON codec，但必须同步加固。** `api/item` 与 `data/internal` 的 codec 因
   ADR-0001/ADR-0007 的切片隔离不能互相 `.internal` 导入，公开 helper 又会扩大 API 面；
   因此保留两份实现，但两份都必须支持 64 位整数精度、拒绝非有限值、限制嵌套深度/大小，并
   由共享契约测试（同一套输入/输出断言）验证行为一致。若未来出现第三个消费者，再评估
   kernel 内部共享 codec（需要 ADR）。
8. **YAML 写回改为结构化/行块感知。** `YamlConfigWriter` 不再用正则逐行索引；写回支持
   块序列、块标量、引号键、4 空格缩进、扁平点号键与注释保留，字符串/列表按 YAML 标量规则
   引用。保留逐行未知键与注释的能力，同时以 round-trip 测试锁定支持的构造范围。
9. **记录剩余所有权模型为有意 API 面。** `Zero.close()` + scope、临时监听器、执行上下文、
   handle 与 signal scope 的重叠仍是公开设计的一部分；在 1.0 前评估"一个作用域拥有动态资源，
   组件生命周期拥有长生命周期资源"的统一规则，并在 `debt.md`/发布说明中记录取舍，而不是
   在本版做破坏性合并。
10. **发布事实由门禁而非人工保持。** 版本、API 索引计数、ADR 枚举、示例/quickstart 版本与
    release notes 的存在性由 `DocumentationConsistencyTest`/`RepositoryPolicyTest`/QA 门禁
    校验；文档侧只保留"一处事实、链接引用"的写法。

## 后果

- 正面：0.10.0 不因审计而做大爆炸重写，交付主线（scopes、item components）保持；公开 API
  在 0.x 内稳定，不引入与审计无关的源不兼容。
- 正面：实现层的重复被收敛，代码行数与维护成本下降，但公开面不缩水；API 预算的双口径让
  顶层契约与 builder 细节各自可见。
- 正面：两份 JSON codec 在保留切片隔离的同时获得一致的加固与契约测试；YAML 写回不再靠
  未文档化的行格式假设。
- 负面：`AsyncSignal`/`AsyncValue` 与六种所有权模型继续存在，1.0 前仍需一次 API 评估；
  两份 codec 仍会随格式演进同步修改（契约测试只能降低漂移，不能消除重复）。
- 负面：YAML 结构化写回比正则替换复杂，必须维护 round-trip 测试矩阵；超出支持范围的
  YAML 构造需要给出明确错误而不是静默写坏。
- 中性：不新增模块、切片、端口或控制平台类型；发布坐标、JAR 形态与服务器基线不变。

## 替代方案

- **按审计建议做大裁剪：合并执行/信号/作用域、删除 `AsyncSignal`/`AsyncValue`、把 JSON
  codec 移入 kernel。** 能显著减少代码，但会移除 0.9.0 的公开 API 或新增跨切片依赖，
  与 0.10.0 的兼容目标冲突，且需要多轮 ADR 与迁移。
- **只出审计报告、不处置。** 审计的价值就无法落地；下一版会在同一处继续增长，发布事实也
  仍然靠人工同步。
- **把两份 JSON codec 合到公开 `zero-api` helper。** 会新增公共类型并让数据切片依赖 item
  切片（或反向），破坏 ADR-0001/ADR-0007 的边界；除非放弃切片隔离，否则不成立。
- **为所有重叠所有权 API 立即建立统一超类型。** 会扩大公共面并制造第六种抽象；1.0 前的
  评估更适合在保持兼容的前提下进行。

## 复核日期

2027-06-30（与 1.0 准入复核同步：评估 `AsyncSignal`/`AsyncValue` 与所有权模型收敛，检查两份
JSON codec 的契约测试覆盖，并复核 API 双预算使用率）。
