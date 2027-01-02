---
title: "Transactions and durability"
description: "Test a failed purchase before relying on a transaction."
extension: zero-database
---

A purchase debits a balance and records an order. What happens if the second write fails? The answer depends on the store, transaction support and execution thread. Both repositories must participate in the same transaction on the same store.

The JSON examples use `zero-paper`. Database operations use `dev.akinova:zero-database`. Run failure tests against a disposable copy, especially on standalone MongoDB.

## Threads and blocking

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

## Test the failure boundary [#try-it]

Record the starting balance. In a supported transaction, force an exception between the debit and the order. Let it escape the callback, then read both records outside the transaction. Expect the original balance and no new order.

If the backend refuses transactions, handle that explicitly. Two independent saves cannot offer the same rollback guarantee.

## Transactions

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

## Schema, constraints and integrity errors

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

## Identifiers and generated keys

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

## Query and type limits

The shared query contract is described in [Fluent queries](/docs/guides/data/queries). The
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

## Flush, close and durability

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
  `RUNNING` and must be repaired; see [Explicit migrations](/docs/guides/data/migrations)
  for the dirty-state procedure.
- A failed `commit()` leaves an unknown outcome for MongoDB and some SQL errors. Verify data before
  retrying an operation that may already have been applied.

## SQLite deployment notes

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

## MySQL, PostgreSQL and MongoDB notes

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

## What Zero does not do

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

## Error codes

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
the [data guide](/docs/guides/data). `ZERO-5001` (off-thread lifecycle) and `ZERO-5002`
(after close) can appear around database access as well. See the
[error catalog](/docs/troubleshooting/codes) for the full list.

## Check the result

In an isolated test store, interrupt the second write and read both records again. Document the observed state and backend. A result from SQLite does not establish MongoDB behavior.

**Related pages** · [Backends and migrations](/docs/api/zero-database/database) · [Repository and query](/docs/api/zero-core/data) · [Error codes](/docs/troubleshooting/codes)
