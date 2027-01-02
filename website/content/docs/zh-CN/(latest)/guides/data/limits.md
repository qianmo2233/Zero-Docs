---
title: "事务与持久性"
description: "用一次中途失败的购买，验证事务能否保证两个写入同时生效。"
extension: zero-database
---

一次购买需要扣减余额和写入订单。如果写订单时失败，前面的扣款会怎样？这取决于存储、事务支持和执行线程。两份仓储必须来自同一个存储，并参与同一个事务。

JSON 示例只使用 `zero-paper`。数据库操作使用 `dev.akinova:zero-database`。请在临时副本上测试失败路径，尤其是在使用单机 MongoDB 时。

## 线程与阻塞

| 工作 | JSON 默认 | Zero Database |
| --- | --- | --- |
| 打开存储和 Repository | 全局线程；加载并解析表文件。 | 全局线程；只处理元数据，不建立连接。 |
| 读取、保存、查询、分页、删除 | 全局线程。 | 非主线程；阻塞。主线程上抛出 `ZERO-3107`。 |
| 事务 | 全局线程；内存快照。 | 非主线程；真实 JDBC 事务或 MongoDB 会话。 |
| 迁移扫描 | 不适用。 | 调用方线程安全。 |
| 迁移运行/回滚 | 不适用。 | 非主线程；阻塞。主线程上抛出 `ZERO-3107`。 |
| `flush()` | 排空待写入 JSON。 | 空操作；事务外每条语句自动提交。 |

- 首次 `zero.dataStore()` 或 `zero.data(...)` 会在全局线程初始化存储（非全局线程抛出 `ZERO-5001`）。在全局线程取得 Repository，然后在异步任务中使用。
- 存储存在后，`zero.data(Class)` 只查找或创建 Repository 元数据；数据库后端的 Repository 操作本身仍要求非主线程。
- 数据库读取、写入和迁移会在阻塞前立即调用 `DataBackendContext.requireOffServerThread(...)`。该守卫在 `ZeroBuilder.enable()` 附加后端时生效；不要在 `enable()` 之前调用迁移来绕过它。
- 使用 `zero.executors().async().execute(...)` 或 `.submit(...)` 执行阻塞工作；用
  `Execution.thenOn(player, ...)` 回到玩家或全局线程。`Execution` 没有阻塞的 `join()`；不要阻塞服务器线程等待结果。
- 数据库事务会占用一个连接；在事务结束前，其他线程无法使用该存储（见下文）。保持事务简短，不要在事务内执行无关的慢操作。

## 验证失败边界 [#try-it]

记下初始余额。在支持事务的后端中，让扣款和写入订单之间抛出异常，并让异常离开事务回调。随后在事务外读取两条记录。预期余额保持不变，也没有新增订单。

如果后端拒绝事务，请明确处理这一结果。两次独立保存无法提供同样的回滚保证。

## 事务

`DataStore.transaction()`、`transaction(Consumer<Transaction>)` 和
`transactionReturning(Function<Transaction, R>)` 在 Zero Database 上映射为真实数据库事务。回调形式在回调正常返回时提交，在回调抛出异常时回滚。

```java
zero.executors().async().execute(() -> {
    zero.dataStore().transaction(tx -> {
        wallets.save(updated);
        orders.save(order);
    });
});
```

通用规则：

- 打开事务要求非主线程（`ZERO-3107`）。
- 事务不能嵌套；再次打开会抛出 `IllegalStateException`。
- 事务属于存储而不是单个 Repository：该存储上的所有 Repository 在打开事务的线程上使用时都会参与事务。
- 事务绑定到打开它的线程。事务打开期间，其他线程的 Repository 调用会以 `ZERO-3108` 失败；在其他线程调用 `commit()`、`rollback()` 或 `close()` 会抛出 `IllegalStateException`。每个存储同一时间只能有一个打开的事务，因此围绕它规划并发。
- 关闭未完成的事务会回滚。`Zero.close()` 在关闭存储前中止打开的事务；直接调用存储的 `close()` 也会如此。
- 事务不能跨两个 `Zero` 实例、两个存储或两个数据库，不提供分布式或跨后端原子性。
- 事务外的 `saveAll(...)` 或多个 Repository 调用是独立操作；如果后续失败需要撤销前面的写入，请包在事务中。
- `flush()` 不会提交事务；只有 `commit()` 会。

SQL（SQLite、MySQL、PostgreSQL）：

- 存储借用一个 JDBC 连接并把 auto-commit 设为 `false`；打开线程上的所有 Repository 调用都使用该连接。
  `commit()` 提交并把连接归还连接池；`rollback()` 回滚并归还。
- 提交失败会尝试回滚、关闭连接，并表现为 `ZERO-3108`、`ZERO-3110` 或 `ZERO-3111`——例如延迟约束冲突。提交结果可能未知；重试可能已应用的操作前请先核实数据。
- `transaction(Consumer)` 和 `transactionReturning(Function)` 用 try-with-resources 包裹事务，因此抛出异常的回调会回滚，而 `commit()` 的异常会在事务结束后继续传播。

MongoDB：

- 存储启动客户端会话和多文档事务；打开线程上的操作使用该会话。`commit()` 调用
  `commitTransaction()`，`rollback()` 中止事务。
- MongoDB 事务需要副本集或分片集群。单机部署会在打开会话前以 `ZERO-3112` 拒绝 `transaction()`；未知集群类型会通过 `hello` 命令检查。非事务操作在单机部署上仍可用。
- 提交失败会中止活动事务，表现为 `ZERO-3108`，并说明提交结果可能未知。重试前请核实数据。
- 事务外写入按客户端 write concern 确认。Zero 不额外添加 write concern。

## Schema、约束与完整性错误

- Schema 只由迁移创建。Zero 不会创建、修改或删除实体表或集合，也不会预先校验 schema。首次访问缺失或不匹配的表/集合会以 `ZERO-3110` 失败；MongoDB 仓储在任何写入前就拒绝缺失集合。
- 数据库约束就是迁移声明的内容。`@Column(key = true)` 和 `@Column(unique = true)` 不会创建 SQL 约束或 MongoDB 索引。
- SQL 把约束冲突（SQLSTATE 类别 `23`、SQLite 供应商码 `19`、MySQL `1062`、PostgreSQL `23505`）映射为 `ZERO-3111`；SQL schema 错误（SQLSTATE 类别 `42`，或供应商码 `1` 或 `42`）映射为
  `ZERO-3110`；其他驱动失败映射为 `ZERO-3108`。MongoDB 重复键映射为 `ZERO-3111`，驱动错误码 `20`
  映射为 `ZERO-3112`，缺失集合和无法读取的文档映射为 `ZERO-3110`，其他驱动失败映射为 `ZERO-3108`。
- 实体声明非法（非法表名、缺少 `@Table`、无 public 无参构造器、不支持的列类型、重复列、多个 key）
  会在创建 Repository 时失败：非法表名是 `ZERO-3101`，实体形状问题是 `ZERO-3105`。两个实体类映射到同一表或集合名也会以 `ZERO-3101` 失败。
- SQL 字符串和标识符始终从校验过的元数据绑定或引用。实体列名必须与 DDL 精确匹配；PostgreSQL 和
  SQLite 的标识符引用使列名区分大小写。
- MySQL upsert 注意：`save` 对显式标识符使用 `INSERT ... ON DUPLICATE KEY UPDATE`。如果其他唯一索引冲突（例如新 `id` 使用了重复的 `name`），MySQL 会更新冲突的已有行而不是抛出 `ZERO-3111`，且返回实体的新 `id` 并未存入。PostgreSQL 和 SQLite 使用 `ON CONFLICT ("id") DO UPDATE`，非主键唯一列冲突仍会抛出 `ZERO-3111`。在 MySQL 上依赖唯一列时请显式检查重复，或避免在新标识符下复用唯一值。
- 对带显式标识符的实体执行 `save` 会更新对应行，不会先检查旧行是否存在。需要区分创建和更新时，先用
  `find` 或 `exists` 查询。

## 标识符与生成键

- `Entity<String>`：标识符为 `null` 或空白时，`save` 生成随机 UUID 字符串。显式标识符会保留。SQL 使用
  `VARCHAR` 主键和按 `id` 的 upsert；MongoDB 使用字符串 `_id` 和带 upsert 的 `replaceOne`。
- `Entity<Long>`：`save` 让数据库生成标识符：
  - SQLite：`INTEGER PRIMARY KEY AUTOINCREMENT`。
  - MySQL：`AUTO_INCREMENT`；PostgreSQL：identity 列（或序列默认值）。插入后读取生成键；PostgreSQL
    使用 `RETURNING "id"`。
  - MongoDB：`findOneAndUpdate` 递增 `zero_counters` 中按 `namespace + collection` 键控的文档。序列按
    命名空间和集合隔离；插入在计数器递增后失败或删除文档时可能出现空洞。
- MongoDB 长整型标识符需要先在迁移中创建实体集合；`zero_counters` 由框架在首次使用时创建。
- 标识符冲突表现为 `ZERO-3111`（SQL 约束、MongoDB 重复 `_id`）。
- 所有后端都会保留 `save` 时的显式标识符。MongoDB 中相同 `_id` 的已有文档会被替换；SQL 更新该 `id`
  对应的行。

## 查询与类型限制

共享查询契约见[流式查询](/docs/guides/data/queries)。以下方面由各后端分别强制。

| 方面 | JSON | SQL 和 MongoDB |
| --- | --- | --- |
| 条件求值 | 在内存中求值；首个相等条件可使用延迟索引。 | 使用绑定参数下推到数据库。 |
| `NOT_EQUAL` 与存储的 `NULL` | 匹配 null 行。 | SQL 追加 `IS NULL OR`；MongoDB `$ne` 匹配 null/缺失。所有后端都匹配 null 行。 |
| `eq(null)` | 匹配可空列；基本类型列不受支持。 | 以 `IllegalArgumentException` 拒绝；请使用 `isNull()`。 |
| 整型列的小数 | 不匹配任何行。 | 以 `IllegalArgumentException` 拒绝。 |
| 非字符串列使用 `LIKE` | 不匹配。 | 以 `IllegalArgumentException` 拒绝。 |
| `LIKE` 大小写折叠 | Java `Character.toLowerCase`。 | SQL `LOWER`（SQLite 只折叠 ASCII；MySQL/PostgreSQL 依排序规则）；MongoDB 正则 `i`。 |
| `List<String>` 筛选或排序 | 整表列表相等可用；按字符串形式排序没有实际意义。 | 以 `IllegalArgumentException` 拒绝（仅存储）。 |
| UUID 的 `eq`、`in`、`isNull`、`isNotNull` | 可用。 | 可用；UUID 以文本存储。 |
| UUID 范围（`gt`、`gte`、`lt`、`lte`）与排序 | 使用 `UUID.compareTo`。 | 以 `IllegalArgumentException` 拒绝；请存可排序的 `String`，或对 `Entity<String>` 按 `id` 排序。 |
| UUID 的 `ne` | 可用。 | MongoDB 允许；SQL 因共用有序比较守卫而拒绝。可改用 `isNotNull` 加对其余值的 `in(...)`，或把 UUID 存为 `String` 列。 |
| 未知列或错误操作数 | 查询执行时抛出 `IllegalArgumentException`。 | 查询编译时抛出 `IllegalArgumentException`。 |
| 无显式排序 | 插入顺序。 | SQL 按 `id` 排序；MongoDB 对无窗口查询返回自然顺序，有窗口或分页时按 `id` 排序。 |
| 相等排序值 | 原始 `Query` 使用插入顺序。 | `QueryBuilder` 追加 `id` 升序；SQL 和 MongoDB 对原始 `Query` 也会追加。 |

其他查询限制：

- 条件只支持标量列上的 AND。没有 OR、分组、取反、join、聚合、投影或单列 `SELECT`。查询返回完整实体。
- `count()` 和 `exists()` 忽略查询窗口；`page(...)` 在窗口结果内分页，并以窗口大小作为 `total`。
  `findFirst` 遵循窗口。
- `QueryBuilder.delete()` 至少需要一个条件；`Repository.deleteAll(Query)` 接受任意查询。在 SQL 和
  MongoDB 上，两者都先读取匹配行再按标识符删除，而不是发出一条 `DELETE ... WHERE`；大型删除如需原子性，请包在事务中。
- 按 `id` 排序使用列类型：`Entity<String>` 标识符按字符串排序（UUID 文本是字典序，不是时间顺序）；
  `Entity<Long>` 标识符按数值排序。
- 所有后端的 null 排序一致：`NULL` 升序排末尾、降序排开头。
- `LIKE` 没有转义字符，无法匹配字面 `%` 或 `_`。
- 查询值必须匹配列类型。enum 请传常量而不是名称（SQL 和 MongoDB 精确匹配名称；JSON 存储忽略大小写接受名称）。`UUID` 传 `UUID` 值或规范 UUID 字符串。`Long` 标识符传 `Long`。

## 刷新、关闭与持久性

- 数据库存储没有延迟写入器。`DataStore.flush()` 是空操作：事务外每条语句执行时提交；事务内只有在
  `commit()` 后才持久化。
- 存储的 `close()` 会中止打开的事务（回滚/abort）、清理 Repository 缓存并释放自身状态；它不会关闭插件的 `DataSource` 或 `MongoClient`。
- `Zero.close()` 关闭存储。不要自行调用 `dataStore().close()`。
- 持久性取决于产品和连接设置：
  - SQLite：WAL 加你选择的 synchronous 模式；已提交事务按 SQLite 语义持久化，写入期间崩溃由
    SQLite 的 journal/WAL 恢复处理。
  - MySQL/PostgreSQL：由数据库的持久性和复制设置决定；MySQL `InnoDB` 在默认
    `innodb_flush_log_at_trx_commit` 下每次提交持久化。
  - MongoDB：由客户端的 write concern 决定（默认 `acknowledged`），事务使用多数派 journaling。
    Zero 不覆盖 write concern。
- 如果进程在迁移 DDL 提交后、`APPLIED` 更新前崩溃，该行保持 `RUNNING`，需要按[显式迁移](/docs/guides/data/migrations)中的脏状态流程处理。
- 失败的 `commit()` 对 MongoDB 和部分 SQL 错误而言结果未知。重试可能已应用的操作前请先核实数据。

## SQLite 部署说明

- 在所有可能访问文件的连接上启用 WAL 模式和 busy timeout。使用 `SQLiteDataSource` 时，
  `setJournalMode("WAL")` 和 `setBusyTimeout(5000)` 会配置它打开的每个连接。WAL 持久化在数据库文件中；busy timeout 是每连接的。
- SQLite 同一时间只允许一个写入方。多个进程的并发迁移或写入由 SQLite 锁串行化；busy timeout 让竞争者等待而不是立即失败。并发迁移测试用 WAL 和 5 秒超时让两个运行方访问一个文件，迁移只应用一次。
- 超过 busy timeout 的锁竞争和其他 SQLite 错误表现为 `ZERO-3108`（不是 `ZERO-3111`）。如果可以安全重复，请重试；提交结果未知的事务不要重试。
- 避免把数据库文件放在网络文件系统或共享目录上；SQLite 锁依赖本地文件系统语义。
- 最简单可靠的部署是一个服务端进程独占一个 SQLite 文件。同一主机上多个进程在轻并发下可用，但应保持事务简短并预期写入方竞争。
- 每个插件使用独立的数据库文件可以避免表名冲突。多个插件共享一个 SQLite 文件时也会共享表命名空间；
  只有命名空间不同时迁移历史才相互独立。

## MySQL、PostgreSQL 与 MongoDB 说明

- MySQL 8+：DDL 可能隐式提交，混合 DDL 和 DML 的迁移不是原子的。每个迁移只做一件事，为失败时的部分 schema 做计划，修复历史前先检查 schema。保留历史表使用 `InnoDB` 和 `utf8mb4`。
- PostgreSQL 14+：DDL 是事务性的，失败迁移会干净回滚。使用原生 DDL（`BIGINT GENERATED BY DEFAULT AS
  IDENTITY`、`DOUBLE PRECISION`、`TEXT`）。
- MongoDB：事务需要副本集或分片集群（否则 `ZERO-3112`）。集合必须由迁移创建；`zero_migrations` 和
  `zero_counters` 由框架创建。迁移负责创建索引和校验器；索引不存在意味着不强制唯一性。单机部署适合非事务场景。
- 支持的产品：MySQL 8 或更高版本、PostgreSQL 14 或更高版本、SQLite 3 和 MongoDB。测试 POM 声明
  SQLite JDBC 3.49.1.0、MySQL Connector/J 9.2.0 和 MongoDB driver 5.5.0；模块测试只端到端覆盖
  SQLite，请针对你的部署验证 MySQL、PostgreSQL 和 MongoDB。整体基线见兼容性策略。

## Zero 不做的事情

- 不提供实体驱动的 schema 生成、自动迁移、schema 差异比较或隐式 `CREATE TABLE`。
- 不创建数据库、schema、用户或权限；不解析连接串；不加载驱动。
- 不提供连接池、连接校验、重试或熔断。插件提供可用的 `DataSource` 或 `MongoClient`。
- 不自动回滚、重试或修复迁移；不校验迁移校验和，只校验标识符顺序和前缀。
- 不提供跨实例事务、分布式事务或跨存储事务。
- 不提供 join、OR 条件、分组、聚合、部分列查询或集合列筛选/排序。
- 不提供缓存或身份映射；Repository 读取返回从数据库读出的对象（JSON 中则是内存里的实时实例）。
- 不提供乐观锁或版本列。除非使用带隔离级别的数据库事务或显式的条件 schema 设计，并发读改写可能相互覆盖。
- 不根据 `@Column(key = true)` / `unique = true` 自动创建约束。
- 不提供 JSON 与数据库后端之间、或不同数据库产品之间的数据迁移。
- 不提供备份、恢复或时间点恢复。备份由运维负责。

## 错误代码

| 代码 | 含义 | 常见原因 |
| --- | --- | --- |
| `ZERO-3101` | 表名非法 | 表/集合名不符合 `[a-z0-9_]+`，或两个实体映射到同一名称。 |
| `ZERO-3105` | 实体声明无效 | 缺少 `@Table`、无 public 无参构造器、字段类型不支持、`List` 不是 `List<String>`、重复列、多个 key。 |
| `ZERO-3107` | 在服务器线程执行阻塞数据操作 | 在主线程调用数据库读取、写入、事务或迁移。 |
| `ZERO-3108` | 数据库操作失败 | 连接/连接池失败、SQL 语法错误、锁超时，或其他线程上存在活动事务。 |
| `ZERO-3109` | 数据库迁移失败 | 迁移类非法、标识符重复、历史前缀错误、脏历史行，或 `up`/`down` 失败。 |
| `ZERO-3110` | 数据库 schema 与实体不匹配 | 缺少表/集合或列、存储类型不兼容、文档无法读取。 |
| `ZERO-3111` | 数据约束冲突 | 重复键、unique/key/not-null/check 约束或 schema 约束拒绝写入。 |
| `ZERO-3112` | 数据库部署不支持事务 | 在单机 MongoDB 部署上调用 `DataStore.transaction()`，或不支持的事务操作。 |

`ZERO-3102`（数据文件损坏）、`ZERO-3103`（原子写入失败）、`ZERO-3104`（写入超时）和 `ZERO-3106`
（数据存储已被占用）属于内置 JSON 存储，见[数据指南](/docs/guides/data)。数据库访问周围也可能出现 `ZERO-5001`（非全局线程的生命周期操作）和 `ZERO-5002`（关闭后使用）。完整列表见
[错误代码目录](/docs/troubleshooting/codes)。

## 验证结果

在独立测试库中让第二次写入失败，重新读取两条记录，记下后端和实际状态。SQLite 的验证结果不能推断 MongoDB 的行为。

**相关文档** · [后端与迁移接口](/docs/api/zero-database/database) · [仓储与查询接口](/docs/api/zero-core/data) · [错误码目录](/docs/troubleshooting/codes)
