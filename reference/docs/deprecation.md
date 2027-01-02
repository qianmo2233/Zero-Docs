# Deprecation and migration ledger

Status: active. Baseline: `0.13.0`.

`0.x` releases are experimental, but a public type is still never removed without a changelog entry
and a replacement. From 1.0, removal requires `@Deprecated(forRemoval = true)`, a replacement API, a
migration row and at least one minor release.

Start at the first minor version after your current one and review every intervening section.
See [version history](https://qianmo2233.github.io/Zero-Docs/docs/migration/changes/) and the [release checklist](https://github.com/qianmo2233/Zero/blob/main/docs/release-checklist.md).
For an UltiTools module, use the [module migration guide](https://qianmo2233.github.io/Zero-Docs/docs/migration/ultitools/).

## 0.2.0 breaking changes

| Item | Old | New | Migration |
| --- | --- | --- | --- |
| Data contracts | `dev.akinova.zero.game.data.*` | `dev.akinova.zero.kernel.data.*` | change the import; the API names are the same |
| `Entity` | non-generic, String id | `Entity<ID>` | `extends Entity<String>` or `extends Entity<Long>` |
| `Repository` | `Repository<T>` | `Repository<T, ID>` | declare the id type |
| Store construction | `new DataStore(path, types...)` | `zero.data(Class)` | let the composition root own the store |
| Item marker | shared `zero:` keys | `ItemMarker.forPlugin(plugin)` | use the plugin-scoped instance for new items |
| Item rendering | `Items.render` static only | `Zero.items()` / `ItemRenderer` | inject the renderer when you need locale or plugin markers |
| UI notice/confirm/form | chat / chest | Paper dialogs | the public value objects are unchanged |
| UI button action | `Button.action()` | `Button.click(Player, ClickKind)` | use `Button.of(icon, (player, kind) -> ...)`; the backend calls `click` |
| Form field builder | `Form.Builder.field(key, label, required)` | `Form.Builder.text(key, label, required)` | rename the builder call |
| Form field model | `Form.Field` record | sealed `Form.TextField` / `ToggleField` / `NumberField` / `ChoiceField` | `fields()` still returns `Field`; pattern-match the concrete type |
| Query condition | `Condition(column, value)` | `Condition(column, op, value)` | the two-argument constructor and `where/and(column, value)` still mean equality; read `op()` |
| Message sending | one render for the whole audience | one render per recipient | no call-site change; a forwarding audience now localizes per player |

## 0.3.0 behavior changes

These are not deprecations; they are behaviour changes worth calling out because they are visible to
existing consumers:

| Item | Before | After |
| --- | --- | --- |
| Sender parameters | every route parameter needed `@Arg` or `@Sender` | an unannotated `CommandSender` subtype is inferred; `@Arg` still wins |
| Explicit `help` route | generated help swallowed `/root help` | a declared `help` route runs; generated help is only the fallback |
| Command body failure | sender got a receipt but the failure was not logged on the synchronous path | logged with `ZERO-1106` and the receipt is still sent |
| Duplicate builder registrations | last parser/suggestion silently won | `IllegalArgumentException` at configuration time |
| Configuration field failure | first error aborted binding | all field errors are reported; no field or missing-key write changes |
| Transaction table opening | opening a new table inside the callback failed | the table joins the transaction snapshot |
| Menu session | no close hook | `onClose` runs once for a real close, not for in-place update |
| `ZeroPlugin` lifecycle | a failing callback could leave `Zero` running | the instance is closed before the failure propagates |

## 0.4.0 behavior changes

| Item | Before | After |
| --- | --- | --- |
| `Scheduler.sync` | `void` | returns the scheduled `TaskHandle`; existing call sites compile unchanged, but a binary built against 0.3.0 must be recompiled |
| `@Cooldown` | `value()` was required and positive | `value()` defaults to `0`, `key()` selects a provider; a declaration without a positive value or a key is now rejected at activation instead of silently disabling the cooldown |
| `Form` cancel | the cancel button ran nothing | it runs `Form.Builder.onCancel(...)`; a blank required field still re-opens the form |
| `Query.count(Query)` | counted the result of `query(...)` | ignores `offset`/`limit`; `query(...)` applies the window and `page(...)` pages inside it |
| `Button` click | every button closed the menu before its action | `Button.refresh(...)` keeps the menu open; `Button.of(...)` keeps the old behaviour |
| `Zero.reload()` | no API | reloads the catalog and every bound configuration, returns `ReloadReport`, and must run on the server thread |
| `@Scheduled` | `period` was required and only literal | `period` is optional; exactly one of `period`/`periodKey` is required, and an unknown key or a non-positive resolved period fails activation with `ZERO-4103` |
| `@Scheduled` key-bound timing | not available | a `periodKey`/`delayKey` task is resolved at activation and re-resolved by `Zero.reload()`, which restarts it with a fresh phase; a failing provider keeps the previous schedule and appears in the report |
| `Form.TextField` | three components | four components with `initial`; the three-argument constructor still compiles, but a binary built against `0.3.0` must be recompiled |
| `Zero.reload()` and schedules | scheduled tasks were never touched | key-bound scheduled tasks are rescheduled; literal tasks are not |
| `Menu.Builder` | slot-index buttons only | `button(row, column, ...)`, `fillBorder(...)` and `Form.Builder.text(..., initial)` are additive |

No public type or method was removed in `0.4.0`.

## 0.5.0 breaking changes

| Item | Old | New | Migration |
| --- | --- | --- | --- |
| `game` package | `dev.akinova.zero.game.*` | `dev.akinova.zero.api.*` | change the import; the type names are unchanged |
| Data implementation | `dev.akinova.zero.platform.data.*` | `dev.akinova.zero.data.*` | implementation only; consumers use `Zero.data`/`dataStore` |
| Entry | `Zero.builder(JavaPlugin)` | `Zero.builder(JavaPlugin, Platform)` | construct a platform entry and pass it |
| `ZeroPlugin` | only `configure(...)` was required | `platform()` is abstract too | return `UniversalPlatform.create(this)`, `new PaperPlatform(this)` or `new FoliaPlatform(this)` |
| Artifacts | one `zero` coordinate | `zero`, `zero-paper`, `zero-folia` | pick the artifact matching the server family |
| Module directories | `zero-kernel`/`-game`/`-platform` | `kernel`/`api`/`data`/`bukkit`/`paper`/`folia` | build scripts and IDE modules only |
| UI port | `UiBackend` had no shutdown | `UiBackend.shutdown()` is a default method | existing implementations compile unchanged |

No public type was removed in `0.5.0`; `Zero.builder(JavaPlugin)` was replaced by the two-argument
overload and the adapter classes were renamed, but those adapter classes were never public API.

## 0.6.0 breaking changes

| Item | Old | New | Migration |
| --- | --- | --- | --- |
| Platform entries | `final class PaperPlatform` / `FoliaPlatform` / `UniversalPlatform` | plugin entry `interface` implemented by the main class | `class MyPlugin extends ZeroPlugin implements PaperPlatform {}`; remove the `platform()` override |
| Platform construction | `new PaperPlatform(this)` / `new FoliaPlatform(this)` | `PaperPlatform.create(this)` / `FoliaPlatform.create(this)`; `UniversalPlatform.create(this)` is unchanged | custom lifecycles and tests call the static factory; `PaperPlatform.create(plugin, runtime)` replaces the two-argument constructor |
| `ZeroPlugin.platform()` | `protected abstract` | concrete; resolves the implemented entry through `PlatformFactory` | override it only for a custom `Platform`; existing overrides compile unchanged |
| `ZeroPlugin.configure(...)` | `protected abstract`; `scan(...)` was required | concrete no-op; the plugin main class package is scanned by default | delete the override unless it adds prefixes, providers, converters or directories |
| `PlatformFactory` | — | new `api.entry` type that the entry interfaces extend | no call-site change for `implements XxxPlatform` users |
| `Platform` implementations | no `selection()` method | `Platform#selection()` is required | a custom platform returns the server-backed `SelectionService`; the three published platforms implement it |

Binary compatibility: the three entry types are interfaces now, so a plugin compiled against `0.5.0`
must be recompiled, and a custom `Platform` implementation must implement `selection()`. The
`PlatformFactory` and the ten selection types are the new public types (83 of the 100 allowed
types).

Additive behaviour: a subclass that overrides `configure(...)` and scans its own package keeps
working; the automatic prefix is de-duplicated, and the automatic scan only reads the plugin JAR.

## 0.7.0 breaking changes

None. `0.7.0` is additive: the signal API adds seven top-level types (`SignalScope`, `Signal`,
`ReadOnlySignal`, `Ref`, `Subscription`, `AsyncSignal`, `AsyncValue`) and the surface is 90 of the
100 allowed types. `ConfigModel.onBound()` and the `AutoCloseable` cleanup of `@PlayerCache` add
behaviour without removing anything; `SignalScope` gains `AutoCloseable` and `closeWithFailures()`,
while `close()` now reports failures and returns `void`. `Zero.close()` additionally disposes
the root signal scope after the container's `@PreDestroy` callbacks; code that does not use the
signal API is unaffected.

## 0.8.0 behavior changes

`0.8.0` is additive. No public type or method was removed or changed; the surface stays at 90 of the
100 allowed types. The following behaviour changes are visible to existing consumers:

| Item | Before | After |
| --- | --- | --- |
| `ZeroBuilder.enable()` | threw `IllegalStateException` when no `scan(...)` was configured | succeeds and starts an idle instance whose services initialize on first use |
| Service creation | every slice was created during activation | a slice is created when a declaration injects it or the plugin first uses it |
| `Zero.config(T)` | only returned a model bound during activation | binds an undiscovered `@ConfigFile` model on the global thread and adds it to `Zero.reload()` |
| First use of `ui()`/`dataStore()` | the accessor returned the already-created service | the first call must be on the global thread (`ZERO-5001`); later calls are caller-safe |
| `Platform` factories | called once during activation (except `runtime()`/`scheduler()`) | called when the port is first needed; a custom platform must support creation after activation |
| Close during first use | no such state | a closeable service that was never created refuses to initialize with `ZERO-5002` once close started |
| Explicit declarations | not available | `builder.command/component/config` install one class, merged by class name with the scan |
| `Zero.builder(JavaPlugin)` | removed in `0.5.0` | reintroduced with new semantics: resolves the `PlatformFactory` the plugin implements; a custom platform still uses the two-argument overload |

When upgrading from `0.7.0`, keep the existing entry signatures and review first use.
Initialize UI and data on the global thread before any worker tries to obtain them.
Repository operations and UI calls retain their own thread requirements. A `ZeroPlugin`
still scans its main package and owns shutdown. See [incremental adoption](https://qianmo2233.github.io/Zero-Docs/docs/getting-started/progressive-adoption/).

## 0.9.0 additions

`0.9.0` is additive for plugin authors; no public type or method is removed. The temporary-listener
API adds two top-level types, `ZeroListener` and `ListenerRegistrar`, and the surface moves from 90
to 92 of the 100 allowed types ([ADR-0020](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0020-temporary-listener-api.md)).

| Item | Before | After |
| --- | --- | --- |
| Dynamic per-event listeners | only a component that implements `Listener`, registered during activation | `zero.listener(EventClass)...build().register()`, owned by the instance and removed by `Zero.close()` |
| `Platform` implementations | no per-event registration factory | `Platform#listenerRegistrar()` is required; a custom platform returns a `ListenerRegistrar` (the built-in platforms use `BukkitListenerRegistrar`) |
| Filter or handler failure | no such API | logged and ignored; the listener stays registered, matching the documented listener-exception policy |
| Registration thread | no such API | `register()` requires the global thread (`ZERO-5001`); use after close is `ZERO-5002` |

The execution-context API adds three more top-level types, `ExecutionService`, `Executor` and
`Execution`, and one `Handle#execute` method ([ADR-0021](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0021-execution-contexts.md)). The
planned surface moves from 92 to 95 of the 100 allowed types. The platform consolidation in this
same release removes the `UniversalPlatform` entry interface (see [0.9.0 breaking
changes](#090-breaking-changes)), so the released API index counts **94** of the 100 allowed types.

| Item | Before | After |
| --- | --- | --- |
| Region and entity work | `Scheduler` exposed only global and async affinity; Folia callers used the server's schedulers directly | `zero.executors().region(location)` and `zero.executors().entity(entity)` queue on the owning context; `global()` and `async()` keep the existing `Scheduler` behaviour |
| Async result handing | callbacks moved between threads manually with `Scheduler.sync` | `Executor.submit(Supplier)` returns a non-blocking `Execution`; `thenOn(target, action)` returns to the producing or requested context |
| `Platform` implementations | no execution factory | `Platform#execution()` is required; a custom platform returns an `ExecutionService` (the built-in platforms use `BukkitExecutionService`) |
| Handle actions | property access and teleport only | `Handle#execute(Runnable)` resolves on the global thread and queues on the owning entity context (`ZERO-5005` off-thread) |
| Region target missing | no such API | `ZERO-5006`; callbacks that throw are also reported with `ZERO-5006` (or the original `ZeroException` code) |

The two `Platform` methods, `listenerRegistrar()` and `execution()`, are the source incompatibilities
in this release: a custom `Platform` implementation must add both. Plugin code that never uses a
temporary listener or an execution context compiles and behaves unchanged; a plugin that only
depends on the shipped platforms is unaffected.

## 0.9.0 breaking changes

The platform consolidation ships in the same `0.9.0` baseline as the additions above and is the
exception to their additive statement: it removes the entry interfaces and the universal artifact.
Plugin code that used an entry interface must be recompiled.

| Item | Old | New | Migration |
| --- | --- | --- | --- |
| Coordinates | `zero` (universal) and `zero-folia` | `zero-paper` for Paper and Folia | change the `artifactId`; one JAR serves both server families |
| Entry | `class MyPlugin extends ZeroPlugin implements UniversalPlatform` (or `PaperPlatform` / `FoliaPlatform`) | `class MyPlugin extends ZeroPlugin` | remove the `implements` clause; `platform()` defaults to `PaperPlatform.create(this)` |
| `ZeroPlugin` package | `dev.akinova.zero.ZeroPlugin` | `dev.akinova.zero.platform.paper.ZeroPlugin` | change the import |
| Platform factories | `PaperPlatform` / `FoliaPlatform` as entry interfaces; `UniversalPlatform` | `final class PaperPlatform` / `FoliaPlatform` with static `create(...)` | `PaperPlatform.create(plugin)` probes Folia at runtime; `FoliaPlatform.create(plugin)` forces the regionized backend for tests and integrators |
| Plain plugin | `class MyPlugin extends JavaPlugin implements UniversalPlatform` with `Zero.builder(this)` | `Zero.builder(this, PaperPlatform.create(this))` | or implement `PlatformFactory` returning `PaperPlatform.create(this)` and keep `Zero.builder(this)` |
| Folia probe | `UniversalPlatforms` in the universal distribution | `PaperPlatforms` in the `paper` module | implementation detail; no consumer change |
| Repository gates | `distribution/universal` Failsafe tests | the non-published `qa` module | build scripts only |

`PlatformFactory` remains in `api.entry`, but only as the custom-platform extension point; the
shipped `ZeroPlugin` base class declares its platform directly. `PaperPlatform.create(plugin,
runtimeBackend)` replaces the removed two-argument constructor for an explicit backend.

## 0.10.0 additions and source-incompatible port method

The resource-scope, database and typed-PDC APIs are additive for plugin authors. No public type
is removed and no existing method signature changes. ADR-0024 adds `ZeroScope`; ADR-0027 adds the
optional `zero-database` coordinate, the `DataBackend` SPI, the staged query DSL and the explicit
SQL/MongoDB migration APIs, raising the surface from 94 to 109 of the 112 allowed top-level
types; ADR-0028 adds one top-level and three nested PDC types, bringing the index to 110
top-level and 29 nested entries (139 total), and adds two controlled platform types
(`PersistentDataType`, `TileState`). None adds a new layer, slice or platform port
([ADR-0024](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0024-resource-scopes.md), [ADR-0027](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0027-zero-database.md),
[ADR-0028](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0028-typed-pdc.md)).

The public-surface accounting also changes in this release: public nested types (builders,
registration handles, failure records and value variants) become first-class API entries with
`@since`, Javadoc and status, and the budget is split into 112 top-level and 40 nested public types
([ADR-0025](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0025-nested-api-budget.md), top-level budget raised by
[ADR-0027](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0027-zero-database.md)). `typeCount` in the index is the sum of both counts.

| Item | Before | After |
| --- | --- | --- |
| Grouped cleanup | listeners, tasks, commands and closeable values had separate handles and owners | `zero.scope()` returns a `ZeroScope`; `listen`, `scheduler`, `command`, `own`, `onClose`, `signals` and `child` register resources and close them as a tree |
| Command lifecycle | commands were installed once at activation; `ZERO-1201` described any command added after activation | activation `install(List)` is still one-shot; `CommandInstaller.register(Object)` registers one command at runtime for a scope and returns an individual removal handle |
| Command port | `CommandInstaller` has `install(List)` and `uninstallAll()` | the required `register(Object)` method and nested `Registration` type are added |
| Cleanup failure | no scope-level failure list | `closeWithFailures()` returns `ZeroScope.Failure` entries; `close()` logs with `ZERO-5007` |
| Shutdown ordering | registration ledger, container, root signals, data/platform | outstanding top-level scopes close first, then the existing order |

Custom `CommandInstaller` implementations must add `register`. A platform that cannot support
runtime commands must fail explicitly instead of leaving the method unimplemented:

```java
@Override
public CommandInstaller.Registration register(Object commandInstance) {
    throw new UnsupportedOperationException(
            "runtime command registration is not supported by this platform");
}
```

The built-in `BukkitCommandInstaller` implements the operation for both Paper and Folia.
`Platform` itself is unchanged, so plugins that only consume the public API and platforms that
delegate to the built-in installer require no migration. `ZERO-1201` now covers only a repeated
activation `install(List)`; scope commands use `register(Object)` and are not a late activation
command.

## 0.11.0 recipes and Zero Ultraft

[ADR-0029](https://github.com/qianmo2233/Zero/blob/main/docs/adr/0029-recipes-and-ultraft.md) adds Core recipes and the optional
`dev.akinova:zero-ultraft` companion. The combined index now contains 116 top-level and
38 nested entries (154 total). Third-party `Platform` implementations inherit a default
`recipes(...)` method that fails explicitly only when a plugin uses recipes. Existing plugins
need no configuration change. See the [recipe guide](https://qianmo2233.github.io/Zero-Docs/docs/guides/recipes/) for extension setup.

Registration and cleanup use the global thread. Check `ReloadReport.failures()` for recipe
diagnostics if you opt into reloading. Replacing or removing a recipe may reset discoveries.
Keep both artifacts at the same version when using Ultraft. The 0.11.0 binaries are available
through [GitHub Releases](https://github.com/qianmo2233/Zero/releases/tag/0.11.0) only.

## Planned for 1.0

- No public type may be removed without a replacement and one minor of overlap.
- The deprecation ledger is checked against the API index during release review.
- Update the [migration table](https://qianmo2233.github.io/Zero-Docs/docs/migration/ultitools/) in Zero-Docs alongside public API changes.

## 0.12.0 machine permissions and scoped inventories

- **Behavior change.** Ultraft previously allowed automation for ordinary recipes by default.
  Review all machines, including timed stations. Add `.automation(m -> {})` where common checks
  are sufficient, or enforce a device permission in that branch. Player-only conditions and
  outputs require an explicit branch. A binding selects a recipe without granting permission.
  Test both allowed and denied inputs. Core native recipes are unaffected.
- **Opt-in API.** Existing plugins need no inventory changes. To enable sessions, configure
  `scopedInventories()` before activation and keep the plugin name and storage namespace stable.
  Close sessions, wait for `closed()` and back up player data together with inventory records
  before a downgrade. Custom platforms inherit a default method that rejects unsupported use.
- No public type was removed. Recompile with the same version of all three artifacts you use.
  See the [0.12.0 release notes](releases/0.12.0.md).

## 0.13.0 particles, commands and query windows

- `zero.particles()` draws a static shape with Core. For animations, add `zero-particle` 0.13.0
  alongside the matching Core and call `builder.particleExtension(ZeroParticle.extension())`
  before activation. A custom `Platform` inherits a default method that rejects particle use.
  Existing plugins that do not draw particles need no new setup.
- Check commands whose Java parameters appear in a different order from their named route
  arguments. Completion and dispatch follow the route, including optional defaults.
- JDBC and MongoDB pages now use the same offset and limit window as JSON. Remove any
  application workaround that adds the query offset a second time. The page total counts only
  the window. `count()` still counts all matching rows. No schema migration is required.
  See the [0.13.0 release notes](releases/0.13.0.md).
