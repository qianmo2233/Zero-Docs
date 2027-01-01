# 可选的 Zero Database 后端

状态：实验性，自 `0.10.0` 起。负责人：data owner。适用于 `dev.akinova:zero-database`。

Zero 自带 JSON 存储。需要数据库的插件可以添加可选的 `zero-database` 产物，显式选择后端，
并自行提供驱动和连接源。`zero-paper` 和 `zero-database` 都不会内嵌任何数据库驱动。

内置存储见[数据指南](/docs/zero-core/guides/data)；共享查询 DSL 可用于所有后端，见
[流式查询](/docs/zero-core/guides/query-dsl)。

## 选择后端

Zero Database 把核心 `Repository`、`Query` 和 `DataStore` 契约连接到 SQLite、MySQL、
PostgreSQL 或 MongoDB。系统不会从实体类推断表结构：表、列、索引、集合和约束都来自显式注册的
迁移。驱动、连接池和客户端由插件提供；Zero 不会加载驱动、解析 JDBC URL、下载产物或关闭调用方
持有的连接源。

### 何时选择数据库后端 [#when-to-choose-a-database-backend]

当数据只属于一个服务端、表能整体放入内存，并且[容量建议](/docs/zero-core/advanced/compatibility)
在可接受范围内时，使用默认 JSON 存储。出现以下需求时选择 Zero Database：

- 多台服务端、多个进程或外部工具共享同一份数据；
- 表规模超过 JSON 建议值（每张表 100,000 行或 50 MB）；
- 需要真实数据库事务、SQL 报表、备份或现有数据库部署；
- 需要由插件管理 MongoDB 集合、索引或校验器。

切换后端不会自动导入已有 JSON 文件或 UltiTools 数据。需要规划导出和导入，或在新后端上从空数据
开始。两种存储暴露同一套仓储契约，但线程、事务和 schema 归属不同；迁移生产数据前请先阅读
[事务与限制](/docs/zero-database/guides/limits)。

### 添加依赖

同时添加同版本的 `dev.akinova:zero-paper` 和 `dev.akinova:zero-database`，再添加你选择的驱动和
连接池。已发布的 `zero-database` POM 不声明任何依赖，因此不会替你引入 `zero-paper` 或驱动。

| 用途 | 产物 | 说明 |
| --- | --- | --- |
| Zero 核心运行时 | `dev.akinova:zero-paper` | 必须与 `zero-database` 配合；提供契约和 `ZeroBuilder`。 |
| 数据库入口 | `dev.akinova:zero-database` | `ZeroDatabase`、`MongoZeroDatabase`、迁移和两个迁移管理器。 |
| SQLite 驱动 | `org.xerial:sqlite-jdbc` | 测试基线 `3.49.1.0`；嵌入式，无需独立服务端。模块测试端到端覆盖 SQLite。 |
| MySQL 驱动与连接池 | `com.mysql:mysql-connector-j` 和例如 `com.zaxxer:HikariCP` | 测试 POM 声明驱动 `9.2.0`，MySQL 方言有单元测试；模块测试不启动真实 MySQL 服务端。也可使用你现有的任意 `javax.sql.DataSource`。 |
| PostgreSQL 驱动与连接池 | `org.postgresql:postgresql` 和例如 `com.zaxxer:HikariCP` | 选择与服务器匹配的当前版本；Zero 不固定它们。模块测试不启动真实 PostgreSQL 服务端。 |
| MongoDB 驱动 | `org.mongodb:mongodb-driver-sync` | 测试基线 `5.5.0`；过滤器和管道在没有真实服务端的情况下做编译测试。只使用 SQL 的插件不需要它。 |

打包规则：

- 把 `zero-paper`、`zero-database`、驱动和连接池一起 shade 进插件 JAR，或把 Zero 放入 Paper 的
  `libraries` 并 shade `zero-database` 与驱动。两个 Zero 产物必须版本一致、重定位策略一致。
- 如果重定位 `dev.akinova.zero`，两个产物都使用同一重定位规则。不要重定位驱动或连接池的类。
- `ZeroDatabase` 不引用 MongoDB 类，因此只用 SQL 的插件可以不携带 MongoDB 驱动。此时不要在代码中
  引用 `MongoZeroDatabase` 或 Mongo 迁移类型。
- 凭据和连接串应放在运维配置或环境变量中，不要硬编码进插件 JAR。

### SQLite

```java
import org.sqlite.SQLiteDataSource;

SQLiteDataSource source = new SQLiteDataSource();
source.setUrl("jdbc:sqlite:" + getDataFolder().toPath().resolve("homes.db"));
source.setJournalMode("WAL");  // persisted in the database file
source.setBusyTimeout(5000);   // milliseconds; applied to every connection

ZeroDatabase database =
        ZeroDatabase.jdbc(
                "my_plugin", DatabaseKind.SQLITE, source, getClass().getClassLoader());
```

- SQLite 是嵌入式的：无需安装服务端，驱动在需要时打开数据库文件。把文件放在插件数据目录下，并
  纳入备份。
- 当多个连接或进程可能访问同一文件时，强烈建议启用 `WAL` 并设置 busy timeout。测试套件在并发迁移
  场景使用 WAL 加 5,000 毫秒 busy timeout。多进程规则见[SQLite 部署说明](/docs/zero-database/guides/limits)。
- `SQLITE` 支持事务性 DDL，失败的迁移会回滚 schema 变更。
- 不要把数据库文件放在网络文件系统上；SQLite 的锁依赖本地文件系统语义。

### MySQL 与 PostgreSQL

```java
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

HikariConfig config = new HikariConfig();
config.setJdbcUrl("jdbc:mysql://localhost:3306/my_plugin");
config.setUsername(System.getenv("ZERO_DB_USER"));
config.setPassword(System.getenv("ZERO_DB_PASSWORD"));
config.setMaximumPoolSize(8);
config.setInitializationFailTimeout(-1); // start the pool lazily; no connection check in configure()
HikariDataSource source = new HikariDataSource(config);

ZeroDatabase database =
        ZeroDatabase.jdbc(
                "my_plugin", DatabaseKind.MYSQL, source, getClass().getClassLoader());
```

PostgreSQL 只需把 URL 改为 `jdbc:postgresql://localhost:5432/my_plugin`，把类型改为
`DatabaseKind.POSTGRESQL`，其余相同。可以使用任意 `DataSource`，不限于 HikariCP。

- 启动插件前先创建数据库和 schema；如果由插件执行迁移，请给插件用户授予 DDL 和 DML 权限。
  Zero 不会创建数据库、schema 或用户。
- 连接池拥有连接。Zero 在每次操作或每个打开的事务中借用一个连接并归还；插件停止时关闭
  `DataSource`。某些连接池在构造时就会建立初始连接（HikariCP 在 `initializationFailTimeout` 为负时
  除外），因此创建连接池可能阻塞调用线程；Zero 自己的工厂不执行 I/O。
- MySQL 8 或更高版本；PostgreSQL 14 或更高版本。MySQL DDL 可能隐式提交，因此失败的 MySQL 迁移
  可能留下部分 schema 变更以及脏历史行；PostgreSQL DDL 会随事务回滚。
- 连接池保持适中。一个数据库事务会占用一个连接，并且存储同一时间只允许一个打开的事务。

### MongoDB

```java
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;

MongoClient client = MongoClients.create(connectionString);
MongoZeroDatabase database =
        MongoZeroDatabase.mongo(
                "my_plugin", client, "my_plugin", getClass().getClassLoader());
```

- `ZeroDatabase.jdbc(...)` 会拒绝 `DatabaseKind.MONGODB`；请使用 `MongoZeroDatabase.mongo(...)`。
- 命名空间（上面的 `my_plugin`）不是数据库名（第二个 `my_plugin`）。命名空间划分迁移历史和
  `zero_counters` 集合；数据库名选择目标 MongoDB 数据库。每个插件使用稳定的小写命名空间。
- 驱动连接池属于 `MongoClient`。插件停止时关闭客户端；Zero 不会关闭它。MongoDB 会在需要时惰性
  创建数据库和集合，但 **Zero 不会**：仓储拒绝读写没有迁移创建过的集合（`ZERO-3110`）。请在迁移中
  创建集合和索引。
- `DataStore.transaction()` 需要副本集或分片集群。单机部署会以 `ZERO-3112` 拒绝；非事务读写仍可
  使用。
- 只使用 SQL 的插件不需要在类路径上放置 `mongodb-driver-sync`。

### 将后端接入 Zero

在 `ZeroBuilder.enable()` 之前创建后端，并通过 `ZeroBuilder.dataBackend(...)` 传入。该调用替换当前
实例的数据存储；不调用时 Zero 使用 JSON 存储。一个后端实例只能属于一个 `Zero` 实例。

下面的示例把 MySQL 接入 `ZeroPlugin`。它假定你已按[显式迁移](/docs/zero-database/guides/migrations)
声明 `Home` 实体和迁移。

```java
import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import dev.akinova.zero.Zero;
import dev.akinova.zero.ZeroBuilder;
import dev.akinova.zero.data.database.DatabaseKind;
import dev.akinova.zero.data.database.ZeroDatabase;
import dev.akinova.zero.platform.paper.ZeroPlugin;
import java.util.logging.Level;

public class HomePlugin extends ZeroPlugin {

    private HikariDataSource source;
    private ZeroDatabase database;

    @Override
    protected void configure(ZeroBuilder builder) {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl("jdbc:mysql://localhost:3306/my_plugin");
        config.setUsername(System.getenv("ZERO_DB_USER"));
        config.setPassword(System.getenv("ZERO_DB_PASSWORD"));
        config.setMaximumPoolSize(8);
        config.setInitializationFailTimeout(-1); // start lazily; no connection check in configure()
config.setInitializationFailTimeout(-1); // start the pool lazily; no connection check in configure()
        source = new HikariDataSource(config);
        database =
                ZeroDatabase.jdbc(
                        "my_plugin", DatabaseKind.MYSQL, source, getClass().getClassLoader());
        builder.dataBackend(database);
    }

    @Override
    protected void onZeroEnabled(Zero zero) {
        // Opening the store and registering the repository is metadata work: run it on the global thread.
        zero.data(Home.class);
        // Reads, writes, transactions and migrations block: run them off the server thread.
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

    @Override
    protected void onZeroDisabled(Zero zero) {
        // Stop writers and close transactions first. Zero closes the store after this hook and
        // never closes the caller-owned pool.
        source.close();
    }
}
```

该示例依赖以下契约：

- `ZeroDatabase.jdbc` / `MongoZeroDatabase.mongo` 的创建是调用方线程安全的，不会连接数据库。
  `attach(context)` 在 `enable()` 期间执行；存储首次访问数据（`zero.dataStore()`、`zero.data(...)`）
  时在服务器全局线程打开，并由 Zero 在关闭期间关闭。
- 首次 `zero.data(...)` 或 `zero.dataStore()` 必须在全局线程执行（否则抛出 `ZERO-5001`）。在全局
  线程取得 Repository，然后在异步任务中使用。
- 数据库读取、写入、查询、事务和迁移都会阻塞，并会以 `ZERO-3107` 拒绝服务器主线程。请通过
  `zero.executors().async()`（或自己的 worker 执行器）执行，并用 `Execution.thenOn(...)` 把结果
  交回相应上下文。
- Zero 不会关闭连接池或客户端。使用 `ZeroPlugin` 时，`onZeroDisabled(Zero)` 在 Zero 关闭数据存储
  之前运行。请在此停止写入方并确保没有打开的事务，再关闭连接池；否则存储关闭时的回滚可能因连接或
  会话已消失而失败。如果需要严格先关闭 Zero，请保留手动 `JavaPlugin` 生命周期，并在关闭连接池前先
  调用 `zero.close()`。
- JSON 数据目录（`ZeroBuilder.data(...)`）和 `dataFlushTimeout` 只对 JSON 存储生效。数据库后端忽略
  该目录，其 `flush()` 是空操作。

### 命名空间、类加载器与所有权

- 命名空间匹配 `[a-z0-9_]{1,96}`，与目标数据库类型一起构成迁移历史的键。修改命名空间会让已应用的
  迁移重新表现为待应用，并重置 MongoDB 长整型 ID 计数器。请选择稳定命名空间，通常为小写插件名。
- `ZeroDatabase` 接受 `MYSQL`、`POSTGRESQL` 或 `SQLITE`；传入 `MONGODB` 会抛出
  `IllegalArgumentException`。`MongoZeroDatabase` 始终面向 MongoDB。类型必须显式指定，绝不从 JDBC
  URL 或驱动类名推断。
- 如果依赖包扫描发现迁移类，请把插件类加载器作为第四个参数传入。三参数重载使用线程上下文类加载器，
  在 Paper 上可能看不到插件类。详见[显式迁移](/docs/zero-database/guides/migrations)。
- 一个后端实例属于一个 `Zero` 实例。不要在多个实例或重载之间复用 `ZeroDatabase` 或
  `MongoZeroDatabase` 对象；每次创建新的 `Zero` 时都创建新实例。
- 保留名称：`zero_migrations`（SQL 表或 MongoDB 集合）保存迁移历史；`zero_counters`（MongoDB 集合）
  保存长整型 ID 序列。不要用这些名称创建实体表或集合，也不要在运行之间删除它们。
- 最高层契约：`ZeroDatabase` 和 `MongoZeroDatabase` 实现核心
  `dev.akinova.zero.kernel.data.spi.DataBackend` 接口。自定义后端也可以实现同一 SPI；见
  [核心数据 API 参考](/docs/zero-core/api-reference/data)。

### 验证连接

1. 使用测试数据库启动服务器，确认插件日志打印 `applied N migration(s)`，且没有 `ZERO-3107`
   （主线程阻塞）、`ZERO-3108`（驱动/连接）或 `ZERO-3110`（缺少表或集合）。
2. 运行一条会保存并查询数据的命令或测试，重启服务器后确认数据仍然存在。
3. 正常停止服务器，确认连接池或 `MongoClient` 已关闭，且没有遗留打开的事务。
4. 在单机 MongoDB 部署上，确认 `DataStore.transaction()` 以 `ZERO-3112` 失败；这是文档化的部署
   限制，不是缺陷。

## 流式查询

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

### 构建流式查询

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

### 运算符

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

### 不可变性与复用查询

每个构建器方法都返回新的不可变值；已有构建器不会改变。

```java
var active = homes.query().where("player_id").eq(playerId);

List<Home> alphabetical = active.orderBy("name").list();
long count = active.count();      // no ordering or window
List<Home> nextPage = active.orderBy("name").offset(10).limit(10).list();
```

`orderBy`、`offset`、`limit` 或终止操作都不会改变基础查询。构建器和列句柄可以安全地保存并在任意
线程复用；只有终止操作会访问后端，并遵循后端的线程契约。

### null 值

- `IS_NULL` 和 `IS_NOT_NULL` 在所有后端都可用，包括 `"id"`（标识符永远不为 `null`，所以对 `id`
  使用 `IS_NULL` 不会匹配任何行）。
- 排序比较（`gt`、`gte`、`lt`、`lte`）永远不会匹配存储的 `null`。
- 除条件本身外，`COUNT` 和 `EXISTS` 不受 null 匹配规则影响。
- `NE` 见上面的 null 规则：所有后端都会包含 null 行。
- JSON 上对 `null` id 做相等查询返回空结果；SQL 和 MongoDB 会拒绝 `null` 操作数。请使用
  `isNull()`/`isNotNull()`，不要把 `null` 传给 `eq`。

### 排序与并列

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

### 窗口与分页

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

### 终止操作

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

### 不可变的 `Query` 值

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

### 值类型与后端差异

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

### 线程与 I/O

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

### 常见错误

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

## 显式迁移

系统不会从实体类推断表结构。每个数据库特定的变化写一个迁移类，使用稳定的标识符和目标数据库类型
标注，然后扫描包含它的包。启动、查询或升级插件都不会自动同步 schema：打开存储、执行查询或更新
插件都不会应用迁移。

### 声明 SQL 迁移

SQL 迁移是 public 的具体顶层类，实现 `SqlMigration`，并使用
`@Migration(value = "...", database = DatabaseKind.SQLITE)`（或 `MYSQL`、`POSTGRESQL`）标注；必须
有 public 无参构造器。管理器每次执行时实例化一次。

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
- `connection()` 暴露事务绑定的 `Connection`，用于查询或产品特定的 JDBC 调用。不要关闭它、提交它、
  回滚它或修改其 auto-commit 模式；事务由管理器管理。
- 使用目标产品的原生 SQL。标注为 `SQLITE` 的迁移会被 `MYSQL` 和 `POSTGRESQL` 忽略，反之亦然。
  同一段 `CREATE TABLE` 文本并非可移植：类型、自增列和引擎选项都不同。

上面的 DDL 是 SQLite 版本。MySQL 中 `level` 用 `INT`，并追加
`ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`；PostgreSQL 中 `level` 用 `INTEGER`，其余类型保持不变。
`VARCHAR` 列在三种产品上都适用。标识符和类型映射见下文“Schema 必须与实体匹配”。

### 声明 MongoDB 迁移

MongoDB 迁移是 public 的具体顶层类，实现 `MongoMigration`，使用 `database = DatabaseKind.MONGODB`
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
- MongoDB 迁移不会包装在跨文档事务中。失败的 `up` 或 `down` 可能留下部分集合或索引；历史行会记录
  失败状态。
- 迁移中创建的索引负责强制唯一性（冲突时 `ZERO-3111`）并支持查询。没有相应索引的集合会接受重复值。

### Schema 必须与实体匹配

本指南和[后端与连接](/docs/zero-database/guides/backends)中的示例共用同一个实体：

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

实体类和迁移必须在名称和类型上一致。Repository 创建时校验实体元数据；SQL 和 MongoDB 会把缺少
表/集合、缺少列或存储值不兼容报告为 `ZERO-3110`。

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

- 列名来自 `@Column`（`value`，为空时用字段名），匹配 `[A-Za-z0-9_-]+`。Zero 总是引用 SQL 标识符，
  因此 PostgreSQL 和 SQLite 的列名区分大小写；实体和 DDL 中都使用显式的小写 `snake_case` 列名，
  例如 `@Column("player_id")`。表和集合名匹配 `[a-z0-9_]+`。
- 不要声明名为 `id` 的列；标识符是隐式的。MongoDB 还保留 `_id`。
- `@Column(key = true)` 和 `@Column(unique = true)` **不会**创建数据库约束。SQL 和 MongoDB 需要在
  迁移中写 `PRIMARY KEY`、`UNIQUE`、`NOT NULL` 或唯一索引。这些注解仍控制 JSON 侧唯一性并表达意图。
- `Entity<String>` 缺失标识符时由 Zero 生成随机 UUID 字符串；SQL 列是 `VARCHAR`，MongoDB 保存字符串
  `_id`。`Entity<Long>` 标识符由数据库（SQL）或 `zero_counters` 序列（MongoDB）生成。DDL 必须提供
  生成键：
  - SQLite：`id INTEGER PRIMARY KEY AUTOINCREMENT`
  - MySQL：`id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY`
  - PostgreSQL：`id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`
  - MongoDB：无需 schema 变更；插入时序列值写入 `_id`
- `save` 会保留显式标识符：SQL 按 `id` 执行 upsert；MongoDB 按 `_id` 执行
  `replaceOne(..., upsert(true))`。空白 `String` 标识符按缺失处理。
- 读入基本类型字段的存储 `null` 会让字段保持 Java 默认值；读入包装类型或引用字段的 `null` 会设为
  `null`。如果实体会有意保存 `null`，不要把该列标记为 `NOT NULL`。
- 数据库中的额外列会被 Zero 忽略。缺少列、存储值不兼容或标识符为 null 会让读取以 `ZERO-3110` 失败。
- `List<String>` 列只用于存储：可以读写，但 SQL 和 MongoDB 拒绝筛选或排序。不要解析 SQL 中的文本
  编码；它是实现细节。

继承字段：只要具体实体类带 `@Table` 并继承 `Entity<String>` 或 `Entity<Long>`，父类中声明的
`@Column` 字段也会按声明顺序加入。

### 扫描并应用迁移

迁移从传给 `scan(...)` 的包中发现，并且只由 `run()` 应用。

```java
int applied =
        database.migrations()
                .scan("com.example.homes.migrations")
                .run();
```

- `scan(String... packagePrefixes)` 添加要扫描的包；多次调用会累积，重叠项会去重。只有 public 的
  具体顶层类、带 `@Migration`、实现对应接口并面向当前后端 `DatabaseKind` 的类才会参与。子包也会被
  扫描。非法包名抛出 `IllegalArgumentException`；迁移类非法、接口不匹配或标识符重复会让 `run()` 以
  `ZERO-3109` 失败。
- `run()` 校验迁移历史，按需创建保留的历史表或集合，按标识符顺序应用待应用迁移，并返回**本次调用**
  应用的数量。重复调用是空操作，返回 `0`。并发运行方可能先领取某个迁移；当前调用会等待、观察到
  `APPLIED`，且不把它计入返回值。
- `scan` 是调用方线程安全的。在 `enable()` 附加后端之后，`run()` 和 `revertLast()` 执行阻塞 I/O，
  并以 `ZERO-3107` 拒绝服务器主线程。请从异步启动任务调用。管理器不是线程安全的；请在单一时间由
  一个线程调用。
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
- 在 `run()` 完成之前，对尚未创建的表的查询或保存会以 `ZERO-3110` 失败。如果命令立即可用，请用就绪
  标志（或迁移任务的完成回调）对数据操作进行门控。
- 每个数据库只运行一次迁移，而不是每台共享该数据库的服务器都运行一次。并发运行方通过领取机制是
  安全的，但 30 秒等待和脏状态规则让单一指定运行方更容易运维。

### 历史、顺序与并发

管理器在保留的 `zero_migrations` 表（SQL）或集合（MongoDB）中记录历史，按命名空间和目标数据库
类型划分。这些行由框架创建、领取和查询；除下文明确的修复流程外，不要在应用代码中操作它们。

SQL 表 `zero_migrations`：

| 列 | 类型 | 含义 |
| --- | --- | --- |
| `namespace` | `VARCHAR(191)` | 后端命名空间。 |
| `target` | `VARCHAR(32)` | `MYSQL`、`POSTGRESQL` 或 `SQLITE`。 |
| `migration_id` | `VARCHAR(191)` | `@Migration` 标识符。 |
| `status` | `VARCHAR(32)` | `APPLIED`、`RUNNING`、`FAILED`、`REVERTING` 或 `REVERT_FAILED`。 |
| `updated_at` | `BIGINT` | 最近一次状态转换的 epoch 毫秒。 |

主键是 `(namespace, target, migration_id)`。MongoDB 集合保存相同字段；其 `_id` 由命名空间、目标和
迁移 id 派生，`target` 为 `MONGODB`。管理器按需创建该表/集合（`CREATE TABLE IF NOT EXISTS` 或
`createCollection`），并对并发创建做短暂重试。

排序与校验规则：

- 迁移标识符按字典序排序，在命名空间和目标内唯一。请使用固定宽度数字前缀。
- 已应用历史必须是目标已注册迁移排序后的精确前缀。管理器拒绝删除或重命名已应用迁移，也拒绝添加
  标识符排在已应用迁移之前的新迁移（`ZERO-3109`）。追加新迁移时使用更大的标识符。
- 每个待应用迁移通过插入一条 `RUNNING` 行来领取；主键使领取具有原子性。只有一个运行方能领取某个
  迁移。其他运行方最多轮询 30 秒，观察到 `APPLIED` 后跳过它，继续处理下一个待应用迁移。`run()` 的
  返回值只统计本次调用应用的数量。
- `revertLast()` 通过把最后一个已应用迁移的行改为 `REVERTING` 来领取回滚；只有一个运行方能够领取
  回滚。并发的 `revertLast()` 会等待，或在行已被删除时返回 `false`。
- 如果运行方在 30 秒窗口结束时仍在等待，会以 `ZERO-3109` 和该行状态失败；请保持迁移简短，或由
  单一指定服务器执行。
- 除成功的 `revertLast()` 或手动修复外，历史行不会被删除。

### 脏状态与修复

失败或中断的迁移会留下非 `APPLIED` 行，阻止后续 `run()` 和 `revertLast()`。没有自动重试、恢复或
修复命令。

| 状态 | 含义 | 对后续调用的影响 |
| --- | --- | --- |
| `APPLIED` | 迁移已完成。 | 继续历史校验。 |
| `RUNNING` | 某运行方已领取并正在执行 `up`（或已崩溃）。 | 其他运行方等待最多 30 秒，之后以 `ZERO-3109` 失败。 |
| `FAILED` | `up` 抛出异常或失败。 | 立即以 `ZERO-3109` 阻止。 |
| `REVERTING` | 某运行方已领取回滚并正在执行 `down`（或已崩溃）。 | 其他运行方等待最多 30 秒，之后以 `ZERO-3109` 失败。 |
| `REVERT_FAILED` | `down` 抛出异常或失败。 | 立即以 `ZERO-3109` 阻止。 |

各产品的失败行为：

- SQLite 和 PostgreSQL：`up` 和 `down` 在事务中运行，DDL 也是事务性的。失败会回滚 schema 变更并把行
  标记为 `FAILED`（或 `REVERT_FAILED`）。schema 通常没有变化，但该行仍会阻止后续运行，直到修复。
- MySQL：DDL 可能隐式提交。在 `CREATE` 或 `ALTER` 之后失败，可能留下部分 schema 变更以及脏行。
  修复前先检查 schema。
- MongoDB：迁移没有事务包装。失败可能已改变部分集合、索引或文档。修复前先检查它们。

修复流程（维护窗口，所有服务器和写入方停止）：

1. 备份数据库以及受影响命名空间和目标的 `zero_migrations` 行。
2. 对照该迁移的 `up`（或 `down`）操作与真实 schema，确认已应用的部分。手动把 schema 修复到迁移预期
   的状态（或撤销部分变更）。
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

不要在未修复 schema 前删除脏行：重新运行一个表或集合已存在的迁移通常会再次失败并产生新的脏行。
不要在运行方仍可能活动时修改历史。

### 回滚迁移

回滚始终显式执行，并应在所有写入方停止的维护窗口内进行。

```java
boolean reverted = database.migrations().revertLast();
```

- `revertLast()` 执行最后一个已应用迁移的 `down` 方法并删除其历史行，使其重新变为待应用。之后的
  `run()` 会用 `up` 重新应用它。返回 `false` 表示没有已应用迁移（或并发运行方已回滚）。
- 它只回滚一个迁移。继续回滚请重复调用；设计 `down` 时，确保撤销较晚的迁移不会破坏较早的迁移。
- 历史仍必须是已注册迁移的合法前缀；`revertLast()` 会以 `ZERO-3109` 拒绝脏或乱序历史。
- 如果 `down` 抛出异常，行会被标记为 `REVERT_FAILED` 并阻止后续调用。MySQL 和 MongoDB 的 schema 可能
  只回滚了一部分。请为每个迁移实现真正的 `down`；如果某个迁移有意不可逆，让 `down` 抛出清晰异常，
  并把回滚当作运维流程而不是日常操作。
- `revertLast()` 永远不会自动调用——`run()`、升级和停用都不会调用它。
- SQLite 和 PostgreSQL 把 `down` 包在事务中。MySQL DDL 可能隐式提交；MongoDB 的 `down` 没有事务。

### 事务行为

- 每个 SQL 迁移在一个关闭 auto-commit 的连接上运行；管理器在 `up`/`down` 返回后提交，失败时回滚。
  SQLite 和 PostgreSQL 会随事务回滚 DDL。MySQL 可能隐式提交 DDL，因此只有其 DML 能可靠回滚。
- 迁移体返回后，管理器在同一连接上（恢复 auto-commit 后）把历史行更新为 `APPLIED`（或在 `down`
  后删除）。这一步不在迁移事务内；如果在提交与状态更新之间崩溃，会留下 `RUNNING` 行，需要修复。
- MongoDB 迁移没有包装事务。每个驱动操作在执行时立即生效。
- 不要在迁移内部开始、提交或回滚事务，也不要修改连接的 auto-commit 模式。使用 `execute` 或
  `connection()` 在提供的会话上读写。
- 迁移管理器不可重入：不要在迁移体内调用 `run()` 或 `revertLast()`。

### 验证迁移配置

1. 在空数据库上运行 `run()`，确认返回待应用迁移数量，且表/集合与 `zero_migrations` 行存在，状态为
   `APPLIED`。
2. 再次运行 `run()`：返回 `0`，且不重写历史。
3. 通过 Repository 插入一行，重启服务器并读回。
4. 运行 `revertLast()`，确认返回 `true`，schema 变更已消失且历史行已删除；再次运行 `run()`，确认
   迁移被重新应用。
5. 在临时数据库上引入一个失败迁移：确认历史行为 `FAILED`，下次 `run()` 以 `ZERO-3109` 失败，且没有
   自动重试。
6. 并发场景下，让两台服务器连接同一数据库和命名空间：每个迁移总共只应用一次，历史行完全一致。

## 语义与限制

Zero Database 使用真实事务和真实的 SQL/MongoDB 执行，其线程、schema 和部署规则与内置 JSON 存储不同。
本页列出可以依赖的行为、后端会拒绝的查询，以及 Zero 不做的事情。

### 线程与阻塞

| 工作 | JSON 默认 | Zero Database |
| --- | --- | --- |
| 打开存储和 Repository | 全局线程；加载并解析表文件。 | 全局线程；只处理元数据，不建立连接。 |
| 读取、保存、查询、分页、删除 | 全局线程。 | 非主线程；阻塞。主线程上抛出 `ZERO-3107`。 |
| 事务 | 全局线程；内存快照。 | 非主线程；真实 JDBC 事务或 MongoDB 会话。 |
| 迁移扫描 | 不适用。 | 调用方线程安全。 |
| 迁移运行/回滚 | 不适用。 | 非主线程；阻塞。主线程上抛出 `ZERO-3107`。 |
| `flush()` | 排空待写入 JSON。 | 空操作；事务外每条语句自动提交。 |

- 首次 `zero.dataStore()` 或 `zero.data(...)` 会在全局线程初始化存储（非全局线程抛出 `ZERO-5001`）。
  在全局线程取得 Repository，然后在异步任务中使用。
- 存储存在后，`zero.data(Class)` 只查找或创建 Repository 元数据；数据库后端的 Repository 操作本身
  仍要求非主线程。
- 数据库读取、写入和迁移会在阻塞前立即调用 `DataBackendContext.requireOffServerThread(...)`。该守卫
  在 `ZeroBuilder.enable()` 附加后端时生效；不要在 `enable()` 之前调用迁移来绕过它。
- 使用 `zero.executors().async().execute(...)` 或 `.submit(...)` 执行阻塞工作；用
  `Execution.thenOn(player, ...)` 回到玩家或全局线程。`Execution` 没有阻塞的 `join()`；不要阻塞服务器
  线程等待结果。
- 数据库事务会占用一个连接；在事务结束前，其他线程无法使用该存储（见下文）。保持事务简短，不要在
  事务内执行无关的慢操作。

### 事务

`DataStore.transaction()`、`transaction(Consumer<Transaction>)` 和
`transactionReturning(Function<Transaction, R>)` 在 Zero Database 上映射为真实数据库事务。回调形式
在回调正常返回时提交，在回调抛出异常时回滚。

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
- 事务属于存储而不是单个 Repository：该存储上的所有 Repository 在打开事务的线程上使用时都会参与
  事务。
- 事务绑定到打开它的线程。事务打开期间，其他线程的 Repository 调用会以 `ZERO-3108` 失败；在其他
  线程调用 `commit()`、`rollback()` 或 `close()` 会抛出 `IllegalStateException`。每个存储同一时间只能
  有一个打开的事务，因此围绕它规划并发。
- 关闭未完成的事务会回滚。`Zero.close()` 在关闭存储前中止打开的事务；直接调用存储的 `close()` 也会
  如此。
- 事务不能跨两个 `Zero` 实例、两个存储或两个数据库，不提供分布式或跨后端原子性。
- 事务外的 `saveAll(...)` 或多个 Repository 调用是独立操作；如果后续失败需要撤销前面的写入，请包在
  事务中。
- `flush()` 不会提交事务；只有 `commit()` 会。

SQL（SQLite、MySQL、PostgreSQL）：

- 存储借用一个 JDBC 连接并把 auto-commit 设为 `false`；打开线程上的所有 Repository 调用都使用该连接。
  `commit()` 提交并把连接归还连接池；`rollback()` 回滚并归还。
- 提交失败会尝试回滚、关闭连接，并表现为 `ZERO-3108`、`ZERO-3110` 或 `ZERO-3111`——例如延迟约束
  冲突。提交结果可能未知；重试可能已应用的操作前请先核实数据。
- `transaction(Consumer)` 和 `transactionReturning(Function)` 用 try-with-resources 包裹事务，因此抛出
  异常的回调会回滚，而 `commit()` 的异常会在事务结束后继续传播。

MongoDB：

- 存储启动客户端会话和多文档事务；打开线程上的操作使用该会话。`commit()` 调用
  `commitTransaction()`，`rollback()` 中止事务。
- MongoDB 事务需要副本集或分片集群。单机部署会在打开会话前以 `ZERO-3112` 拒绝 `transaction()`；未知
  集群类型会通过 `hello` 命令检查。非事务操作在单机部署上仍可用。
- 提交失败会中止活动事务，表现为 `ZERO-3108`，并说明提交结果可能未知。重试前请核实数据。
- 事务外写入按客户端 write concern 确认。Zero 不额外添加 write concern。

### 查询与类型限制

共享查询契约见[流式查询](/docs/zero-core/guides/query-dsl)。以下方面由各后端分别强制。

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

- 条件只支持标量列上的 AND。没有 OR、分组、取反、join、聚合、投影或单列 `SELECT`。查询返回完整
  实体。
- `count()` 和 `exists()` 忽略查询窗口；`page(...)` 在窗口结果内分页，并以窗口大小作为 `total`。
  `findFirst` 遵循窗口。
- `QueryBuilder.delete()` 至少需要一个条件；`Repository.deleteAll(Query)` 接受任意查询。在 SQL 和
  MongoDB 上，两者都先读取匹配行再按标识符删除，而不是发出一条 `DELETE ... WHERE`；大型删除如需
  原子性，请包在事务中。
- 按 `id` 排序使用列类型：`Entity<String>` 标识符按字符串排序（UUID 文本是字典序，不是时间顺序）；
  `Entity<Long>` 标识符按数值排序。
- 所有后端的 null 排序一致：`NULL` 升序排末尾、降序排开头。
- `LIKE` 没有转义字符，无法匹配字面 `%` 或 `_`。
- 查询值必须匹配列类型。enum 请传常量而不是名称（SQL 和 MongoDB 精确匹配名称；JSON 存储忽略大小写
  接受名称）。`UUID` 传 `UUID` 值或规范 UUID 字符串。`Long` 标识符传 `Long`。

### 标识符与生成键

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

### Schema、约束与完整性错误

- Schema 只由迁移创建。Zero 不会创建、修改或删除实体表或集合，也不会预先校验 schema。首次访问缺失
  或不匹配的表/集合会以 `ZERO-3110` 失败；MongoDB 仓储在任何写入前就拒绝缺失集合。
- 数据库约束就是迁移声明的内容。`@Column(key = true)` 和 `@Column(unique = true)` 不会创建 SQL 约束
  或 MongoDB 索引。
- SQL 把约束冲突（SQLSTATE 类别 `23`、SQLite 供应商码 `19`、MySQL `1062`、PostgreSQL `23505`）映射
  为 `ZERO-3111`；SQL schema 错误（SQLSTATE 类别 `42`，或供应商码 `1` 或 `42`）映射为
  `ZERO-3110`；其他驱动失败映射为 `ZERO-3108`。MongoDB 重复键映射为 `ZERO-3111`，驱动错误码 `20`
  映射为 `ZERO-3112`，缺失集合和无法读取的文档映射为 `ZERO-3110`，其他驱动失败映射为 `ZERO-3108`。
- 实体声明非法（非法表名、缺少 `@Table`、无 public 无参构造器、不支持的列类型、重复列、多个 key）
  会在创建 Repository 时失败：非法表名是 `ZERO-3101`，实体形状问题是 `ZERO-3105`。两个实体类映射到
  同一表或集合名也会以 `ZERO-3101` 失败。
- SQL 字符串和标识符始终从校验过的元数据绑定或引用。实体列名必须与 DDL 精确匹配；PostgreSQL 和
  SQLite 的标识符引用使列名区分大小写。
- MySQL upsert 注意：`save` 对显式标识符使用 `INSERT ... ON DUPLICATE KEY UPDATE`。如果其他唯一索引
  冲突（例如新 `id` 使用了重复的 `name`），MySQL 会更新冲突的已有行而不是抛出 `ZERO-3111`，且返回
  实体的新 `id` 并未存入。PostgreSQL 和 SQLite 使用 `ON CONFLICT ("id") DO UPDATE`，非主键唯一列
  冲突仍会抛出 `ZERO-3111`。在 MySQL 上依赖唯一列时请显式检查重复，或避免在新标识符下复用唯一值。
- 对带显式标识符的实体执行 `save` 会更新对应行，不会先检查旧行是否存在。需要区分创建和更新时，先用
  `find` 或 `exists` 查询。

### 刷新、关闭与持久性

- 数据库存储没有延迟写入器。`DataStore.flush()` 是空操作：事务外每条语句执行时提交；事务内只有在
  `commit()` 后才持久化。
- 存储的 `close()` 会中止打开的事务（回滚/abort）、清理 Repository 缓存并释放自身状态；它不会关闭
  插件的 `DataSource` 或 `MongoClient`。
- `Zero.close()` 关闭存储。不要自行调用 `dataStore().close()`。
- 持久性取决于产品和连接设置：
  - SQLite：WAL 加你选择的 synchronous 模式；已提交事务按 SQLite 语义持久化，写入期间崩溃由
    SQLite 的 journal/WAL 恢复处理。
  - MySQL/PostgreSQL：由数据库的持久性和复制设置决定；MySQL `InnoDB` 在默认
    `innodb_flush_log_at_trx_commit` 下每次提交持久化。
  - MongoDB：由客户端的 write concern 决定（默认 `acknowledged`），事务使用多数派 journaling。
    Zero 不覆盖 write concern。
- 如果进程在迁移 DDL 提交后、`APPLIED` 更新前崩溃，该行保持 `RUNNING`，需要按[显式迁移](/docs/zero-database/guides/migrations)中的脏状态流程处理。
- 失败的 `commit()` 对 MongoDB 和部分 SQL 错误而言结果未知。重试可能已应用的操作前请先核实数据。

### SQLite 部署说明

- 在所有可能访问文件的连接上启用 WAL 模式和 busy timeout。使用 `SQLiteDataSource` 时，
  `setJournalMode("WAL")` 和 `setBusyTimeout(5000)` 会配置它打开的每个连接。WAL 持久化在数据库文件
  中；busy timeout 是每连接的。
- SQLite 同一时间只允许一个写入方。多个进程的并发迁移或写入由 SQLite 锁串行化；busy timeout 让竞争
  者等待而不是立即失败。并发迁移测试用 WAL 和 5 秒超时让两个运行方访问一个文件，迁移只应用一次。
- 超过 busy timeout 的锁竞争和其他 SQLite 错误表现为 `ZERO-3108`（不是 `ZERO-3111`）。如果可以安全
  重复，请重试；提交结果未知的事务不要重试。
- 避免把数据库文件放在网络文件系统或共享目录上；SQLite 锁依赖本地文件系统语义。
- 最简单可靠的部署是一个服务端进程独占一个 SQLite 文件。同一主机上多个进程在轻并发下可用，但应
  保持事务简短并预期写入方竞争。
- 每个插件使用独立的数据库文件可以避免表名冲突。多个插件共享一个 SQLite 文件时也会共享表命名空间；
  只有命名空间不同时迁移历史才相互独立。

### MySQL、PostgreSQL 与 MongoDB 说明

- MySQL 8+：DDL 可能隐式提交，混合 DDL 和 DML 的迁移不是原子的。每个迁移只做一件事，为失败时的
  部分 schema 做计划，修复历史前先检查 schema。保留历史表使用 `InnoDB` 和 `utf8mb4`。
- PostgreSQL 14+：DDL 是事务性的，失败迁移会干净回滚。使用原生 DDL（`BIGINT GENERATED BY DEFAULT AS
  IDENTITY`、`DOUBLE PRECISION`、`TEXT`）。
- MongoDB：事务需要副本集或分片集群（否则 `ZERO-3112`）。集合必须由迁移创建；`zero_migrations` 和
  `zero_counters` 由框架创建。迁移负责创建索引和校验器；索引不存在意味着不强制唯一性。单机部署适合
  非事务场景。
- 支持的产品：MySQL 8 或更高版本、PostgreSQL 14 或更高版本、SQLite 3 和 MongoDB。测试 POM 声明
  SQLite JDBC 3.49.1.0、MySQL Connector/J 9.2.0 和 MongoDB driver 5.5.0；模块测试只端到端覆盖
  SQLite，请针对你的部署验证 MySQL、PostgreSQL 和 MongoDB。整体基线见兼容性策略。

### Zero 不做的事情

- 不提供实体驱动的 schema 生成、自动迁移、schema 差异比较或隐式 `CREATE TABLE`。
- 不创建数据库、schema、用户或权限；不解析连接串；不加载驱动。
- 不提供连接池、连接校验、重试或熔断。插件提供可用的 `DataSource` 或 `MongoClient`。
- 不自动回滚、重试或修复迁移；不校验迁移校验和，只校验标识符顺序和前缀。
- 不提供跨实例事务、分布式事务或跨存储事务。
- 不提供 join、OR 条件、分组、聚合、部分列查询或集合列筛选/排序。
- 不提供缓存或身份映射；Repository 读取返回从数据库读出的对象（JSON 中则是内存里的实时实例）。
- 不提供乐观锁或版本列。除非使用带隔离级别的数据库事务或显式的条件 schema 设计，并发读改写可能相互
  覆盖。
- 不根据 `@Column(key = true)` / `unique = true` 自动创建约束。
- 不提供 JSON 与数据库后端之间、或不同数据库产品之间的数据迁移。
- 不提供备份、恢复或时间点恢复。备份由运维负责。

### 错误代码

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
（数据存储已被占用）属于内置 JSON 存储，见[数据指南](/docs/zero-core/guides/data)。数据库访问周围
也可能出现 `ZERO-5001`（非全局线程的生命周期操作）和 `ZERO-5002`（关闭后使用）。完整列表见
[错误代码目录](/docs/zero-core/development/error-codes)。
