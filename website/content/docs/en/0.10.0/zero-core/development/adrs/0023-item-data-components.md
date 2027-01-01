---
title: "ADR-0023: Item specs expose Paper data components as typed, snapshot-safe fields"
description: "ItemSpec gains typed data-component fields (tri-state glint, enchantments, tooltip hiding, modern custom model data), component remove/reset, value equality and an amount range of 1..99; the two new controlled platform types are Enchantment and CustomModelData, and raw data(...) components stay runtime-only."
---
<!-- Generated from reference/docs/adr/0023-item-data-components.md -->

> English summary: `ItemSpec` gains typed data-component fields (tri-state glint, enchantments,
> tooltip hiding, modern custom model data), component `remove`/`reset`, value equality and an
> amount range of 1..99; the two new controlled platform types are `Enchantment` and
> `CustomModelData`, and raw `data(...)` components stay runtime-only.

- 状态：accepted
- 日期：2026-12-15
- 决策者：item owner / API owner / maintainer
- 关联：`docs/zero-design.md` §5.7、§3.7；ADR-0003；ADR-0008；ADR-0017；ADR-0020；`ARCH-Z09`、`ARCH-Z19`

## 背景

`docs/zero-design.md` §5.7 把物品描述定义为「材质、数量、名称、lore、模型、发光、隐藏 tooltip、
数据组件、marker」，但 `0.9.0` 的实现只覆盖其中一部分：

1. 受控组件表只有 6 个 valued 组件与 1 个 flag；其它组件必须走 `ItemSpec.Builder#data(...)`，
   而 raw 组件**不入 JSON 快照**，`Items.read` 无法回读（`ARCH-Z19` 的既有承诺）。
2. 发光由 `UNBREAKING` 附魔 + `HIDE_ENCHANTS` 伪造，而不是 `minecraft:enchantment_glint_override`
   数据组件；附魔、tooltip 隐藏、现代 `custom_model_data` 没有 typed 入口。
3. 没有组件移除/重置、没有 `equals/hashCode`、数量上限是 1..64，低于
   `minecraft:max_stack_size` 组件的 1..99 范围。

Paper 26.3 已用 Data Components 取代物品 NBT。UltiTools 7.6 的物品描述也改成了 typed 字段 +
component patch，证明「typed 字段 + 通用逃生口」是插件作者的日常形态。物品切片因此需要一次受控
的公共面决策，而不是继续扩大 raw 逃生口。

两条硬约束决定了实现方式：

1. ADR-0003 的平台类型清单是封闭的，typed 字段若引用 `Enchantment` 或 `CustomModelData` 必须
   写 ADR 并更新 API 索引与签名扫描。
2. 公开类型预算为 100、当前 94；本批不新增顶层类型，只在 `ItemSpec`/`ItemSpec.Builder` 上加方法。

## 决策

1. **typed 数据组件字段。** `ItemSpec` 新增 `glint()`、`enchantments()`、`tooltipHidden()`、
   `hiddenComponents()`、`customModelDataComponent()`、`removedComponents()`、`resetComponents()`；
   `ItemSpec.Builder` 相应新增 `glint(Boolean)`、`enchant(...)`、`enchantments(...)`、
   `tooltipHidden(...)`、`hiddenComponents(...)`、`addHiddenComponent(...)`、
   `customModelDataComponent(...)`、`remove(...)`、`reset(...)`。`glow()` 保留为 `glint(true)`
   的简写。`customModelData(Integer)` 与 `data(...)` 保留，既有源码不破坏。
2. **渲染优先级。** `ItemMeta` 的名称/lore/legacy CMD → typed 组件 → 受控组件 → raw 组件 →
   `remove`/`reset`。后阶段覆盖前阶段；`remove` 映射 `ItemStack#unsetData`，`reset` 映射
   `ItemStack#resetData`。Builder 层面同一组件「最后一次赋值生效」：任何 setter 清掉该组件的
   remove/reset 记录，remove/reset 清掉对应的 typed 字段与受控/raw 条目。
   该规则包括空值形式：`glint(null)`、`enchantments(Map.of())`、`tooltipHidden(false)`、
   `hiddenComponents(List.of())`、`customModelData(null)`、`customModelDataComponent(null)`
   同样清掉先前的 remove/reset 记录。`customModelData(Integer)` 与
   `customModelDataComponent(CustomModelData)` 描述同一个组件，互斥且 last-write-wins：设置
   一个清除另一个；快照同时包含两者时按 legacy → modern 读取（现代优先）。
3. **快照增量。** typed 字段写入 JSON 快照（`glint`、`enchantments`、`tooltip`、
   `customModelDataComponent`、`removed`、`reset`）；legacy `glow` 继续写出以兼容旧读取方，
   读取时优先 `glint`。raw `data(...)` 仍然不入快照，`ARCH-Z19` 的「raw 组件排除」承诺不变，
   仅把规则措辞改为「typed/受控字段进入快照，raw 组件仍排除」。
   快照携带 `"version": 1`：缺少版本按 v1 读取，版本不是整数或大于 1 视为坏快照。已知字段
   严格校验类型（错误的 JSON 类型或整数字段出现小数即整体无效），未知 key 与未知注册表 key
   仍跳过以保持前向兼容；为便于拒绝恶意输入，codec 限制 64 层嵌套与 1 MiB 输入。非有限的
   modern CMD float 在 builder 与编码器双重拒绝，避免写出非法 JSON。
4. **两个受控平台类型。** 按 ADR-0003 的追加程序加入
   `org.bukkit.enchantments.Enchantment`（附魔键/值）与
   `io.papermc.paper.datacomponent.item.CustomModelData`（现代 CMD 值）。二者都是不可变注册表
   值或值接口，不携带服务器机制；同步更新 API 索引的 `platformTypes`、签名扫描白名单与
   `ARCH-Z09` 备注。清单从 16 项增至 18 项。
5. **注册表读取只读。** 快照回读通过 Paper 的 `RegistryAccess` 按 `RegistryKey.ENCHANTMENT` /
   `RegistryKey.DATA_COMPONENT_TYPE` 解析 key；未知 key 跳过（跨版本前向兼容），字段结构错误
   视为坏快照。它不是 `Bukkit.*` 静态调用，与既有 `Material.matchMaterial` 同属值查询。
6. **发光改由数据组件实现。** `glow()` 不再添加隐藏附魔，而是设置
   `ENCHANTMENT_GLINT_OVERRIDE=true`；这是行为变化，写入 CHANGELOG 与兼容性文档。旧快照的
   `glow:true` 继续读为 `glint=true`。
   `glow()`/`glint()` 返回渲染后实际生效的状态：typed `glint(...)` → 受控
   `ENCHANTMENT_GLINT_OVERRIDE` → raw `data(...)`，最后由 `remove`/`reset` 清零；raw 值仍不
   进入快照，`Items.read` 只恢复快照中的意图。
7. **数量与值语义。** `amount` 放宽到 1..99，与 `MAX_STACK_SIZE` 组件的范围对齐；不做
   「数量不得超过 MAX_STACK_SIZE」的交叉校验（组件控制可堆叠上限，不控制当前数量）。
   `ItemSpec` 新增全字段 `equals/hashCode/toString`；为保证文本值可比，`kernel.text.Text`
   同步增加基于 `value/isParsed/key/arguments` 的 `equals/hashCode`。这是本批唯一的跨切片
   支撑改动。
   `Items.builder(Material)` 拒绝非物品材质（例如 `AIR`），`Items.read(AIR)` 返回空
   Optional；`Items.read` 边界把非法组件 key、深层快照、缺少物品元数据等运行时失败转为
   「坏快照」而不是向调用方抛出。
8. **不变项与版本。** 不新增顶层公共类型（仍 94/100）、不新增模块/切片/依赖、不扩 5xxx
   错误码段、不提供 NBT/SNBT 字符串或 `/give` 组件字符串编解码。变更按 `0.10.0` 落地（当前
   POM 仍为已发布的 `0.9.0`，条目进入 Unreleased），新 API 标 `@since 0.10.0`、包状态保持
   experimental；ADR、API 索引、规则清单、兼容性、指南、API 参考、cookbook、迁移表、缺口
   审计、当前树与 CHANGELOG 同步更新。

## 后果

- 正面：NBT 时代的常见物品能力（附魔、发光、隐藏 tooltip、现代 CMD、移除默认组件）终于有
  typed、可快照回读的入口，不再依赖每次渲染重放 raw 组件。
- 正面：受控白名单仍覆盖可移植字段，raw 逃生口仍在；`ItemSpec` 获得值语义，菜单缓存和测试
  可以直接比较描述。
- 正面：不新增顶层类型，公共面预算保持 94/100；两个新平台类型是不可变值，不是机制。
- 负面：平台类型清单从 16 增至 18，需要维护评审。
- 负面：`glow()` 的渲染结果发生变化（不再附带隐藏附魔），依赖旧实现细节的插件需要复核。
- 负面：raw `data(...)` 仍不可快照；要持久化任意组件仍需 typed 化或后续按类型编解码。
- 负面：`reset` 依赖 Paper 的 `ItemStack#resetData`；当前测试基线 MockBukkit 4.134.0 未实现
  该方法，单测以探针固定委派行为，真实服务器行为需冒烟验证。
- 负面：`ItemSpec.equals` 对 raw 组件值要求值相等；Paper 自带组件值满足，插件自定义值需自行
  保证。

## 替代方案

- **`/give` 风格组件字符串编解码**：需要平台层接 `ItemFactory#createItemStack`，且当前 MockBukkit
  未实现该 API，本仓库门禁无法验证；与「不直接操作 NBT 字符串」的既有设计也冲突，留作后续。
- **PDC typed marker / NBT tag 模型**：`ItemMarker` 只做字符串标签；为自定义 PDC 值设计
  `ItemTag` 树会扩大公共面并重复 `PersistentDataType` 的能力，本次不做。
- **为 raw 组件建全量编解码表**：覆盖所有 Paper 组件值需要大量类型专用代码，且组件集合随
  版本增长；先 typed 化高频字段，其余保持运行时逃生口。
- **现代 CMD 用四个并列 List 参数而不是 `CustomModelData`**：签名膨胀、getter 需要四个方法、
  没有值相等；直接接受 Paper 的不可变值接口更简单。
- **附魔用 `NamespacedKey` + 调用方自行查注册表**：把样板和空指针留给消费者；`Enchantment`
  是标准注册表值，和 `Material` 同级。

## 复核日期

2027-06-30（与 Paper 数据组件基线升级、MockBukkit 对 `resetData` 的支持情况同步复核）。
