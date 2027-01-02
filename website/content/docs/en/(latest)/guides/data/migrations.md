---
title: "Apply a schema migration"
description: "Create a schema once, verify its history and test a second run."
extension: zero-database
---

Opening a repository describes the records your plugin needs. The database still needs a matching schema. Give every change a version so you can tell which operations have already run.

Start with a [working database connection](/docs/guides/data/backends), a matching version of `zero-database` and the appropriate driver. Back up existing data and run the first migration against a disposable copy.

Stop other writers before repair or rollback. Check the schema against your entity fields before enabling player commands.

## Pick a starting state

- **New database.** Start with a single creation migration. Verify the schema and the applied history row before adding a second change.
- **Existing database.** Read the stored migration IDs in order. Leave applied classes intact and add a new ID for every new change.
- **Failed run.** Stop writes and compare the recorded state to the real schema. A second run cannot repair a partially applied operation.

## Declare SQL migrations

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
[Schema must match the entity](/docs/guides/data/migrations#schema-must-match-the-entity) for identifiers and type mapping.

## Declare MongoDB migrations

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

## Schema must match the entity

The examples in this guide and in [Backends and connections](/docs/guides/data/backends) use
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

## Scan and apply migrations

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

## Verify the second run [#try-it]

After a successful run, inspect the new table or collection and the migration history. Run the same migration set again against that namespace. An applied version should not perform the change twice.

If the first attempt failed halfway, inspect the actual schema and history before retrying. Some engines commit schema changes outside the surrounding transaction.

## History, ordering and concurrency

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

## Transactional behavior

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

## Dirty states and repair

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

## Roll back a migration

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

## Verify the migration setup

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

## Distinguish thread and history failures

If you see `ZERO-3107`, move blocking work off the server thread. A dirty history entry calls for inspection before retrying. [Compare the SQLite test](https://github.com/qianmo2233/Zero/blob/main/zero-database/src/test/java/dev/akinova/zero/data/database/DatabaseMigrationTest.java).

**Related pages** · [Filter and page results](/docs/guides/data/queries) · [Backends and migrations](/docs/api/zero-database/database) · [Error codes](/docs/troubleshooting/codes)
