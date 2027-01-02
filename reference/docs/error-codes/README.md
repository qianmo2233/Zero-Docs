# Error codes

Status: active. Baseline: `0.13.0`. Owner: diagnostics owner. Review: every new code and
every release.

Look up the code from the exception, command response or server log. For a failed startup
without a code, begin with [first-run checks](https://qianmo2233.github.io/Zero-Docs/docs/troubleshooting/first-run/).
The [error handling guide](https://qianmo2233.github.io/Zero-Docs/docs/troubleshooting/errors/) covers recovery and test cases.

## Read a failure

- **During activation**, an aggregate `ZeroException` lists the problems found in that validation
  pass. Its `code()` is the first diagnostic's code. Read every entry in `diagnostics()`.
  Each `Diagnostic.format()` includes the code, location and detail. Later passes may report
  additional problems after a restart.
- **During a command**, check the sender, permission and argument types before debugging business
  logic. Execution failures carry `ZERO-1106`. Look in the server log for the cause.
- **After a reload**, inspect `ReloadReport.failures()` for config and timing errors. Check the
  server log separately for catalog warnings. See [reload behavior](../../COMPATIBILITY.md#5-reload-semantics).
- **After a storage error**, pause writes and preserve a copy of the affected files.
  Check [data recovery](https://qianmo2233.github.io/Zero-Docs/docs/guides/data/) before replaying an operation.

## Format and logging

Use the injected plugin logger. Framework log entries often include `[Zero]`.
Keep credentials, chat content, private paths, IPs and player data out of public reports.
Match on the stable code when writing assertions. The wording can change.

The [code definitions](https://github.com/qianmo2233/Zero/blob/main/zero-kernel/src/main/java/dev/akinova/zero/kernel/runtime/ErrorCode.java)
and this table are reviewed together. Each active row names a relevant test. A planned row
reserves a code for a future check. The repository policy test checks uniqueness, segment,
required fields, test name format and coverage of literal codes in production sources.

## Segments

| Segment | Area | Typical causes |
| --- | --- | --- |
| `ZERO-1xxx` | declaration and registration | duplicate routes, unknown argument types, sender/target mismatch, late registration |
| `ZERO-2xxx` | configuration | duplicate key spellings, validation failures, unwritable files |
| `ZERO-3xxx` | data | illegal table names, corrupt files, atomic-write failures, flush timeouts |
| `ZERO-41xx` | container | circular dependencies, ambiguous implementations, inaccessible constructors |
| `ZERO-42xx` | reactive state | signal dependencies, thread confinement, disposal, illegal operations, effect failures, unsettled updates |
| `ZERO-43xx` | scoped inventories | player ownership, persistent keys, state changes, conditional writes and recovery |
| `ZERO-5xxx` | lifecycle and environment | off-thread lifecycle use, use after close, execution scheduling or callbacks, scope cleanup failures, unavailable UI/dialog API, missing catalog |

## Catalog

| Code | Status | Summary | Trigger | Fix | Test |
| --- | --- | --- | --- | --- | --- |
| `ZERO-1100` | active | Declaration validation failed | Discovery, recipe definition or registration failed, or an aggregate lacks a specific diagnostic | Inspect the cause and the plugin JAR location. For aggregates, read every diagnostic | ErrorCodeTest, ExceptionTest, RecipeIntegrationTest |
| `ZERO-1101` | active | Duplicate command route | A route conflicts with another declaration or the command map rejects a root | Check names, aliases and descriptor entries | CommandCompilerTest, BukkitCommandInstallerTest |
| `ZERO-1102` | active | Non-public subcommand | A command method is not public | Make the method public | CommandCompilerTest |
| `ZERO-1103` | active | Argument cannot be parsed | Input does not match the declared argument type (including non-finite numbers, overflowed durations and exceptions thrown by a custom parser) | Correct the value or the usage | CommandCompilerTest |
| `ZERO-1104` | active | Sender or target mismatch | Console runs a player-only command, or the target does not exist | Use the correct sender or target | ZeroIntegrationTest, BukkitCommandInstallerTest |
| `ZERO-1105` | active | Permission denied | The sender lacks the route permission or is not an operator | Grant the permission or use an allowed sender | ZeroIntegrationTest |
| `ZERO-1106` | active | Command execution failed | A command method or cooldown provider threw an exception | Inspect the logged cause and fix the method | ZeroIntegrationTest, BukkitCommandInstallerTest |
| `ZERO-1201` | active | Command registered after activation | Activation `install(List)` is repeated, or a runtime command is registered after `uninstallAll()` closed the installer | Declare activation commands before `enable()`, and register scope commands with `ZeroScope.command(...)` while the scope is open | BukkitCommandInstallerTest, BukkitScopedCommandTest |
| `ZERO-2101` | active | Duplicate configuration key | A path has nested and flat spellings, a save would overwrite a section, or a model declares a scalar path and its child | Use one spelling and keep sections distinct from scalar paths | YamlConfigBinderTest |
| `ZERO-2102` | active | Configuration validation failed | A field violates a range, pattern, size or nullability constraint, or the file cannot be parsed | Fix the value or the constraint | YamlConfigBinderTest, ZeroIntegrationTest |
| `ZERO-2103` | active | Configuration file not writable | The file or directory denies writes, including a failed `ConfigModel.save()` | Fix permissions or the path | YamlConfigBinderTest |
| `ZERO-3101` | active | Illegal table name | A table name is empty or contains characters outside `[a-z0-9_]` | Rename the table | DataStoreTest |
| `ZERO-3102` | active | Data file is corrupt | Opening a table detects an unreadable, corrupt, oversized or too-deeply-nested file | Preserve the quarantined `.corrupt-*` copy. Stop the plugin, verify a repaired file or backup, then restore it before reopening | DataStoreTest |
| `ZERO-3103` | active | Atomic write failed | The temporary file cannot be written or renamed | Check disk space and permissions | DataStoreTest |
| `ZERO-3104` | active | Data write timed out | A flush waited on a writer owned by another thread past the configured timeout | Check writer latency and confirm the persisted state before retrying | DataStoreTest |
| `ZERO-3105` | active | Entity declaration is invalid | An entity lacks `@Table`, uses an unsupported column type, declares `List` with a non-`String` element type or declares duplicate columns | Fix the entity class | DataStoreTest |
| `ZERO-3106` | active | Data store is already in use | A second store opened the same data directory | Identify the running owner and close it normally, or assign a separate directory | DataStoreTest |
| `ZERO-3107` | active | Blocking data operation on the server thread | A database read, write, transaction or migration runs on the server global thread | Run the operation through the async executor; never block the server thread | JdbcStoreTest, DatabaseMigrationTest |
| `ZERO-3108` | active | Database operation failed | The JDBC or MongoDB driver rejects a statement or the connection fails outside a constraint or migration path | Check connectivity, permissions, generated SQL and the logged driver cause before retrying | JdbcStoreTest, MongoCompilerTest |
| `ZERO-3109` | active | Database migration failed | A migration class, claim, `up`/`down` statement, history prefix or dirty history row is invalid | Fix the migration or repair the recorded history in a maintenance window; never delete a dirty row blindly | DatabaseMigrationTest, MigrationScannerTest |
| `ZERO-3110` | active | Database schema does not match the entity | A table/collection or column is missing, has an incompatible type, or the entity declaration is invalid | Apply or repair the explicit migration, then align the entity with the schema | JdbcStoreTest, MongoCompilerTest |
| `ZERO-3111` | active | Data constraint violated | A unique, key, not-null or schema constraint rejects a write | Resolve the conflicting row or change the value/constraint; retry only after the cause is fixed | JdbcStoreTest |
| `ZERO-3112` | active | Database deployment does not support transactions | `DataStore.transaction()` is called on a standalone MongoDB deployment | Use a replica set or sharded cluster, or run the writes without a transaction | MongoCompilerTest |
| `ZERO-4101` | active | Circular dependency | The container found a constructor or field cycle | Break the cycle with a value object or a different ownership | ContainerTest |
| `ZERO-4102` | active | Ambiguous implementation | Several beans match an injection point without a unique `@Priority` or `@Name` | Disambiguate the injection | ContainerTest |
| `ZERO-4103` | active | Inaccessible or invalid component constructor | A component has no usable constructor, injects a missing bean, declares an invalid injection point, or carries an invalid `@Scheduled` declaration (both or neither timing source, an unregistered key, a non-positive resolved period, a provider that throws, or a method with parameters/a static or invalid shape) | Fix the component or schedule declaration, and register the provider through `ZeroBuilder.scheduleTicks` | ContainerTest, ScheduledTasksTest, ZeroSchedulingKeyTest |
| `ZERO-4104` | active | Invalid player cache field | A `@PlayerCache` field is not `Map<UUID, ?>`, `Set<UUID>` or `Map<?, UUID>`, is null, is static, is also `@Autowired`, or cannot be purged | Declare an initialized mutable collection with a UUID key, element or value | PlayerCacheRegistryTest |
| `ZERO-4105` | active | Player cache cleanup failed | An `AutoCloseable` value or key removed from a `@PlayerCache` collection threw while closing | Inspect the logged cause; the entry was already removed and the remaining entries continue | PlayerCacheRegistryTest |
| `ZERO-4201` | active | Invalid signal dependency | A computed value or effect depends on itself, on a descendant or sibling scope, or on a signal implementation outside the library | Read the signal through `Ref.watch` and keep the dependency in the same scope or an ancestor scope | SignalScopeTest, SignalCompositionTest |
| `ZERO-4202` | active | Signal graph accessed off the global thread | A write, computed read, effect or scope operation runs outside the server global thread | Run it on the server thread, or read a state signal as a snapshot | SignalThreadingTest |
| `ZERO-4203` | active | Signal, effect or scope used after disposal | A signal, effect or scope is used after its scope was closed | Keep the scope alive for as long as its nodes are read, or create a new scope | SignalScopeTest, SignalCoreTest |
| `ZERO-4204` | active | Signal operation is not allowed here | A computed value writes a signal, a node is created or a scope is closed during an evaluation, a batch is open at close, or a `Ref` is used after its evaluation | Move the operation outside the evaluation or batch and use `Ref.onDispose` for cleanup | SignalScopeTest, SignalEffectTest |
| `ZERO-4205` | active | Signal effect or cleanup failed | An effect body or a cleanup action threw | Inspect the logged cause; a first-run failure fails the caller, later runs are reported and the effect stays subscribed | SignalEffectTest |
| `ZERO-4206` | active | Signal update did not settle | Effects kept invalidating signals after 100 dispatch rounds | Break the write loop; read with `peek()` when the value must not create a dependency | SignalEffectTest |
| `ZERO-4207` | active | Signal scope disposal failed | A cleanup action failed while a scope was closing | Inspect the logged cause; the remaining cleanups already ran | ZeroSignalIntegrationTest |
| `ZERO-4301` | active | Inventory held by another instance | A participating plugin owns the player | Wait for the owner to release the session | ScopedInventoryIntegrationTest |
| `ZERO-4302` | active | Persistent inventory conflict | Key already active or component layout changed | Close the prior session or use the original options | ScopedInventoryIntegrationTest |
| `ZERO-4303` | active | Player state changed | Cursor, container or inventory changed during the handoff | Retry when the player is ready | ScopedInventoryIntegrationTest |
| `ZERO-4304` | active | Storage commit failed | Write failed or another revision won | Verify storage and inspect the operation ID before retry | InventoryStoreTest |
| `ZERO-4305` | active | Inventory recovery required | Record or ownership cannot be verified | Preserve player data and restore a matching backup before retry | ScopedInventoryIntegrationTest |
| `ZERO-5001` | active | Lifecycle operation called off the main thread | `enable()`, `close()`, `reload()`, the first `ui()`/`dataStore()` call, an undiscovered `zero.config(T)` binding, a `ZeroListener#register()` call or a scope structure/registration/close call runs outside the server activation/global thread | Move activation, initialization, reload, shutdown and listener/scope registration to the server main/global thread (Folia: the `Server` activation thread, the global tick thread, or shutdown while stopping) | ZeroReloadAndCacheTest, ProgressiveAdoptionTest, ZeroTemporaryListenerTest, ZeroScopeTest |
| `ZERO-5002` | active | Service used after close | A container, scheduler, UI, data, particle, temporary-listener or scope operation runs after `close()`/scope close, or a closeable service is first created while `close()` is running | Keep a live instance or re-create it; initialize closeable services and scopes before shutdown/close | ContainerTest, ProgressiveAdoptionTest, ZeroTemporaryListenerTest, ZeroScopeTest, ParticleIntegrationTest |
| `ZERO-5004` | active | Message catalog missing | A catalog is absent, empty, invalid or cannot be rendered | Check the data folder, YAML, locale, key and MiniMessage template | AdventureTextBackendTest |
| `ZERO-5005` | active | Selection accessed off the global thread | A live selection, a handle or a handle property is evaluated outside the server global thread | Evaluate it on the server thread, or take a snapshot on that thread and use the snapshot elsewhere | SelectionThreadingTest |
| `ZERO-5006` | active | Execution scheduling or callback failed | A region executor resolves a world that is no longer loaded, or an execution supplier/callback throws | Check the world and target lifetime, or inspect the logged cause from the callback | BukkitExecutionServiceTest |
| `ZERO-5007` | active | Scope cleanup failed | A listener, command, task, owned value, cleanup callback or signal-scope cleanup throws while a scope closes | Inspect the logged cause; the remaining cleanups already ran and the scope is closed. Use `closeWithFailures()` to handle failures programmatically | ZeroScopeTest, ZeroScopeIntegrationTest |
| `ZERO-5008` | active | UI backend or dialog API unavailable | Paper's dialog registry/`DialogInstancesProvider` is unavailable (for example under MockBukkit) so a dialog cannot be created | Run the dialog path on a real Paper server, or supply a custom `Platform`/`UiBackend` in tests (the built-in builder has no presenter hook) | PaperDialogsTest |
