---
title: "ADR-0028: Typed persistent data keys, views and a JSON codec"
description: "0.10.0 exposes a plugin-scoped typed persistent-data API in the item slice: Pdc with nested Pdc.Key, Pdc.View and Pdc.Json covers item, entity/player, tile-state, chunk and world containers. Paper PersistentDataKey and PersistentDataContainerView stay internal, only PersistentDataType and TileState join the controlled platform types, and the JSON codec encodes storage types under one plugin namespace with strict validation and limits."
---
<!-- Generated from reference/docs/adr/0028-typed-pdc.md -->

> English summary: `0.10.0` exposes a plugin-scoped typed persistent-data API in the `item` slice:
> `Pdc` with nested `Pdc.Key`, `Pdc.View` and `Pdc.Json` covers item, entity/player, tile-state,
> chunk and world containers. Paper `PersistentDataKey` and `PersistentDataContainerView` stay
> internal, only `PersistentDataType` and `TileState` join the controlled platform types, and the
> JSON codec encodes storage types under one plugin namespace with strict validation and limits.

- 状态：accepted
- 日期：2026-12-16
- 决策者：item owner / API owner / maintainer
- 关联：`docs/zero-design.md` §3.7、§5.7；ADR-0003；ADR-0023；ADR-0025；ADR-0027；`ARCH-Z09`、`ARCH-Z19`

## 背景

`ItemMarker` 和 `Items` 只在内部用 PDC 保存 marker 与 JSON 快照，插件作者没有公共 typed PDC
入口。Paper 26.3 提供 `PersistentDataKey`（键 + 类型的值对象）和只读
`PersistentDataContainerView`，Bukkit 的 item metadata、entity/player、tile state、chunk 和
world 都能暴露持久化容器。与此同时，PDC 存储的是底层 NBT 原始类型，复杂值需要类型化封装；
跨插件容器、物品 metadata 的提交和 tile-state 的 `update()` 也容易产生静默丢失。

`0.10.0` 的公共面预算在 ADR-0027 后为 112 个顶层类型与 40 个嵌套类型；当前索引已有 109 个
顶层与 26 个嵌套类型（含正在进行的 Zero Database 工作）。本决策不能通过继续抬高预算来增加
四个并列顶层类型，也不能把 `ItemMeta`、`PersistentDataContainer` 等机制类型塞进签名。

## 决策

1. **一个入口、三个嵌套契约。** 在 `dev.akinova.zero.api.item` 新增顶层 `Pdc`，其下公开
   `Pdc.Key<T>`、`Pdc.View` 和 `Pdc.Json`：`Pdc` 是可按 `ItemStack`、`Entity`（含
   `Player`）、`TileState`、`Chunk`、`World` 打开的可写句柄；`Pdc.View` 是不暴露写方法的
   只读视图并可用相同五种持有者构造；`Pdc.Key.of(Plugin, String, PersistentDataType)` 构造插件
   命名空间内的 typed key；`Pdc.Json.encode/decode` 提供 JSON codec。`Pdc` 暴露 `view()` 与
   相同的读取方法，但不声明实现自己的嵌套接口（Java 不允许这种循环继承）。
2. **命名空间与类型边界由封装持有。** `Pdc.Key` 只用 `new NamespacedKey(plugin, name)` 创建
   键，值对象以 `key + type` 相等；读取在键缺失、原始类型不匹配或自定义解码失败时返回空
   Optional，写入只能通过 `Pdc.set/remove`。`ItemMeta`、可变的 `PersistentDataContainer` 和
   Paper 视图接口都不进入公共签名。
3. **写入在持有者边界提交。** item 写入读取当前 `ItemMeta`、修改 PDC 后写回；无 metadata 的
   `ItemStack`（如 `AIR`）读取为空视图、写入抛 `IllegalArgumentException`。tile-state 写入在
   一次统一变更后调用一次 `TileState.update()`，返回 false 时抛 `IllegalStateException`；
   entity/chunk/world 直接修改 live 容器。线程与 region 所有权沿用持有者的 Paper/Bukkit
   规则，封装不跳线程、不做运行时线程断言。
4. **Paper 新类型内部使用，只追加两个受控类型。** 内部用 `PersistentDataKey.of(...)` 与
   `PersistentDataContainerView` 完成 typed 操作；公共签名只新增
   `org.bukkit.persistence.PersistentDataType`（`Pdc.Key` 的参数/返回类型）与
   `org.bukkit.block.TileState`（块实体持有者），受控类型从 18 项增至 20 项。`Player` 通过
   已允许的 `Entity` 覆盖，不另加 `Player` 重载。
5. **JSON codec 是存储级、命名空间隔离且可验证的。** 格式为
   `{"version":1,"entries":{"namespace:key":{"type":"...","value":...}}}`，类型标签为
   `byte`、`short`、`integer`、`long`、`float`、`double`、`string`、`byte_array`、
   `integer_array`、`long_array`、`container`。编码逐键探测固定的内置原始存储类型（不依赖
   `getPrimitiveStorageType`，因为 MockBukkit 未实现它且服务端无法区分 byte 存储与
   boolean 的 byte 原始值）；typed boolean 因此写为 `byte`，自定义类型按受支持的原始存储
   往返，列表等不支持的存储类型报错并指明键，不静默丢弃。每一层只编码/解码给定插件命名
   空间，排序输出保证确定性。
6. **解码先验证再替换，并复用现有 JSON parser。** 解码先完整校验根版本、类型标签、数值
   范围、命名空间、嵌套与必填字段；校验失败时目标不变。成功后一次目标变更中移除该插件顶层键并
   写入 entries（空 entries 清空该插件顶层键，其它命名空间保留）。输入与输出都限制在 64 层
   嵌套与 1 MiB；编码端同时检查嵌套与输出长度。复用包私有 `Json`，将其数字语法收紧且保留
   64 位整数与 BigInteger，拒绝重复键、非法数字和控制字符，并同步调整物品快照的数值读取
   注释与回归断言；不新增第三份 JSON parser。
7. **不变项。** 不新增模块、切片、端口、运行时依赖、错误码或 `Platform` 方法；不改变
   `ItemMarker`/`Items` 的默认与插件 marker 键、JSON 快照格式或渲染优先级；不提供 NBT/SNBT
   字符串或原始容器逃逸口。变更按当前 `0.10.0` 基线落地，新类型标 `@since 0.10.0`，更新
   ADR、平台白名单、API 索引、兼容性、指南/参考、迁移表、缺口审计、CHANGELOG 与发布说明。

## 后果

- 正面：插件第一次拥有可复用、类型安全且按插件命名空间隔离的 PDC API；调用方的读取和
  写入不再需要自行处理 item metadata 提交、tile-state update 或跨插件键冲突。
- 正面：顶层/嵌套预算仍有余量（新增 1 个顶层与 3 个嵌套，当前为 110/112 与 29/40），不新增
  模块或依赖；Paper 26.3 的新 PDC 类型只在内部使用。
- 正面：JSON codec 可完整导出/恢复该插件在五类持有者上的受支持原始值，长整型精度保留，
  解码失败不破坏已有数据。
- 负面：JSON 是存储级格式，boolean 写为 byte，列表/其它未支持存储类型只能报错；需要插件
  自己的类型表时仍需自行编码。嵌套容器解码会重建容器，因此该键内部不属于本插件的键会被
  替换。
- 负面：`PersistentDataType` 进入受控白名单，类型签名扫描与白名单维护成本增加；
  `Pdc.View` 的读取把自定义类型解码失败视为空，调用方无法从 `get` 区分“缺失”和“损坏”，
  需要诊断时应直接检查原始容器或写入端校验。
- 中性：物品快照的共享 JSON parser 变严格（例如重复键和原始控制字符被拒绝），合法快照与
  渲染行为不变；现有快照测试充当回归门禁。

## 替代方案

- **公开 Paper 的 `PersistentDataKey` 与 `PersistentDataContainerView` 并让调用方直接使用。**
  能少写封装，但会把 Paper 版本细节、可变的 `PersistentDataContainer` 和 `ItemMeta` 提交逻辑
  暴露成兼容承诺，并需要更多受控平台类型。
- **拆成四个顶层类型 `PdcKey`/`PdcView`/`Pdc`/`PdcJson`。** 命名更直白，但会使用 113 个顶层
  类型，超过 ADR-0027 的 112 预算；嵌套布局只用 1 个顶层和 3 个嵌套槽位。
- **JSON 用插件类型表或 `getPrimitiveStorageType` 驱动。** 前者要求插件维护第二份 schema，
  后者在 MockBukkit 不可用且对 boolean/byte 原始存储存在歧义；存储级探测让已有 typed key
  在解码后继续解释值，覆盖内置类型和以受支持原始类型存储的自定义类型。
- **在 `ItemMarker`/`Items` 之上扩展 typed marker。** 只能覆盖物品，无法服务 entity、tile
  state、chunk 和 world，也会把物品数据组件契约与通用 PDC 混在一起。

## 复核日期

2027-06-30（与下一次 Paper PDC API 基线、JSON 格式兼容性和 API 双预算盘点同步）。
