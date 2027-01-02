---
title: "执行表结构迁移"
description: "创建表结构，核对迁移历史，再验证重复执行的行为。"
extension: zero-database
---

打开仓储说明插件需要什么记录，数据库还需要与之匹配的结构。为每次变更分配版本，才能知道哪些操作已经执行过。

先[连接数据库](/docs/guides/data/backends)，配好同版本的 `zero-database` 和相应驱动。备份已有数据，在临时副本上执行第一次迁移。

修复或回滚前先停止其他写入。开放玩家命令前逐项核对实体字段与数据库列。

## 选择起点

- **空数据库。** 先写一条创建表的迁移。核对结构和已应用的历史记录，再追加第二项变更。
- **已有数据库。** 按顺序读取已记录的迁移编号。保留已执行的类，每次变更新增一个编号。
- **上次执行失败。** 暂停写入，将历史记录与实际结构对照。再次运行无法自动修复只完成了一部分的操作。

## 声明 SQL 迁移

SQL 迁移是 公开的非抽象顶层类，实现 `SqlMigration`，并使用
`@Migration(value = "...", database = DatabaseKind.SQLITE)`（或 `MYSQL`、`POSTGRESQL`）标注；必须提供公开的无参构造器。管理器每次执行时实例化一次。

```java
package com.example.homes.migrations;

import dev.akinova.zero.data.database.DatabaseKind;
import dev.akinova.zero.data.database.Migration;
import dev.akinova.zero.data.database.SqlMigration;
import dev.akinova.zero.data.database.SqlMigrationContext;

@Migration(value = "001_create_homes", database = DatabaseKind.SQLITE)
public final class CreateHomes implements SqlMigration {

    @Override
    public void up(SqlMigrationContext context) {
        context.execute(
                "CREATE TABLE homes ("
                        + "id VARCHAR(64) PRIMARY KEY, "
                        + "player_id VARCHAR(64) NOT NULL, "
                        + "name VARCHAR(64) NOT NULL UNIQUE, "
                        + "level INTEGER NOT NULL, "
                        + "world VARCHAR(64), "
                        + "note VARCHAR(128))");
    }

    @Override
    public void down(SqlMigrationContext context) {
        context.execute("DROP TABLE homes");
    }
}
```

第二个迁移演化 schema。标识符按字典序排序，因此请使用固定宽度的数字前缀，例如 `001_`、`002_`、
`010_`。

```java
@Migration(value = "002_add_home_note", database = DatabaseKind.SQLITE)
public final class AddHomeNote implements SqlMigration {

    @Override
    public void up(SqlMigrationContext context) {
        context.execute("ALTER TABLE homes ADD COLUMN note VARCHAR(128)");
    }

    @Override
    public void down(SqlMigrationContext context) {
        context.execute("ALTER TABLE homes DROP COLUMN note");
    }
}
```

`SqlMigrationContext` 是一次 `up` 或 `down` 调用的 JDBC 会话：

- `execute(String sql, Object... parameters)` 执行一条带位置参数的语句并返回受影响行数（DDL 返回
  `0`）。`UUID` 和 enum 参数以规范字符串形式绑定；`null` 绑定为 SQL `NULL`；其他值使用
  `PreparedStatement.setObject`。
- `connection()` 暴露事务绑定的 `Connection`，用于查询或产品特定的 JDBC 调用。不要关闭它、提交它、回滚它或修改其 auto-commit 模式；事务由管理器管理。
- 使用目标产品的原生 SQL。标注为 `SQLITE` 的迁移会被 `MYSQL` 和 `POSTGRESQL` 忽略，反之亦然。同一段 `CREATE TABLE` 文本并非可移植：类型、自增列和引擎选项都不同。

上面的 DDL 是 SQLite 版本。MySQL 中 `level` 用 `INT`，并追加
`ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`；PostgreSQL 中 `level` 用 `INTEGER`，其余类型保持不变。
`VARCHAR` 列在三种产品上都适用。标识符和类型映射见下文“核对数据库结构与实体”。

## 声明 MongoDB 迁移

MongoDB 迁移是 公开的非抽象顶层类，实现 `MongoMigration`，使用 `database = DatabaseKind.MONGODB`
标注，并有 public 无参构造器。其上下文暴露 `MongoDatabase`；使用驱动 API 创建集合、索引和校验器。

```java
package com.example.homes.migrations;

import com.mongodb.client.model.IndexOptions;
import com.mongodb.client.model.Indexes;
import dev.akinova.zero.data.database.DatabaseKind;
import dev.akinova.zero.data.database.Migration;
import dev.akinova.zero.data.database.MongoMigration;
import dev.akinova.zero.data.database.MongoMigrationContext;

@Migration(value = "001_create_homes", database = DatabaseKind.MONGODB)
public final class CreateHomesMongo implements MongoMigration {

    @Override
    public void up(MongoMigrationContext context) {
        context.database().createCollection("homes");
        context.database()
                .getCollection("homes")
                .createIndex(Indexes.ascending("name"), new IndexOptions().unique(true));
    }

    @Override
    public void down(MongoMigrationContext context) {
        context.database().getCollection("homes").drop();
    }
}
```

- `MongoMigrationContext.database()` 返回目标 `MongoDatabase`。不要关闭持有它的 `MongoClient`。
- 仓储拒绝读写没有迁移创建过的集合（`ZERO-3110`）；这可以避免 MongoDB 在首次插入时静默创建集合。
- MongoDB 迁移不会包装在跨文档事务中。失败的 `up` 或 `down` 可能留下部分集合或索引；历史行会记录失败状态。
- 迁移中创建的索引负责强制唯一性（冲突时 `ZERO-3111`）并支持查询。没有相应索引的集合会接受重复值。

## 核对数据库结构与实体

本指南和[后端与连接](/docs/guides/data/backends)中的示例共用同一个实体：

```java
import dev.akinova.zero.kernel.data.Column;
import dev.akinova.zero.kernel.data.Entity;
import dev.akinova.zero.kernel.data.Table;

@Table("homes")
public final class Home extends Entity<String> {
    @Column("player_id") private String playerId;
    @Column("name") private String name;
    @Column("level") private int level;
    @Column("world") private String world;
    @Column("note") private String note;

    public Home() {}
}
```

实体类和迁移必须在名称和类型上一致。Repository 创建时校验实体元数据；SQL 和 MongoDB 会把缺少表/集合、缺少列或存储值不兼容报告为 `ZERO-3110`。

| 实体字段 | SQL 列 | MongoDB 值 |
| --- | --- | --- |
| `String` | `VARCHAR`/`TEXT` | BSON string |
| `boolean`/`Boolean` | `BOOLEAN`（MySQL 的 `BOOLEAN` 是 `TINYINT(1)`） | BSON boolean |
| `int`/`Integer` | `INTEGER`/`INT` | BSON int32 |
| `long`/`Long` | `BIGINT` | BSON int64 |
| `double`/`Double` | `DOUBLE`/`DOUBLE PRECISION` | BSON double |
| `float`/`Float` | `FLOAT`/`REAL` | BSON double |
| `UUID` | `VARCHAR(36)`（以规范文本存储） | BSON string（规范文本） |
| enum | `VARCHAR`（以常量名存储） | BSON string（常量名） |
| `List<String>` | 保存 JSON 字符串数组的 `VARCHAR`/`TEXT` | BSON 字符串数组 |
| 标识符（`String`） | `VARCHAR(64)` 主键 | `_id`，BSON string |
| 标识符（`Long`） | `BIGINT` 主键，值由数据库生成 | `_id`，BSON int64 |

避免不匹配的规则：

- 列名来自 `@Column`（`value`，为空时用字段名），匹配 `[A-Za-z0-9_-]+`。Zero 总是引用 SQL 标识符，因此 PostgreSQL 和 SQLite 的列名区分大小写；实体和 DDL 中都使用显式的小写 `snake_case` 列名，例如 `@Column("player_id")`。表和集合名匹配 `[a-z0-9_]+`。
- 不要声明名为 `id` 的列；标识符是隐式的。MongoDB 还保留 `_id`。
- `@Column(key = true)` 和 `@Column(unique = true)` **不会**创建数据库约束。SQL 和 MongoDB 需要在迁移中写 `PRIMARY KEY`、`UNIQUE`、`NOT NULL` 或唯一索引。这些注解仍控制 JSON 侧唯一性并表达意图。
- `Entity<String>` 缺失标识符时由 Zero 生成随机 UUID 字符串；SQL 列是 `VARCHAR`，MongoDB 保存字符串
  `_id`。`Entity<Long>` 标识符由数据库（SQL）或 `zero_counters` 序列（MongoDB）生成。DDL 必须提供生成键：
  - SQLite：`id INTEGER PRIMARY KEY AUTOINCREMENT`
  - MySQL：`id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY`
  - PostgreSQL：`id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`
  - MongoDB：无需 schema 变更；插入时序列值写入 `_id`
- `save` 会保留显式标识符：SQL 按 `id` 执行 upsert；MongoDB 按 `_id` 执行
  `replaceOne(..., upsert(true))`。空白 `String` 标识符按缺失处理。
- 读入基本类型字段的存储 `null` 会让字段保持 Java 默认值；读入包装类型或引用字段的 `null` 会设为
  `null`。如果实体会有意保存 `null`，不要把该列标记为 `NOT NULL`。
- 数据库中的额外列会被 Zero 忽略。缺少列、存储值不兼容或标识符为 null 会让读取以 `ZERO-3110` 失败。
- `List<String>` 列只用于存储：可以读写，但 SQL 和 MongoDB 拒绝筛选或排序。不要解析 SQL 中的文本编码；它是实现细节。

继承字段：只要具体实体类带 `@Table` 并继承 `Entity<String>` 或 `Entity<Long>`，父类中声明的
`@Column` 字段也会按声明顺序加入。

## 扫描并应用迁移

迁移从传给 `scan(...)` 的包中发现，并且只由 `run()` 应用。

```java
int applied =
        database.migrations()
                .scan("com.example.homes.migrations")
                .run();
```

- `scan(String... packagePrefixes)` 添加要扫描的包；多次调用会累积，重叠项会去重。只有 公开的非抽象顶层类、带 `@Migration`、实现对应接口并面向当前后端 `DatabaseKind` 的类才会参与。子包也会被扫描。非法包名抛出 `IllegalArgumentException`；迁移类非法、接口不匹配或标识符重复会让 `run()` 以
  `ZERO-3109` 失败。
- `run()` 校验迁移历史，按需创建保留的历史表或集合，按标识符顺序应用待应用迁移，并返回**本次调用**
  应用的数量。重复调用是空操作，返回 `0`。并发运行方可能先领取某个迁移；当前调用会等待、观察到
  `APPLIED`，且不把它计入返回值。
- `scan` 是调用方线程安全的。在 `enable()` 附加后端之后，`run()` 和 `revertLast()` 执行阻塞 I/O，并以 `ZERO-3107` 拒绝服务器主线程。请从异步启动任务调用。管理器不是线程安全的；请在单一时间由一个线程调用。
- `run()` 从不自动重试失败迁移，也不会自行运行。打开存储、查询或升级插件都不会应用待应用迁移。
- 迁移体抛出的异常会包装为 `ZERO-3109`；请检查 cause 获取驱动错误（`ZERO-3108`、`ZERO-3110` 或
  `ZERO-3111`）。迁移体之外的连接或历史表失败表现为 `ZERO-3108`。

在异步启动任务中应用迁移：

```java
@Override
protected void onZeroEnabled(Zero zero) {
    zero.data(Home.class); // open the store on the global thread
    zero.executors().async().execute(() -> {
        try {
            int applied =
                    database.migrations()
                            .scan("com.example.homes.migrations")
                            .run();
            zero.logger().info("Database ready; applied " + applied + " migration(s)");
        } catch (RuntimeException failure) {
            zero.logger().log(Level.SEVERE, "Database migration failed", failure);
        }
    });
}
```

- 在全局线程打开存储和 Repository（`zero.data(...)`），然后在异步 worker 上运行 `run()`。
- 在 `run()` 完成之前，对尚未创建的表的查询或保存会以 `ZERO-3110` 失败。如果命令立即可用，请用就绪标志（或迁移任务的完成回调）对数据操作进行门控。
- 每个数据库只运行一次迁移，而不是每台共享该数据库的服务器都运行一次。并发运行方通过领取机制是安全的，但 30 秒等待和脏状态规则让单一指定运行方更容易运维。

## 验证第二次运行 [#try-it]

成功后检查新表或集合，以及迁移历史。在同一命名空间再次运行相同的迁移集合，已应用的版本不应重复执行变更。

如果第一次执行中途失败，先对照实际结构与迁移记录再决定如何恢复。有些数据库会独立提交结构变更，无法靠外层事务撤销。

## 历史、顺序与并发

管理器在保留的 `zero_migrations` 表（SQL）或集合（MongoDB）中记录历史，按命名空间和目标数据库类型划分。这些行由框架创建、领取和查询；除下文明确的修复流程外，不要在应用代码中操作它们。

SQL 表 `zero_migrations`：

| 列 | 类型 | 含义 |
| --- | --- | --- |
| `namespace` | `VARCHAR(191)` | 后端命名空间。 |
| `target` | `VARCHAR(32)` | `MYSQL`、`POSTGRESQL` 或 `SQLITE`。 |
| `migration_id` | `VARCHAR(191)` | `@Migration` 标识符。 |
| `status` | `VARCHAR(32)` | `APPLIED`、`RUNNING`、`FAILED`、`REVERTING` 或 `REVERT_FAILED`。 |
| `updated_at` | `BIGINT` | 最近一次状态转换的 epoch 毫秒。 |

主键是 `(namespace, target, migration_id)`。MongoDB 集合保存相同字段；其 `_id` 由命名空间、目标和迁移 id 派生，`target` 为 `MONGODB`。管理器按需创建该表/集合（`CREATE TABLE IF NOT EXISTS` 或
`createCollection`），并对并发创建做短暂重试。

排序与校验规则：

- 迁移标识符按字典序排序，在命名空间和目标内唯一。请使用固定宽度数字前缀。
- 已应用历史必须是目标已注册迁移排序后的精确前缀。管理器拒绝删除或重命名已应用迁移，也拒绝添加标识符排在已应用迁移之前的新迁移（`ZERO-3109`）。追加新迁移时使用更大的标识符。
- 每个待应用迁移通过插入一条 `RUNNING` 行来领取；主键使领取具有原子性。只有一个运行方能领取某个迁移。其他运行方最多轮询 30 秒，观察到 `APPLIED` 后跳过它，继续处理下一个待应用迁移。`run()` 的返回值只统计本次调用应用的数量。
- `revertLast()` 通过把最后一个已应用迁移的行改为 `REVERTING` 来领取回滚；只有一个运行方能够领取回滚。并发的 `revertLast()` 会等待，或在行已被删除时返回 `false`。
- 如果运行方在 30 秒窗口结束时仍在等待，会以 `ZERO-3109` 和该行状态失败；请保持迁移简短，或由单一指定服务器执行。
- 除成功的 `revertLast()` 或手动修复外，历史行不会被删除。

## 事务行为

- 每个 SQL 迁移在一个关闭 auto-commit 的连接上运行；管理器在 `up`/`down` 返回后提交，失败时回滚。
  SQLite 和 PostgreSQL 会随事务回滚 DDL。MySQL 可能隐式提交 DDL，因此只有其 DML 能可靠回滚。
- 迁移体返回后，管理器在同一连接上（恢复 auto-commit 后）把历史行更新为 `APPLIED`（或在 `down`
  后删除）。这一步不在迁移事务内；如果在提交与状态更新之间崩溃，会留下 `RUNNING` 行，需要修复。
- MongoDB 迁移没有包装事务。每个驱动操作在执行时立即生效。
- 不要在迁移内部开始、提交或回滚事务，也不要修改连接的 auto-commit 模式。使用 `execute` 或
  `connection()` 在提供的会话上读写。
- 迁移管理器不可重入：不要在迁移体内调用 `run()` 或 `revertLast()`。

## 脏状态与修复

失败或中断的迁移会留下非 `APPLIED` 行，阻止后续 `run()` 和 `revertLast()`。没有自动重试、恢复或修复命令。

| 状态 | 含义 | 对后续调用的影响 |
| --- | --- | --- |
| `APPLIED` | 迁移已完成。 | 继续历史校验。 |
| `RUNNING` | 某运行方已领取并正在执行 `up`（或已崩溃）。 | 其他运行方等待最多 30 秒，之后以 `ZERO-3109` 失败。 |
| `FAILED` | `up` 抛出异常或失败。 | 立即以 `ZERO-3109` 阻止。 |
| `REVERTING` | 某运行方已领取回滚并正在执行 `down`（或已崩溃）。 | 其他运行方等待最多 30 秒，之后以 `ZERO-3109` 失败。 |
| `REVERT_FAILED` | `down` 抛出异常或失败。 | 立即以 `ZERO-3109` 阻止。 |

各产品的失败行为：

- SQLite 和 PostgreSQL：`up` 和 `down` 在事务中运行，DDL 也是事务性的。失败会回滚 schema 变更并把行标记为 `FAILED`（或 `REVERT_FAILED`）。schema 通常没有变化，但该行仍会阻止后续运行，直到修复。
- MySQL：DDL 可能隐式提交。在 `CREATE` 或 `ALTER` 之后失败，可能留下部分 schema 变更以及脏行。修复前先检查 schema。
- MongoDB：迁移没有事务包装。失败可能已改变部分集合、索引或文档。修复前先检查它们。

修复流程（维护窗口，所有服务器和写入方停止）：

1. 备份数据库以及受影响命名空间和目标的 `zero_migrations` 行。
2. 对照该迁移的 `up`（或 `down`）操作与真实 schema，确认已应用的部分。手动把 schema 修复到迁移预期的状态（或撤销部分变更）。
3. 根据确认的状态更新或删除脏历史行：
   - 如果迁移变更已完整生效并验证，把它标记为已应用：SQL 中把 `status` 设为 `APPLIED`，例如
     `UPDATE zero_migrations SET status = 'APPLIED', updated_at = <epoch_millis> WHERE namespace = 'my_plugin' AND target = 'MYSQL' AND migration_id = '002_add_home_note'`。
     MongoDB 中更新匹配 `namespace` 和 `migration_id` 的文档，设置 `status: "APPLIED"`。
   - 如果变更未生效且 schema 已恢复到迁移前状态，删除该行（`DELETE FROM zero_migrations WHERE ...`
     或 `deleteOne(...)`）。迁移重新变为待应用，下次 `run()` 会重试。
   - 对 `REVERT_FAILED`，要么手动完成 `down` 后删除该行，要么把 schema 恢复到已应用状态并把状态改回
     `APPLIED`。
4. 启动一台服务器，运行 `run()`，确认返回 `0`（或只重新应用你特意重置的迁移），且没有残留脏行。
5. 修复迁移类，避免同样失败再次发生，再让历史保持该状态。

不要在未修复 schema 前删除脏行：重新运行一个表或集合已存在的迁移通常会再次失败并产生新的脏行。不要在运行方仍可能活动时修改历史。

## 回滚迁移

回滚始终显式执行，并应在所有写入方停止的维护窗口内进行。

```java
boolean reverted = database.migrations().revertLast();
```

- `revertLast()` 执行最后一个已应用迁移的 `down` 方法并删除其历史行，使其重新变为待应用。之后的
  `run()` 会用 `up` 重新应用它。返回 `false` 表示没有已应用迁移（或并发运行方已回滚）。
- 它只回滚一个迁移。继续回滚请重复调用；设计 `down` 时，确保撤销较晚的迁移不会破坏较早的迁移。
- 历史仍必须是已注册迁移的合法前缀；`revertLast()` 会以 `ZERO-3109` 拒绝脏或乱序历史。
- 如果 `down` 抛出异常，行会被标记为 `REVERT_FAILED` 并阻止后续调用。MySQL 和 MongoDB 的 schema 可能只回滚了一部分。请为每个迁移实现真正的 `down`；如果某个迁移有意不可逆，让 `down` 抛出清晰异常，并把回滚当作运维流程而不是日常操作。
- `revertLast()` 永远不会自动调用——`run()`、升级和停用都不会调用它。
- SQLite 和 PostgreSQL 把 `down` 包在事务中。MySQL DDL 可能隐式提交；MongoDB 的 `down` 没有事务。

## 验证迁移配置

1. 在空数据库上运行 `run()`，确认返回待应用迁移数量，且表/集合与 `zero_migrations` 行存在，状态为
   `APPLIED`。
2. 再次运行 `run()`：返回 `0`，且不重写历史。
3. 通过 Repository 插入一行，重启服务器并读回。
4. 运行 `revertLast()`，确认返回 `true`，schema 变更已消失且历史行已删除；再次运行 `run()`，确认迁移被重新应用。
5. 在临时数据库上引入一个失败迁移：确认历史行为 `FAILED`，下次 `run()` 以 `ZERO-3109` 失败，且没有自动重试。
6. 并发场景下，让两台服务器连接同一数据库和命名空间：每个迁移总共只应用一次，历史行完全一致。

## 区分线程错误与历史异常

遇到 `ZERO-3107` 时，把阻塞操作移出服务器线程。历史记录标记为脏时先查明原因再重试。[对照 SQLite 测试](https://github.com/qianmo2233/Zero/blob/main/zero-database/src/test/java/dev/akinova/zero/data/database/DatabaseMigrationTest.java)。

**相关文档** · [筛选与分页查询](/docs/guides/data/queries) · [后端与迁移接口](/docs/api/zero-database/database) · [错误码目录](/docs/troubleshooting/codes)
