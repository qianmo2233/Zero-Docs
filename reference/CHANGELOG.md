# Changelog

This log follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The [compatibility policy](COMPATIBILITY.md) describes the experimental 0.x API.
See [release notes](https://qianmo2233.github.io/Zero-Docs/docs/migration/changes/) for upgrade steps.

## [0.13.0] - 2027-01-02

[Release notes and installation](docs/releases/0.13.0.md) · GitHub only, without Maven Central publication.

### Added

- Draw static shapes or play a parsed particle command through `zero.particles()`.
  The optional [Zero Particle](https://github.com/qianmo2233/Zero/blob/main/examples/zero-particle/README.md) engine adds animations,
  projectiles, collision callbacks and per-playback editing.
- [ADR-0032](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0032-particle-effects.md) adds the particle slice and 20 public types.
  The index now covers 132 top-level and 49 nested types.

### Changed

- Share command patterns, configuration constraints, message catalogs, task tracking and
  entity validation in the platform-independent kernel. Scheduler and execution service
  tasks retain independent lifetimes.

### Fixed

- JDBC and MongoDB now page inside the ordered query window just like JSON.
  A nonzero offset could previously shorten a page or return an empty page despite a positive
  window total. Page navigation also avoids overflow for large page indices and result counts.
  See the [pagination example](docs/releases/0.13.0.md#pagination).
- Command completion and dispatch follow the declared route when handler parameters appear
  in a different order. Optional arguments still use their declared defaults.

## [0.12.0] - 2027-01-02

[Release notes and installation](docs/releases/0.12.0.md) · GitHub only, without Maven Central publication.

### Changed

- **Ultraft automation is opt-in for existing and new recipes.** Review every machine recipe.
  Use `.automation(m -> {})` for common rules or supply a machine permission check.
  Player-specific rules require an explicit machine branch even on enabled devices.
- Select a unique recipe by instance, model, device type, then generic rules. Ambiguous or denied
  matches stop processing. Timed stations recheck the operation before applying its result.
  See [ADR-0031](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0031-ultraft-machine-bindings.md).

### Added

- Add declarative and persistent runtime [device bindings](https://github.com/qianmo2233/Zero/blob/main/zero-ultraft/README.md), model
  and ID resolvers, automation defaults and machine context for Ultraft callbacks.

- Add opt-in [scoped player inventories](https://github.com/qianmo2233/Zero/blob/main/docs/scoped-inventories.md), nested temporary and named
  sessions, per-component restoration, and replaceable storage with a file backend.
  [ADR-0030](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0030-scoped-inventories.md) adds two top-level and five nested types
  (118 + 43 total). Diagnostics `ZERO-4301` through `ZERO-4305` cover conflicts and recovery.

## [0.11.0] - 2027-01-01

[Release notes and installation](docs/releases/0.11.0.md) · GitHub only, without Maven Central publication.
Upgrading from the 0.9.0 GitHub release also includes the 0.10.0 development changes below.

### Added

- Core recipe factories for eleven native recipe types, `@RegisterRecipe` component methods,
  plugin-owned registration handles, opt-in reloads and cleanup on close.
- Optional `dev.akinova:zero-ultraft` for per-slot consumption, predicates, dynamic results
  and explicit automation rules. See the [recipe guide](https://qianmo2233.github.io/Zero-Docs/docs/guides/recipes/) and
  [runnable example](https://github.com/qianmo2233/Zero/blob/main/examples/zero-ultraft/README.md).

### Changed

- `ReloadReport.failures()` also reports errors rebuilding reloadable recipes. Existing recipes
  survive a failed rebuild. Custom platforms inherit a default method that reports unsupported use.
- [ADR-0029](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0029-recipes-and-ultraft.md) adds the optional module and raises the
  top-level API budget to 116. The index contains 116 top-level and 38 nested public types.
- The bilingual site and tutorials now live in [Zero-Docs](https://github.com/qianmo2233/Zero-Docs).
  The buildable HelloZero example, API index, ADRs and release notes remain here.

## [0.10.0] - 2026-12-16

The audit-remediation release. It ships typed item data components and resource scopes, and closes
the repository-wide audit: lifecycle and Folia shutdown, main-thread data flushes, transaction
rollback on close, YAML write-back, command binding, item/text/UI edge cases, and the governance
and documentation facts recorded in the 0.10.0 audit. The release has no public type removal and
several intentionally visible behaviour fixes; read [the release notes](docs/releases/0.10.0.md)
before upgrading.

### Added

- `ItemSpec` data-component fields: `glint()`/`glint(Boolean)` (tri-state), `enchantments()`/
  `enchant(Enchantment, int)`/`enchantments(Map)`, `tooltipHidden()`/`tooltipHidden(boolean)`,
  `hiddenComponents()`/`hiddenComponents(Collection)`/`addHiddenComponent(DataComponentType)`, and
  `customModelDataComponent()`/`customModelDataComponent(CustomModelData)`. The typed fields are
  written to the JSON snapshot and restored by `Items.read`.
- `ItemSpec.Builder.remove(DataComponentType)` and `reset(DataComponentType)` map to
  `ItemStack#unsetData` and `ItemStack#resetData` after the other components are applied;
  `ItemSpec.removedComponents()`/`resetComponents()` expose the recorded keys.
- `ItemSpec.equals`, `hashCode` and `toString` compare every attribute by value, and stack amounts
  now accept 1..99 to match the `minecraft:max_stack_size` range. `Text` gained value equality so
  text templates compare by content.
- Two controlled platform types enter the signature allowlist (ADR-0023):
  `org.bukkit.enchantments.Enchantment` and
  `io.papermc.paper.datacomponent.item.CustomModelData`. No top-level public type is added; the
  platform-type list grows from 16 to 18 entries.
- Typed persistent data API (ADR-0028): `Pdc` with nested `Pdc.Key`, `Pdc.View` and `Pdc.Json`
  gives the `item` slice plugin-namespaced typed keys (`Pdc.Key.of(plugin, name, PersistentDataType)`),
  read-only views and writable handles for item stacks, entities/players, tile states, chunks and
  worlds. Writes commit item metadata or call `TileState#update()` once. `Pdc.Json.encode/decode`
  transfers only the plugin namespace at the storage level, supports nested containers, rejects
  list storage, validates before replacing and caps nested containers/documents at the shared JSON
  limits. The shared item JSON parser is stricter and preserves 64-bit integers. No module, slice,
  port or error code is added; `ItemMarker`/`Items` remain unchanged.
- Two controlled platform types enter the signature allowlist (ADR-0028):
  `org.bukkit.persistence.PersistentDataType` and `org.bukkit.block.TileState`. The platform-type
  list grows from 18 to 20 entries.
- `Zero.scope()` and `Zero.scope(String)` open a `ZeroScope`, the resource lifetime owner added in
  the `runtime` slice. `listen`, `scheduler`, `command`, `own`, `onClose`, `signals` and `child`
  register listeners, tasks, commands, closeable values, cleanup actions, signal graphs and nested
  scopes; closing a scope closes children first and then its own resources in reverse order,
  reports failures as `ZeroScope.Failure`, and logs them with the new `ZERO-5007`. The only new
  top-level type is `ZeroScope` (95/100), and ADR-0024 adds no port, module, slice or controlled
  platform type.
- `CommandInstaller.register(Object)` registers one additional annotated command at runtime and
  returns an individual removal handle. Scoped commands reuse the activation command namespace and
  state, work without a prior activation install, refresh online command trees on registration and
  removal, and are removed without touching other roots. `install(List)` remains one-shot.
- `@Command(runtimeOnly = true)` keeps a command class out of the activation scan so it can live in
  the scanned package and be registered through `ZeroScope#command(...)`. `ZERO-5007` is the new
  scope-cleanup failure code; `ZERO-5004` is now emitted through the `ErrorCode` enum instead of
  bare strings, and the unused `ZERO-5003` placeholder is removed.
- Public nested types (builders, registration handles, failure records and value variants) are now
  first-class API entries: `compatibility/api-index.json` schema 2 records their `enclosing` type,
  status, `@since` and Javadoc, the website catalog lists them, and ADR-0025 splits the budget into
  **112 top-level types** (raised by ADR-0027) and **40 nested public types**. The `0.10.0` index reports 110 top-level +
  29 nested = 139 types (ADR-0028 adds the PDC types); both counts are enforced, and public types in packages without a
  layer/slice assignment are rejected.
- ADR-0026 records the over-design disposition: keep the architecture, explicit Folia ownership,
  `ZeroScope`, item components and the 0.9.0 compatibility APIs; converge duplicated scheduling,
  cleanup and task-handle internals; keep the two slice-local JSON codecs but harden and
  contract-test them; replace the YAML line writer with structured writing. No public type is
  removed.
- Optional `dev.akinova:zero-database`: MySQL, PostgreSQL, SQLite (one JDBC adapter with
  product-specific SQL) and MongoDB repositories, supplied with the plugin's own drivers and
  data source/client. Selected through `ZeroBuilder.dataBackend(...)`; the default `zero-paper`
  JSON store and artifact stay driver-free.
- Core fluent query DSL: immutable `Repository.query()` with staged `where`/`and` conditions,
  `eq`/`ne`/`gt`/`gte`/`lt`/`lte`/`like`/`in`/`isNull`/`isNotNull`, ordering, offset/limit,
  `list`/`first`/`exists`/`count`/`page`/`delete`, and a stable identifier tie-breaker.
- Explicit up/down SQL and MongoDB migrations with package scanning:
  `database.migrations().scan("...").run()` and maintenance-only `revertLast()`. Migrations are
  recorded per namespace and target, validated against applied history, safely claimed by
  concurrent instances and never inferred from entity classes or run automatically.
- Public `DataBackend`/`DataBackendContext` SPI and `ZERO-3107`…`ZERO-3112` diagnostics; ADR-0027
  and the [Zero Database guide](https://qianmo2233.github.io/Zero-Docs/docs/guides/data/backends/).

### Changed

- Maven modules now carry the `zero-` prefix: `zero-kernel`, `zero-api`, `zero-data`,
  `zero-database`, `zero-bukkit`, `zero-bootstrap`, `zero-paper-platform`, `zero-distribution` and
  `zero-qa`. Their directories match the artifactIds. Published coordinates are
  `dev.akinova:zero-paper` and the optional `dev.akinova:zero-database`.
- `glow()` now sets `minecraft:enchantment_glint_override` instead of adding a hidden `unbreaking`
  enchantment. Snapshots written by earlier versions keep their `glow` flag and read back as a true
  glint override. Components added through `data(...)` still stay out of the snapshot.
- The item snapshot gains the additive fields `glint`, `customModelDataComponent`, `enchantments`,
  `tooltip`, `removed` and `reset`. It now carries `"version": 1`; a missing version reads as v1
  and a non-integer/greater version is invalid. Known fields are type-checked strictly, unknown
  keys stay forward-compatible, and parsing is capped at 64 nesting levels and 1 MiB. Enchantment
  and component keys resolve through Paper's read-only registry access.
- `Zero.close()` now closes outstanding top-level scopes before its registration ledger and the
  container's `@PreDestroy` callbacks. Scope structure and close require the global thread; a Folia
  region callback must hand the close to `zero.executors().global()` explicitly. Closing does not
  wait for callbacks that already started.
- `CommandInstaller` gains the required `register(Object)` method, so custom installer
  implementations are source-incompatible. `ZERO-1201` now applies only to a repeated activation
  `install(List)`; runtime commands use `register`. `ZERO-5007` joins the lifecycle error codes.
- `Zero.close()` also works from the Folia shutdown thread: plugin disable completes the full close
  instead of throwing `ZERO-5001` and skipping cleanup. An explicit close from the wrong thread
  during normal operation still fails.
- `DataStore.flush()` and transaction `commit()` called on the global thread drain synchronously
  instead of waiting for the Bukkit asynchronous scheduler; the real-server `ZERO-3104` timeout is
  gone, a failed write no longer sticks the next flush, and a no-change commit neither flushes nor
  rewrites a table. Closing the store with an unfinished manual transaction rolls it back (with a
  warning) and only tables touched by a transaction are rewritten. The JSON codec caps nesting at
  256 levels and documents at 64 MiB, and `List` columns must be `List<String>`.
- `ConfigModel.save()` writes canonical YAML: block sequences, block scalars, quoted keys, 4-space
  indentation, flat dotted keys, flow sequences and inline comments survive a save, and strings
  (including converter output) are quoted so YAML keywords, number-like strings, timestamps and
  multi-line values round-trip. A BOM is stripped, CRLF is preserved, flow-mapping insertion is
  rejected explicitly, and a failed save restores the last successful in-memory snapshot.
- `Items.read` treats a wrong-typed known snapshot field, an invalid component key, an over-deep
  snapshot or a non-finite number as an invalid snapshot (empty result) instead of leaking a
  runtime error or corrupting the snapshot; `Items.render` rejects `Material.AIR` with an
  `IllegalArgumentException`. `customModelData(Integer)` and the modern component are mutually
  exclusive, empty/null setters clear an earlier `remove`/`reset`, `glow()`/`glint()` report the
  effective rendered override, and both `zero.items()` overloads use the plugin marker.
- UI shutdown closes open menu inventories and runs `onClose`, drag events are cancelled while a
  menu is open (including drags into the player's own inventory), a size-changing `update` runs the
  old `onClose`, `fillBorder` wins the perimeter, `Menu.buttons()` preserves registration order,
  and Paper form numbers no longer pick up binary float noise or accept `NaN`/`Infinity`.
  After close, mutating `UiService` calls fail with `ZERO-5002`; a missing Paper dialog registry
  reports `ZERO-5008`. `Confirm`/`Form` disable Escape dismissal so the cancel button is the only
  path and callbacks always run; a `Notice` still closes with Escape.
- `Arg` names are validated against MiniMessage's tag grammar; catalog reload publishes one
  immutable snapshot; a custom converter is resolved by the declared field type on save;
  `Messages.has(key, audience)`/`has(key, locale)` add a locale-aware check while
  `sendOrDefault`/`renderOrDefault` decide per recipient.
- `@Scheduled` declarations are validated at activation, overridden lifecycle callbacks run once,
  Folia repeating tasks with a zero initial delay are normalised, and `enable()` enforces the
  global thread. Signal fan-out counts dispatch rounds, failed effects keep their subscriptions,
  disposed effects are released, and a cancelled `Execution` completes as cancelled.

### Fixed

- Folia plugin shutdown (`ZERO-5001` during `onDisable`), scope close from a signal callback, and
  the half-completed `Zero.close()` path.
- Command dispatch crashes on duplicate `@Arg` names, non-`IllegalArgumentException` parser throws
  (including `Duration` overflow) and non-finite numeric arguments; enum and greedy completion;
  activation install/uninstall command-tree refresh; console player-only receipts; installer retry
  after a validation failure and closed-installer rejection after `uninstallAll()`.
- YAML write-back corruption for block lists, block scalars, quoted keys, 4-space sections, flat
  dotted keys and scalar/child conflicts; YAML keywords, comma-containing list elements, exact
  numeric conversion and converter output quoting.
- JSON numeric precision above 2^53, non-finite writes, unbounded nesting, enum ordering, query
  value coercion, `where("id", null)` and the unique-conflict diagnostic.
- Item snapshot validation (wrong-typed fields, invalid keys, depth, non-finite CMD), `AIR`
  read/render, empty/null setters not clearing `remove`/`reset`, and legacy/modern custom model data
  ordering.
- Menu drag bypass, shutdown sessions, `InventoryOpenEvent` cancellation, size-changing `update`,
  `fillBorder` plus `fill`, button order, Paper form precision, Escape dismissal semantics and the
  MockBukkit dialog diagnostic (`ZERO-5008`).
- Signal disposal retention, failed-effect subscriptions, effect fan-out cutoff, close-time cleanup
  ordering, cancelled execution completion and the Folia handle contract.

### Documentation

- Added this release's notes, corrected the released 0.9.0 surface to 94 of the 100 allowed types,
  fixed the repository module count (eight leaf modules, one published artifact), the
  `ZeroIntegrationTest` location, the 0.9.0 release status in the UltiTools gap audit, the Chinese
  quick-start link, the historical module-name notes, and ADR-0024's seed-design link.
- Synchronized the English and Chinese guides, API reference, Folia/threading pages, migration
  ledger, error catalog and compatibility policy with the fixed behaviour, and expanded the API
  catalog to public nested types (schema 2 at release: 110 top-level + 29 nested = 139 types,
  budgets 112/40; ADR-0025, ADR-0027, ADR-0028). ADR-0026 records the over-design disposition, and
  the documented API-index refresh command now runs only `ApiIndexTest` on a clean tree.
- Coverage moved to a merged JaCoCo `report-aggregate` (aggregate ≥70% plus per-module floors;
  `-Dzero.coverage.skip=true` for standalone runs), the real-server smoke scripts assemble one
  self-contained bundle with `--bundle-only` support, and CI gained a supply-chain SBOM/OSV job.
- The documentation site was reorganized around the plugin-author journey (Getting Started, Guides,
  Core Concepts, Examples, Advanced, API Reference, Contributing and project). Authored pages use
  `.mdx` for Fumadocs components, internal-only records leave the published site, Zero Database
  gains full backend/migration/limit guides and API reference pages, and a new testing guide covers
  unit tests, MockBukkit integration and the dialog/Folia boundaries.

## [0.9.0] - 2026-12-15

### Added

- `Zero.listener(Class)`: builds a temporary listener for one Bukkit event, with `filter`,
  `priority`, `ignoreCancelled`, `expiresAfter(Ticks)`, `eventHandler` and a `listen(...)`
  shortcut. The handler returns `true` to unregister after the event; the same handle can be
  registered again after removal.
- `api.runtime.listener.ZeroListener` and `api.runtime.spi.ListenerRegistrar`: the handle/contract
  and the new platform registration port. The owning `Zero` instance tracks every temporary
  listener and unregisters what is still registered when it closes.
- `Platform.listenerRegistrar()`: the ninth platform port, implemented by the Paper and Folia
  platforms with one marker listener per registration. A custom platform must implement it.
- `Zero.executors()`: an `ExecutionService` with explicit `global()`, `async()`, `region(...)` and
  `entity(...)` contexts. `Executor.execute` always queues on the target context, `executeLater`
  adds a tick delay and `submit(Supplier)` returns a non-blocking `Execution`; `then`, `thenOn` and
  `onError` keep callback contexts explicit. Region work uses the Paper-provided Folia
  `RegionScheduler`/`EntityScheduler` on both Paper and Folia.
- `Handle#execute(Runnable)`: resolves a player or entity handle on the global thread and queues the
  action on the owning entity context.
- `ZERO-5006` for a region world that is no longer loaded and for execution supplier/callback
  failures; close-after-use keeps `ZERO-5002`.
- Two controlled platform types, `org.bukkit.event.Event` and `org.bukkit.event.EventPriority`,
  enter the signature allowlist (ADR-0020). ADR-0021 adds no platform types. The additive APIs
  would take the surface to 95 of the 100 allowed types; the same release removes the
  `UniversalPlatform` entry interface, so the released API index counts 94 of the 100 allowed
  types.
- ADR-0020 and ADR-0021, a temporary-listener section and an execution-context section in the
  compatibility policy, the scheduling, threading and Folia guides, the API reference, cookbook
  recipes, the UltiTools migration table and `0.9.0` addition notes.

### Changed

- The project is now **Zero**: Maven group `dev.akinova`, Java package root `dev.akinova.zero`,
  published coordinate `dev.akinova:zero-paper`, and `[Zero]` as the runtime log prefix.
- **One Paper-family artifact.** The `folia` module merges into `paper`; `zero` and
  `zero-folia` are gone and `zero-paper` serves both servers with runtime backend
  detection. `ZeroPlugin` moves to `dev.akinova.zero.platform.paper` and declares its own platform;
  `PaperPlatform`/`FoliaPlatform` become factory classes and `UniversalPlatform` is removed
  (ADR-0022). The repository gates move to the non-published `qa` module.
- A temporary listener registers on the global thread only (`ZERO-5001`) and refuses use after
  `Zero.close()` (`ZERO-5002`). A filter or handler that throws is logged and ignored; the
  registration is kept and other listeners still run.
- `Platform#execution()` is a required factory; the shipped Paper and Folia platforms return the
  shared `BukkitExecutionService`. `Scheduler` keeps its global/async behaviour unchanged.
- Region and entity affinity is explicit. `global()` is the Paper main thread or the Folia global
  region thread and does not own arbitrary regions; `region(location)` is fixed to its chunk;
  `entity(entity)` follows teleports and retires on removal. There is no `main()` alias, no blocking
  `join()`, no inline execution when `isCurrent()` is true and no automatic ownership inference.
- `ZeroRuntime` creates the execution service on first use and registers it as an injectable
  supplier; `Zero.close()` cancels its tasks through the platform.

### Documentation

- Added a runnable HelloZero tutorial, a [project exporter](https://github.com/qianmo2233/Zero/blob/main/scripts/quickstart.py) and a CI
  check that builds the shaded example from the tutorial.
- Reorganized the English and Chinese entry points, guides, API reference, cookbook, migration
  steps and [first-run troubleshooting](https://qianmo2233.github.io/Zero-Docs/docs/troubleshooting/first-run/).
- Clarified thread ownership, lazy initialization, reload failures and JSON persistence in
  the reference and Javadoc. The site checks internal anchors and API catalog coverage.

## [0.8.0] - 2026-12-10

The progressive adoption release: an ordinary `JavaPlugin` can start with one declaration, expand to
a package scan and later switch to `ZeroPlugin` without rewriting the plugin. Activation is opt-in
per declaration and lazy per slice. This is an additive release; no public type or method was removed
or changed.

### Added

- `Zero.builder(JavaPlugin)`: resolves the `PlatformFactory` the plugin implements, so an ordinary
  `JavaPlugin implements UniversalPlatform/PaperPlatform/FoliaPlatform` can use
  `Zero.builder(this).command(...).enable()` without passing a `Platform`. The two-argument overload
  remains for custom platforms and test doubles.
- `ZeroBuilder.command(Class)`, `component(Class)` and `config(Class<? extends ConfigModel>)`: one
  explicit declaration each, without a JAR scan. The class is validated, constructed by the
  container, injected and closed exactly like a scanned class. Explicit and scanned declarations are
  merged by class name, so adding `scan(...)` later installs each class once.
- Lazy slice activation: `messages`, `itemRenderer`, `selection`, `ui`, `dataStore` and the root
  signal scope are created on first use or first component injection. A messages-only plugin no
  longer opens the data store or registers a UI listener; a signals-only plugin does not load the
  catalog, data or UI.
- `Container.registerSupplier(Class, Supplier)`: the composition root registers lazy external beans;
  the supplier is evaluated once, on the first injection point that requests it. The kernel test lane
  covers evaluation-on-demand, null/type failures and unresolved suppliers.
- `Zero.config(T)` binds an undiscovered `@ConfigFile` model on demand and adds it to
  `Zero.reload()`.
- `ProgressiveAdoptionTest` (MockBukkit) and `examples/zero-plain`: the plain-`JavaPlugin` entry, the
  per-slice counters, explicit declarations, dedupe, on-demand config, off-thread first use and
  rollback of a partially created service graph.
- ADR-0019 (progressive adoption); the docs page "Adopt it incrementally"; the plain-`JavaPlugin`
  sample in the cookbook. The public-type budget stays at 90 of the 100 allowed types.

### Changed

- `ZeroBuilder.scan(...)` is optional. `enable()` with no scan and no declaration is valid and starts
  an idle instance; the `IllegalStateException("...scan(packagePrefix) is required")` error is gone.
- `Platform` factory timing: `runtime()`/`scheduler()` are still called while the runtime is
  constructed; the other factories are called when the composition root first needs the port. UI,
  data and on-demand configuration creation happen on the global thread.
- `ZeroRuntime` is split into `ZeroDeclarations`, `ZeroServices` and the orchestration root so the
  600-line source budget stays green; the close order (ledger, components, signals, data, platform)
  is unchanged.
- The first call that creates the UI or the data store must run on the global thread (`ZERO-5001`);
  `messages()`, `items()`, `selection()` and `signals()` may initialize on the caller's thread. Once
  close starts, a not-yet-created closeable service fails with `ZERO-5002` instead of leaking.
- `docs/error-codes/README.md`, `COMPATIBILITY.md` §2.7, `docs/quickstart.md`, the site pages and the
  ADR index describe the progressive path; `ZeroPlugin` behaviour is unchanged.

### Removed

- The `ZeroBuilder.enable()` precondition that required at least one `scan(...)` prefix. No API was
  removed; existing `Zero.builder(plugin, platform).scan(...)` call sites are unchanged.

## [0.7.0] - 2026-12-10

The reactive state release: a scope-owned signal graph sits on top of the container and fills the
state gap the container deliberately leaves open. Existing slice behaviour is unchanged; this is an
additive API release.

### Added

- The signal API (`dev.akinova.zero.api.runtime.signal`): `SignalScope`, `Signal`,
  `ReadOnlySignal`, `Ref`, `Subscription`, `AsyncSignal` and `AsyncValue`. The root scope is
  created by the composition root, obtained from `Zero.signals()` and injected into components.
- Writable state with configurable equality, lazy memoized `computed` values, dependency tracking,
  `effect` subscriptions with cleanups, `batch` coalescing and child scopes through `fork()`. A
  child scope may derive from an ancestor signal, which keeps per-player state concise; a dependency on a sibling,
  descendant or unrelated graph is rejected with `ZERO-4201`.
- `AsyncSignal` with `AsyncValue.Loading`/`Data`/`Error`: the loader runs on the scheduler's
  asynchronous lane, the result is delivered on the global thread, and `refresh()` supersedes an
  in-flight load while keeping the previous value.
- `SignalScope` is `AutoCloseable` and can be used in try-with-resources; `closeWithFailures()`
  returns the cleanup list while `close()` reports each failure with `ZERO-4207`. Child scopes can
  be named with `fork("cart")`, and failure messages carry the scope path.
- `ConfigModel.onBound()` runs once after the initial bind with the file values installed, so a
  configuration-driven signal is correct at activation; `onReload()` keeps its reload semantics.
- `@PlayerCache` closes removed map values or keys that implement `AutoCloseable`, so a
  `Map<UUID, SignalScope>` (or a map of `AutoCloseable` session records) releases per-player scopes
  without a hand-written quit listener; a failing close logs `ZERO-4105`.
- Disposal ordering for scopes: children first, then nodes in reverse creation order, then close
  callbacks; `Zero.close()` disposes the root scope after the container's `@PreDestroy` callbacks.
- Error codes `ZERO-4201`–`ZERO-4207` for invalid dependencies, off-thread access, use after
  disposal, illegal operations, effect and cleanup failures, unsettled updates and disposal
  failures; the catalog gains the `42xx` reactive-state sub-segment.
- ADR-0018 (signal API); the public-type budget moves from 83 to 90 of the 100 allowed types.

### Changed

- The composition root registers `SignalScope` as a component singleton, so `@Autowired`
  constructors receive the root scope like any other service.
- `docs/quickstart.md`, `docs/cookbook.md`, `COMPATIBILITY.md` and the example plugin document and
  exercise the new API.

No public type or method was removed or changed in `0.7.0`.

## [0.6.0] - 2026-12-09

The entry and selection release: a plugin class declares its platform by implementing the
artifact's entry interface, the convenience base class scans the plugin main class package by
default, and `zero.selection()` exposes live player, entity and chunk queries. This is a breaking
entry change plus a new runtime API; existing slice behaviour is unchanged.

### Added

- `PlatformFactory` (`dev.akinova.zero.api.entry`): a plugin-carried factory that `ZeroPlugin`
  resolves, so a plugin class can declare `implements UniversalPlatform` instead of overriding
  `platform()`.
- The selection API (`dev.akinova.zero.api.runtime.selection`): `SelectionService`,
  `Selection`/`LiveSelection`/`SnapshotSelection`/`SingleSelection`,
  `PlayerHandle`/`EntityHandle`/`ReadOnlyProperty`/`NumericProperty`, with deterministic ordering and
  live/snapshot semantics; obtained from `Zero.selection()` or by injection, with
  `Platform#selection()` supplying the platform implementation. Off-thread live access fails with
  `ZERO-5005`.
- `UniversalPlatform`, `PaperPlatform` and `FoliaPlatform` are now plugin entry interfaces with a
  default `create()`; `PaperPlatform.create(JavaPlugin, RuntimeBackend)` replaces the two-argument
  constructor for integrators.
- ADR-0015 (platform entry interfaces) and ADR-0016 (`ZeroPlugin` default scan); the public-type
  budget moves from 72 to 73.
- ADR-0017 (selection API): `org.bukkit.entity.EntityType` and `org.bukkit.Chunk` join the controlled
  platform types; the public-type budget moves from 73 to 83.

### Changed

- `ZeroPlugin` scans the plugin main class package for `@Component`, `@Command` and `@ConfigFile`
  by default; `configure(ZeroBuilder)` is now optional and additive, and the catalog/data/locale
  defaults are unchanged.
- `ZeroPlugin.platform()` is a concrete method that resolves the implemented entry interface; a
  subclass that implements neither an entry nor an override fails `onEnable` with a clear
  `IllegalStateException` instead of a compile error.
- `Platform` gains `selection()`; a custom platform implementation must implement it, and the three
  published platforms already do.
- Quickstart, README, migration guide, compatibility/deprecation ledgers and the example plugins use
  the `implements XxxPlatform` shape.

### Removed

- The public `PaperPlatform(JavaPlugin)` / `PaperPlatform(JavaPlugin, RuntimeBackend)` and
  `FoliaPlatform(JavaPlugin)` constructors; use the entry interface or its static factories.

## [0.5.0] - 2026-12-09

The multi-platform architecture release: ten modules, three artifacts, an explicit `Platform` SPI
and Paper + Folia support. Runtime behaviour of the slices is unchanged; this is a structural
breaking change.

### Added

- `Platform` composition SPI (`dev.akinova.zero.api.entry`) plus the `CommandInstaller` and
  `ConfigBinder` ports; `ZeroRuntime` obtains every adapter through it.
- `Zero.builder(JavaPlugin, Platform)` and `ZeroPlugin.platform()`; Paper, Folia and universal
  platform entries (`PaperPlatform`, `FoliaPlatform`, `UniversalPlatform.create`).
- `UiBackend.shutdown()` default method so the composition root no longer needs a concrete UI
  implementation.
- `zero-paper` and `zero-folia` coordinates; the universal `zero` now
  detects Folia at runtime and selects the matching platform.
- Folia runtime backend using `GlobalRegionScheduler`, `AsyncScheduler` and `isGlobalTickThread`.
- Package split: `game.*` → `api.*`, `platform.data.*` → `data.*`, Bukkit adapters under
  `dev.akinova.zero.bukkit.*`, Paper/Folia under `dev.akinova.zero.platform.{paper,folia}.*`.
- ADR-0013 (ten modules, three artifacts, package renames) and ADR-0014 (`Platform` SPI and
  explicit injection); `ARCH-Z22` raises the rule budget to 27.
- Aggregate JaCoCo coverage gate, platform isolation artifact ITs, Folia MockBukkit lane and a
  Folia smoke script.
- `docs/releases/0.5.0.md`.

### Changed

- `bootstrap` is a standalone module whose compile classpath contains only `kernel`, `api` and the
  provided server API; it never imports `data`, `bukkit`, `paper` or `folia`.
- `distribution/` groups the three published artifacts and shares shade/flatten/failsafe
  configuration through a `pom` aggregator.
- The API index allows the three platform entry packages and records them as
  `layer=platform, slice=entry`; other public platform types still fail.
- `data` is platform independent; it no longer lives under `platform`.

### Removed

- `Zero.builder(JavaPlugin)` and the four-module topology (`zero-kernel`,
  `zero-game`, `zero-platform`, `zero-distribution`).
- `platform.data.json.internal` and the Paper-prefixed adapter class names.

### Fixed

- Composition-root listener registration for `@PlayerCache` now goes through the platform port
  instead of importing a Paper adapter.
- Coverage is measured once over the whole reactor instead of per module, so code tested by the
  universal artifact is no longer reported as uncovered in its own module.

## [0.4.0] - 2026-12-08

The deferred-gap release: command execution policies, writable and extensible configuration, query
windows and fuzzy matching, paginated and refreshable menus, player caches and a global reload.

### Added

- `@UsageLimit(SENDER/ALL)`: refuses a concurrent invocation of the same route non-blockingly,
  sends `command.busy`, and releases the lock when the route returns, throws or its asynchronous
  task completes. A busy refusal does not consume the cooldown.
- `@Cooldown(key = "...")` with `ZeroBuilder.cooldown(String, IntSupplier)`: the value is resolved on
  every invocation, so a configuration reload applies immediately; zero or less disables the
  cooldown and a throwing provider is reported as `ZERO-1106`.
- `ConfigConverter<T>` and `ZeroBuilder.converter(...)` for application-specific configuration
  types, including `List<T>`/`Set<T>` elements; `Material`, `NamespacedKey` and `World` are built-in.
- `ConfigModel.save()`: validates first, replaces existing values in place with comments preserved,
  appends missing keys, keeps unknown keys and writes atomically (`ZERO-2103` on failure).
- `Query.limit(int)`, `Query.offset(int)` and `Query.Op.LIKE`; `count(Query)` ignores the window,
  `page` pages inside it and `deleteAll(Query)` respects it.
- `PagedMenu<T>` with a reserved navigation row, clamped pages and in-place page updates;
  `Button.refresh(...)`, `Menu.Builder.fill(...)`, `Form.Builder.onCancel(...)` and
  `UiService.isOpen/current`.
- `@PlayerCache` for `Map<UUID, ?>`, `Set<UUID>` and `Map<?, UUID>` fields: entries are removed on
  `PlayerQuitEvent`; an invalid shape fails activation with `ZERO-4104`.
- `Zero.reload()` returning `game.runtime.ReloadReport`: reloads the catalog and every bound
  configuration model, aggregates per-model failures and requires the server thread (`ZERO-5001`).
- `Messages.send/render/sendActionBar` overloads that accept a catalog path string.
- `ItemSpec.Builder.addLore(Text...)`.
- `Messages.sendTitle(...)`: title and subtitle rendered per recipient in that recipient's locale,
  with default (0.5 s / 3 s / 1 s) or explicit fade times; `Messages.has(MessageKey)`/`has(String)`
  report whether a catalog path exists in any loaded locale.
- `ConfigModel.onReload()`: a protected hook that runs after every successful reload (direct or
  through `Zero.reload()`), for invalidating derived state; it does not run on activation.
- Config-bound scheduling: `@Scheduled(periodKey = "...", delayKey = "...")` resolved through
  `ZeroBuilder.scheduleTicks(String, ToIntFunction<Zero>)`. The provider receives the running
  instance, so it can read a bound configuration. Unknown keys, non-positive periods and throwing
  providers fail activation with `ZERO-4103`.
- Raw item components: `ItemSpec.Builder.data(DataComponentType.Valued, T)` accepts any valued
  component and `data(DataComponentType.NonValued)` any flag, including components outside the
  controlled allowlist. They are applied to the rendered stack and deliberately stay out of the JSON
  snapshot.
- `Menu.Builder.button(row, column, ...)` places a button by position and `fillBorder(ItemSpec)` fills
  only the outer ring; an explicit button always wins.
- `Form.TextField.initial` and `Form.Builder.text(..., initial)` pre-fill a dialog text input; the
  three-argument constructor stays source-compatible.
- `DataStore.transactionReturning(Function)`: a transaction that returns the callback's value. It is a
  separate method because an overload would make `tx -> repository.save(row)` ambiguous.

### Changed

- `Scheduler.sync` returns `TaskHandle` instead of `void`; existing call sites compile unchanged.
- `@Cooldown.value()` defaults to `0`; a declaration without a positive value or a key is rejected
  instead of silently disabling the cooldown.
- A `Form` cancel button now runs `onCancel`; a blank required field still re-prompts.
- The public surface is 66 of the 100 types allowed by ADR-0010; ADR-0011 records the additions. The
  follow-up pass adds methods only, so the type count is unchanged.
- `@Scheduled.period` is no longer required: a method declares exactly one of `period` or
  `periodKey`, and an invalid declaration now fails activation instead of never being scheduled.
- `Zero.reload()` now re-resolves key-bound `@Scheduled` methods after the configurations reload and
  restarts them with a fresh phase; a failing provider keeps the previous schedule and is reported.

### Fixed

- Pagination no longer relies on the unchecked `entries.get(page * size + slot)` recipe: `PagedMenu`
  clamps pages and renders navigation with refreshing buttons.
- `Button.refresh` actions can update the open inventory without a close/open cycle.
- Architecture governance: the rule budget is 26 with an owner per rule (ADR-0012); the empty
  `kernel.data.spi`, `game.command.spi`, `platform.paper.internal` and `platform.data.internal`
  placeholder packages are deleted; `docs/architecture/current-tree.md` records the shipped package
  and port inventory; `COMPATIBILITY.md` no longer calls the surface "provisional" while the API
  index says "experimental"; `PROJECT.md` states the cross-slice rule the build enforces; the release
  note and benchmark artifact names match `pom.xml`.

### Known limits

- JDBC/MySQL, Grid/declarative GUI, the Brigadier backend, an independent testkit artifact,
  config-bound `@Scheduled`, `saveBeforeRemove` and AOP transactions remain deferred or non-goals;
  see `docs/architecture/ultitools-gap-audit.md`.
- `Zero.reload()` is best effort: it reschedules key-bound `@Scheduled` methods but does not rebuild
  components, and literal-timed tasks keep running with their original timing.

## [0.3.0] - 2026-12-08

### Added

- Command sender inference: a `Player`, `ConsoleCommandSender` or other `CommandSender` subtype
  parameter is the sender unless it carries `@Arg`; `@Sender` is optional. Help and tab completion
  hide routes the current sender cannot use by permission, OP status or sender type.
- Explicit `help` routes take precedence over generated help.
- `Text.of(key, args...)`, `Text.parsed(template, args...)` and `Text.arguments()` keep named
  arguments with the value; `Messages.render(text, locale, args...)` renders in an explicit locale.
  Arguments survive item snapshots and the default item renderer applies template arguments.
- Configuration validates every field before activation and reports all conversion/constraint
  errors together with `file:path` locations; `List<T>`/`Set<T>` of supported scalar types are
  supported, and decimal `@Range` values are no longer truncated.
- `Repository.findFirst(Query)`, `Repository.exists(Query)` and `Query.orderByDesc(column)`.
- Data transactions can open a table for the first time through `zero.data(...)`; the table joins
  the transaction snapshot and commits or rolls back with it.
- `Menu.Builder.onClose(Consumer<Player>)` for once-per-session cleanup; it is not fired by an
  in-place `UiService.update` or plugin shutdown.
- `ItemSpec.toBuilder()` for deriving a modified spec without rebuilding it.
- An UltiTools API/developer-experience audit with the closed and deliberately deferred gaps:
  `docs/architecture/ultitools-gap-audit.md`.

### Changed

- New public methods are `@since 0.3.0`; the surface remains 61 top-level types (no new type,
  module, dependency or error code).
- Synchronous command body failures are logged with `ZERO-1106` and still send the
  `command.error` receipt to the sender.
- `ZeroBuilder` rejects duplicate argument parsers and suggestion keys instead of silently
  overwriting the earlier registration.

### Fixed

- `ZeroPlugin` closes its running instance when `onZeroEnabled` or `onZeroDisabled` throws, instead
  of leaking listeners, tasks or the data lock.
- Configuration validation no longer mutates the model or writes missing keys when any field fails.

## [0.2.0] - 2026-12-08

### Changed (breaking)

- `Button.action()` is replaced by `Button.click(Player, ClickKind)`; use `Button.of(icon,
  BiConsumer<Player, ClickKind>)` when the action needs the click kind.
- `Form.Builder.field(...)` is renamed to `Form.Builder.text(...)`; `Form.Field` is now a sealed
  hierarchy (`TextField`, `ToggleField`, `NumberField`, `ChoiceField`) and gains toggle/number/choice
  inputs. The answer map stays `Map<String, String>`.
- `Query.Condition` carries a `Query.Op`; `Query.where/and(column, value)` remain equality.
- `Messages.send` renders once per recipient, so a forwarding audience (for example the server) is
  localized per player instead of once with the fallback locale.
- Moved the data contracts from `dev.akinova.zero.game.data` to
  `dev.akinova.zero.kernel.data`; the JSON backend now lives in
  `dev.akinova.zero.platform.data.json.internal`.
- `Entity` is generic: `Entity<String>` for UUID identifiers and `Entity<Long>` for JSON
  auto-increment identifiers. `Repository` and every repository lookup carry the identifier type.
- `Zero.data(Class)` replaces the standalone `DataStore` constructor; the composition root opens,
  flushes and closes the store.
- `ItemMarker` gains plugin-scoped keys via `ItemMarker.forPlugin`; the static methods remain as the
  shared default. Item data components are limited to an explicit allowlist.

### Added

- `Zero.config(Class)` for bound configuration models and `Zero.dataStore()` plus
  `DataStore.transaction(Consumer)` for multi-table transactions and explicit flushes.
- Query operators `ne`, `gt`, `gte`, `lt`, `lte` and `in`, repository `exists`, `saveAll`,
  `deleteAll(Query)` and `deleteAll()`.
- `UUID` and `Duration` configuration fields, with compact missing-key write-back; missing siblings
  under one parent are merged into a single YAML block.
- `Items.encode`/`encodeAll`/`decode`/`decodeAll`/`isEncoded`: Base64 of Paper's versioned NBT item
  bytes for persistence.
- `ClickKind`, click-aware buttons and `UiService.update` for in-place menu re-rendering; typed form
  inputs (toggle, number range, single choice).
- `LocaleResolver` (injectable through `ZeroBuilder.localeResolver`), `Messages.forEachRecipient`
  and `Messages.sendActionBar`.
- `@Subcommand(requireOp)` and `Ticks.of(Duration)`/`Ticks.toDuration()`.
- ADR-0010 raises the public-type budget to 100; the surface is 61 types.
- Paper Dialog rendering for `Notice`, `Confirm` and `Form`; chest menus remain for `Menu`.
- Locale-aware item rendering through `ItemRenderer` and `Messages`; catalog keys no longer leak as
  `namespace:path` in menus, buttons, notices, confirmations or forms.
- Asynchronous single-writer JSON persistence with `fsync`, atomic rename, flush-on-close, legacy
  array migration, map-backed equality indexes, ordering, paged queries and transaction rollback of
  field values.
- Data-store directory locking (`ZERO-3106`) and explicit data lifecycle in `Zero`.
- Command framework replies and help text use catalog keys with English fallbacks.
- Scheduler-owned public tasks are cancelled on `close()`; new work is rejected with `ZERO-5002`.
- Config files accept flat dotted keys and reject nested/flat duplicates (`ZERO-2101`).
- Maven Central publishing profile, GPG/sources/Javadoc artifacts and a version-agnostic release
  workflow.
- `YamlConfigBinderTest`, `PaperUiBackendTest`, component/marker item tests and data-store coverage.

### Fixed

- A command with `@Cooldown` no longer consumes the cooldown when its arguments cannot be parsed:
  the cooldown is stamped only after the arguments bind.
- Missing configuration keys that share a parent are written as one merged YAML block instead of two
  duplicate top-level keys that would fail the next reload.
- Corrupt data files now quarantine and start empty as documented instead of aborting activation.
- Unknown data columns survive a rewrite; data transactions restore field values.
- Two UI backends in one classloader dispatch a chest click exactly once.
- Config flat dotted keys are no longer silently ignored.

### Notes

- The public API is still provisional (61 top-level types of the 100 allowed by ADR-0010);
  this release is `0.2.0`.
- The design seed's appendix B is superseded by `docs/migration/ultitools.md`.

## [0.1.0] - 2026-12-08

### Added

- Four-module Maven reactor (`kernel`, `game`, `platform`, `distribution`) with compile-enforced
  layer direction and a single published coordinate, `dev.akinova:zero`.
- Maven Wrapper 3.3.4 pinned to Maven 3.9.11; builds require JDK 25.
- Spotless (google-java-format 1.32.0, AOSP style) and Maven Enforcer gates.
- ArchUnit layer/slice/cycle/internal-leak/kernel-purity/Bukkit-access rules with violation
  fixtures that prove every rule fires.
- Source-rule gate for banned packages, package-name literals, relative resources, `ServiceLoader`,
  static mutable state, `ThreadLocal`, bare threads/executors, `System.out/err`, `printStackTrace`,
  `setAccessible`, process/network APIs, oversized files and `Bukkit.*` outside platform/bootstrap.
- POM policy, flattened-POM and shaded-JAR gates; structure report generation.
- Generated public API index (`compatibility/api-index.json`) with a 60-type budget, Javadoc `@since`
  requirement and a committed-index consistency gate.
- Contract `package-info.java` files for all kernel and game slices, plus the platform adapter tree.
- Governance documents: design seed, five ADRs, owners, rule status, debt ledger, error-code catalog,
  README (English and Chinese), PROJECT, COMPATIBILITY and CONTRIBUTING.
- GitHub Actions CI (JDK 25 `verify` plus an isolated kernel lane), PR checklist and issue forms.

### Added (M1)

- Kernel runtime: `@Component`/`@Service`/`@Autowired`/`@Name`/`@Priority`/`@PostConstruct`/
  `@PreDestroy`/`@Scheduled`, a constructor-first container, component scanning, a registration
  ledger, aggregated diagnostics, `ZeroException` and the stable `ZERO-*` error codes.
- `Zero`, `ZeroBuilder` and `ZeroPlugin`; the composition root wires the Paper runtime backend,
  scheduler, text backend, listener registration, scheduled tasks and reverse-order close.
- Text slice: `Text`, `Arg`, `MessageKey`, `TextBackend`, `Messages`; YAML catalogs with locale
  fallback, MiniMessage rendering, unparsed placeholders and missing-key fallback.
- Scheduling: `Ticks`, `Scheduler`, Paper task handles, async/sync scheduling and `@Scheduled`.
- Platform adapters for runtime, scheduling and text; MockBukkit end-to-end activation test.
- Generated public API index (`compatibility/api-index.json`) with a 60-type budget and Javadoc gate.

### Added (M2)

- Typed commands: `@Command`, `@Subcommand`, `@Arg`, `@Sender`, `@Cooldown`, `@Async`, route
  matching, optional/greedy arguments, built-in parsers, custom `ArgumentType`s, tab completion,
  `SuggestionProvider`s and Paper command-map registration with rollback.
- Command validation before registration: duplicate roots/routes, non-public methods, unknown
  types, invalid greedy/optional ordering and unknown suggestion keys are aggregated.
- YAML configuration: `@ConfigFile`, `@Entry`, `@Range`, `@Pattern`, `@Size`, `@NotEmpty`,
  `ConfigModel`, nested paths, locale-independent values, comment-preserving generation of missing
  keys, atomic writes and reload-with-old-snapshot-on-invalid.
- A standalone `examples/zero-demo` plugin compiled against the published artifact, with CI coverage.

### Added (M3)

- Rich items: immutable `ItemSpec` builders, MiniMessage names and lore, glow, custom model data,
  stable PDC markers and a JSON snapshot; `Items.render`/`Items.read` round-trip and `ItemRenderer`.
- Data: `DataStore`, typed `Repository`, `@Table`/`@Column`, unique/key validation, equality
  `Query`, `Page`, atomic JSON files, corrupt-file quarantine and single-threaded transactions.
- Item and data integration tests, including MockBukkit item round-trips and restart/rollback
  persistence.

### Added (M4)

- UI contracts: `Menu`, `Button`, `Notice`, `Confirm`, `Form`, `UiService` and `UiBackend`, with
  chest menus, clickable buttons, confirmations, chat notices and chat-driven multi-field forms.
- Paper UI backend with inventory-holder isolation, click cancellation, quit cleanup and a
  single listener registered through the runtime port; `Zero.ui()` exposes the facade.
- MockBukkit integration tests for menu clicks, confirmation callbacks, notice delivery and form
  submission through an asynchronous chat event.

### Added (M5)

- API index frozen at 59 of 60 top-level types, with `@since` and Javadoc on every entry.
- Aggregated Javadoc (`doclint` excluding missing tags), a per-module JaCoCo line-coverage threshold
  of 25%, and a relocation/libraries integration test that forbids third-party classes in the shaded
  JAR.
- Standalone JMH benchmark suite and the published smoke baseline in `docs/benchmarks.md`.
- Version `0.1.0`, `docs/releases/0.1.0.md`, a tag-driven GitHub release workflow and a CI job that
  compiles the benchmark suite and the standalone sample.

### Notes

- The public surface is provisional until 1.0. `0.x` versions may break; see `COMPATIBILITY.md`.
- MockBukkit runs the server contract tests; a real Paper server smoke test remains future work.
- The empty-skeleton ArchUnit override `DEBT-Z001` was closed in `0.2.0`.
