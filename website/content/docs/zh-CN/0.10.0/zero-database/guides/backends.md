---
title: "后端与连接"
description: "添加 zero-database 产物并连接 SQLite、MySQL、PostgreSQL 或 MongoDB。"
---
<!-- Generated from docs/database.zh-CN.md -->

Zero Database 把核心 `Repository`、`Query` 和 `DataStore` 契约连接到 SQLite、MySQL、
PostgreSQL 或 MongoDB。系统不会从实体类推断表结构：表、列、索引、集合和约束都来自显式注册的
迁移。驱动、连接池和客户端由插件提供；Zero 不会加载驱动、解析 JDBC URL、下载产物或关闭调用方
持有的连接源。

## 何时选择数据库后端 [#when-to-choose-a-database-backend]

当数据只属于一个服务端、表能整体放入内存，并且[容量建议](/docs/zero-core/advanced/compatibility)
在可接受范围内时，使用默认 JSON 存储。出现以下需求时选择 Zero Database：

- 多台服务端、多个进程或外部工具共享同一份数据；
- 表规模超过 JSON 建议值（每张表 100,000 行或 50 MB）；
- 需要真实数据库事务、SQL 报表、备份或现有数据库部署；
- 需要由插件管理 MongoDB 集合、索引或校验器。

切换后端不会自动导入已有 JSON 文件或 UltiTools 数据。需要规划导出和导入，或在新后端上从空数据
开始。两种存储暴露同一套仓储契约，但线程、事务和 schema 归属不同；迁移生产数据前请先阅读
[事务与限制](/docs/zero-database/guides/limits)。

## 添加依赖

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

## SQLite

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

## MySQL 与 PostgreSQL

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

## MongoDB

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

## 将后端接入 Zero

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

## 命名空间、类加载器与所有权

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

## 验证连接

1. 使用测试数据库启动服务器，确认插件日志打印 `applied N migration(s)`，且没有 `ZERO-3107`
   （主线程阻塞）、`ZERO-3108`（驱动/连接）或 `ZERO-3110`（缺少表或集合）。
2. 运行一条会保存并查询数据的命令或测试，重启服务器后确认数据仍然存在。
3. 正常停止服务器，确认连接池或 `MongoClient` 已关闭，且没有遗留打开的事务。
4. 在单机 MongoDB 部署上，确认 `DataStore.transaction()` 以 `ZERO-3112` 失败；这是文档化的部署
   限制，不是缺陷。
