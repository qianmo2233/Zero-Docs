---
title: "流式查询"
description: "使用 QueryBuilder 与不可变 Query 值筛选、排序和分页仓储数据。"
---
<!-- Generated from docs/database.zh-CN.md -->

查询 DSL 位于核心 API，可用于 JSON 存储和所有数据库后端。两种 API 产生同一个不可变 `Query` 值：

| API | 起点 | 形态 | 适用场景 |
| --- | --- | --- | --- |
| `QueryBuilder` + `QueryColumn` | `repository.query()` | 分阶段流式 | 新代码的默认选择。条件不可能只写一半。 |
| `Query` | `Query.all()` / `Query.where(...)` | 不可变值 | 需要把过滤条件作为值传递、保存，或维护 `0.10.0` 之前的代码。 |

两者都只支持标量列上的 AND 条件，并共享排序、窗口、`count`、`exists`、`page` 和 `delete`
语义。两种 API 都提供 `NULL` 检查：流式构建器使用 `isNull()` / `isNotNull()`，`Query` 使用
`Query.Op.IS_NULL` / `Query.Op.IS_NOT_NULL`。

本页示例使用[显式迁移](/docs/zero-database/guides/migrations)中的 `Home` 实体和 `homes` 表：
`id`、`player_id`、`name`、`level`、`world` 和 `note`。请替换为你自己的实体和列。

## 构建流式查询

从 `Repository.query()` 开始。`where(column)` 选择第一个条件的列并返回 `QueryColumn`；用一个比较
方法完成它，再用 `and(column)` 追加条件。排序、窗口和终止操作也是构建器方法。

```java
Repository<Home, String> homes = zero.data(Home.class);

List<Home> matches =
        homes.query()
                .where("player_id")
                .eq(playerId)
                .and("level")
                .gte(10)
                .and("name")
                .like("base%")
                .orderBy("name")
                .offset(0)
                .limit(20)
                .list();
```

- `where` 和 `and` 接受列名或 `"id"`。每个比较方法都返回新的构建器，因此已经开始的查询可以复用。
- `QueryColumn` 只有比较方法。未完成的条件无法执行，在完成任何条件之前调用 `and(...)` 会抛出
  `IllegalStateException`。
- 条件用逻辑 AND 组合。没有 OR、取反、分组、join 或聚合。
- 条件只能用于标量列。`List<String>` 列可以存储，但不能筛选或排序。
- 列名和值形态在终止操作执行时校验，而不是在调用 `where`/`eq` 时。因此拼错列名会在 `list()`、
  `count()` 或 `first()` 上抛出 `IllegalArgumentException`（`unknown column`）。

## 运算符

| 条件 | `QueryColumn` | `Query.Op` | 匹配条件 |
| --- | --- | --- | --- |
| 相等 | `eq(value)` | `EQUAL` | 存储值等于给定值。 |
| 不等 | `ne(value)` | `NOT_EQUAL` | 存储值不等于给定值。同时匹配存储的 `NULL`。 |
| 大于 | `gt(value)` | `GREATER` | 存储值大于给定值。 |
| 大于等于 | `gte(value)` | `GREATER_OR_EQUAL` | 存储值大于等于给定值。 |
| 小于 | `lt(value)` | `LESS` | 存储值小于给定值。 |
| 小于等于 | `lte(value)` | `LESS_OR_EQUAL` | 存储值小于等于给定值。 |
| 包含于 | `in(Collection<?>)` | `IN` | 存储值等于集合中的某个元素。集合必须非空且不含 `null`。 |
| 模式 | `like(String)` | `LIKE` | 忽略大小写的字符串匹配；`%` 匹配任意序列，`_` 匹配一个字符。 |
| 为 null | `isNull()` | `IS_NULL` | 存储值为 `null`。 |
| 不为 null | `isNotNull()` | `IS_NOT_NULL` | 存储值不为 `null`。 |

示例：

```java
List<Home> unassigned = homes.query().where("world").isNull().list();
List<Home> assigned = homes.query().where("world").isNotNull().list();
List<Home> midLevel =
        homes.query().where("level").in(List.of(10, 20, 30)).orderBy("level").list();
List<Home> bases =
        homes.query().where("player_id").eq(playerId).and("name").like("base%").list();
```

null 操作数：

- `QueryColumn` 的比较方法（`eq`、`ne`、`gt`、`gte`、`lt`、`lte`、`in`、`like`）会以
  `IllegalArgumentException` 拒绝 `null`；请使用 `isNull()` 或 `isNotNull()`。在原始 `Query` 上，
  `IN` 和 `LIKE` 以 `IllegalArgumentException` 拒绝 `null`，排序比较运算符以 `NullPointerException`
  拒绝；`EQUAL` 传 `null` 遵循下文仅适用于 JSON 的规则。
- `Query.where("column", null)` 表示与 `null` 相等。只有 JSON 存储会把它当作可空列匹配；它不是查询
  基本类型列的受支持方式，且 SQL/MongoDB 会拒绝该操作数。请始终写成
  `Query.where("column", Query.Op.IS_NULL, null)`，或使用流式 `isNull()`。
- `Query` 形式的 null 检查必须传 `null` 值：
  `Query.where("world", Query.Op.IS_NULL, null)` 和
  `Query.where("world", Query.Op.IS_NOT_NULL, null)`。传入其他值会抛出 `IllegalArgumentException`。
- `NOT_EQUAL` 在所有后端都会匹配存储的 `NULL`：JSON 对相等取反，SQL 追加 `IS NULL OR`，MongoDB
  使用 `$ne`。如果只想保留非 null 行，请追加 `isNotNull()`：
  `homes.query().where("world").isNotNull().and("world").ne("world")`。

`LIKE` 规则：

- `%` 匹配任意序列，包括空序列；`_` 恰好匹配一个字符。
- 其他字符都按字面匹配，包括 `\`、`!` 和正则元字符。没有转义语法，空模式会被拒绝；无法匹配字面
  的 `%` 或 `_`。
- 匹配忽略大小写。SQLite 的 `LOWER` 只折叠 ASCII；MySQL 和 PostgreSQL 遵循列排序规则；JSON 存储
  按 Java 字符折叠；MongoDB 编译忽略大小写的正则。不要依赖非 ASCII 字符的大小写折叠。
- `LIKE` 只能用于字符串列。SQL 和 MongoDB 对其他列类型抛出 `IllegalArgumentException`；JSON 存储
  只是不匹配。

## 不可变性与复用查询

每个构建器方法都返回新的不可变值；已有构建器不会改变。

```java
var active = homes.query().where("player_id").eq(playerId);

List<Home> alphabetical = active.orderBy("name").list();
long count = active.count();      // no ordering or window
List<Home> nextPage = active.orderBy("name").offset(10).limit(10).list();
```

`orderBy`、`offset`、`limit` 或终止操作都不会改变基础查询。构建器和列句柄可以安全地保存并在任意
线程复用；只有终止操作会访问后端，并遵循后端的线程契约。

## null 值

- `IS_NULL` 和 `IS_NOT_NULL` 在所有后端都可用，包括 `"id"`（标识符永远不为 `null`，所以对 `id`
  使用 `IS_NULL` 不会匹配任何行）。
- 排序比较（`gt`、`gte`、`lt`、`lte`）永远不会匹配存储的 `null`。
- 除条件本身外，`COUNT` 和 `EXISTS` 不受 null 匹配规则影响。
- `NE` 见上面的 null 规则：所有后端都会包含 null 行。
- JSON 上对 `null` id 做相等查询返回空结果；SQL 和 MongoDB 会拒绝 `null` 操作数。请使用
  `isNull()`/`isNotNull()`，不要把 `null` 传给 `eq`。

## 排序与并列

`orderBy(column)` 升序、`orderByDesc(column)` 降序，按调用顺序追加排序子句；第一个子句优先级最高。
`orderBy(column, ascending)` 用于动态方向。

```java
List<Home> ranked =
        homes.query().orderBy("level").orderByDesc("name").offset(0).limit(20).list();
```

- 排序在过滤之后、`offset`/`limit` 之前应用。
- 数字按数值比较，字符串按字典序比较，enum 按常量名比较（不是声明顺序）。布尔值 false 排在 true
  之前。
- 所有后端的 `NULL` 都排在升序末尾、降序开头。
- 当查询有排序子句或窗口时，`QueryBuilder` 会追加 `id` 升序作为最终排序。这样相等排序值在分页和
  不同后端之间保持稳定。显式对 `id` 排序时保留原样，因此 `orderByDesc("id")` 保持降序且不再追加
  子句。
- 原始 `Query` 不会追加该最终排序。SQL 和 MongoDB 仍会在查询排序时追加标识符升序；JSON 存储对相等
  值保留插入顺序。如果原始 `Query` 需要跨后端稳定排序，请显式 `.orderBy("id")`。
- 没有任何排序或窗口时，各后端默认顺序不同：JSON 返回插入顺序，SQL 按 `id` 排序，MongoDB 返回
  集合自然顺序。SQL 和 MongoDB 上的 `Repository.page(index, size)` 按 `id` 排序。需要可移植输出时
  请显式 `orderBy(...)`。
- SQL 和 MongoDB 不能对 UUID 列排序（文本形式无法复现 Java UUID 顺序）。对 `String` 标识符排序是
  字典序，在所有后端都可用。详见[查询与类型限制](/docs/zero-database/guides/limits)。

## 窗口与分页

`offset(n)` 在过滤和排序后跳过 `n` 个匹配行；`limit(n)` 最多保留 `n` 个。条件、排序和窗口之间的
调用顺序无关：窗口始终在过滤和排序后应用。`offset` 必须大于等于零，`limit` 必须为正；否则抛出
`IllegalArgumentException`。

```java
List<Home> window = homes.query()
        .where("level").gte(10)
        .orderBy("name")
        .offset(10)
        .limit(10)
        .list();
```

- `list()` 和 `first()` 遵循窗口。
- `count()` 和 `exists()` 忽略 `offset` 和 `limit`；它们针对过滤后的集合，而不是当前页。这与
  `Repository.count(Query)` 和 `Repository.exists(Query)` 一致。
- `page(index, size)` 在窗口结果内分页。`Page.total()` 是窗口内的行数（即应用 `offset` 和 `limit`
  之后），而不是窗口前的匹配总数。`count()` 给出窗口前的匹配数。页号从 0 开始；负数页号或非正页大小
  抛出 `IllegalArgumentException`，超出末尾的页号返回空页且 total 不变。
- `delete()` 删除条件和窗口选中的行。例如
  `homes.query().where("player_id").eq(playerId).orderBy("level").limit(5).delete()` 会删除该玩家
  等级最低的五行。

## 终止操作

| `QueryBuilder` | 对应 `Repository` 方法 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `list()` | `query(Query)` | `List<T>` | 有序；遵循窗口。 |
| `first()` | `findFirst(Query)` | `Optional<T>` | 遵循排序和窗口，包括 `offset`。 |
| `exists()` | `exists(Query)` | `boolean` | 忽略窗口。 |
| `count()` | `count(Query)` | `long` | 忽略窗口。 |
| `page(index, size)` | `page(Query, index, size)` | `Page<T>` | 在窗口内分页。 |
| `delete()` | `deleteAll(Query)` | `int` | 删除条件和窗口选中的行。 |

- `delete()` 至少需要一个条件，否则抛出 `IllegalStateException`；清空表请使用
  `Repository.deleteAll()`（或 `deleteAll(Query.all())`）。`Repository.deleteAll(Query)` 本身不要求
  条件，因此 `homes.deleteAll(homes.query().limit(5))` 合法。
- 在 SQL 和 MongoDB 上，`delete()` 和 `deleteAll(Query)` 先读取匹配行，再按标识符逐行删除；它们不是
  单条 `DELETE ... WHERE` 语句。需要原子性时包在事务中，且不要对非常大的集合使用。
- `QueryBuilder.page`、`first` 和 `list` 返回实体列表副本；实体本身是存储持有的实例（JSON 中是实时
  对象）。详见[数据指南](/docs/zero-core/guides/data)。

## 不可变的 `Query` 值

`Query` 是 `QueryBuilder` 累积出的不可变对象。当过滤条件是值而不是调用链时，可以直接使用：

```java
Query query = Query.where("player_id", playerId)
        .and("level", Query.Op.GREATER_OR_EQUAL, 10)
        .and("name", Query.Op.LIKE, "base%")
        .orderBy("name")
        .limit(20);

List<Home> matches = homes.query(query);
long total = homes.count(query);          // ignores the limit
Optional<Home> first = homes.findFirst(query);
```

| 成员 | 含义 |
| --- | --- |
| `Query.all()` | 无条件、无排序、无窗口。 |
| `Query.where(column, value)` / `Query.where(column, Op, value)` | 带一个条件的查询。 |
| `and(column, value)` / `and(column, Op, value)` | 追加一个 AND 条件的新查询。 |
| `orderBy(column)` / `orderByDesc(column)` / `orderBy(column, ascending)` | 按调用顺序添加排序子句。 |
| `offset(n)` / `limit(n)` | 结果窗口。 |
| `conditions()`、`orders()`、`offset()`、`limit()` | 供自定义存储和诊断使用的只读访问器。 |
| `Query.Op` | `EQUAL`、`NOT_EQUAL`、`GREATER`、`GREATER_OR_EQUAL`、`LESS`、`LESS_OR_EQUAL`、`IN`、`LIKE`、`IS_NULL`、`IS_NOT_NULL`。 |
| `Query.Condition`、`Query.Order` | 描述单个条件或排序子句的嵌套 record。 |

`Query` 在创建条件时校验值形态（`IN` 非空且无 null、`LIKE` 非空字符串、null 检查必须传 `null`）；
列名和列类型兼容性在查询执行时校验。两种 API 都没有 OR 和分组。

`Query` 与 `QueryBuilder` 对比如下：

| 方面 | `QueryBuilder` | `Query` |
| --- | --- | --- |
| 条件完整性 | `QueryColumn` 必须完成后才能追加下一条件或执行终止操作。 | `and`/`where` 一次传入运算符和值。 |
| 无条件时调用 `and` | 抛出 `IllegalStateException`。 | `Query.all().and(...)` 合法，会添加第一个条件。 |
| 最终排序 | 有排序或窗口时追加 `id` 升序。 | 不追加；使用后端默认行为。 |
| null 检查 | `isNull()` / `isNotNull()`。 | `Query.Op.IS_NULL` / `IS_NOT_NULL` 配合 `null` 值。 |
| 删除 | `delete()` 要求至少一个条件。 | `deleteAll(Query)` 接受任意查询，包括 `Query.all()`。 |
| 复用 | 不可变；任意基础构建器都可复用。 | 不可变且可复用。 |

两种对象在构建和共享时都是调用方线程安全的。任一 API 的终止操作都遵循 Repository 的线程和 I/O
契约。

## 值类型与后端差异

列名和值形态在终止操作执行时校验。请传入列的 Java 类型：enum 传常量而不是名称（SQL 和 MongoDB
精确匹配名称；JSON 存储忽略大小写接受名称）；UUID 列传 `UUID` 值或规范 UUID 字符串。

| 情况 | JSON 存储 | SQL 和 MongoDB |
| --- | --- | --- |
| 整型列的小数 | 不匹配任何行。 | `IllegalArgumentException`。 |
| `eq(null)` | 匹配可空列；基本类型列不受支持。 | `IllegalArgumentException`；请使用 `isNull()`。 |
| 非字符串列的 `LIKE` | 不匹配。 | `IllegalArgumentException`。 |
| `List<String>` 筛选或排序 | 整表列表相等可用；排序没有实际意义。 | `IllegalArgumentException`；集合列仅用于存储。 |
| UUID 范围（`gt`、`gte`、`lt`、`lte`）和排序 | `UUID.compareTo`。 | `IllegalArgumentException`；请按 `String` 列或 `id` 排序。 |
| UUID 的 `ne` | 可用。 | MongoDB 允许；SQL 因共用有序比较守卫而拒绝。 |
| `NOT_EQUAL` 与存储的 `null` | 匹配 null 行。 | 匹配 null 行。 |
| 无排序子句 | 插入顺序。 | SQL 按 `id` 排序；MongoDB 对无窗口查询返回自然顺序，有窗口或分页时按 `id` 排序。 |
| 未知列或非法操作数 | 查询执行时抛出 `IllegalArgumentException`。 | 查询编译时抛出 `IllegalArgumentException`。 |

SQL 和 MongoDB 用绑定参数把过滤、排序和窗口下推到数据库；JSON 存储在内存中求值，并对第一个
相等条件使用延迟索引。`LIKE` 的大小写折叠在 SQLite 上只处理 ASCII，在 MySQL 和 PostgreSQL 上
依列排序规则，在 JSON 上使用 Java 字符折叠。null 排序、重复删除行为和完整限制列表见
[事务与限制](/docs/zero-database/guides/limits)。

## 线程与 I/O

- 构建 `Query`、`QueryBuilder` 或 `QueryColumn` 不执行 I/O，可在任意线程执行。
- 终止操作在 Repository 的后端执行：
  - JSON 存储：服务器全局线程；查询在内存中求值。
  - Zero Database：阻塞式数据库 I/O；服务器主线程会收到 `ZERO-3107`。请通过
    `zero.executors().async()`（或自己的 worker 池）执行，并用 `Execution.thenOn(...)` 交回结果。
- 在数据库事务中，终止操作必须在打开事务的线程执行。见
  [事务与限制](/docs/zero-database/guides/limits)。
- 构建器不做缓存。连续调用两次 `list()` 会执行两次查询；不要把查询当作快照。

```java
zero.executors().async().execute(() -> {
    List<Home> top = homes.query()
            .where("level").gte(10)
            .orderByDesc("level")
            .limit(10)
            .list();
    // Do not touch live Bukkit objects here; return an immutable result.
});
```

## 常见错误

| 现象 | 原因 | 修复 |
| --- | --- | --- |
| `IllegalStateException`：`and(...) requires a previous condition` | 在完成任何比较前调用了 `and(...)`。 | 从 `where(...)` 开始并完成条件。 |
| `IllegalArgumentException`：`unknown column` | 列名拼错或未被 `@Column` 映射。 | 使用映射后的列名或 `"id"`。 |
| 小数查询返回空结果 | JSON 对整型列的小数值不匹配任何行；数据库后端会抛错。 | 传入列的 Java 类型。 |
| `ne(value)` 返回了本以为会排除的行 | `NOT_EQUAL` 同时匹配存储的 `NULL`。 | 追加 `and(column).isNotNull()`。 |
| `delete()` 抛出 `IllegalStateException` | 没有添加条件。 | 添加条件，或使用 `Repository.deleteAll()`。 |
| `count()` 大于 `list().size()` | `count()` 忽略 `offset`/`limit`。 | 窗口大小用 `page(...).total()` 或 `list().size()`。 |
| `Page.total()` 小于预期 | `total` 统计的是 `offset`/`limit` 窗口，而不是全部匹配。 | 使用不带窗口的 `count()`。 |
| 相等排序值在翻页时换位 | 原始 `Query` 并非在所有后端都有标识符最终排序。 | 使用 `QueryBuilder`，或添加 `.orderBy("id")`。 |
| 数据库后端上 UUID 或 `List` 查询/排序失败 | SQL 和 MongoDB 拒绝这类查询。 | 用 `String` 列排序；集合数据放入独立行。 |
| 终止操作收到 `ZERO-3107` | 数据库查询运行在服务器主线程。 | 通过 `zero.executors().async()` 执行。 |
