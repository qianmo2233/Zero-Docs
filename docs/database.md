# Optional Zero Database backends

Status: experimental, since `0.10.0`. Owner: data owner. Applies to `dev.akinova:zero-database`.

Zero keeps its built-in JSON store. Plugins that need a database add the optional
`zero-database` artifact, choose a backend explicitly and supply the driver and connection
source themselves. No database driver is shaded into `zero-paper` or `zero-database`.

The built-in store is documented in the [data guide](/docs/zero-core/guides/data); the shared
query DSL works with every backend and is documented in [Fluent queries](/docs/zero-core/guides/query-dsl).

## Select a backend

Zero Database connects the core `Repository`, `Query` and `DataStore` contracts to SQLite, MySQL,
PostgreSQL or MongoDB. Schema is never derived from entity classes: tables, columns, indexes,
collections and constraints come from explicitly registered migrations. The plugin owns its
drivers, pools and clients; Zero never loads a driver, parses a JDBC URL, downloads an artifact or
closes a caller-owned connection source.

### When to choose a database backend

Use the default JSON store when one server owns the data, the table fits in memory and the
[capacity guidance](/docs/zero-core/advanced/compatibility) is comfortable. Choose Zero Database
when you need one of the following:

- one data set shared by several servers, processes or tools;
- a table larger than the JSON guidance (100,000 rows or 50 MB per table);
- a real database transaction, SQL reporting, backups or an existing database deployment;
- MongoDB collections, indexes or validators managed by your plugin.

Switching backends does not import existing JSON files or UltiTools data. Plan an export and
import, or start fresh on the new backend. The two stores expose the same repository contract but
differ in threads, transactions and schema ownership; read [Transactions and limits](/docs/zero-database/guides/limits)
before moving production data.

### Add the dependencies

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

- SQLite is embedded: there is no server to install and the driver opens the database file on
  demand. Keep the file under the plugin data folder and include it in backups.
- `WAL` and a busy timeout are strongly recommended when more than one connection or process can
  touch the file. The test suite uses WAL plus a 5,000 ms busy timeout for the concurrent migration
  case. See [SQLite deployment notes](/docs/zero-database/guides/limits) for the multi-process rules.
- `SQLITE` supports transactional DDL, so a failing migration rolls its schema changes back.
- Do not place the database file on a network filesystem. SQLite locking is local to the host.

### MySQL and PostgreSQL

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

### MongoDB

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

### Wire the backend into Zero

Create the backend before `ZeroBuilder.enable()` and pass it with `ZeroBuilder.dataBackend(...)`.
That call replaces the data store for the instance; without it Zero uses the JSON store. One
backend instance belongs to one `Zero` instance.

The example below plugs MySQL into a `ZeroPlugin`. It assumes the `Home` entity and migrations from
[Explicit migrations](/docs/zero-database/guides/migrations).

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

### Namespaces, class loaders and ownership

- The namespace matches `[a-z0-9_]{1,96}` and is part of the migration history key (with the target
  database kind). Changing it makes applied migrations look pending again and restarts MongoDB long
  ID counters. Choose a stable namespace, normally the lowercase plugin name.
- `ZeroDatabase` accepts `MYSQL`, `POSTGRESQL` or `SQLITE`; passing `MONGODB` throws
  `IllegalArgumentException`. `MongoZeroDatabase` always targets MongoDB. The kind is explicit and
  never inferred from the JDBC URL or driver class name.
- Pass the plugin class loader as the fourth argument when you rely on package scans for
  migrations. The three-argument overloads use the thread context class loader, which may not see
  plugin classes on Paper. See [Explicit migrations](/docs/zero-database/guides/migrations).
- One backend instance belongs to one `Zero` instance. Do not reuse a `ZeroDatabase` or
  `MongoZeroDatabase` object across instances or reloads; create a new one for each `Zero`.
- Reserved names: `zero_migrations` (SQL table or MongoDB collection) stores migration history;
  `zero_counters` (MongoDB collection) stores long ID sequences. Do not create entity tables or
  collections with these names, and do not drop them between runs.
- Highest-level contract: `ZeroDatabase` and `MongoZeroDatabase` implement the core
  `dev.akinova.zero.kernel.data.spi.DataBackend` interface. A custom backend can implement the
  same SPI; see the [core data API reference](/docs/zero-core/api-reference/data).

### Verify the connection

1. Start the server with a test database and confirm the plugin logs `applied N migration(s)`
   without `ZERO-3107` (server-thread blocking), `ZERO-3108` (driver/connection) or `ZERO-3110`
   (missing table or collection).
2. Run a command or test that saves and queries a row, restart the server and check the row is
   still there.
3. Stop the server cleanly and confirm your pool or `MongoClient` was closed and no transaction was
   left open.
4. On a standalone MongoDB deployment, confirm `DataStore.transaction()` fails with `ZERO-3112`;
   that is the documented deployment limit, not a bug.

## Fluent queries

The query DSL is in the core API and works with the JSON store and every database backend. Two
APIs produce the same immutable `Query` value:

| API | Start with | Shape | Use it when |
| --- | --- | --- | --- |
| `QueryBuilder` + `QueryColumn` | `repository.query()` | staged, fluent | Default for new code. A condition cannot be left half-written. |
| `Query` | `Query.all()` / `Query.where(...)` | immutable value | You pass a filter as a value, store it, or maintain pre-`0.10.0` code. |

Both are AND-only over scalar columns and share ordering, window, `count`, `exists`, `page` and
`delete` semantics. `NULL` checks exist in both: `isNull()` / `isNotNull()` on the fluent builder
and `Query.Op.IS_NULL` / `Query.Op.IS_NOT_NULL` on `Query`.

Examples on this page use the `Home` entity and `homes` table from
[Explicit migrations](/docs/zero-database/guides/migrations): `id`, `player_id`, `name`, `level`,
`world` and `note`. Substitute your own entity and columns.

### Build a fluent query

Start with `Repository.query()`. `where(column)` selects the first condition's column and returns a
`QueryColumn`; finish it with exactly one comparison, then add more conditions with
`and(column)`. Ordering, the window and the terminal operation are builder methods too.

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

- `where` and `and` accept a column name or `"id"`. Each comparison returns a new builder, so a
  started query can be reused.
- `QueryColumn` has only comparison methods. An unfinished condition cannot be executed, and
  calling `and(...)` before any completed condition throws `IllegalStateException`.
- Conditions are combined with logical AND. There is no OR, negation, grouping, join or aggregate.
- Conditions only apply to scalar columns. `List<String>` columns can be stored but not filtered or
  ordered.
- Column names and value shapes are validated when a terminal operation executes, not when
  `where`/`eq` is called. A typo therefore fails on `list()`, `count()` or `first()` with
  `IllegalArgumentException` (`unknown column`).

### Operators

| Condition | `QueryColumn` | `Query.Op` | Matches when |
| --- | --- | --- | --- |
| Equals | `eq(value)` | `EQUAL` | Stored value equals the value. |
| Not equal | `ne(value)` | `NOT_EQUAL` | Stored value differs from the value. Also matches stored `NULL`. |
| Greater than | `gt(value)` | `GREATER` | Stored value is greater. |
| Greater or equal | `gte(value)` | `GREATER_OR_EQUAL` | Stored value is greater or equal. |
| Less than | `lt(value)` | `LESS` | Stored value is less. |
| Less or equal | `lte(value)` | `LESS_OR_EQUAL` | Stored value is less or equal. |
| In | `in(Collection<?>)` | `IN` | Stored value equals one element. The collection must be non-empty and contain no `null`. |
| Pattern | `like(String)` | `LIKE` | Case-insensitive string match; `%` matches any sequence and `_` one character. |
| Is null | `isNull()` | `IS_NULL` | Stored value is `null`. |
| Is not null | `isNotNull()` | `IS_NOT_NULL` | Stored value is not `null`. |

Examples:

```java
List<Home> unassigned = homes.query().where("world").isNull().list();
List<Home> assigned = homes.query().where("world").isNotNull().list();
List<Home> midLevel =
        homes.query().where("level").in(List.of(10, 20, 30)).orderBy("level").list();
List<Home> bases =
        homes.query().where("player_id").eq(playerId).and("name").like("base%").list();
```

Null operands:

- `QueryColumn` comparison methods (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `in`, `like`) reject
  `null` with `IllegalArgumentException`; use `isNull()` or `isNotNull()`. On a raw `Query`, `IN`
  and `LIKE` reject a `null` value with `IllegalArgumentException`, while the ordering operators
  reject it with `NullPointerException`; `EQUAL` with `null` follows the JSON-only rule below.
- `Query.where("column", null)` is equality against `null`. Only the JSON store treats it as a
  nullable-column match; it is not a supported way to query a primitive column, and SQL/MongoDB
  reject the operand. Always write
  `Query.where("column", Query.Op.IS_NULL, null)` or use the fluent `isNull()`.
- The `Query` form of the null checks requires a `null` value:
  `Query.where("world", Query.Op.IS_NULL, null)` and
  `Query.where("world", Query.Op.IS_NOT_NULL, null)`. Passing anything else throws
  `IllegalArgumentException`.
- `NOT_EQUAL` matches stored `NULL` values on every backend: JSON negates equality, SQL adds
  `IS NULL OR`, MongoDB uses `$ne`. To keep only non-null rows, add `isNotNull()`:
  `homes.query().where("world").isNotNull().and("world").ne("world")`.

`LIKE` rules:

- `%` matches any sequence, including the empty sequence; `_` matches exactly one character.
- Every other character is literal, including `\`, `!` and regex metacharacters. There is no escape
  syntax and an empty pattern is rejected; a literal `%` or `_` cannot be matched.
- Matching is case-insensitive. SQLite's `LOWER` folds ASCII only; MySQL and PostgreSQL follow the
  column collation; the JSON store folds Java characters; MongoDB compiles a case-insensitive
  regex. Do not rely on non-ASCII case folding.
- `LIKE` requires a string column. SQL and MongoDB reject other column types with
  `IllegalArgumentException`; the JSON store simply matches nothing.

### Immutability and reusing a query

Every builder method returns a new immutable value; existing builders never change.

```java
var active = homes.query().where("player_id").eq(playerId);

List<Home> alphabetical = active.orderBy("name").list();
long count = active.count();      // no ordering or window
List<Home> nextPage = active.orderBy("name").offset(10).limit(10).list();
```

The base query is unchanged by `orderBy`, `offset`, `limit` or a terminal operation. Builders and
column handles are safe to keep and reuse from any thread; only a terminal operation touches the
backend and follows its thread contract.

### Null values

- `IS_NULL` and `IS_NOT_NULL` work on every backend, including `"id"` (an identifier is never
  `null`, so `IS_NULL` on `id` matches nothing).
- Ordering comparisons (`gt`, `gte`, `lt`, `lte`) never match a stored `null`.
- `COUNT` and `EXISTS` are not affected by null matching rules beyond the conditions you supply.
- For `NE`, see the null rule above: it includes null rows on every backend.
- Equality against a `null` id returns no rows on JSON; SQL and MongoDB reject a `null` operand.
  Use `isNull()`/`isNotNull()` instead of passing `null` to `eq`.

### Ordering and ties

`orderBy(column)` ascending and `orderByDesc(column)` descending add ordering clauses in call
order; the first clause has the highest precedence. `orderBy(column, ascending)` covers a dynamic
direction.

```java
List<Home> ranked =
        homes.query().orderBy("level").orderByDesc("name").offset(0).limit(20).list();
```

- Ordering is applied after filtering and before `offset`/`limit`.
- Numbers compare numerically, strings lexicographically and enums by constant name (not
  declaration order). Booleans compare false before true.
- `NULL` values sort last in ascending order and first in descending order on every backend.
- `QueryBuilder` appends an ascending `id` tie-breaker when the query has an ordering clause or a
  window. That keeps equal ordering values stable across pages and backends. An explicit ordering
  on `id` is kept as written, so `orderByDesc("id")` stays descending with no extra clause.
- A raw `Query` does not add the tie-breaker. SQL and MongoDB still append an ascending identifier
  order when the query orders; the JSON store keeps insertion order for equal values. Add
  `.orderBy("id")` to a raw `Query` when order must be stable across backends.
- Without any ordering or window, backend defaults differ: JSON returns insertion order, SQL
  orders by `id`, and MongoDB returns natural collection order. `Repository.page(index, size)` on
  SQL and MongoDB orders by `id`. Use an explicit `orderBy(...)` for portable output.
- UUID columns cannot be ordered on SQL or MongoDB (the stored text form does not reproduce Java
  UUID order). Ordering a `String` identifier is lexicographic and works everywhere. See
  [Query and type limits](/docs/zero-database/guides/limits).

### Windows and paging

`offset(n)` skips `n` matching rows after filtering and ordering; `limit(n)` keeps at most `n`.
Call order between conditions, ordering and the window does not matter: the window always applies
after filtering and ordering. `offset` must be zero or greater and `limit` must be positive; both
throw `IllegalArgumentException` otherwise.

```java
List<Home> window = homes.query()
        .where("level").gte(10)
        .orderBy("name")
        .offset(10)
        .limit(10)
        .list();
```

- `list()` and `first()` honor the window.
- `count()` and `exists()` ignore `offset` and `limit`; they answer about the filtered set, not the
  page. This matches `Repository.count(Query)` and `Repository.exists(Query)`.
- `page(index, size)` pages inside the windowed result. `Page.total()` is the number of rows in the
  window (after `offset` and `limit`), not the total number of matches before the window. `count()`
  gives the match count before the window. The page index is zero-based; a negative index or a
  non-positive size throws `IllegalArgumentException`, and an index past the end returns an empty
  page with the same total.
- `delete()` deletes the rows selected by the conditions **and** the window. For example,
  `homes.query().where("player_id").eq(playerId).orderBy("level").limit(5).delete()` removes the
  five lowest-level rows for that player.

### Terminal operations

| `QueryBuilder` | `Repository` equivalent | Returns | Notes |
| --- | --- | --- | --- |
| `list()` | `query(Query)` | `List<T>` | Ordered; honors the window. |
| `first()` | `findFirst(Query)` | `Optional<T>` | Honors ordering and the window, including `offset`. |
| `exists()` | `exists(Query)` | `boolean` | Ignores the window. |
| `count()` | `count(Query)` | `long` | Ignores the window. |
| `page(index, size)` | `page(Query, index, size)` | `Page<T>` | Pages inside the window. |
| `delete()` | `deleteAll(Query)` | `int` | Removes rows in the conditions and window. |

- `delete()` requires at least one condition and otherwise throws `IllegalStateException`; use
  `Repository.deleteAll()` (or `deleteAll(Query.all())`) to clear a table. `Repository.deleteAll(Query)`
  itself does not require a condition, so `homes.deleteAll(homes.query().limit(5))` is valid.
- On SQL and MongoDB, `delete()` and `deleteAll(Query)` first read the matching rows and then delete
  them by identifier; they are not a single `DELETE ... WHERE` statement. Wrap the operation in a
  transaction if it must be atomic, and avoid using it for very large sets.
- `QueryBuilder.page`, `first` and `list` return copies of the entity list; the entities themselves
  are the store's instances (for JSON, live objects). See the [data guide](/docs/zero-core/guides/data).

### The immutable `Query` value

`Query` is the immutable object that `QueryBuilder` accumulates. Use it directly when a filter is a
value rather than a chain:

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

| Member | Meaning |
| --- | --- |
| `Query.all()` | No conditions, no ordering, no window. |
| `Query.where(column, value)` / `Query.where(column, Op, value)` | A query with one condition. |
| `and(column, value)` / `and(column, Op, value)` | A new query with one more AND condition. |
| `orderBy(column)` / `orderByDesc(column)` / `orderBy(column, ascending)` | Ordering clauses in call order. |
| `offset(n)` / `limit(n)` | Result window. |
| `conditions()`, `orders()`, `offset()`, `limit()` | Read-only accessors used by custom stores and diagnostics. |
| `Query.Op` | `EQUAL`, `NOT_EQUAL`, `GREATER`, `GREATER_OR_EQUAL`, `LESS`, `LESS_OR_EQUAL`, `IN`, `LIKE`, `IS_NULL`, `IS_NOT_NULL`. |
| `Query.Condition`, `Query.Order` | Nested records describing one condition or ordering clause. |

`Query` validates value shapes when a condition is created (`IN` non-empty and null-free, `LIKE` a
non-empty string, null checks given `null`); column names and column-type compatibility are
checked when the query runs. There is no OR and no grouping in either API.

`Query` and `QueryBuilder` compare as follows:

| Aspect | `QueryBuilder` | `Query` |
| --- | --- | --- |
| Condition completeness | A `QueryColumn` must be finished before the next condition or terminal call. | `and`/`where` take the operator and value in one call. |
| `and` before any condition | Throws `IllegalStateException`. | `and` on `Query.all()` is legal; it adds the first condition. |
| Tie-breaker | Adds ascending `id` when ordered or windowed. | Does not add one; backend defaults apply. |
| Null checks | `isNull()` / `isNotNull()`. | `Query.Op.IS_NULL` / `IS_NOT_NULL` with a `null` value. |
| Delete | `delete()` requires a condition. | `deleteAll(Query)` accepts any query, including `Query.all()`. |
| Reuse | Immutable; any base builder can be reused. | Immutable and reusable. |

Both are caller-safe to build and share. A terminal operation on either follows the repository's
thread and I/O contract.

### Value types and backend differences

Column names and value shapes are validated when a terminal operation executes. Pass the column's
Java type: use enum constants rather than names (SQL and MongoDB match names exactly; the JSON
store accepts names case-insensitively), and `UUID` values or canonical UUID strings for UUID
columns.

| Case | JSON store | SQL and MongoDB |
| --- | --- | --- |
| Fractional number for an integral column | Matches nothing. | `IllegalArgumentException`. |
| `eq(null)` | Matches a nullable column; not supported for primitive columns. | `IllegalArgumentException`; use `isNull()`. |
| `LIKE` on a non-string column | Matches nothing. | `IllegalArgumentException`. |
| `List<String>` filter or ordering | Whole-list equality works; ordering is not meaningful. | `IllegalArgumentException`; collection columns are storage-only. |
| UUID range (`gt`, `gte`, `lt`, `lte`) and ordering | `UUID.compareTo`. | `IllegalArgumentException`; order by a `String` column or by `id`. |
| UUID `ne` | Works. | MongoDB allows it; SQL rejects it (it shares the ordered-comparison guard). |
| `NOT_EQUAL` and stored `null` | Matches null rows. | Matches null rows. |
| No ordering clause | Insertion order. | SQL orders by `id`; MongoDB returns natural order for an unwindowed query and `id` order when the query has a window or is paged. |
| Unknown column or malformed operand | `IllegalArgumentException` when the query runs. | `IllegalArgumentException` when the query is compiled. |

SQL and MongoDB push filters, ordering and windows into the database with bound parameters; the
JSON store evaluates them in memory and uses a lazy index for the first equality condition. `LIKE`
case folding is ASCII-only on SQLite, follows the column collation on MySQL and PostgreSQL, and
uses Java character folding on JSON. For null ordering, duplicate-delete behaviour and the full
limit list, see [Transactions and limits](/docs/zero-database/guides/limits).

### Threading and I/O

- Building a `Query`, a `QueryBuilder` or a `QueryColumn` performs no I/O and may run on any thread.
- Executing a terminal operation runs on the repository's backend:
  - JSON store: the server global thread; the query is evaluated in memory.
  - Zero Database: blocking database I/O; the server main thread is rejected with `ZERO-3107`.
    Run it through `zero.executors().async()` (or your own worker pool) and hand the result back
    with `Execution.thenOn(...)`.
- Inside a database transaction, terminal operations must run on the thread that opened the
  transaction. See [Transactions and limits](/docs/zero-database/guides/limits).
- The builder caches nothing. Calling `list()` twice runs the query twice, so re-fetch instead of
  assuming a snapshot.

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

### Common mistakes

| Symptom | Cause | Fix |
| --- | --- | --- |
| `IllegalStateException`: `and(...) requires a previous condition` | `and(...)` was called before any comparison. | Start with `where(...)` and complete the condition. |
| `IllegalArgumentException`: `unknown column` | The column name is misspelled or not mapped by `@Column`. | Use the mapped column name, or `"id"`. |
| A query with a fractional number returns nothing | JSON matches nothing for a fractional value on an integral column; database backends throw. | Pass the column's Java type. |
| `ne(value)` returns rows you expected to exclude | `NOT_EQUAL` also matches stored `NULL` values. | Add `and(column).isNotNull()`. |
| `delete()` throws `IllegalStateException` | No condition was added. | Add a condition, or use `Repository.deleteAll()`. |
| `count()` is larger than `list().size()` | `count()` ignores `offset`/`limit`. | Use `page(...).total()` or `list().size()` for the window. |
| `Page.total()` is smaller than expected | `total` counts the `offset`/`limit` window, not all matches. | Use `count()` without a window. |
| Equal ordering values move between pages | A raw `Query` has no identifier tie-breaker on every backend. | Use `QueryBuilder`, or add `.orderBy("id")`. |
| UUID or `List` filter/order fails on a database backend | SQL and MongoDB reject these queries. | Store a `String` column for ordering; keep collections in separate rows. |
| `ZERO-3107` on a terminal operation | A database query ran on the server main thread. | Run it via `zero.executors().async()`. |

## Explicit migrations

Schema is never inferred from entity classes. Write one migration class per database-specific
change, annotate it with a stable identifier and target database kind, and scan the package that
contains it. There is no automatic schema synchronization on startup, query or plugin upgrade:
opening a store, issuing a query or updating the plugin never applies a migration.

### Declare SQL migrations

A SQL migration is a public concrete top-level class that implements `SqlMigration` and is annotated
with `@Migration(value = "...", database = DatabaseKind.SQLITE)` (or `MYSQL` or `POSTGRESQL`). It
must have a public no-argument constructor. The manager instantiates it once per execution.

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

A second migration evolves the schema. Identifiers are sorted lexicographically, so use a
fixed-width numeric prefix such as `001_`, `002_`, `010_`.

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

`SqlMigrationContext` is the JDBC session for one `up` or `down` call:

- `execute(String sql, Object... parameters)` runs one statement with positional parameters and
  returns the affected-row count (DDL returns `0`). `UUID` and enum parameters are bound as their
  canonical string values; `null` binds as SQL `NULL`; other values use
  `PreparedStatement.setObject`.
- `connection()` exposes the transaction-bound `Connection` for queries or product-specific JDBC
  calls. Do not close it, commit it, roll it back or change its auto-commit mode; the manager owns
  the transaction.
- Use the product's native SQL. A migration annotated for `SQLITE` is ignored by `MYSQL` and
  `POSTGRESQL` and vice versa. The same `CREATE TABLE` text is not portable: types, identity
  columns and engine options differ.

The DDL above is SQLite. For MySQL use `INT` for `level` and add
`ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`; for PostgreSQL use `INTEGER` and keep the remaining
types. A `VARCHAR` column works for all three. See
[Schema must match the entity](#schema-must-match-the-entity) for identifiers and type mapping.

### Declare MongoDB migrations

A MongoDB migration is a public concrete top-level class that implements `MongoMigration`, is
annotated with `database = DatabaseKind.MONGODB` and has a public no-argument constructor. Its
context exposes the `MongoDatabase`; create collections, indexes and validators with the driver API.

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

- `MongoMigrationContext.database()` returns the target `MongoDatabase`. Do not close the owning
  `MongoClient`.
- Repositories refuse to read or write a collection that no migration created (`ZERO-3110`); this
  prevents MongoDB from silently creating a collection on the first insert.
- MongoDB migrations are not wrapped in a multi-document transaction. A failing `up` or `down`
  can leave partial collections or indexes; the history row records the failure.
- Indexes created in migrations are what enforce uniqueness (`ZERO-3111` on conflict) and support
  queries. A collection without the expected index accepts duplicates.

### Schema must match the entity

The examples in this guide and in [Backends and connections](/docs/zero-database/guides/backends) use
one entity:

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

The entity class and the migration must agree on names and types. Entity metadata is validated when
the repository is created; SQL and MongoDB surface a missing table/collection, a missing column or
an incompatible stored value as `ZERO-3110`.

| Entity field | SQL column | MongoDB value |
| --- | --- | --- |
| `String` | `VARCHAR`/`TEXT` | BSON string |
| `boolean`/`Boolean` | `BOOLEAN` (MySQL `BOOLEAN` is `TINYINT(1)`) | BSON boolean |
| `int`/`Integer` | `INTEGER`/`INT` | BSON int32 |
| `long`/`Long` | `BIGINT` | BSON int64 |
| `double`/`Double` | `DOUBLE`/`DOUBLE PRECISION` | BSON double |
| `float`/`Float` | `FLOAT`/`REAL` | BSON double |
| `UUID` | `VARCHAR(36)` (stored as canonical text) | BSON string (canonical text) |
| enum | `VARCHAR` (stored as constant name) | BSON string (constant name) |
| `List<String>` | `VARCHAR`/`TEXT` holding a JSON string array | BSON array of strings |
| identifier (`String`) | `VARCHAR(64)` primary key | `_id` as BSON string |
| identifier (`Long`) | `BIGINT` primary key with database-generated values | `_id` as BSON int64 |

Rules that prevent mismatches:

- Column names come from `@Column` (`value`, or the field name when empty) and match
  `[A-Za-z0-9_-]+`. Zero always quotes SQL identifiers, so PostgreSQL and SQLite treat column names
  case-sensitively; use explicit lowercase `snake_case` names such as `@Column("player_id")` in both
  the entity and the DDL. Table and collection names match `[a-z0-9_]+`.
- Never declare a column named `id`; the identifier is implicit. MongoDB also reserves `_id`.
- `@Column(key = true)` and `@Column(unique = true)` do **not** create database constraints. For
  SQL and MongoDB, write `PRIMARY KEY`, `UNIQUE`, `NOT NULL` or a unique index in the migration.
  The annotations still control JSON-side uniqueness and document intent.
- `Entity<String>` identifiers are generated by Zero as random UUID strings when absent; the SQL
  column is `VARCHAR`, and MongoDB stores a string `_id`. `Entity<Long>` identifiers are generated by
  the database (SQL) or by the `zero_counters` sequence (MongoDB). The DDL must provide the
  generated key:
  - SQLite: `id INTEGER PRIMARY KEY AUTOINCREMENT`
  - MySQL: `id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY`
  - PostgreSQL: `id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY`
  - MongoDB: no schema change; `_id` receives the sequence value on insert
- Explicit identifiers are preserved by `save`: SQL uses an upsert keyed by `id`; MongoDB uses
  `replaceOne(..., upsert(true))` keyed by `_id`. A blank `String` identifier is treated as absent.
- A `null` stored value read into a primitive field leaves the field at its Java default; a `null`
  read into a wrapper or reference field sets `null`. Do not mark a column `NOT NULL` if the entity
  intentionally saves `null` there.
- Extra columns in the database are ignored by Zero. A missing column, an incompatible stored value
  or a null identifier fails the read with `ZERO-3110`.
- `List<String>` columns are storage-only: they can be written and read, but SQL and MongoDB reject
  filtering or ordering them. Do not inspect the SQL text encoding; it is an implementation detail.

Mixins and inherited fields: `@Column` fields declared in a superclass are included, in declaration
order, as long as the concrete entity class carries `@Table` and extends `Entity<String>` or
`Entity<Long>`.

### Scan and apply migrations

Migrations are discovered from the packages passed to `scan(...)` and applied only by `run()`.

```java
int applied =
        database.migrations()
                .scan("com.example.homes.migrations")
                .run();
```

- `scan(String... packagePrefixes)` adds packages to scan; calls accumulate and overlapping entries
  are deduplicated. Only public concrete top-level classes annotated with `@Migration`, implementing
  the matching interface and targeting the backend's `DatabaseKind` participate. Subpackages are
  included. Invalid package names throw `IllegalArgumentException`; an invalid migration class,
  wrong interface or duplicate identifier fails `run()` with `ZERO-3109`.
- `run()` validates migration history, lazily creates the reserved history table or collection,
  applies pending migrations in identifier order and returns how many migrations **this call**
  applied. Repeated calls are no-ops that return `0`. A concurrent runner may claim a migration
  first; it waits, observes `APPLIED` and does not count it.
- `scan` is caller-safe. `run()` and `revertLast()` perform blocking I/O and reject the server main
  thread with `ZERO-3107` once the backend is attached by `enable()`. Run them from an asynchronous
  startup task. The manager is not thread-safe; call it from one thread at a time.
- `run()` never retries a failed migration and never runs on its own. Opening a store, querying or
  upgrading the plugin does not apply pending migrations.
- A migration body that throws is wrapped in `ZERO-3109`; inspect the cause for the driver error
  (`ZERO-3108`, `ZERO-3110` or `ZERO-3111`). Connection or history-table failures outside a
  migration body surface as `ZERO-3108`.

Apply migrations in an asynchronous startup task:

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

- Open the store and repositories on the global thread (`zero.data(...)`), then run `run()` on an
  asynchronous worker.
- Until `run()` completes, a query or save against a table or collection that a pending migration
  creates fails with `ZERO-3110`. Gate data operations on a readiness flag (or on the migration
  task's completion callback) when commands are available immediately.
- Run migrations once per database, not once per server if several servers share it. Concurrent
  runners are safe by claim, but the 30-second wait and dirty-state rules make a single designated
  runner simpler to operate.

### History, ordering and concurrency

The manager records history in the reserved `zero_migrations` table (SQL) or collection (MongoDB),
scoped by namespace and target database kind. Rows are created, claimed and queried by the
framework; do not manage them from application code except for the explicit repair procedure below.

SQL table `zero_migrations`:

| Column | Type | Meaning |
| --- | --- | --- |
| `namespace` | `VARCHAR(191)` | The backend namespace. |
| `target` | `VARCHAR(32)` | `MYSQL`, `POSTGRESQL` or `SQLITE`. |
| `migration_id` | `VARCHAR(191)` | The `@Migration` identifier. |
| `status` | `VARCHAR(32)` | `APPLIED`, `RUNNING`, `FAILED`, `REVERTING` or `REVERT_FAILED`. |
| `updated_at` | `BIGINT` | Epoch milliseconds of the last transition. |

The primary key is `(namespace, target, migration_id)`. The MongoDB collection stores the same
fields; its `_id` is derived from namespace, target and migration id, and `target` is `MONGODB`.
The manager creates the table/collection on demand (`CREATE TABLE IF NOT EXISTS` or
`createCollection`) with a short retry for concurrent creation.

Ordering and validation rules:

- Migration identifiers sort lexicographically and are unique per namespace and target. Use a
  fixed-width numeric prefix.
- Applied history must be an exact prefix of the sorted registered migrations for the target. The
  manager rejects removing or renaming an applied migration and rejects adding a migration whose
  identifier sorts before an already applied one (`ZERO-3109`). Append new migrations with larger
  identifiers.
- Each pending migration is claimed by inserting a `RUNNING` row; the primary key makes the claim
  atomic. Only one runner can claim a migration. Other runners poll for up to 30 seconds, observe
  `APPLIED`, skip it and continue with the next pending migration. The return value of `run()`
  counts only what that call applied.
- `revertLast()` claims the last applied migration by changing its row to `REVERTING`; only one
  runner can claim a revert. A concurrent `revertLast()` waits or returns `false` when the row is
  gone.
- A runner that is still waiting when the 30-second window expires fails with `ZERO-3109` and the
  row's state; keep migrations short or run them from one designated server.
- History rows are never deleted except by a successful `revertLast()` or a manual repair.

### Dirty states and repair

A failed or interrupted migration leaves a non-applied row that blocks later `run()` and
`revertLast()` calls. There is no automatic retry, resume or repair command.

| State | Meaning | Effect on later calls |
| --- | --- | --- |
| `APPLIED` | Migration finished. | History validation continues. |
| `RUNNING` | A runner claimed it and is executing `up` (or crashed). | Other runners wait up to 30 seconds, then fail with `ZERO-3109`. |
| `FAILED` | `up` threw or failed. | Blocks immediately with `ZERO-3109`. |
| `REVERTING` | A runner claimed rollback and is executing `down` (or crashed). | Other runners wait up to 30 seconds, then fail with `ZERO-3109`. |
| `REVERT_FAILED` | `down` threw or failed. | Blocks immediately with `ZERO-3109`. |

Failure behaviour by product:

- SQLite and PostgreSQL: `up` and `down` run in a transaction, and DDL is transactional. A failure
  rolls the schema change back and marks the row `FAILED` (or `REVERT_FAILED`). The schema is
  typically unchanged, but the row still blocks until it is repaired.
- MySQL: DDL can commit implicitly. A failure after a `CREATE` or `ALTER` can leave partial schema
  changes alongside the dirty row. Inspect the schema before deciding whether the change is
  present.
- MongoDB: migrations are not wrapped in a transaction. A failure can leave some collections,
  indexes or documents changed. Inspect them before repairing.

Repair procedure (maintenance window, all servers and writers stopped):

1. Back up the database and the `zero_migrations` rows for the affected namespace and target.
2. Inspect the migration's `up` (or `down`) operations and the actual schema to determine what was
   applied. Fix the schema manually so it is in the state the migration intended (or undo the
   partial change).
3. Update or delete the dirty history row, depending on the state you established:
   - If the migration's change is fully in place and verified, mark it applied: set `status` to
     `APPLIED` for SQL, e.g.
     `UPDATE zero_migrations SET status = 'APPLIED', updated_at = <epoch_millis> WHERE namespace = 'my_plugin' AND target = 'MYSQL' AND migration_id = '002_add_home_note'`.
     For MongoDB, update the document matching `namespace` and `migration_id` to set
     `status: "APPLIED"`.
   - If the change is not in place and the schema is back to the state before the migration, delete
     the row (`DELETE FROM zero_migrations WHERE ...` or `deleteOne(...)`). The migration becomes
     pending again and the next `run()` retries it.
   - For `REVERT_FAILED`, either finish `down` manually and delete the row, or restore the schema to
     the applied state and set its status back to `APPLIED`.
4. Restart one server, run `run()` and confirm it returns `0` (or reapplies only the migration you
   intentionally reset) and that no dirty row remains.
5. Fix the migration class so the same failure cannot repeat before leaving it in the history.

Do not delete a dirty row without repairing the schema first: re-running a migration whose table or
collection already exists usually fails again and creates another dirty row. Never edit history
while a runner may still be active.

### Roll back a migration

Rollback is always explicit and belongs in a maintenance window with all writers stopped.

```java
boolean reverted = database.migrations().revertLast();
```

- `revertLast()` runs the last applied migration's `down` method and removes its history row, making
  it pending again. A later `run()` re-applies it with `up`. `false` means there was nothing applied
  (or a concurrent runner already reverted it).
- It reverts exactly one migration. Call it repeatedly to unwind further; design `down` methods so
  reversing a later migration does not break an earlier one.
- History must still be a valid prefix of the registered migrations; `revertLast()` refuses dirty
  or reordered history with `ZERO-3109`.
- If `down` throws, the row is marked `REVERT_FAILED` and blocks later calls. The schema can be
  partially reverted on MySQL and MongoDB. Implement a real `down` for every migration; if a
  migration is intentionally irreversible, make `down` throw a clear exception and treat rollback
  as an operator procedure, not a routine action.
- `revertLast()` is never invoked automatically — not by `run()`, not on upgrade, not on disable.
- SQLite and PostgreSQL wrap `down` in a transaction. MySQL DDL may auto-commit; MongoDB `down` is
  not transactional.

### Transactional behavior

- Each SQL migration runs on one connection with auto-commit disabled; the manager commits after
  `up`/`down` and rolls back on failure. SQLite and PostgreSQL roll back DDL with the transaction.
  MySQL can commit DDL implicitly, so only its DML is reliably rolled back.
- The history row transition to `APPLIED` (or deletion after `down`) happens after the migration
  body returns, on the same connection with auto-commit restored. It is not part of the migration
  transaction; a crash between the commit and the status update leaves a `RUNNING` row that needs
  repair.
- MongoDB migrations run without a wrapping transaction. Each driver operation is applied as it
  runs.
- Do not start, commit or roll back transactions inside a migration, and do not change the
  connection's auto-commit mode. Use `execute` or `connection()` for reads and writes on the
  provided session.
- The migration manager is not reentrant: do not call `run()` or `revertLast()` from inside a
  migration body.

### Verify the migration setup

1. On a fresh database, run `run()` and confirm it returns the number of pending migrations and
   that the tables/collections and `zero_migrations` rows exist with status `APPLIED`.
2. Run `run()` again: it returns `0` and does not rewrite history.
3. Insert a row through the repository, restart the server and read it back.
4. Run `revertLast()`, confirm `true`, confirm the schema change is gone and the history row was
   removed; run `run()` again and confirm the migration is reapplied.
5. Introduce a failing migration on a scratch database: confirm the history row is `FAILED`, the
   next `run()` fails with `ZERO-3109`, and no automatic retry happens.
6. For a concurrent setup, run two servers against the same database and namespace: each migration
   is applied once in total, and the history rows are identical.

## Semantics and limits

Zero Database uses real transactions and real SQL/MongoDB execution, with thread, schema and
deployment rules that differ from the built-in JSON store. This page lists what you can rely on,
what the backends reject, and what Zero does not do.

### Threads and blocking

| Work | JSON default | Zero Database |
| --- | --- | --- |
| Open the store and repositories | Global thread; loads and parses the table file. | Global thread; metadata only, no connection I/O. |
| Read, save, query, page, delete | Global thread. | Off-main thread; blocking. `ZERO-3107` on the server main thread. |
| Transaction | Global thread; in-memory snapshot. | Off-main thread; real JDBC transaction or MongoDB session. |
| Migration scan | Not applicable. | Caller-safe. |
| Migration run/revert | Not applicable. | Off-main thread; blocking. `ZERO-3107` on the main thread. |
| `flush()` | Drains pending JSON writes. | No-op; statements autocommit outside a transaction. |

- The first `zero.dataStore()` or `zero.data(...)` initializes the store on the global thread
  (`ZERO-5001` off-thread). Resolve repositories there, then use them in asynchronous tasks.
- After the store exists, `zero.data(Class)` only looks up or creates repository metadata; the
  repository operations themselves still require an off-main thread for database backends.
- Database reads, writes and migrations call `DataBackendContext.requireOffServerThread(...)`
  immediately before blocking. The guard becomes active when `ZeroBuilder.enable()` attaches the
  backend; do not call migrations before `enable()` to bypass it.
- Use `zero.executors().async().execute(...)` or `.submit(...)` for blocking work; return to the
  player or global thread with `Execution.thenOn(player, ...)`. There is no blocking `join()` in
  `Execution`; do not block the server thread waiting for a result.
- A database transaction pins one connection; opening one prevents other threads from using the
  store until it ends (see below). Keep transactions short and do not perform unrelated slow work
  inside them.

### Transactions

`DataStore.transaction()`, `transaction(Consumer<Transaction>)` and
`transactionReturning(Function<Transaction, R>)` map to real database transactions on Zero
Database. The callback form commits when the callback returns normally and rolls back when it
throws.

```java
zero.executors().async().execute(() -> {
    zero.dataStore().transaction(tx -> {
        wallets.save(updated);
        orders.save(order);
    });
});
```

Shared rules:

- Opening a transaction requires an off-main thread (`ZERO-3107`).
- Transactions cannot nest; opening a second one throws `IllegalStateException`.
- A transaction belongs to the store, not to a single repository: every repository obtained from
  that store participates when used on the opening thread.
- A transaction is bound to the thread that opened it. While it is open, a repository call from any
  other thread fails with `ZERO-3108`; `commit()`, `rollback()` and `close()` from another thread
  throw `IllegalStateException`. Only one transaction can be open per store, so plan concurrency
  around it.
- Closing an unfinished transaction rolls it back. `Zero.close()` aborts an open transaction before
  closing the store; the store's `close()` does the same when called directly.
- Transactions never span two `Zero` instances, two stores or two databases. They do not provide
  distributed or cross-backend atomicity.
- A `saveAll(...)` or several repository calls outside a transaction are separate operations; wrap
  them in a transaction if a later failure must undo earlier writes.
- `flush()` does not commit a transaction. Only `commit()` does.

SQL (SQLite, MySQL, PostgreSQL):

- The store borrows one JDBC connection and sets auto-commit `false`; all repository calls on the
  opening thread use that connection. `commit()` commits and returns the connection to the pool;
  `rollback()` rolls back and returns it.
- A commit failure attempts a rollback, closes the connection and surfaces as `ZERO-3108`,
  `ZERO-3110` or `ZERO-3111` — for example a deferred constraint violation. The commit outcome can
  be unknown; verify data before retrying an operation that may have been applied.
- `transaction(Consumer)` and `transactionReturning(Function)` wrap the transaction in
  try-with-resources, so a throwing callback rolls back and an exception from `commit()` propagates
  after the transaction has ended.

MongoDB:

- The store starts a client session and a multi-document transaction; operations on the opening
  thread use the session. `commit()` calls `commitTransaction()`, `rollback()` aborts it.
- MongoDB transactions require a replica set or sharded cluster. A standalone deployment rejects
  `transaction()` with `ZERO-3112` before opening a session; an unknown cluster type is checked with
  a `hello` command. Non-transactional operations still work on a standalone deployment.
- A commit failure aborts an active transaction, surfaces as `ZERO-3108` and states that the commit
  outcome may be unknown. Verify data before retrying.
- Writes outside a transaction are acknowledged according to the client's write concern. Zero does
  not add a write concern of its own.

### Query and type limits

The shared query contract is described in [Fluent queries](/docs/zero-core/guides/query-dsl). The
following points are enforced differently by the backends.

| Aspect | JSON | SQL and MongoDB |
| --- | --- | --- |
| Conditions | Evaluated in memory; first equality can use a lazy index. | Pushed down with bound parameters. |
| `NOT_EQUAL` and stored `NULL` | Matches null rows. | SQL adds `IS NULL OR`; MongoDB `$ne` matches null/missing. Null rows match on all backends. |
| `eq(null)` | Matches a nullable column; not supported for primitive columns. | Rejected with `IllegalArgumentException`; use `isNull()`. |
| Fractional number for an integral column | Matches nothing. | Rejected with `IllegalArgumentException`. |
| `LIKE` on a non-string column | Matches nothing. | Rejected with `IllegalArgumentException`. |
| `LIKE` case folding | Java `Character.toLowerCase`. | SQL `LOWER` (SQLite folds ASCII only; MySQL/PostgreSQL use collation); MongoDB regex `i`. |
| `List<String>` filter or order | Whole-list equality works; ordering by string form is not useful. | Rejected with `IllegalArgumentException` (storage-only). |
| UUID `eq`, `in`, `isNull`, `isNotNull` | Works. | Works; UUID is stored as text. |
| UUID range (`gt`, `gte`, `lt`, `lte`) and ordering | Uses `UUID.compareTo`. | Rejected with `IllegalArgumentException`; store a sortable `String` or order by `id` for `Entity<String>`. |
| UUID `ne` | Works. | MongoDB allows it; SQL rejects it because it shares the ordered-comparison guard. Use `isNotNull` plus `in(...)` over the other values, or store the UUID as a `String` column. |
| Unknown column or bad operand | `IllegalArgumentException` when the query runs. | `IllegalArgumentException` when the query is compiled. |
| Order with no explicit clause | Insertion order. | SQL orders by `id`; MongoDB returns natural order for an unwindowed query and `id` order when the query has a window or is paged. |
| Ordering equal values | Insertion order for a raw `Query`. | `QueryBuilder` adds `id` ascending; SQL and MongoDB also add it for a raw `Query`. |

Other query limits:

- Conditions are AND-only over scalar columns. There is no OR, grouping, negation, join, aggregate,
  projection or `SELECT` of individual columns. A query returns whole entities.
- `count()` and `exists()` ignore the query window; `page(...)` pages inside the windowed result and
  reports the window size as `total`. `findFirst` honors the window.
- `delete()` on a `QueryBuilder` requires at least one condition; `Repository.deleteAll(Query)`
  accepts any query. On SQL and MongoDB both read the matching rows and delete them by identifier
  rather than issuing one `DELETE ... WHERE`; wrap large deletes in a transaction if they must be
  atomic.
- Ordering by `id` uses the column type: `Entity<String>` identifiers sort as strings (UUID text is
  lexicographic, not chronological); `Entity<Long>` identifiers sort numerically.
- Null ordering is consistent: `NULL` sorts last ascending and first descending on every backend.
- `LIKE` has no escape character and a literal `%` or `_` cannot be matched.
- Query values must match the column type. Pass enum constants rather than names (SQL and MongoDB
  match names exactly; the JSON store accepts names case-insensitively). Pass `UUID` values or
  canonical UUID strings. Pass `Long` for a `Long` identifier.

### Identifiers and generated keys

- `Entity<String>`: `save` generates a random UUID string when the identifier is `null` or blank.
  Explicit identifiers are preserved. SQL uses a `VARCHAR` primary key and an upsert keyed by `id`;
  MongoDB uses a string `_id` and `replaceOne` with upsert.
- `Entity<Long>`: `save` lets the database generate the identifier:
  - SQLite: `INTEGER PRIMARY KEY AUTOINCREMENT`.
  - MySQL: `AUTO_INCREMENT`; PostgreSQL: an identity column (or a sequence default). The insert
    reads the generated key; PostgreSQL uses `RETURNING "id"`.
  - MongoDB: `findOneAndUpdate` increments a document in `zero_counters` keyed by
    `namespace + collection`. The sequence is per namespace and collection; gaps are possible when
    an insert fails after the counter increments or when documents are deleted.
- For MongoDB long identifiers, create the entity collection in a migration; `zero_counters` is
  created by the framework on first use.
- Identifier collisions surface as `ZERO-3111` (SQL constraint, MongoDB duplicate `_id`).
- An explicit identifier on `save` is preserved on every backend. For MongoDB, existing documents
  with the same `_id` are replaced; SQL upserts update the row with that `id`.

### Schema, constraints and integrity errors

- Schema is created only by migrations. Zero never creates, alters or drops entity tables or
  collections, and never verifies the schema up front. The first query against a missing or
  mismatched table/collection fails with `ZERO-3110`, and MongoDB repositories refuse a missing
  collection before any write.
- Database constraints are whatever your migration declares. `@Column(key = true)` and
  `@Column(unique = true)` do not create SQL constraints or MongoDB indexes.
- SQL maps constraint violations (SQLSTATE class `23`, SQLite vendor code `19`, MySQL `1062`,
  PostgreSQL `23505`) to `ZERO-3111`; SQL schema errors (SQLSTATE class `42`, or vendor code `1` or
  `42`) map to `ZERO-3110`; other driver failures map to `ZERO-3108`. MongoDB duplicate
  keys map to `ZERO-3111`, driver errors with code `20` to `ZERO-3112`, missing collections and
  unreadable documents to `ZERO-3110`, and other driver failures to `ZERO-3108`.
- An invalid entity declaration (bad table name, missing `@Table`, no public no-argument
  constructor, unsupported column type, duplicate column, more than one key) fails when the
  repository is created: `ZERO-3101` for a bad table name and `ZERO-3105` for the entity shape.
  Two entity classes sharing one table or collection name also fail with `ZERO-3101`.
- SQL strings and identifiers are always bound or quoted from validated metadata. Entity column
  names must match the DDL exactly; PostgreSQL and SQLite identifier quoting makes column names
  case-sensitive.
- MySQL upsert caveat: `save` uses `INSERT ... ON DUPLICATE KEY UPDATE` to upsert an explicit
  identifier. If another unique index conflicts (for example a duplicate `name` with a new `id`),
  MySQL updates the conflicting existing row instead of raising `ZERO-3111`, and the returned
  entity's new `id` is not stored. PostgreSQL and SQLite use `ON CONFLICT ("id") DO UPDATE`, so a
  conflict on a non-primary unique column raises `ZERO-3111` as expected. Check for duplicates
  explicitly when you rely on unique columns on MySQL, or avoid reusing a unique value under a new
  identifier.
- A `save` of an entity with an explicit identifier updates the row; it does not check whether the
  old row exists. Use `find` or `exists` before saving when creation versus update matters.

### Flush, close and durability

- Database stores have no deferred writer. `DataStore.flush()` is a no-op: outside a transaction
  every statement commits when it executes; inside a transaction nothing is durable until
  `commit()`.
- `close()` on the store aborts an open transaction (rollback/abort), clears repository caches and
  releases its own state. It does not close the plugin's `DataSource` or `MongoClient`.
- `Zero.close()` closes the store. Do not call `dataStore().close()` yourself.
- Durability follows the product and the connection settings:
  - SQLite: WAL plus your chosen synchronous mode; a committed transaction is durable according to
    SQLite, while a crash during a write is handled by SQLite's journal/WAL recovery.
  - MySQL/PostgreSQL: the database's durability and replication settings; MySQL `InnoDB` with the
    default `innodb_flush_log_at_trx_commit` is durable per commit.
  - MongoDB: the client's write concern (default `acknowledged`) and majority journaling for
    transactions. Zero does not override the write concern.
- If the process crashes between a migration's DDL commit and its `APPLIED` update, the row stays
  `RUNNING` and must be repaired; see [Explicit migrations](/docs/zero-database/guides/migrations)
  for the dirty-state procedure.
- A failed `commit()` leaves an unknown outcome for MongoDB and some SQL errors. Verify data before
  retrying an operation that may already have been applied.

### SQLite deployment notes

- Enable WAL mode and a busy timeout on every connection that can touch the file. With
  `SQLiteDataSource`, `setJournalMode("WAL")` and `setBusyTimeout(5000)` configure every connection
  it opens. WAL persists in the database file; the busy timeout is per connection.
- SQLite permits one writer at a time. Concurrent migrations or writes from multiple processes are
  serialized by SQLite's locks; the busy timeout keeps contenders waiting instead of failing
  immediately. The concurrent migration test runs two runners against one file with WAL and a
  5-second timeout and applies the migration once.
- Lock contention that outlasts the busy timeout or other SQLite errors surface as `ZERO-3108`
  (not `ZERO-3111`). Retry the operation if it is safe to repeat; do not retry a transaction whose
  commit outcome is unknown.
- Avoid network filesystems and shared folders for the database file. SQLite locking requires
  local filesystem semantics.
- One server process per SQLite file is the simple deployment. Multiple processes on one host work
  for light concurrency, but keep transactions short and expect writer contention.
- A separate database file per plugin avoids table-name collisions. If several plugins share one
  SQLite file, they share the table namespace; their migration histories are separate only when
  their namespaces differ.

### MySQL, PostgreSQL and MongoDB notes

- MySQL 8+: DDL can commit implicitly, so migrations that mix DDL and DML are not atomic. Keep one
  concern per migration, plan for partial schema on failure and inspect the schema before repairing
  history. The reserved history table uses `InnoDB` and `utf8mb4`.
- PostgreSQL 14+: DDL is transactional; a failing migration rolls back cleanly. Write native DDL
  (`BIGINT GENERATED BY DEFAULT AS IDENTITY`, `DOUBLE PRECISION`, `TEXT`).
- MongoDB: transactions require a replica set or sharded cluster (`ZERO-3112` otherwise).
  Collections must be created by migrations; `zero_migrations` and `zero_counters` are created by
  the framework. A migration creates indexes and validators; an index that does not exist means
  uniqueness is not enforced. Standalone deployments are suitable for non-transactional use.
- Supported products: MySQL 8 or newer, PostgreSQL 14 or newer, SQLite 3 and MongoDB. The test POM
  declares SQLite JDBC 3.49.1.0, MySQL Connector/J 9.2.0 and MongoDB driver 5.5.0; only SQLite runs
  end to end in the module tests, so validate MySQL, PostgreSQL and MongoDB against your deployment.
  See the compatibility policy for the overall baseline.

### What Zero does not do

- No entity-driven schema generation, auto-migration, schema diff or implicit `CREATE TABLE`.
- No database, schema, user or permission creation; no connection-string parsing; no driver loading.
- No connection pooling, connection validation, retry or circuit breaker. The plugin provides a
  working `DataSource` or `MongoClient`.
- No automatic migration rollback, retry or repair; no migration checksums, only identifier-order
  and prefix validation.
- No cross-instance transactions, no distributed transactions and no transactions spanning stores.
- No joins, OR conditions, grouping, aggregates, partial-column queries or collection-column
  filtering/ordering.
- No caching or identity map; a repository read returns the object read from the database (or, for
  JSON, the live in-memory instance).
- No optimistic locking or version column. Two concurrent read-modify-write operations can
  overwrite each other unless you use a database transaction with isolation or an explicit conditional
  schema design.
- No automatic constraint creation from `@Column(key = true)` / `unique = true`.
- No data migration between JSON and a database backend or between different database products.
- No backup, restore or point-in-time recovery. Operators own backups.

### Error codes

| Code | Meaning | Typical cause |
| --- | --- | --- |
| `ZERO-3101` | Illegal table name | Table/collection name outside `[a-z0-9_]+`, or two entities map to the same name. |
| `ZERO-3105` | Entity declaration is invalid | Missing `@Table`, no public no-arg constructor, unsupported field type, `List` not `List<String>`, duplicate column, more than one key. |
| `ZERO-3107` | Blocking data operation on the server thread | Database read, write, transaction or migration called on the server main thread. |
| `ZERO-3108` | Database operation failed | Connection/pool failure, SQL syntax error, lock timeout, or another transaction is active on a different thread. |
| `ZERO-3109` | Database migration failed | Invalid migration class, duplicate identifier, bad history prefix, dirty history row, or `up`/`down` failure. |
| `ZERO-3110` | Database schema does not match the entity | Missing table/collection or column, incompatible stored type, unreadable document. |
| `ZERO-3111` | Data constraint violated | Duplicate key, unique/key/not-null/check constraint, or schema constraint rejects a write. |
| `ZERO-3112` | Database deployment does not support transactions | `DataStore.transaction()` on a standalone MongoDB deployment, or an unsupported transaction operation. |

`ZERO-3102` (corrupt data file), `ZERO-3103` (atomic write failed), `ZERO-3104` (write timed out)
and `ZERO-3106` (data store already in use) belong to the built-in JSON store and are documented in
the [data guide](/docs/zero-core/guides/data). `ZERO-5001` (off-thread lifecycle) and `ZERO-5002`
(after close) can appear around database access as well. See the
[error catalog](/docs/zero-core/development/error-codes) for the full list.
