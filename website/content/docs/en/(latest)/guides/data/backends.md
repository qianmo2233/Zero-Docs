---
title: "Connect a database"
description: "Connect a disposable database and give the plugin its own namespace."
extension: zero-database
---

Start with the connection your plugin can already open. Zero Database uses a JDBC data source or MongoDB client you supply. Check the driver outside Zero first so connection issues are easy to isolate.

Use a disposable database. Keep the client or pool alive until Zero has finished closing. Choosing a different backend leaves existing JSON files untouched. Moving those records is a separate migration.

## Choose the connection owner

- **One local file.** Use SQLite with a plugin-owned data source. Back up the file while writes are stopped.
- **Shared SQL.** Supply a bounded pool for MySQL or PostgreSQL. Budget the total number of connections across servers.
- **Document store.** Keep the MongoDB client open for the backend lifetime and verify transaction support before relying on it.

## Add the dependencies

Add `dev.akinova:zero-paper` and `dev.akinova:zero-database` at the same version, plus the driver
and pool you choose. The published `zero-database` POM declares no dependencies, so it does not pull
in `zero-paper` or a driver for you.

| Purpose | Artifact | Notes |
| --- | --- | --- |
| Zero core runtime | `dev.akinova:zero-paper` | Required alongside `zero-database`; provides the contracts and `ZeroBuilder`. |
| Database entry points | `dev.akinova:zero-database` | `ZeroDatabase`, `MongoZeroDatabase`, migrations and the two migration managers. |
| SQLite driver | `org.xerial:sqlite-jdbc` | Test baseline `3.49.1.0`; embedded, no separate server. SQLite is exercised end to end by the module tests. |
| MySQL driver and pool | `com.mysql:mysql-connector-j` and e.g. `com.zaxxer:HikariCP` | Driver `9.2.0` is declared in the test POM and the MySQL dialect is unit-tested; no live MySQL server runs in the module tests. Supply any `javax.sql.DataSource` you already use. |
| PostgreSQL driver and pool | `org.postgresql:postgresql` and e.g. `com.zaxxer:HikariCP` | Choose a current driver and pool version; Zero does not pin them. No live PostgreSQL server runs in the module tests. |
| MongoDB driver | `org.mongodb:mongodb-driver-sync` | Test baseline `5.5.0`; filters and pipelines are compile-tested without a live server. A SQL-only plugin does not need it. |

Packaging rules:

- Shade `zero-paper`, `zero-database`, the driver and the pool into the plugin JAR, or put Zero in
  Paper's `libraries` and shade `zero-database` plus the driver. Keep both Zero artifacts on the
  same version and the same relocation policy.
- If you relocate `dev.akinova.zero`, apply the same relocation to both artifacts. Do not relocate
  the driver or pool classes.
- `ZeroDatabase` does not reference MongoDB classes, so a SQL-only plugin can ship without the
  MongoDB driver. Do not reference `MongoZeroDatabase` or the Mongo migration types in that case.
- Credentials and connection strings belong in operator configuration or environment variables, not
  in the plugin JAR.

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

- SQLite is embedded: there is no server to install and the driver opens the database file on
  demand. Keep the file under the plugin data folder and include it in backups.
- `WAL` and a busy timeout are strongly recommended when more than one connection or process can
  touch the file. The test suite uses WAL plus a 5,000 ms busy timeout for the concurrent migration
  case. See [SQLite deployment notes](/docs/guides/data/limits) for the multi-process rules.
- `SQLITE` supports transactional DDL, so a failing migration rolls its schema changes back.
- Do not place the database file on a network filesystem. SQLite locking is local to the host.

## MySQL and PostgreSQL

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

For PostgreSQL use `jdbc:postgresql://localhost:5432/my_plugin` and
`DatabaseKind.POSTGRESQL`; the rest is identical. Any `DataSource` works, not only HikariCP.

- Create the database and schema before starting the plugin, and grant the plugin user DDL and DML
  rights if the plugin runs its own migrations. Zero never creates a database, schema or user.
- The pool owns connections. Zero borrows one connection per operation or open transaction and
  returns it; close the `DataSource` when your plugin stops. Some pools connect eagerly when they
  are constructed (HikariCP does unless `initializationFailTimeout` is negative), so building the
  pool can block the calling thread; Zero's own factory performs no I/O.
- MySQL 8 or newer; PostgreSQL 14 or newer. MySQL DDL can commit implicitly, so a failed MySQL
  migration can leave partial schema changes plus a dirty history row; PostgreSQL DDL rolls back
  transactionally.
- Keep the pool modest. A database transaction pins one connection, and the store allows one open
  transaction at a time.

## MongoDB

```java
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;

MongoClient client = MongoClients.create(connectionString);
MongoZeroDatabase database =
        MongoZeroDatabase.mongo(
                "my_plugin", client, "my_plugin", getClass().getClassLoader());
```

- `ZeroDatabase.jdbc(...)` rejects `DatabaseKind.MONGODB`; use `MongoZeroDatabase.mongo(...)`.
- The namespace (`my_plugin`) is not the database name (`my_plugin` above). The namespace scopes
  migration history and the `zero_counters` collection; the database name selects the MongoDB
  database. Use a stable lowercase namespace per plugin.
- The driver pool belongs to `MongoClient`. Close the client when the plugin stops; Zero never
  closes it. MongoDB creates the database and collections lazily, but **Zero does not**: a
  repository refuses to read or write a collection that no migration has created
  (`ZERO-3110`). Create collections and indexes in migrations.
- `DataStore.transaction()` needs a replica set or sharded cluster. A standalone deployment rejects
  it with `ZERO-3112`; non-transactional reads and writes still work.
- A SQL-only plugin does not need `mongodb-driver-sync` on its class path.

## Wire the backend into Zero

Create the backend before `ZeroBuilder.enable()` and pass it with `ZeroBuilder.dataBackend(...)`.
That call replaces the data store for the instance; without it Zero uses the JSON store. One
backend instance belongs to one `Zero` instance.

The example below plugs MySQL into a `ZeroPlugin`. It assumes the `Home` entity and migrations from
[Explicit migrations](/docs/guides/data/migrations).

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

A few contracts this example relies on:

- `create()` of `ZeroDatabase.jdbc` / `MongoZeroDatabase.mongo` is caller-safe and does not contact
  the database. `attach(context)` runs during `enable()`; the store opens on the first data access
  (`zero.dataStore()`, `zero.data(...)`) on the server global thread, and Zero closes it during
  shutdown.
- The first `zero.data(...)` or `zero.dataStore()` must run on the global thread (`ZERO-5001`
  otherwise). Resolve repositories there, then use them from asynchronous tasks.
- Database reads, writes, queries, transactions and migrations are blocking and reject the server
  main thread with `ZERO-3107`. Use `zero.executors().async()` (or your own worker executor) and
  hand results back with `Execution.thenOn(...)`.
- `Zero` never closes the pool or client. With `ZeroPlugin`, `onZeroDisabled(Zero)` runs before
  Zero closes the data store. Stop your writers there and make sure no transaction is open before
  closing the pool; otherwise the store's shutdown rollback can fail because the connection or
  session is gone. If you need Zero to close first, keep a manual `JavaPlugin` lifecycle and call
  `zero.close()` before closing the pool.
- The JSON data directory (`ZeroBuilder.data(...)`) and `dataFlushTimeout` only apply to the JSON
  store. Database backends ignore the directory and their `flush()` is a no-op.

## Namespaces, class loaders and ownership

- The namespace matches `[a-z0-9_]{1,96}` and is part of the migration history key (with the target
  database kind). Changing it makes applied migrations look pending again and restarts MongoDB long
  ID counters. Choose a stable namespace, normally the lowercase plugin name.
- `ZeroDatabase` accepts `MYSQL`, `POSTGRESQL` or `SQLITE`; passing `MONGODB` throws
  `IllegalArgumentException`. `MongoZeroDatabase` always targets MongoDB. The kind is explicit and
  never inferred from the JDBC URL or driver class name.
- Pass the plugin class loader as the fourth argument when you rely on package scans for
  migrations. The three-argument overloads use the thread context class loader, which may not see
  plugin classes on Paper. See [Explicit migrations](/docs/guides/data/migrations).
- One backend instance belongs to one `Zero` instance. Do not reuse a `ZeroDatabase` or
  `MongoZeroDatabase` object across instances or reloads; create a new one for each `Zero`.
- Reserved names: `zero_migrations` (SQL table or MongoDB collection) stores migration history;
  `zero_counters` (MongoDB collection) stores long ID sequences. Do not create entity tables or
  collections with these names, and do not drop them between runs.
- Highest-level contract: `ZeroDatabase` and `MongoZeroDatabase` implement the core
  `dev.akinova.zero.kernel.data.spi.DataBackend` interface. A custom backend can implement the
  same SPI; see the [core data API reference](/docs/api/zero-core/data).

## Verify the connection

1. Start the server with a test database and confirm the plugin logs `applied N migration(s)`
   without `ZERO-3107` (server-thread blocking), `ZERO-3108` (driver/connection) or `ZERO-3110`
   (missing table or collection).
2. Run a command or test that saves and queries a row, restart the server and check the row is
   still there.
3. Stop the server cleanly and confirm your pool or `MongoClient` was closed and no transaction was
   left open.
4. On a standalone MongoDB deployment, confirm `DataStore.transaction()` fails with `ZERO-3112`;
   that is the documented deployment limit, not a bug.

## Follow the connection through shutdown [#try-it]

Write down which object opens the pool and who closes it. Activate the plugin against an empty namespace, run a small query on a worker, then disable the plugin. Repeat with a new instance to expose a closed client being reused.

For a missing table, move to [schema migrations](/docs/guides/data/migrations) before changing the URL or connection pool.

## Check namespace isolation

Use two plugin instances with distinct namespaces on the test database. Check the selected namespace in the migration history before importing existing records.

**Related pages** · [Apply a schema migration](/docs/guides/data/migrations) · [Backends and migrations](/docs/api/zero-database/database) · [Error codes](/docs/troubleshooting/codes)
