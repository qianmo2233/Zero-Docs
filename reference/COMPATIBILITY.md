# Compatibility policy

Status: pre-1.0. Baseline: `0.13.0` (particle effects and query pagination). Owner: release owner. Review: every release.

Use this policy to choose a server and artifact, plan upgrades, or decide which operations can
run on a live server. See the [quick start](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/installation/) for installation and the
[error catalog](docs/error-codes/README.md) for recovery steps.

- **Platform:** Paper `26.3.build.258-stable` and Folia builds exposing the same Paper API; Java 25;
  Adventure `5.2.0` supplied by the server.
- **Artifacts:** `zero-paper` is the only required artifact and selects the Paper or Folia backend at
  runtime. `zero-ultraft` adds optional station rules for [custom recipes](https://qianmo2233.github.io/Zero-Docs/docs/guides/recipes/).
  `zero-database` is an optional companion for SQL and MongoDB stores.
  `zero-particle` adds animation, collision handling and live editing to Core particle effects.
- **API status:** the `0.13.0` surface is experimental in `0.x`, with 132 top-level and 49 nested
  public types inside the 132/49 budgets.
- **Runtime rule:** global-thread work is the default. Folia region and entity state needs the
  explicit `zero.executors()` contexts; blocking database I/O runs on a worker thread.

[Platform](#1-platform-baseline) · [API behavior](#2-status-of-the-public-api) ·
[Deployment](#3-access-modes) · [Reload](#5-reload-semantics) ·
[Persistence](#6-persistence-and-capacity-json-default-optional-database-backends) · [Upgrades](#7-versioning-and-deprecation) ·
[Message keys](#8-framework-message-keys)

## 1. Platform baseline

| Item | Supported | Verified by |
| --- | --- | --- |
| Server | Paper `26.3.build.258-stable` and Folia builds exposing the same Paper API, including `io.papermc.paper.threadedregions.scheduler` | Build dependency, activation tests, Folia runtime tests and the smoke scripts (see below) |
| Java | 25 | Enforcer `[25,26)` |
| Text | Adventure `5.2.0` (provided by Paper/Folia) | Dependency policy |
| Minecraft API version | `1.21` | Declared by consumer plugins; example `plugin.yml` |
| Artifact | `zero-paper` (Paper and Folia, backend selected at runtime) | `PublishArtifactIT`, `RelocationIT` |
| Optional artifact | `zero-particle` (animation engine) | `PublishArtifactIT`, engine tests and the relocated particle demo |
| Optional artifact | `zero-ultraft` (custom crafting rules and station events) | `PublishArtifactIT` and [station checks](https://github.com/qianmo2233/Zero/blob/main/docs/recipes-verification.md) |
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
[Folia and region scheduling](https://qianmo2233.github.io/Zero-Docs/docs/guides/folia/) before declaring
`folia-supported: true`.

## 2. Status of the public API

The [API index](https://github.com/qianmo2233/Zero/blob/main/compatibility/api-index.json) records the status of every public type, including
public nested types such as builders, registration handles, failure records and value variants. The
`0.13.0` surface is **experimental**. The progressive entry methods on `Zero` and `ZeroBuilder`
reuse the existing types. The build enforces two budgets: **132 top-level types**
([ADR-0010](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0010-api-budget-and-v02-surface.md)) and **49 nested public types**
([ADR-0025](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0025-nested-api-budget.md)); ADR-0027 raises the top-level budget for the
optional `data.database` extension package, and ADR-0028 adds the PDC surface. [ADR-0029](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0029-recipes-and-ultraft.md) adds recipes and the optional Ultraft artifact. [ADR-0030](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0030-scoped-inventories.md) adds scoped player inventories. [ADR-0032](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0032-particle-effects.md) adds the particle contracts. The 0.13.0 index contains
**132 top-level + 49 nested = 181 public types**. Nested public types carry `@since`, Javadoc and
status like top-level types. Packages ending in `.internal` carry no compatibility guarantee.

For a version-by-version account, use the [changelog](CHANGELOG.md) and
[migration ledger](docs/deprecation.md). The [API reference](https://qianmo2233.github.io/Zero-Docs/docs/api/zero-core/)
covers the current signatures.

### Particle effects

Core supports single particle draws from 0.13.0. Add the matching `zero-particle` JAR for
animation and register `builder.particleExtension(ZeroParticle.extension())`. See the
[example and thread contract](https://github.com/qianmo2233/Zero/blob/main/examples/zero-particle/README.md). Both JARs must use the same
relocation prefix. The optional engine starts on demand and closes with its Zero instance.

### Scoped player inventories

Enable with `ZeroBuilder.scopedInventories()` for atomic per-player files under
`plugins/<Plugin>/inventories`, or inject a dedicated `InventoryStore`. Keep the storage namespace
and plugin name stable across restarts. Store operations run on managed workers. Do not delete
records, receipts or ownership markers to bypass a recovery failure. The file backend needs
an exclusive directory and atomic moves. Back up the player data and plugin records together.

Open on the global thread with a scope from the same Zero instance. Wait for `ready()` and use
`thenOn(player, ...)` before touching a live player. A close request is asynchronous. Independent
scopes may close out of order. Each optional component returns to its nearest remaining owner.
The lock coordinates participating plugins on one server. Gameplay restrictions on drops, trades,
death and external inventories belong to the plugin. See the [usage and recovery guide](https://github.com/qianmo2233/Zero/blob/main/docs/scoped-inventories.md).

### Recipes and Zero Ultraft

Native recipes, including brewing and transmutation, use `zero-paper` alone. The optional
`dev.akinova:zero-ultraft` artifact must match the Core version. Register and close on the
global thread. Only annotated methods with `reloadable = true` rebuild after a configuration
reload. Registration keys are plugin-local. Removing a native recipe may clear player discoveries.
Ultraft automation defaults to off. Bindings select devices independently of authorization.
A device default can allow ordinary recipes. A player predicate or player output always requires
an explicit automation branch for machine use. An ambiguous or denied winner stops the operation.
Use the owning region for loaded blocks, including runtime binding changes.
See [ADR-0031](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0031-ultraft-machine-bindings.md) and [recipe contracts and examples](https://qianmo2233.github.io/Zero-Docs/docs/guides/recipes/) for callbacks and equipment behavior.

### 2.1 Command declarations and errors

- A parameter of type `CommandSender` or a subtype is the sender by default. `Player` restricts
  the route to players, `ConsoleCommandSender` to the console. `CommandSender` accepts both.
  Other subtypes are checked with `isInstance`.
- Use `@Sender` to declare the sender explicitly or `@Arg("player") Player target` to bind a
  player argument. Avoid combining those annotations on a single parameter.
- Generated help and tab completion hide routes the sender cannot use by permission, OP status or
  sender type. A declared `help` route takes precedence over generated help.
- A command body that throws is logged with `ZERO-1106` and the sender receives `command.error` on
  both the synchronous and asynchronous paths. Binding, permission and sender failures are not
  logged as execution failures.
- `ZeroBuilder` rejects duplicate argument parsers and suggestion keys at registration.
- `@UsageLimit(UsageLimit.Scope.SENDER)` refuses a second invocation of the same route from
  one sender while it is in flight. `@UsageLimit(UsageLimit.Scope.ALL)` refuses it for every
  sender, console included. The sender receives `command.busy` without waiting. The invocation
  counts as handled. Zero releases the lock when the route returns, throws or finishes its
  asynchronous task. A busy refusal does not consume the cooldown.
- `@Cooldown` takes either a literal `value` (seconds) or a `key` registered through
  `ZeroBuilder.cooldown(String, IntSupplier)`. A key is resolved at each cooldown check, so a value read
  from configuration applies after a reload. A resolved value of zero or less disables the cooldown
  for that invocation. A provider that throws is reported as `ZERO-1106` and the invocation is
  refused.

### 2.2 Configuration and text

- Every field conversion/constraint error is reported in one `ZeroException` with `file:path`
  locations. No model field and no missing-key write changes when any field fails.
- `@Range` compares decimal fields as `double`. A non-finite value is rejected.
- `@Entry` supports `List<T>` and `Set<T>` for the same scalar types as scalar fields.
- `Text.of(key, args...)` and `Text.parsed(template, args...)` carry named arguments with the value.
  `Messages.render` merges them with call-site arguments. A call-site argument with the same name
  overrides the embedded one. Arguments survive an item snapshot via `Items.render` and
  `Items.read` with the same marker. See §6 for the separate stack codec.
- A registered `ConfigConverter` takes precedence over the built-in conversion table for its type
  and applies to `List<T>`/`Set<T>` elements. `read` returning null is a validation failure.
- `ConfigModel.save()` validates every entry first. A failure writes nothing. A success replaces
  existing values in place (preserving indentation and inline comments), appends missing keys with
  their declared comments, preserves unknown keys and replaces the file via a temporary file.
  The writer requests an atomic move where the file system supports it. A path that is currently a
  YAML section is rejected with `ZERO-2101`. A write failure is `ZERO-2103`.
- Built-in configuration types additionally cover `Material`, `NamespacedKey` and `World` (by name).
- `ConfigModel.onBound()` runs once after initial binding with file values installed. Startup
  models are bound before the regular component initialization pass. An on-demand model binds
  during its first access. A throwing hook fails that bind. Use `onReload()` for subsequent
  successful reloads. See [reload semantics](#5-reload-semantics) for failure handling.
- `Messages.sendTitle` renders both parts per recipient in that recipient's locale. The default
  timing is 0.5 s in, 3 s stay and 1 s out. Explicit durations must be nonnegative. Pass
  `Text.plain("")` for a blank subtitle.
- `Messages.has(MessageKey)`/`has(String)` report whether the loaded catalog defines the path in any
  locale. That check is catalog-wide: a key present only in another locale reports `true`, while
  rendering it for a recipient whose locale chain does not define it produces the raw key. The
  locale-aware `has(key, audience)` and `has(key, locale)` overloads follow the recipient's
  fallback chain, and `renderOrDefault`/`sendOrDefault` use that per-recipient check. Missing keys
  still render as the key and never throw.
- `Messages.send`, `render` and `sendActionBar` accept a catalog path string in addition to a
  `MessageKey`/`Text`. The path is resolved in the plugin namespace.

### 2.3 Data and UI

- On the JSON store, a table opened for the first time inside `zero.dataStore().transaction(...)`
  joins that transaction's snapshot and commits or rolls back with it. Database backends use a real
  JDBC transaction or MongoDB session instead; see
  [Persistence and capacity](#6-persistence-and-capacity-json-default-optional-database-backends).
- Closing the JSON store (or `Zero.close()`) with an unfinished manual transaction rolls it back
  before the shutdown flush, so uncommitted rows are never persisted; a commit rewrites only the
  tables the transaction touched. A database store aborts open transactions on close and commits
  only on `commit()`, with no deferred writer.
- `Repository.findFirst(query)` takes the first result inside the ordered query window.
  `exists(query)` tests `count(query) > 0` across all matching rows, ignoring the window.
- `DataStore.transactionReturning(Function)` returns the callback result after commit.
  `transaction(Consumer)` takes a callback without a result. Both roll back when the callback
  throws: the JSON store restores its in-memory snapshots, while SQL and MongoDB roll back the real
  transaction. See [writes and recovery](#writes-and-recovery) for commit failures.
- `Query.limit(int)` and `Query.offset(int)` form a result window after filtering and ordering.
  `query` returns the window, `page` pages inside it, `count` ignores it and `deleteAll(Query)`
  respects it. `Op.LIKE` matches string columns case-insensitively with `%` and `_` (no escape
  character; SQLite folds ASCII only). Query values are validated against the column type: the JSON
  store returns no matches for fractional values on integral columns, non-scalar shapes and null
  equality, while SQL and MongoDB reject invalid operands with `IllegalArgumentException` (use
  `IS_NULL`/`IS_NOT_NULL` for null checks). `NOT_EQUAL` matches stored nulls on every backend, and
  enum columns sort by constant name.
- `Menu.Builder.onClose(...)` runs once when the session ends through a player close,
  `UiService.close`, a player quit, `open` replacing the session, or a size-changing `update`.
  A same-size in-place `UiService.update` does not call it. `Zero.close()` closes open menu
  inventories, runs each `onClose` once and then removes the listener. A `Button.of(...)` action
  runs after the inventory is closed, so the close callback may run before that action.
- The backend cancels clicks and drags inside its menu views, including drags into the player's own
  inventory while a menu is open. A cancelled `InventoryOpenEvent` leaves no session. After
  `Zero.close()`, open/update/dialog calls fail with `ZERO-5002`; `close`, `isOpen` and `current`
  stay safe.
- Same-size `UiService.update` replaces the current menu and repaints its slots. A size-changing
  update closes and reopens the inventory, running the old session's `onClose` like `open`. Open a
  new inventory if the displayed title also needs to change. `Menu.buttons()` preserves
  registration order.
- `Button.refresh(...)` keeps the menu open while its action runs and is intended for
  `UiService.update` calls. `Button.of(...)` keeps the close-first behaviour. Fill buttons created
  by `Menu.Builder.fill(...)` are refreshing and inert.
- `PagedMenu` reserves the last row for navigation. Page numbers are clamped, an empty menu has one
  page and a single-page menu has no navigation. Navigation uses refreshing buttons, so it re-renders
  in place without a close/open cycle.
- `UiService.isOpen(Player)` and `UiService.current(Player)` expose the session. The returned
  `Menu` is the immutable value last opened or updated.
- `Confirm` and `Form` disable Escape dismissal, so pressing either dialog button runs exactly one
  of the confirm/cancel callbacks and no keyboard shortcut bypasses them. This guarantee covers
  the dialog buttons only: if the dialog is closed another way — the player quits, the plugin
  opens another menu or dialog, `UiService.close` runs, or `Zero.close()` runs — neither callback
  runs. Clean up pending state in a session or scope, not only in `onCancel`. A `Notice` can still
  be dismissed with Escape. `Form.Builder.onCancel(...)` runs when the dialog's cancel button is
  pressed; a blank required field opens the form again without invoking the cancellation callback.
- Paper dialog button callbacks are single-use with a 10-minute lifetime. Treat dialogs as
  short-lived prompts and re-open them instead of relying on a button remaining valid.
- `Form.TextField.initial` pre-fills the dialog input. A cleared optional field submits its
  blank answer even when an initial value was supplied. The three-argument constructor creates a
  field with an empty initial value. Number answers use the shortest decimal form of the Paper
  float value (`0.1` stays `0.1`), and number fields reject `NaN`/`Infinity` and values outside the
  float range.
- `Menu.Builder.button(row, column, ...)` places a button by position using a zero-based position. A row
  outside `0..rows-1` or a column outside `0..8` is rejected. `Menu.Builder.fillBorder(...)` fills
  only the outer ring (first row, last row, first and last column) with inert refreshing buttons.
  An explicit button always wins. When both `fill` and `fillBorder` are used the border wins on the
  perimeter. A dialog call on a server or harness without Paper's dialog registry (for example
  MockBukkit) fails with `ZERO-5008` instead of leaking a `NoSuchElementException`.

### 2.4 Runtime

- `@PlayerCache` on a container-managed instance (a `@Component`/`@Service`, and also command and
  config instances) removes the quitting player's entries. The field
  must be initialized to `Map<UUID, ?>`, `Set<UUID>` or `Map<?, UUID>`, must not be static and must
  not also be `@Autowired`. Any other shape fails activation with `ZERO-4104`. Entries are held in
  memory only — no persistence or restore is promised, and the collection reference must not be
  replaced after activation. When the removed map value (`Map<UUID, ?>`) or map key (`Map<?, UUID>`)
  implements `AutoCloseable`, it is closed after removal. A failing close logs `ZERO-4105` and does
  not stop the remaining entries. `SignalScope` is `AutoCloseable`, so a `Map<UUID, SignalScope>` or
  a map of `AutoCloseable` session records releases every player's scope on quit.
- Cache cleanup runs on the quit event thread when that is the global thread. On Folia a quit event
  can arrive on a region thread; the runtime then hands the whole purge — including
  `AutoCloseable.close()` — to the global thread with `scheduler.sync(...)`. Only when the scheduler
  is already closed (server stopping) does it purge on the event thread, where the shutdown-safe
  check allows the close. Hand-written quit listeners still need to do this hand-off themselves.
- `@Scheduled` takes a positive literal `period` or a `periodKey`. A literal delay must be
  nonnegative. A positive `delay` and a `delayKey` cannot be combined. Resolve keys through
  `ZeroBuilder.scheduleTicks(String, ToIntFunction<Zero>)`. An unknown key or a nonpositive
  resolved period fails activation with `ZERO-4103`. A throwing provider can also abort activation.
  A negative delay returned by a provider becomes zero. The method must be a non-static,
  no-argument instance method returning `void`; any other shape fails activation with `ZERO-4103`.
  An overridden method annotated in both a superclass and its subclass runs once. Use
  `async = true` for worker execution. Folia normalises a zero initial delay on a global repeating
  task to one tick; a zero delay on an async repeating task stays zero.
- See [reload semantics](#5-reload-semantics) for timing changes and failures. The
  [threading guide](https://qianmo2233.github.io/Zero-Docs/docs/concepts/runtime-and-threading/) covers service access
  and asynchronous callbacks.

### 2.5 Selection

- `zero.selection()` returns a `SelectionService` over players, entities and chunks. Group queries
  produce live selections. Terminal operations (`toList`, `count`, `exists`, `forEach`, `first`,
  `snapshot`) re-run the query, so a player joining, leaving or changing permission is visible on the
  next evaluation.
- `snapshot()` freezes membership and `first()` freezes zero or one reference. The captured
  membership may be read from any thread. The player, entity or chunk itself remains live.
  Live evaluation requires the global thread and fails with `ZERO-5005` otherwise. Resolving a
  UUID handle and reading or writing its properties require the global thread or, on Folia, the
  region that owns the target; any other thread fails with `ZERO-5005`. Obtaining an accessor or
  reading the UUID alone does not resolve the object.
- Online and permission selections sort by case-insensitive name, then UUID. Nearby selections
  sort by squared distance, then UUID. `entitiesOfType` and `entitiesInWorld` sort by UUID.
  `loadedChunksNear` sorts by squared chunk distance, then X and Z.
- Queries include only online players and loaded chunks. A query never loads a chunk.
  `entitiesNear` includes players. On an absent handle, `isPresent()` is false, `ifPresent`
  skips the action, and property reads and direct actions throw `NoSuchElementException`.
- Null required arguments cause a `NullPointerException` naming the parameter. A negative
  `limit`, a negative or non-finite radius and a blank permission node cause
  `IllegalArgumentException`.
- Live selection requires the global thread on Folia. Handle access additionally accepts the
  target's owning region; observe the server's region and entity ownership requirements as well.
- `PlayerHandle#execute` and `EntityHandle#execute` resolve the target on the global thread or the
  target's owning region and then queue the action on the owning context. They fail with
  `ZERO-5005` on any other thread. On the global thread an absent target throws
  `NoSuchElementException`; on a region thread it also fails with `ZERO-5005`, because ownership of
  an absent target cannot be verified. Folia region handlers that already hold the live `Player` or
  `Entity` should use `zero.executors().entity(entity)` instead.
- After `Zero.close()`, live queries, handle access and the service factories fail with
  `ZERO-5002`. A snapshot or single selection captured before close keeps its frozen membership and
  remains readable, but the captured server objects still follow the server's thread rules.

### 2.6 Signals

- `zero.signals()` returns the root `SignalScope`, which is also available through
  constructor injection. The root scope belongs to the `Zero` instance and is disposed by
  `close()`. The code that calls `fork()` owns the child scope. Closing a scope disposes its
  children first, then its nodes and close callbacks in reverse creation order. Cleanup failures
  are collected and logged with `ZERO-4207`.
- A `Signal` is writable state and a `ReadOnlySignal` is a readable view. `scope.computed(...)`
  runs on its first read and on the next read after invalidation. `scope.effect(...)` runs
  immediately. Subsequent invalidations run it synchronously after the outermost write or
  `batch(...)`. Effects can run even when the derived value compares equal. Guard side effects
  that should run only on a transition. Effects run in creation order within a round, and a loop
  that fails to settle after 100 dispatch rounds is reported as `ZERO-4206`; the guard counts
  rounds, not individual effects, so a large fan-out from one write is not a failure.
- Writes, computed reads, effects and scope mutations require the global thread (`ZERO-4202`).
  A state signal allows snapshot reads on any thread. Values are shared by reference, so
  publish immutable values. Writes comparing equal by `Objects.equals` or a supplied predicate
  leave dependents unchanged. Null values are rejected.
- `Ref.watch` and `get()` track dependencies during evaluation. `peek()` reads without tracking.
  `Ref.onDispose` registers cleanup before reevaluation and at disposal. A `Ref` used outside
  its own evaluation fails with `ZERO-4204`. A node may depend on signals in its own scope or
  an ancestor. Sibling, descendant, self and external signal dependencies are rejected with
  `ZERO-4201`. A computed value must not write signals (`ZERO-4204`). A failed effect run keeps the
  dependencies observed on its last successful run, so a later change can retrigger recovery; a
  disposed or first-run-failed effect is removed from the owning scope.
- `scope.async(scheduler, loader)` publishes `AsyncValue.Loading`, then `Data` or `Error`.
  Its loader runs asynchronously and must avoid live server state. Delivery runs on the global
  thread. `refresh()` retains the previous value during loading and discards superseded results.
  Closing the scope stops delivery. If the scheduler rejects the loader submission, the signal
  publishes `AsyncValue.Error` and reports `ZERO-4205` instead of staying in `Loading`.
- Accessing disposed nodes fails with `ZERO-4203`. Re-disposing an already disposed subscription is
  a no-op, including after the scope closed. Creating nodes or disposing a subscription during an
  evaluation fails with `ZERO-4204`. Closing a scope from an effect or batch is accepted: the signal
  disposal is deferred until dispatch finishes and runs after the other cleanup steps. During the
  scope's own close, cleanup actions may write its signals and dispose sibling subscriptions.

### 2.7 Progressive activation

- A `ZeroPlugin` subclass only extends the base class: `platform()` defaults to
  `PaperPlatform.create(this)`, which selects the Folia backend on a Folia server. Override it to
  supply a custom `Platform`. `configure(...)` is optional. Zero closes the instance even if
  `onZeroEnabled` or `onZeroDisabled` throws.
- A plain `JavaPlugin` calls `Zero.builder(this, PaperPlatform.create(this))` and owns `close()`,
  or implements `PlatformFactory` to use the one-argument builder. The
  [lifecycle guide](https://qianmo2233.github.io/Zero-Docs/docs/concepts/lifecycle/) shows both shutdown paths.
- `ZeroBuilder.scan(...)` is optional. `enable()` with no scan and no declaration is valid and
  creates an instance whose services start on first use. `ZeroPlugin` still scans its main-class
  package by default.
- `ZeroBuilder.command(Class)`, `component(Class)` and `config(Class)` declare one class each. The
  class is validated, constructed, injected and closed exactly like a scanned class. Explicit and
  scanned declarations are merged by class name. A class found twice is installed once. Declaring a
  class without the matching annotation fails immediately with `IllegalArgumentException`. A class
  marked `@Command(runtimeOnly = true)` cannot be declared for activation; the builder rejects it
  and points to `ZeroScope#command(...)`. Shape errors are aggregated into the activation
  `ZeroException`.
- `enable()` must run on the server activation thread: Paper's main thread or Folia's `Server`
  thread (a primary thread that is not the global tick thread); an off-thread call from a region,
  async or worker thread fails with `ZERO-5001` before any declaration is constructed. `reload()`
  before activation finished or while `close()` is running fails with `ZERO-5002`.
- The runtime and scheduler exist from startup. Other services are created by declarations
  that need them, injection or first access. For example, installing commands loads messages.
  A plugin using signals alone leaves the catalog, UI and store unopened.
- The first call that creates the UI, `data(...)`/`dataStore()` or an undiscovered configuration
  model must run on the global thread (`ZERO-5001`). `messages()`, `items()`, `selection()`,
  `signals()` and `executors()` may be initialized on the caller's thread. Once initialization
  happened, each service follows its own thread contract.
- `zero.config(T)` binds an undiscovered `@ConfigFile` model on the global thread and adds it to
  `zero.reload()`. A model injected by a component must be declared with `builder.config(T)` or
  discovered by the scan, because injection happens during activation.
- Once `close()` starts, a not-yet-created closeable service refuses to initialize with `ZERO-5002`.
  An existing service is closed in the normal order. `@PreDestroy` callbacks must only use services
  that already exist.
- A declaration that fails activation still rolls back the completed steps, including any lazily
  created data store or signal scope. Rollback releases the store’s lock on `.lock`; a cleanup
  failure during rollback is attached to the original activation exception as suppressed instead of
  replacing it. `close()` keeps running after an individual cleanup failure and reports the first
  failure; container/ledger cleanup failures are logged with `ZERO-5007`, not `ZERO-5002`.

### 2.8 Temporary listeners

- `zero.listener(EventClass)` returns a `ZeroListener.Builder`; `build()` creates an unregistered
  handle and `register()` installs it. A component that implements `Listener` remains the choice for
  listeners that live as long as the plugin. A temporary listener handles the next matching event,
  a bounded number of events or a deadline.
- Order per matching event: filter, then handler. A filter that returns `false` skips the handler and
  keeps the listener registered. A handler that returns `true` unregisters after that event.
  `priority` and `ignoreCancelled` map directly to the server registration. An event skipped by
  `ignoreCancelled` does not consume the listener.
- `expiresAfter(Ticks)` unregisters the listener when the duration passes without a handled event.
  The countdown starts at `register()`, restarts when the handle is registered again, and is
  cancelled by `unregister()`.
- `register()` must run on the global thread; otherwise it throws `ZERO-5001`. Building,
  `unregister()` and `isRegistered()` work on any thread, and the filter and handler run on the
  event thread, which is asynchronous for asynchronous events. A handler that runs off the global
  thread must not touch world state.
- A filter or handler that throws a `RuntimeException` is logged and ignored; the listener stays
  registered and other listeners still run. The dispatch never rethrows into the event system.
- Registration is idempotent, removal is idempotent, and the same handle may be registered again
  after removal. `Zero.close()` removes every temporary listener that is still registered, before
  components close. Using the builder or registering after close throws `ZERO-5002`.
- A custom `Platform` implementation must return a `ListenerRegistrar` from
  `Platform#listenerRegistrar()`; the built-in Paper and Folia platforms share the Bukkit
  implementation, which uses one marker listener per registration. The port is the ninth platform
  port ([ADR-0020](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0020-temporary-listener-api.md)).

### 2.9 Execution contexts

- `zero.executors()` returns an `ExecutionService`, also available through constructor injection.
  `global()` is the Paper main thread or the Folia global region thread; `async()` is a worker pool;
  `region(location)` owns the chunk containing the captured location; `entity(entity)` follows one
  entity and retires when it is removed. There is no `main()` executor and no blocking
  `join()/get()`.
- `Executor.execute` and `executeLater` always queue; they never run inline, even when
  `isCurrent()` is true. `isCurrent()` only reports whether the calling thread currently owns that
  context. On Paper the synchronous contexts report true on the main thread; on Folia each region
  reports only on its own tick thread; `async()` always reports false.
- `Executor.submit(Supplier)` returns a non-blocking `Execution`. `then` runs on the producing
  context; `thenOn(Executor|Entity|Handle)` runs on the target context; `onError` runs on the
  producing context and receives the original cause. A supplier must return a non-null value; use
  `Optional` for absence. Callback failures are logged with `ZERO-5006` (or the original
  `ZeroException` code) and do not fail the completed execution.
- `thenOn(Entity)` skips a retired entity. `thenOn(Handle)` resolves the handle on the global thread
  at delivery time and skips an absent target; prefer the live entity overload to avoid the extra
  hand-off. Cancellation cancels the upstream task and suppresses callbacks that
  have not started; it does not interrupt a running supplier. A queued execution cancelled by
  `Zero.close()` or by `handle().cancel()` completes as cancelled: `isDone()` becomes true,
  success callbacks are skipped and `onError` receives a `CancellationException`. Cancelled,
  retired and completed handles are removed from the tracking sets immediately.
- The service is owned by the platform: `Platform#execution()` requires the platform to return a
  service that `Platform#close()` closes before the scheduler. The built-in Paper/Folia platforms
  do this; the runtime also closes an `AutoCloseable` execution service as a safety net.
- A region executor with an unloaded world fails with `ZERO-5006`. Submitting after `Zero.close()`
  fails with `ZERO-5002`. A region or entity executor grants ownership of that chunk or entity only;
  it does not make other regions, global configuration, repositories, signals or cross-entity state
  safe. `Scheduler` actions are always queued by the platform; a custom `Scheduler` must not run an
  action inline during registration, because a repeating action checks its own cancellation state
  on each tick.

### 2.10 Item data components and typed persistent data

- `ItemSpec` renders name, lore, glint, enchantments, tooltip hiding and custom model data through
  Paper data components. The typed fields are written to the JSON snapshot and restored by
  `Items.read`; the controlled component table is snapshot-safe, while components added through
  `ItemSpec.Builder#data(...)` are applied on render and stay out of the snapshot.
- Render precedence is `ItemMeta` name/lore/legacy custom model data, then typed components, then
  controlled components, then raw components, and finally `remove`/`reset`. A later stage wins on a
  conflict. `remove` maps to `ItemStack#unsetData`; `reset` maps to `ItemStack#resetData` and
  therefore restores the material prototype. Setting a typed field clears an earlier
  `remove`/`reset` record for that component, including the empty/null forms.
- `customModelData(Integer)` and `customModelDataComponent(CustomModelData)` describe the same
  component and are mutually exclusive; a snapshot that contains both reads the modern value.
- The stack amount accepts 1..99, matching the `minecraft:max_stack_size` range. The amount is not
  cross-validated against that component; the component controls stackability, not the count in one
  stack.
- `glow()` sets `minecraft:enchantment_glint_override=true` and no longer adds a hidden
  `unbreaking` enchantment. Snapshots written by earlier versions keep their `glow` flag and read
  back as a true glint override. `glow()`/`glint()` report the effective rendered override.
- A snapshot resolves enchantment and component keys through Paper's read-only registry access.
  Unknown keys are skipped so a newer snapshot stays readable; a malformed known field makes the
  snapshot invalid and `Items.read` returns an empty optional. Registry access needs a running
  server, so read item snapshots on the global thread like every other stack operation.
- The JSON snapshot carries `"version": 1`: a missing version reads as v1, a non-integer or greater
  version is invalid. Known fields are type-checked strictly (wrong type or a fractional integer
  fails the whole snapshot), the parser caps nesting at 64 levels and input at 1 MiB, and
  `Items.read` converts invalid keys, depth and missing item metadata into an empty optional instead
  of a runtime exception. `Items.builder(Material)` rejects non-item materials such as `AIR` and
  `Items.read(AIR)` returns empty.
- Both `zero.items()` render overloads use the plugin marker, so a no-viewer render reads back with
  `ItemMarker.forPlugin(plugin)` like the viewer render.
- `ItemSpec` now has value equality over every attribute, including text templates and component
  values. A raw component value must have value equality of its own; Paper's component values do.
- Typed persistent data for item metadata, entities (including players), tile states, chunks and
  worlds lives in `Pdc` ([ADR-0028](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0028-typed-pdc.md)). `Pdc.Key.of(plugin, name,
  PersistentDataType)` creates a key in the plugin's namespace; `Pdc.View.of(holder)` returns a
  read-only view and `Pdc.of(holder)` opens a writable handle whose `set`/`remove` commit item
  metadata or a tile state's `update()` once. Reads return empty for absent, incompatible or
  unreadable values.
- `Pdc.Json.encode(plugin, view)` and `Pdc.Json.decode(plugin, json, target)` transfer only that
  plugin's namespace. The version 1 format records built-in primitive storage types (booleans use
  the byte storage, custom types use their supported primitive storage), supports nested
  containers, rejects list storage, and validates the whole document before replacing the target's
  plugin-scoped top-level keys. It caps documents at 64 nesting levels and 1 MiB, and nested PDC
  containers at 30 levels.
- The controlled platform allowlist gains `org.bukkit.persistence.PersistentDataType` and
  `org.bukkit.block.TileState` (18 to 20 entries); Paper's `PersistentDataKey` and
  `PersistentDataContainerView` stay internal. `ItemMarker`/`Items` marker keys and JSON snapshots
  are unchanged.

### 2.11 Resource scopes

- `Zero#scope()` and `Zero#scope(String)` open independent top-level `ZeroScope` instances owned
  by that `Zero`. `child()` and `child(String)` create nested scopes; closing a child leaves its
  parent and siblings running, while closing a parent closes the whole subtree. Labels are
  diagnostic, not unique identifiers or lookup keys.
- Closing a scope first marks the subtree closed, then closes child scopes in reverse creation
  order, releases the parent's resources in reverse registration order and finally disposes the
  scope-owned `SignalScope`. Resources are listeners, commands, tasks, closeable values, cleanup
  callbacks and nested scopes; a cleanup failure is collected and the remaining cleanup still runs.
- `closeWithFailures()` returns `ZeroScope.Failure` entries with the scope path, action and cause.
  `close()` logs each with `ZERO-5007` and does not throw a cleanup failure. Closing is idempotent,
  reentrant and cannot be undone; use after close is `ZERO-5002`. A failing cleanup on an individual
  `Registration` is thrown to that caller after the handle has detached and is not retried at scope
  close. A checked `AutoCloseable` failure is wrapped in `ZERO-5007`.
- Scope structure, registration and close require the server global thread (`ZERO-5001`).
  `isClosed()` is readable from any thread. `scope.scheduler()` returns a caller-affine scheduler
  view whose tasks belong to the scope; a queued task callback does not start after close. Region
  and entity work still uses `zero.executors()`, and no repeating region/entity task is added.
  On Folia, close a region-thread scope with `zero.executors().global().execute(scope::close)`.
- Closing does not wait for an event handler, command or asynchronous callback that already
  started. It is a lifetime boundary, not a blocking join or an interrupt. `Zero.close()` closes
  outstanding top-level scopes before its registration ledger, container `@PreDestroy` callbacks
  and root signal scope; `Zero.reload()` leaves scopes and their registrations in place.
- `scope.listen(Class, Consumer)` and the priority/cancelled overload use one platform listener per
  registration with default priority `NORMAL`; a handler exception is logged and the listener stays
  registered. `scope.own(...)`, `onClose(...)`, `scope.signals()` and `scope.scheduler()` cover
  generic values and the existing signal and scheduler services. The scope-owned signal scope is a
  child of its enclosing scope's signal scope and is created on demand.
- `scope.command(instance)` registers one already-constructed annotated command at runtime and
  returns a removal handle. The scope owns the registration, not the object: no container member
  injection or `@PostConstruct` runs. Commands share the activation command namespace and server
  command map; removing one leaves other roots, their state and their tasks alone. Online command
  trees are refreshed on registration and removal; a refresh failure is logged and does not roll
  back the server-side command map change.
- `CommandInstaller` gains the required `register(Object)` method and nested `Registration` type.
  Activation `install(List)` remains one-shot and `ZERO-1201` applies only to a second activation
  install. Custom `CommandInstaller` implementations are source-incompatible and must add
  `register`; the plugin-facing `Platform` interface is unchanged. No port, module, slice or
  controlled platform type is added.

## 3. Access modes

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

## 4. Class loading and relocation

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

## 5. Reload semantics

Call `zero.reload()` on the global thread. Off-thread calls fail with `ZERO-5001`. Calls before
activation finished or while `close()` is running fail with `ZERO-5002`, as do calls after close.
The runtime performs these operations in order.

| Stage | Result | Failure behavior |
| --- | --- | --- |
| Catalog | Load messages, initializing the facade if needed. | Malformed YAML retains the prior catalog. A missing or empty directory clears the catalog. Check logs for `ZERO-5004`. |
| Bound configurations | Attempt every bound model independently, including models bound on demand. | Validation failure keeps the previous values. A throwing `onReload()` is reported after the new values are installed. Other models continue. |
| Key-bound schedules | Re-resolve `periodKey` or `delayKey` and restart from a fresh delay. | A provider failure retains the old timing and adds `ZERO-4103` to the report. Literal-only tasks continue unchanged. |
| Reloadable recipes | Rebuild only methods marked `reloadable = true`. | A failed rebuild retains the prior recipe and adds a diagnostic. |

`ReloadReport.configs()` counts successful model reloads. `messageEntries()` counts entries in
the active catalog. `failures()` contains configuration, schedule and recipe diagnostics. A successful
report can coexist with catalog warnings.

A direct `ConfigModel.reload()` affects that model alone and calls its reload hook after binding.
A direct `Messages.reload()` only affects catalogs. Neither rebuilds the container, commands,
repositories or UI sessions. The command installer rejects a repeated activation install, and
using the installer after `uninstallAll()`, with `ZERO-1201`; it can be retried after a validation
failure. Activation install/uninstall refresh online players' command trees, so a plugin-manager
enable/disable does not require a reconnect. Restart the server to adopt a new plugin build with
different declarations.

## 6. Persistence and capacity (JSON default, optional database backends)

JSON repository operations, including reads and transactions, use the global thread. JSON
repository results contain live entities. Copy plain values before passing work to an async task.
The optional `zero-database` backends perform blocking I/O and reject the global thread with
`ZERO-3107`; use `zero.executors().async()`. See
[Zero Database](https://qianmo2233.github.io/Zero-Docs/docs/guides/data/backends/).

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
[Zero Database](https://qianmo2233.github.io/Zero-Docs/docs/guides/data/backends/) and its transaction limits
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
  See [performance and capacity](https://qianmo2233.github.io/Zero-Docs/docs/api/capacity/).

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

### Optional database backends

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

## 7. Versioning and deprecation

- In `0.x`, minor releases may change source or binary compatibility. Public type removals
  require a deprecation note, replacement and [changelog](CHANGELOG.md) entry. Review the
  [migration ledger](docs/deprecation.md) and recompile when upgrading.
- From 1.0, removing a public type or member requires a major version,
  `@Deprecated(forRemoval = true)`, a replacement API, a migration row and at least one minor
  release of notice. Moving, renaming or splitting a public type also calls for a forwarding
  shell during the transition.
- `-SNAPSHOT` builds are for internal development on `main`. Consumer examples use release versions.

## 8. Framework message keys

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

## 9. Non-goals

- Spigot and server versions outside the shared Paper API baseline.
- Automatic ownership inference or implicit thread hopping that hides Folia's region boundaries;
  region and entity work must use the explicit `zero.executors()` contexts. Cross-version
  CraftBukkit or NMS reflection is also out of scope.
- Plugin modules, cloud services, control panels, admin commands, agents and AOP transactions.
- Built-in economy, teleport, mail or notification services. The [cookbook](https://qianmo2233.github.io/Zero-Docs/docs/examples/)
  shows how to implement these in a consumer plugin.
- Not planned for 1.0: reactive declarative GUIs, bStats and a separate testkit.
