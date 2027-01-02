---
title: "筛选与分页查询"
description: "构建顺序稳定的排行榜，弄清统计和分页分别看到哪些记录。"
sectionExtensions:
  database-query: zero-database
---

两名玩家分数相同。如果两次读取时他们的相对位置改变，同一名玩家就可能出现在两页。选择每页显示多少人之前，先决定同分时如何排序。

流式构建器会追加兜底顺序。直接创建 `Query` 时，请自己在最后指定唯一列。如果准备把筛选改成删除，先在数据副本上操作。

## 构建流式查询

从 `Repository.query()` 开始。`where(column)` 选择第一个条件的列并返回 `QueryColumn`；用一个比较方法完成它，再用 `and(column)` 追加条件。排序、窗口和终止操作也是构建器方法。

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

## 不可变性与复用查询

每个构建器方法都返回新的不可变值；已有构建器不会改变。

```java
var active = homes.query().where("player_id").eq(playerId);

List<Home> alphabetical = active.orderBy("name").list();
long count = active.count();      // no ordering or window
List<Home> nextPage = active.orderBy("name").offset(10).limit(10).list();
```

`orderBy`、`offset`、`limit` 或终止操作都不会改变基础查询。构建器和列句柄可以安全地保存并在任意线程复用；只有终止操作会访问后端，并遵循后端的线程契约。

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
- 当查询有排序子句或窗口时，`QueryBuilder` 会追加 `id` 升序作为最终排序。这样相等排序值在分页和不同后端之间保持稳定。显式对 `id` 排序时保留原样，因此 `orderByDesc("id")` 保持降序且不再追加子句。
- 原始 `Query` 不会追加该最终排序。SQL 和 MongoDB 仍会在查询排序时追加标识符升序；JSON 存储对相等值保留插入顺序。如果原始 `Query` 需要跨后端稳定排序，请显式 `.orderBy("id")`。
- 没有任何排序或窗口时，各后端默认顺序不同：JSON 返回插入顺序，SQL 按 `id` 排序，MongoDB 返回集合自然顺序。SQL 和 MongoDB 上的 `Repository.page(index, size)` 按 `id` 排序。需要可移植输出时请显式 `orderBy(...)`。
- SQL 和 MongoDB 不能对 UUID 列排序（文本形式无法复现 Java UUID 顺序）。对 `String` 标识符排序是字典序，在所有后端都可用。详见[查询与类型限制](/docs/guides/data/limits)。

## 窗口与分页

假设筛选后有五条记录，按 ID 排序后依次为 1 到 5。`orders.query().orderBy("id").offset(2).limit(2).page(0, 2)` 返回 ID 3 和 4，`Page.total()` 为 2。把末尾的 `page(0, 2)` 换成 `count()` 则得到 5。自 0.13.0 起，JDBC、MongoDB 与 JSON 的结果一致。

`offset(n)` 在过滤和排序后跳过 `n` 个匹配行；`limit(n)` 最多保留 `n` 个。条件、排序和窗口之间的调用顺序无关：窗口始终在过滤和排序后应用。`offset` 必须大于等于零，`limit` 必须为正；否则抛出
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
  之后），而不是窗口前的匹配总数。`count()` 给出窗口前的匹配数。页号从 0 开始；负数页号或非正页大小抛出 `IllegalArgumentException`，超出末尾的页号返回空页且 total 不变。
- `delete()` 删除条件和窗口选中的行。例如
  `homes.query().where("player_id").eq(playerId).orderBy("level").limit(5).delete()` 会删除该玩家等级最低的五行。

## 试一试最后一页 [#try-it]

保留五条匹配记录，每页取两条。分别读取索引为 1 和 2 的页面。第二页有两条，最后一页只有一条。在分页前加入 `limit(4)` 再试。最后一条记录已经在窗口之外，索引为 2 的页面为空。

保持数据集不变，再读一次。如果编号变动，先检查排序，再排查翻页控件。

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
  `Repository.deleteAll()`（或 `deleteAll(Query.all())`）。`Repository.deleteAll(Query)` 本身不要求条件，因此 `homes.deleteAll(Query.all().limit(5))` 合法。
- 在 SQL 和 MongoDB 上，`delete()` 和 `deleteAll(Query)` 先读取匹配行，再按标识符逐行删除；它们不是单条 `DELETE ... WHERE` 语句。需要原子性时包在事务中，且不要对非常大的集合使用。
- `QueryBuilder.page`、`first` 和 `list` 返回实体列表副本；实体本身是存储持有的实例（JSON 中是实时对象）。详见[数据指南](/docs/guides/data)。

## null 值

- `IS_NULL` 和 `IS_NOT_NULL` 在所有后端都可用，包括 `"id"`（标识符永远不为 `null`，所以对 `id`
  使用 `IS_NULL` 不会匹配任何行）。
- 排序比较（`gt`、`gte`、`lt`、`lte`）永远不会匹配存储的 `null`。
- 除条件本身外，`COUNT` 和 `EXISTS` 不受 null 匹配规则影响。
- `NE` 见上面的 null 规则：所有后端都会包含 null 行。
- JSON 上对 `null` id 做相等查询返回空结果；SQL 和 MongoDB 会拒绝 `null` 操作数。请使用
  `isNull()`/`isNotNull()`，不要把 `null` 传给 `eq`。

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

SQL 和 MongoDB 用绑定参数把过滤、排序和窗口下推到数据库；JSON 存储在内存中求值，并对第一个相等条件使用延迟索引。`LIKE` 的大小写折叠在 SQLite 上只处理 ASCII，在 MySQL 和 PostgreSQL 上依列排序规则，在 JSON 上使用 Java 字符折叠。null 排序、重复删除行为和完整限制列表见
[事务与限制](/docs/guides/data/limits)。

## 线程与 I/O

- 构建 `Query`、`QueryBuilder` 或 `QueryColumn` 不执行 I/O，可在任意线程执行。
- 终止操作在 Repository 的后端执行：
  - JSON 存储：服务器全局线程；查询在内存中求值。
  - 数据库后端（需安装 Zero Database）：阻塞式数据库 I/O；服务器主线程会收到 `ZERO-3107`。请通过
    `zero.executors().async()`（或自己的 worker 池）执行，并用 `Execution.thenOn(...)` 交回结果。
- 在数据库事务中，终止操作必须在打开事务的线程执行。见
  [事务与限制](/docs/guides/data/limits)。
- 构建器不做缓存。连续调用两次 `list()` 会执行两次查询；不要把查询当作快照。

### 在异步线程查询 [#database-query]

以下片段适用于已接入数据库后端的 `homes` 仓储。内置 JSON 查询留在全局线程。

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

## 验证结果

插入两条同分记录，读取相邻两页，检查编号有无重复或遗漏。单独核对 `count()`，它忽略分页窗口，不能用当前页大小代替。

**相关文档** · [事务与持久性](/docs/guides/data/limits) · [仓储与查询接口](/docs/api/zero-core/data)
