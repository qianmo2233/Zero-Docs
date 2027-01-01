---
title: "ADR-0027: Zero Database, fluent queries and explicit migrations"
description: "storage backends become an optional zero-database artifact behind a kernel.data.spi.DataBackend hook. The core gains an immutable staged query DSL and the optional artifact adds JDBC (MySQL, PostgreSQL, SQLite) and MongoDB stores plus explicitly scanned up/down migrations; entity-driven schema generation is out of scope."
---
<!-- Generated from reference/docs/adr/0027-zero-database.md -->

> English summary: storage backends become an optional `zero-database` artifact behind a
> `kernel.data.spi.DataBackend` hook. The core gains an immutable staged query DSL and the optional
> artifact adds JDBC (MySQL, PostgreSQL, SQLite) and MongoDB stores plus explicitly scanned
> up/down migrations; entity-driven schema generation is out of scope.

- 状态：accepted
- 日期：2026-12-16
- 决策者：architecture owner / data owner / release owner
- 关联：`docs/zero-design.md` §3.5、§5.8、§6.6；ADR-0007；ADR-0022；ADR-0025；
  `ZERO-3107`…`ZERO-3112`

## 背景

`0.9.0` ships only the built-in JSON store. Its `DataStore`/`Repository` contract is public,
but a plugin cannot replace the backend without editing the platform, and the old `Query` model
is a builder over an immutable value rather than the fluent DSL plugin authors expect.
Database drivers were ruled out of the core artifact for size, licensing and classloading
reasons. Plugin authors also need explicit schema control: JSON needs no schema, while a SQL
table or MongoDB collection cannot be inferred safely from Java fields alone.

## 决策

1. **The hook stays in the core; the backends are optional.** `ZeroBuilder.dataBackend(...)`
   accepts `dev.akinova.zero.kernel.data.spi.DataBackend`, receives a `DataBackendContext` with the
   data directory, logger, flush timeout and server-thread guard, and returns the `DataStore`
   owned by that Zero instance. No backend is discovered from the class path or a service file.
   Without an explicit backend the platform's JSON store remains the default.
2. **Zero Database is a separate publishable coordinate.** `dev.akinova:zero-database` is not
   shaded into `zero-paper` and adds no dependency to it. The plugin supplies its JDBC driver,
   `javax.sql.DataSource`, `MongoClient` and target database; Zero Database never loads a driver,
   parses a URL, downloads a component or closes the caller's pool/client. JDBC drivers and the
   MongoDB driver are test/provided dependencies only. SQLite, MySQL and PostgreSQL share one
   JDBC adapter with per-product syntax; MongoDB is isolated in its own entry class so a SQL-only
   plugin does not need the MongoDB driver on the class path.
3. **Repositories use one staged DSL.** `Repository.query()` returns an immutable
   `QueryBuilder`; `where(column)`/`and(column)` return a `QueryColumn` whose comparisons
   (`eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `like`, `in`, `isNull`, `isNotNull`) complete one
   condition. Ordering, offset, limit and the terminal operations (`list`, `first`, `exists`,
   `count`, `page`, `delete`) are explicit. Conditions are AND-only, columns are scalar, and
   `delete` requires at least one complete condition. Queries are pushed to the selected backend;
   no database adapter loads a whole table to filter a page.
4. **Schema is created only by explicit migrations.** A plugin registers packages with
   `database.migrations().scan(...)` and applies them with `run()`. Migration classes carry a
   unique lexicographic identifier, target `DatabaseKind` and native `up`/`down` operations.
   `down` and `revertLast()` are maintenance operations; no startup, query or version discovery
   runs them. There is no entity-diff schema generator, no implicit `CREATE TABLE`, and MongoDB
   collections must be created by a migration because an ordinary insert would otherwise create
   them silently.
5. **History is the lock.** The reserved `zero_migrations` table/collection stores a per-namespace
   and target row. Claiming a migration is an atomic `RUNNING` insert; another instance waits for
   `APPLIED` or fails on a dirty state. Applied history must remain a prefix of the sorted
   registered migrations; deleting or inserting a migration beneath applied history is rejected.
   SQL migrations run in a transaction where the product supports transactional DDL; MySQL DDL
   can auto-commit, and a failed or interrupted migration leaves a dirty row that requires
   operator repair rather than an automatic retry.
6. **Transactions are real and scoped.** JDBC uses the driver transaction; MongoDB checks for a
   replica set or sharded cluster before opening a session and rejects a standalone deployment
   with `ZERO-3112`. A transaction is bound to the opening thread and cannot be nested. Backends
   have no deferred writer, so `flush()` is not a substitute for commit. Reads, writes,
   transactions and migrations reject the server main thread with `ZERO-3107`.
7. **The API budget grows for the optional surface.** The core API index now treats
   `dev.akinova.zero.data.database` as an explicitly allowed public extension package, even
   though it is compiled in an optional module. The top-level public-type budget rises from 100
   to 112 for the new SPI and database types; ADR-0025's separate nested-type budget stays at 40.
   This does not change any existing artifact shape or add an implementation dependency to
   `zero-bootstrap`.

## 后果

- 正面：plugins can choose JSON, SQLite, MySQL, PostgreSQL or MongoDB without changing the
  repository contract, and the fluent DSL has the same semantics across all of them.
- 正面：drivers stay with the introducing plugin; `zero-paper` keeps its no-driver size and
  classloading discipline, while a custom backend only needs the public SPI.
- 负面：the optional artifact and its public extension package need their own release/source/
  javadoc assets and compatibility tracking. A migration is database-specific; changing target
  products does not translate existing migrations or data.
- 负面：blocking database work must be explicitly moved off the main thread, and a standalone
  MongoDB deployment cannot use `DataStore.transaction()`. MySQL migrations are not atomic for
  DDL and a failed migration can require manual history repair.
- 负面：collection columns (`List<String>`) are stored but cannot be filtered or ordered by the
  first-phase DSL, and UUID ordering/range comparisons are rejected where the backend cannot
  reproduce Java comparison semantics.

## 替代方案

- **Put JDBC and Mongo in `zero-paper` and shade drivers.** Rejected: it violates the zero
  runtime dependency budget, bloats every plugin and forces a driver version on operators.
- **Keep only the old `Query` object and no staged builder.** Rejected: callers still assemble
  conditions manually and an incomplete condition is only discovered at execution; the staged
  `QueryBuilder`/`QueryColumn` API prevents that class of error at compile time.
- **Infer schemas from entities and auto-migrate on startup.** Rejected for the first phase:
  it hides destructive DDL, cannot express indexes/collations/backfills portably and conflicts
  with the explicit migration contract; TypeORM-style migration files are the requested shape.
- **Run `down` automatically when an old plugin starts.** Rejected: rolling back shared data is a
  destructive maintenance action that needs all writers stopped; only `revertLast()` does it.
- **Use a generic SQL dialect for all products.** Rejected: generated keys, upsert, quoting,
  boolean/null ordering and transactional DDL differ; the three syntax families share code but
  keep separate native branches.

## 复核日期

2027-06-30（与下一次数据库产品基线、驱动版本与可选产物发布资产盘点同步）
