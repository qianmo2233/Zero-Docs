# Current tree, ports and drift log

Status: living document. Baseline: `0.11.0` (native recipes and Zero Ultraft). Owner: architecture owner. Review: every release and whenever a package, port or
gate changes.

Use this map to locate the code for a change. The [original proposal](https://github.com/qianmo2233/Zero/blob/main/docs/zero-design.md)
records the initial design. [Accepted decisions](../adr/README.md), [repository rules](../../PROJECT.md)
and [automated checks](rules.md) describe how that design evolved.

## 1. Module map

The root reactor declares ten modules: the eight library modules in the table below, the internal
`zero-distribution` aggregator and `zero-qa`. The table lists the ten modules that own a POM: the
eight library modules plus `zero-paper` (inside `zero-distribution`) and `zero-qa`; the aggregator
itself is an internal parent. The three published coordinates are
`dev.akinova:zero-paper`, the optional `dev.akinova:zero-ultraft` (ADR-0029) and the optional `dev.akinova:zero-database` (ADR-0022, ADR-0027).
`zero-paper-platform` carries both the Paper and the Folia platform entries and backends.

| Layer | Module | Directory | Published |
| --- | --- | --- | --- |
| kernel | `zero-kernel` | `zero-kernel/` | no |
| api | `zero-api` | `zero-api/` | no |
| platform | `zero-data` | `zero-data/` | no |
| platform | `zero-ultraft` | `zero-ultraft/` | **yes (optional)** |
| platform | `zero-database` | `zero-database/` | **yes (optional)** |
| platform | `zero-bukkit` | `zero-bukkit/` | no |
| bootstrap | `zero-bootstrap` | `zero-bootstrap/` | no |
| platform | `zero-paper-platform` | `zero-paper-platform/` | no (shaded) |
| gate | `zero-qa` | `zero-qa/` | no |
| distribution | `zero-paper` | `zero-distribution/zero-paper/` | **yes** |

`zero-distribution/pom.xml` is an internal `pom` aggregator and shared build parent; it never deploys.
Dependency direction: `zero-paper-platform → zero-bootstrap → zero-api → zero-kernel`;
`zero-paper-platform → zero-bukkit → zero-data → zero-api → zero-kernel`; the optional
`zero-database → zero-kernel` is not shaded into core and is selected through
`ZeroBuilder.dataBackend(...)`. The optional `zero-ultraft` module uses the API and kernel contracts and installs through `ZeroBuilder.recipeExtension(...)`.
`zero-paper-platform` also depends directly on `zero-kernel`, `zero-api`, `zero-data` and
`zero-bukkit`. The platform implementation depends on the composition root; `zero-bootstrap` keeps
no compile dependency on `zero-data`/`zero-bukkit`/`zero-paper-platform` (`ARCH-Z22`). `zero-qa`
depends on the eight library modules at runtime scope (so they are on its test classpath and in
the merged coverage report), ships no production classes and never publishes.

## 2. Package map

Short package names below are relative to `dev.akinova.zero`. A package ending in
`.internal` is an implementation detail. See the [public API index](https://github.com/qianmo2233/Zero/blob/main/compatibility/api-index.json)
for the full names of consumer types; since ADR-0025 it also lists public nested types and states
the two API budgets (`0.11.0`: 116 top-level + 38 nested = 154 public types; budgets 116 top-level
and 40 nested).

| Layer | Slice | Package | Kind |
| --- | --- | --- | --- |
| bootstrap | entry | `dev.akinova.zero` | contract: `Zero`, `ZeroBuilder` |
| bootstrap | entry | `dev.akinova.zero.bootstrap.internal` | composition root |
| kernel | runtime | `kernel.runtime` | contract (container types, diagnostics, error codes, annotations) |
| kernel | runtime | `kernel.runtime.spi` | port: `RuntimeBackend`, `TaskHandle`, `Affinity` |
| kernel | runtime | `kernel.runtime.internal` | container, scanner, ledger, scheduled tasks |
| kernel | command | `kernel.command` | contract: `ArgumentType` |
| kernel | command | `kernel.command.annotation` | contract annotations |
| kernel | config | `kernel.config` | contract: `ConfigModel` and constraint annotations |
| kernel | config | `kernel.config.spi` | extension point: `ConfigConverter` |
| kernel | text | `kernel.text` | contract: `Text`, `Arg`, `MessageKey` |
| kernel | text | `kernel.text.spi` | port: `TextBackend` |
| kernel | data | `kernel.data` | contract and port: `DataStore`, `Repository`, `Query`, `QueryBuilder`, `QueryColumn`, `Column`, `Table`, `Entity`, `Page` |
| kernel | data | `kernel.data.spi` | extension point: `DataBackend`, `DataBackendContext` |
| api | entry | `api.entry` | composition SPI: `Platform`, `PlatformFactory` |
| api | runtime | `api.runtime` | contract: `Scheduler`, `Ticks`, `ReloadReport` |
| api | runtime | `api.runtime.execution` | contract: `ExecutionService`, `Executor`, `Execution` |
| api | runtime | `api.runtime.selection` | contract: `Selection` family, handles, `SelectionService` |
| api | runtime | `api.runtime.signal` | contract: `Signal`, `ReadOnlySignal`, `Ref`, `Subscription`, `SignalScope`, `AsyncSignal`, `AsyncValue` |
| api | runtime | `api.runtime.listener` | contract: `ZeroListener` and its builder |
| api | runtime | `api.runtime.scope` | contract: `ZeroScope`, its registration handle and failure record |
| api | runtime | `api.runtime.spi` | port: `ListenerRegistrar` |
| api | runtime | `api.runtime.execution.internal`, `api.runtime.selection.internal`, `api.runtime.signal.internal`, `api.runtime.scope.internal`, `api.runtime.listener.internal` | slice-local implementations: execution service, selection handles, signal graph, scope runtime and temporary listeners |
| api | command | `api.command` | contract: `CommandContext`, `SuggestionProvider` |
| api | command | `api.command.spi` | port: `CommandInstaller` |
| api | config | `api.config.spi` | port: `ConfigBinder` |
| api | text | `api.text` | contract: `Messages`, `LocaleResolver` |
| api | item | `api.item` | contract: `ItemSpec`, `ItemMarker`, `Items`, `Pdc` (keys, views, JSON codec) |
| api | item | `api.item.spi` | port: `ItemRenderer` |
| api | ui | `api.ui` | contract: `Menu`, `Button`, `PagedMenu`, dialogs, `UiService` |
| api | ui | `api.ui.spi` | port: `UiBackend` |
| platform | data | `data`, `data.internal` | JSON row store |
| platform | item | `ultraft` | optional station and crafting rules, compiled against Core contracts |
| platform | data | `data.database` (+ `.internal`) | optional JDBC/MongoDB stores and explicit migrations |
| platform | config | `bukkit.config`, `bukkit.config.internal` | YAML binding and comment-preserving writes |
| platform | command | `bukkit.command`, `bukkit.command.internal` | command compilation and CommandMap registration |
| platform | item | `bukkit.item`, `bukkit.item.internal` | `ItemSpec` → `ItemStack` |
| platform | runtime | `bukkit.runtime`, `bukkit.runtime.internal` | scheduler, component and per-event listeners, player-cache cleanup |
| platform | runtime | `bukkit.runtime.execution.internal` | global/async/region/entity execution service |
| platform | runtime | `bukkit.runtime.selection.internal` | live player/entity/chunk queries and handles |
| platform | text | `bukkit.text`, `bukkit.text.internal` | MiniMessage + YAML catalog |
| platform | ui | `bukkit.ui`, `bukkit.ui.internal` | chest menus, dialog seam, sessions |
| platform | entry | `platform.paper` | plugin base class `ZeroPlugin` and the `PaperPlatform` factory |
| platform | entry | `platform.folia` | `FoliaPlatform` factory for the regionized backend |
| platform | runtime | `platform.folia.runtime`, `platform.folia.runtime.internal` | global region and asynchronous scheduler backend |
| platform | ui | `platform.paper.ui`, `platform.paper.ui.internal` | Paper dialog converter/presenter |

The optional `data.database` package is a public extension package: its ten types are indexed
(ADR-0027) but it is not a platform entry package. The only public platform entry packages are
`platform.paper` and `platform.folia`.

`ZeroPlugin` is the public entry base class. It declares its platform, which defaults to
`PaperPlatform.create(plugin)`; that factory probes the server and returns the Paper or the Folia
backend. `PaperPlatform` and `FoliaPlatform` are stateless factory classes. `PlatformFactory` is
the plugin-carried seam resolved by `Zero.builder(JavaPlugin)`; `Zero.builder(plugin, platform)` or
overriding `ZeroPlugin.platform()` supplies a platform explicitly. Public Java visibility in an
internal package allows cross-module wiring and carries no compatibility guarantee.

## 3. Port inventory

Nine ports ship. A port is listed only when a platform adapter implements it and a test can replace
it.

| Port | Declared in | Implemented by | Purpose |
| --- | --- | --- | --- |
| `Platform` | `api.entry` | `platform.paper` / `platform.folia` factories returning package-private implementations | creates every other port; the composition SPI |
| `RuntimeBackend` | `kernel.runtime.spi` | `bukkit.runtime.internal`, `platform.folia.runtime.internal` | scheduling, listener registration, logging |
| `TextBackend` | `kernel.text.spi` | `bukkit.text.internal` | catalog loading, MiniMessage rendering, locale chain |
| `ItemRenderer` | `api.item.spi` | `bukkit.item.internal` | `ItemSpec` → `ItemStack` |
| `UiBackend` | `api.ui.spi` | `bukkit.ui.internal` (with the Paper dialog presenter) | menus, dialogs, sessions |
| `DataStore` | `kernel.data` | `data.internal` (default JSON store); `zero-database` backends behind `DataBackend` | row access, indexes, queries and transactions |
| `CommandInstaller` | `api.command.spi` | `bukkit.command.internal` | compile, validate and register activation commands; register and remove one scoped command at runtime |
| `ConfigBinder` | `api.config.spi` | `bukkit.config.internal` | bind a `@ConfigFile` model and reload it |
| `ListenerRegistrar` | `api.runtime.spi` | `bukkit.runtime.internal` | register and remove one per-event callback |

`Platform` owns the `Scheduler`, `SelectionService` and `ExecutionService` facades; all three are
services the platform implements directly rather than SPI ports. `UiBackend` owns `shutdown()`.
The `DataBackend`/`DataBackendContext` hook in `kernel.data.spi` is an extension point, not a port:
it lets a plugin supply a store through `ZeroBuilder.dataBackend(...)`; its JDBC and MongoDB
implementations live in `zero-database` (`ZeroDatabase` and `MongoZeroDatabase`) and are selected
explicitly (ADR-0027).
`SignalScope` is the same kind of composition-root service: the runtime creates the root scope,
exposes it through the container and closes it, so the signal API adds no port. The
temporary-listener registry is an `api.runtime`
implementation the composition root creates per instance; it is not a port, but it uses
`ListenerRegistrar` and one aggregate ledger entry. `ZeroScope` is likewise not a port: the
composition root creates a per-instance scope owner, closes its top-level scopes before the ledger,
and the scope implementation uses `ListenerRegistrar`, `Scheduler` and the root `SignalScope`
directly. Scoped command registration is the only new runtime capability of the
`CommandInstaller` port. Since ADR-0019 the factory calls happen when a
slice is first needed: `runtime()`/`scheduler()` at construction, the other ports on the first
injection or accessor call. A new port requires an ADR; the `0.5.0` additions are recorded in
ADR-0014, the `0.6.0` entry in ADR-0015/0016, the selection API in ADR-0017, the progressive
entry in ADR-0019, the listener port in ADR-0020, the execution service in ADR-0021 and the single
Paper-family artifact in ADR-0022.

### Follow a declaration through the code

1. [ZeroPlugin](https://github.com/qianmo2233/Zero/blob/main/zero-paper-platform/src/main/java/dev/akinova/zero/platform/paper/ZeroPlugin.java) adds the
   main package. [ZeroBuilder](https://github.com/qianmo2233/Zero/blob/main/zero-bootstrap/src/main/java/dev/akinova/zero/ZeroBuilder.java)
   collects explicit classes, optional scan prefixes and application settings.
2. [ZeroDeclarations](https://github.com/qianmo2233/Zero/blob/main/zero-bootstrap/src/main/java/dev/akinova/zero/bootstrap/internal/ZeroDeclarations.java)
   combines explicit and discovered names for each declaration kind.
3. [ZeroRuntime](https://github.com/qianmo2233/Zero/blob/main/zero-bootstrap/src/main/java/dev/akinova/zero/bootstrap/internal/ZeroRuntime.java)
   registers external services, binds configs, creates components and installs commands,
   listeners and scheduled tasks. Its registration ledger tracks cleanup; top-level scopes are
   tracked and closed first by the scope owner, before that ledger and the container.
4. [ZeroServices](https://github.com/qianmo2233/Zero/blob/main/zero-bootstrap/src/main/java/dev/akinova/zero/bootstrap/internal/ZeroServices.java)
   initializes services on demand. [Lifecycle and rollback](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/core-concepts/lifecycle.mdx)
   explains how shutdown handles partially initialized state.

## 4. Design-to-implementation differences

| Seed design | Shipped | Reason |
| --- | --- | --- |
| `kernel.data.spi` holds `DataStore`/`Transaction` | `kernel.data.DataStore` and its nested `Transaction` interface | ADR-0007 moved the data contracts to the business layer; the store interface is the port |
| `game.command.CommandResult` | no such type | receipts come from the error code and the `command.error` catalog key |
| `@Scheduled(periodKey/delayKey)` deferred to v1.1 | shipped in `0.4.0` | provider registration needs no cross-slice dependency |
| `platform.data.json` is a public package | implementation is `data.internal` | the JAR exposes no adapter type |
| `Menu#refresh` planned for v1.1 | `Button.refresh` + `UiService.update` | the refresh is a property of the click |
| `ItemSpec.glint`, fluent `Query`, `Confirm.Answer` | `glow()`, immutable `Query` with `Op`, `Consumer<Player>` callbacks | implementation feedback recorded before 0.1.0; ADR-0023 restores `glint(Boolean)` as a data-component field and keeps `glow()` as its shorthand |
| seven ports | nine ports | two of the seed's seven (`CommandInstaller` under `game.command.spi` and `ConfigCodec` under `kernel.config.spi`) never shipped (ADR-0012); ADR-0014 adds `Platform`, `CommandInstaller` and `ConfigBinder`, and ADR-0020 adds `ListenerRegistrar` (eight to nine); ADR-0024 extends `CommandInstaller` without adding a port |
| four modules, one artifact | ten top-level modules, three published coordinates | ADR-0013 shipped ten leaf modules and three artifacts from `0.5.0` to `0.8.0`; ADR-0022 returned the tree to eight leaf modules and one published artifact (`zero-paper`); ADR-0027 adds the optional `zero-database` artifact and ADR-0029 adds `zero-ultraft`, bringing the reactor to ten modules |
| Folia is a non-goal | `zero-paper-platform` carries both backends and `zero-paper` serves both | ADR-0022; the seed stays historical |
| `zero-bootstrap` constructs Paper adapters | `zero-bootstrap` asks `Platform` | ADR-0014 |
| the seed design says player queries are not abstracted behind an interface | `zero.selection()` exposes live player/entity/chunk queries and handles with a global-thread contract | ADR-0017; the seed stays historical |
| the seed design's `ZeroPlugin` example only overrides `configure(...)` and requires `scan(...)` | a minimal `ZeroPlugin` subclass declares nothing: the default platform probes Paper/Folia and the plugin main class package is scanned by default | ADR-0016/ADR-0022; the seed stays historical |
| the entry scans a package and activates every slice eagerly | `scan` is optional, explicit `command`/`component`/`config` declarations are available, and unused slices are created on first use; `Zero.builder(plugin, platform)` is the ordinary-plugin entry and `Zero.builder(plugin)` resolves a plugin's `PlatformFactory` | ADR-0019; `ZeroPlugin` remains the full-lifecycle tier |
| the seed design limits events to components that implement `Listener` | `zero.listener(...)` adds scoped per-event listeners with filter, priority, deadline and instance-owned cleanup; component listeners are unchanged | the UltiTools temporary-listener gap; ADR-0020 |
| Folia entity/region affinity was a documented non-goal | `zero.executors()` exposes explicit global, async, region and entity contexts; Paper shims the Folia schedulers and Folia uses real region threads | ADR-0021; the `Scheduler` keeps its global/async surface |
| the seed design deferred JDBC to v1.1 and limited it to SQLite/MySQL; queries were an immutable value | the optional `zero-database` artifact ships JDBC (SQLite, MySQL, PostgreSQL) and MongoDB backends, explicit `up`/`down` migrations and a staged `QueryBuilder`/`QueryColumn` DSL in the core | ADR-0027; the default JSON store and the `Repository` contract stay |

## 5. Drift audit (2026-12-09)

Findings from the audit that produced this page. "Corrected" means the fix is in the same release.

| ID | Finding | Resolution |
| --- | --- | --- |
| D1 | ADR-0005 capped the rule set at 20 while `rules.md` enforced 26 with no superseding ADR | ADR-0012 raises the budget to 26 and registers the slice invariants; ADR-0014 raises it to 27 |
| D2 | `COMPATIBILITY.md` called the surface *provisional* while the API index and §7 said *experimental* | corrected; the API index is the single status source |
| D3 | `PROJECT.md` described cross-slice imports as `.spi`/`.annotation` only | reworded to "contract packages, never `.internal`" |
| D4 | empty `kernel.data.spi`/`game.command.spi` placeholder packages | deleted in `0.4.0`; `0.5.0` replaces `game.command.spi` with the real `api.command.spi` port |
| D5 | platform package javadoc called itself implementation while holding no type | marker packages rewrote their documentation |
| D6 | required-document check hard-coded release notes for specific versions | now validates every file and the current version |
| D7 | docs/benchmarks named outdated artifact versions | updated per release |
| D8 | data-side JSON codec had a copy-pasted comment | corrected |
| D9 | seed design package tree was read as current state | this page is the current state |
| D10 | all public types were `experimental` and the promotion review never happened | recorded in §6; no status changed |
| D11 | `0.4.0` docs said Folia was a non-goal while the requested `0.5.0` topology adds a Folia module | ADR-0013 records the change; the seed stays historical |
| D12 | the composition root imported Paper adapters while `0.5.0` requires a platform-agnostic `bootstrap` | ADR-0014 introduces `Platform` and explicit injection |
| D13 | per-module coverage would report bootstrap as uncovered because its integration tests exercise the whole tree | corrected in the `0.10.0` audit: the end-to-end MockBukkit tests (`ZeroIntegrationTest`, `ZeroPluginLifecycleTest`, the scope, listener and adoption tests) live in `zero-paper-platform`, and `zero-qa` now merges the eight library modules' JaCoCo execution data with `report-aggregate`, so those tests are attributed to `zero-bootstrap` (81.75% in the audit-remediation run; previously misattributed at 4.9%). `CoverageGateTest` reads the merged report and enforces aggregate ≥70% plus per-module floors (kernel 75/api 75/data 55/database 55/bukkit 65/bootstrap 30/paper-platform 50); `StartupScanBudgetTest` and `CiWorkflowPolicyTest` add the activation-scan and CI-policy gates |
| D14 | the single artifact needs a runtime platform choice without `ServiceLoader` or project package literals | `PaperPlatforms` probes the server's own Folia marker class; ADR-0014/ADR-0022 record it as the only probe |
| D15 | the `0.10.0` work added public nested types, typed PDC and an optional database artifact beyond the audited surface | ADR-0025 indexes public nested types with a separate 40-type budget; ADR-0027 adds the optional `zero-database` artifact and raises the top-level budget to 112; ADR-0028 adds typed PDC and ADR-0029 brings the top-level budget to 116 for recipes and Ultraft |

No layer, slice, cyclic-dependency, `.internal` leakage, `Bukkit.*` or static-state violation was
found: `ArchitectureTest` and `SourceRulesTest` pass on the audited tree.

## 6. Per-release review

1. Re-run this audit and update §1–§5.
2. Review the API index statuses: a type public for two minors with documentation and tests is
   eligible for `provisional` per the design state machine; record the decision either way.
3. Confirm the nine ports and the public extension package list are still accurate; a new port or
   extension package needs an ADR.
4. Re-check all three artifacts (`zero-paper`, `zero-database` and `zero-ultraft`): size, third-party and
   driver isolation, flattened POMs, and sources/Javadoc jars.
5. Re-check the Folia marker class after every Paper/Folia baseline change.
