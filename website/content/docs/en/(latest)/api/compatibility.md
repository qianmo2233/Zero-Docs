---
title: "Compatibility and limits"
description: "Check the server, dependency source and storage guarantees for Zero 0.13.0."
sectionExtensions:
  optional-database-backends: zero-database
---

A successful Java build verifies the compile class path. Deployment also depends on the JVM that starts the server, the copy of Zero it loads and the capabilities of the chosen backend. Use these checks before changing any one of them.

For a new plugin start with [installation](/docs/getting-started/installation). For an existing server keep a recoverable copy of the JAR, configuration and data while testing the change.

## Platform baseline

| Item | Supported | Verified by |
| --- | --- | --- |
| Server | Paper `26.3.build.258-stable` and Folia builds exposing the same Paper API, including `io.papermc.paper.threadedregions.scheduler` | Build dependency, activation tests, Folia runtime tests and the smoke scripts (see below) |
| Java | 25 | Enforcer `[25,26)` |
| Text | Adventure `5.2.0` (provided by Paper/Folia) | Dependency policy |
| Minecraft API version | `1.21` | Declared by consumer plugins; example `plugin.yml` |
| Artifact | `zero-paper` (Paper and Folia, backend selected at runtime) | `PublishArtifactIT`, `RelocationIT` |
| Optional artifact | `zero-ultraft` (custom crafting rules and station events) | `PublishArtifactIT` and [station checks](/docs/guides/recipes) |
| Optional artifact | `zero-particle` ([animation and collision handling](/docs/guides/particles)) | Engine tests and the relocated demo on Paper and Folia |
| Optional artifact | `zero-database` (JDBC and MongoDB stores, explicit migrations; selected explicitly) | `PublishArtifactIT`, SQLite live tests and database adapter tests |

The server promise covers only this Paper API baseline. The `api-version` field in a plugin
descriptor alone does not establish compatibility with older servers. Extending the baseline
requires a test matrix and a separate decision.

Verification has two layers. The smoke scripts always build and validate the self-contained demo
bundle. When a server download URL is configured, they also start that server, wait for the smoke
command to report `ZERO-SMOKE OK` and require a clean stop; a missing download URL is reported as an
explicit skipped real-server step instead of a silent pass. A passing build alone therefore does not
establish that a particular server binary was exercised. The 0.10.0 audit additionally ran the bundle
on Paper `26.3.build.258` and Folia 26.3 build 31; see [benchmarks](https://github.com/qianmo2233/Zero/blob/main/docs/benchmarks.md) for what those
runs covered. For the optional database artifact, SQLite is exercised by live tests; MySQL,
PostgreSQL and MongoDB are covered at unit/fixture level only.

Folia uses the same API with a different runtime backend. `Scheduler.sync` submits work to the
global region scheduler and `Scheduler.runAsync*` uses the async scheduler. `zero.executors()`
adds explicit region and entity contexts on top of the same API; entity and region ownership still
apply, and using an executor does not make cross-region or global state safe. See
[Folia and region scheduling](/docs/guides/folia) before declaring
`folia-supported: true`.

## Compare the build with the running server [#try-it]

Check `mvn --version` in the project and the Java version in the server startup log. Inspect the deployed JAR for the relocated library or verify the resolved external artifact. Finally, repeat a write and a clean restart on a test copy.

For Folia, also test an operation that moves between regions. A successful startup does not exercise that path.

## Access modes

Choose one distribution and one way to put it on the plugin classpath. Zero is a library.
Install the consumer plugin in the server's plugins folder.

| Artifact | Server | Platform entry |
| --- | --- | --- |
| `zero-paper` | Paper and Folia (Folia detected at runtime) | `extends dev.akinova.zero.platform.paper.ZeroPlugin` |

`zero-database` is an optional companion artifact for SQL and MongoDB stores. Add it alongside
`zero-paper` only when you select a backend with `ZeroBuilder.dataBackend(...)`; it is not a second
platform entry or an alternative distribution.

| Mode | Consumer change | First-start network | Relocatable |
| --- | --- | --- | --- |
| Shade | one `compile` dependency plus shade/relocate config | no | yes |
| `plugin.yml` `libraries` | `provided` dependency plus YAML coordinate | yes on a cold cache | no |
| `paper-plugin.yml` `loader` | `provided` dependency plus a `PluginLoader` and descriptor entry | yes on a cold cache | no |

Shading and server-side loading together can put the same class on two classpaths. A failed library
resolution can prevent `onEnable` from running. For offline deployments, shade the library.
A server-side resolver needs access to the exact published version or an appropriate server cache.

## Class loading and relocation

- When shading, relocate `dev.akinova.zero` under a unique plugin package. Keep Adventure,
  Gson, SnakeYAML and Paper types on the server classpath to preserve type identity.
- The project avoids package-name literals and service descriptors that would depend on a
  shade plugin rewriting them. `PaperPlatform` probes the server class
  `io.papermc.paper.threadedregions.RegionizedServer`, which retains its original name.
- Catalogs are files under the plugin data folder. A bundled default must be copied there
  before first use. Relocating classes does not install catalog files.
- Keep Zero private to each consumer. Two plugins can use different versions, but cross-plugin
  interfaces should avoid passing Zero objects. A shared classpath can expose classes from
  another plugin and defeat isolation.

## Reload semantics

Call `zero.reload()` on the global thread. Off-thread calls fail with `ZERO-5001`. Calls before
activation finished or while `close()` is running fail with `ZERO-5002`, as do calls after close.
The runtime performs these operations in order.

| Stage | Result | Failure behavior |
| --- | --- | --- |
| Catalog | Load messages, initializing the facade if needed. | Malformed YAML retains the prior catalog. A missing or empty directory clears the catalog. Check logs for `ZERO-5004`. |
| Bound configurations | Attempt every bound model independently, including models bound on demand. | Validation failure keeps the previous values. A throwing `onReload()` is reported after the new values are installed. Other models continue. |
| Key-bound schedules | Re-resolve `periodKey` or `delayKey` and restart from a fresh delay. | A provider failure retains the old timing and adds `ZERO-4103` to the report. Literal-only tasks continue unchanged. |

`ReloadReport.configs()` counts successful model reloads. `messageEntries()` counts entries in
the active catalog. `failures()` contains configuration and schedule diagnostics. A successful
report can coexist with catalog warnings.

A direct `ConfigModel.reload()` affects that model alone and calls its reload hook after binding.
A direct `Messages.reload()` only affects catalogs. Neither rebuilds the container, commands,
repositories or UI sessions. The command installer rejects a repeated activation install, and
using the installer after `uninstallAll()`, with `ZERO-1201`; it can be retried after a validation
failure. Activation install/uninstall refresh online players' command trees, so a plugin-manager
enable/disable does not require a reconnect. Restart the server to adopt a new plugin build with
different declarations.

## Persistence and capacity (JSON default, optional database backends) [#storage-limits]

JSON repository operations, including reads and transactions, use the global thread. JSON
repository results contain live entities. Copy plain values before passing work to an async task.
The optional `zero-database` backends perform blocking I/O and reject the global thread with
`ZERO-3107`; use `zero.executors().async()`. See
[Zero Database](/docs/guides/data/backends).

### Choosing a store

| Need | Default JSON store | Optional `zero-database` |
| --- | --- | --- |
| One plugin on one server, within the capacity guidance below | Supported without setup or drivers | Not needed |
| One data set shared by several servers, processes or tools | Not supported | SQLite, MySQL, PostgreSQL or MongoDB |
| A transaction spanning tables with crash atomicity | In-memory rollback; commit writes each JSON file separately | SQL and replica-set MongoDB transactions; standalone MongoDB rejects `DataStore.transaction()` with `ZERO-3112` |
| Blocking queries off the server thread | All operations use the global thread | Blocking operations must run off the global thread; the global thread is rejected with `ZERO-3107` |
| Schema managed outside the plugin | Table shape is derived from the entity class | Explicit versioned migrations own tables, columns, indexes and collections |

The two stores share the repository and fluent `Repository.query()` contracts, but differ in
threads, transactions and schema ownership. Read
[Zero Database](/docs/guides/data/backends) and its transaction limits
before moving production data or switching backends.

### Storage and queries

- By default, each table lives in `plugins/<Plugin>/data/<table>.json`. Table names match
  `[a-z0-9_]+`. `ZeroBuilder.data(...)` changes the directory relative to the plugin folder.
  One live store holds the directory lock. A competing open fails with `ZERO-3106`.
- The first `zero.data(Class)` access loads an entire table. The first equality predicate
  selects candidates through an in-memory column index, built on demand. With no equality
  predicate, the query scans the table. Filtering and ordering happen before windowing and paging.
- The format is `{ "version": 1, "table": "...", "rows": [...] }`. Legacy bare arrays are
  upgraded on write. Missing identifiers are assigned UUID strings for `Entity<String>` or
  the next available value above the current maximum for `Entity<Long>`. Integer values keep exact
  64-bit fidelity; `long` columns and `Long` identifiers do not pass through a `double`.
- Keep tables within the recommended **100,000 rows or 50 MB per table**, whichever comes first.
  These are planning guidelines from the [seed design record](https://github.com/qianmo2233/Zero/blob/main/docs/zero-design.md).
  Measure your workload before approaching them. Zero ships JSON by default and an optional
  `zero-database` artifact with explicit schema migrations; drivers and pools stay with the
  plugin.
  See [performance and capacity](/docs/api/capacity).

### Writes and recovery

- Normal writes change memory immediately. One asynchronous writer coalesces pending table
  writes. `flush()` drains the queued batch on the calling thread (so a global-thread transaction
  commit does not wait for a scheduler heartbeat) and waits up to a five-second default timeout,
  configurable via `ZeroBuilder.dataFlushTimeout(...)`, for a writer owned by another thread.
  `close()` writes all open tables synchronously and releases the lock. The flush timeout does not
  bound shutdown duration.
- A transaction spans one store. Nested transactions are rejected. If its callback throws,
  the store restores the in-memory snapshots. Reacquire entities after rollback. Commit marks
  tables for writing and waits for a flush. A flush failure after commit requires investigation.
  No crash-atomic guarantee spans multiple files.
- The writer forces the temporary file to disk and requests an atomic replacement. If the file
  system does not support atomic moves, it falls back to a regular replacement. A corrupt file
  is quarantined as `<table>.json.corrupt-<timestamp>` and logged with `ZERO-3102`. The table
  starts empty on successful quarantine. Quarantine falls back to a regular move on filesystems
  without atomic moves. If quarantine fails, opening the table fails and the table registration is
  rolled back so a retry is possible. The JSON codec rejects `NaN`/`Infinity` before a write
  instead of emitting invalid JSON and limits nesting depth and document size so a corrupt deeply
  nested file is quarantined instead of raising `StackOverflowError`. A unique-column violation
  names the column that actually collided.
- Added columns take entity defaults when missing. Unknown columns are preserved on existing
  rows. Plan manual migration for renamed columns, ID changes or switching backends.
- `Items.encode` and `Items.decode` use Base64 of the server's versioned item bytes. Paper
  handles supported data migrations. Treat this as server-specific persistence.

### SQL and MongoDB [#optional-database-backends]

- Add `dev.akinova:zero-database` at the same version as `zero-paper`, supply the JDBC
  driver/`DataSource` or MongoDB driver/`MongoClient`, and select the store with
  `ZeroBuilder.dataBackend(...)`. MySQL, PostgreSQL, SQLite and MongoDB are supported. No driver
  is shaded into either artifact, and Zero never loads a driver, parses a JDBC URL or closes a
  caller-owned connection source. The published `zero-database` POM declares no dependencies, so
  it does not pull in `zero-paper` or a driver for you.
- The fluent `Repository.query()` DSL is provided by core and works across all stores. Conditions
  are AND-only over scalar columns; result windows, ordering, count, exists and delete have the
  same semantics on JSON and database stores. Database queries are pushed down with bound
  parameters.
- Schema changes require explicitly registered migrations (`database.migrations().scan(...)`
  followed by `run()`), with `down` and `revertLast()` only in a maintenance window. Zero never
  creates or alters tables/collections from entity classes, and entity declarations never infer
  migrations. Migration history lives in the reserved `zero_migrations` table or collection. A
  failed or interrupted migration leaves a dirty history row that blocks later `run()` calls until
  an operator repairs the schema and history; `run()` never retries a failed migration on its own.
  Swapping backends does not migrate existing JSON data: export and import, or start fresh.
- SQL and MongoDB transactions are real and bound to the opening thread. MongoDB deployments
  that are standalone reject `DataStore.transaction()` with `ZERO-3112`. Switching backends,
  recovery from a dirty migration history and choosing schema constraints are operator actions;
  physical layout and type compatibility remain owned by the migrations.

## Versioning and deprecation

- In `0.x`, minor releases may change source or binary compatibility. Public type removals
  require a deprecation note, replacement and [changelog](/docs/migration/changes) entry. Review the
  [migration ledger](/docs/migration/upgrade) and recompile when upgrading.
- From 1.0, removing a public type or member requires a major version,
  `@Deprecated(forRemoval = true)`, a replacement API, a migration row and at least one minor
  release of notice. Moving, renaming or splitting a public type also calls for a forwarding
  shell during the transition.
- `-SNAPSHOT` builds are for internal development on `main`. Consumer examples use release versions.

## Framework message keys

Framework replies use the plugin catalog first. If the key is absent from the entire catalog,
the framework supplies an English fallback. These keys are reserved.

| Key | Placeholders | Used by |
| --- | --- | --- |
| `command.processing` | — | an `@Async` route before it runs |
| `command.cooldown` | `seconds` | a `@Cooldown` rejection |
| `command.error` | `code`, `message` | every command failure receipt |
| `command.help.header` | `command`, `description` | the generated root help |
| `command.help.line` | `command`, `usage`, `description` | one generated route line |
| `command.help.none` | — | a root with no visible routes |
| `command.busy` | `command`, `route` | an `@UsageLimit` refusal |

Default UI labels use plain English. For a `Confirm`, supply localized values with
`Confirm.Builder.labels(...)`.

## Non-goals

- Spigot and server versions outside the shared Paper API baseline.
- Automatic ownership inference or implicit thread hopping that hides Folia's region boundaries;
  region and entity work must use the explicit `zero.executors()` contexts. Cross-version
  CraftBukkit or NMS reflection is also out of scope.
- Plugin modules, cloud services, control panels, admin commands, agents and AOP transactions.
- Built-in economy, teleport, mail or notification services. The [cookbook](/docs/examples)
  shows how to implement these in a consumer plugin.
- Not planned for 1.0: reactive declarative GUIs, bStats and a separate testkit.

**Related pages** · [Capacity planning](/docs/api/capacity) · [Upgrade Zero](/docs/migration/upgrade)
