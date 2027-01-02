---
title: "Port an UltiTools module"
description: "Move one command first and keep the old data readable until the new path is verified."
sectionExtensions:
  database-import: zero-database
---

Pick a read-only command whose output you can compare. Identify its old entry point, permission, language keys and any saved IDs. Build the replacement under a temporary name so you can test both outputs without registering the same route twice.

Keep a restorable copy of the original plugin and its data. Do not let two writers open the same live data directory. Migrate stored records in a separate test environment.

## Plan the migration

1. Inventory the module's commands, listeners, config paths, locale files, stored IDs, services and
   integrations with the host. Keep a working copy of the original plugin, config and data.
2. Start with a [standalone Paper plugin](/docs/getting-started/installation) or an
   [existing JavaPlugin](/docs/getting-started/progressive-adoption). Keep the build
   dependency and runtime distribution aligned. Remove the host dependency only after porting every
   call that needs it.
3. Move one command, its configuration and a service. Choose one owner for the command root and its
   listeners to avoid double registration. Test on an isolated server with copied data.
4. Check behavior as both console and player. Verify permission denial, failed reloads, a normal
   stop and restart, and the stored values after restart before switching live traffic.

## Define the point of handover [#try-it]

Compare a normal call, a missing argument and a sender without permission. Repeat after a restart. Only then release the original route and assign its name to the replacement. If any check fails, leave the original in charge until the difference is explained.

## Port a greeting command

Start with the [HelloZero project](/docs/getting-started/first-plugin). Keep the
descriptor, entry class and message catalog. Replace `HelloCommand.java` with the class below and
add `GreetingConfig.java`, `GreetingService.java` and `Greeting.java` in the same directory. Each
code block is one file. The default scan discovers the command, configuration and service. The
first call to `zero.data(Greeting.class)` opens the entity table (and the store).

### HelloCommand.java

```java
package com.example.hellozero;

import dev.akinova.zero.kernel.command.annotation.Arg;
import dev.akinova.zero.kernel.command.annotation.Command;
import dev.akinova.zero.kernel.command.annotation.Subcommand;
import org.bukkit.command.CommandSender;

@Command(name = "hello", description = "Greet someone")
public final class HelloCommand {
    private final GreetingService service;

    public HelloCommand(GreetingService service) {
        this.service = service;
    }

    @Subcommand("<name>")
    public void hello(CommandSender sender, @Arg("name") String name) {
        service.greet(sender, name);
    }
}
```

### GreetingConfig.java

```java
package com.example.hellozero;

import dev.akinova.zero.kernel.config.ConfigFile;
import dev.akinova.zero.kernel.config.ConfigModel;
import dev.akinova.zero.kernel.config.Entry;

@ConfigFile("greetings.yml")
public final class GreetingConfig extends ConfigModel {
    @Entry(path = "history.enabled")
    private boolean history = false;

    public boolean history() {
        return history;
    }
}
```

### GreetingService.java

```java
package com.example.hellozero;

import dev.akinova.zero.Zero;
import dev.akinova.zero.api.text.Messages;
import dev.akinova.zero.kernel.runtime.Service;
import dev.akinova.zero.kernel.text.Arg;
import org.bukkit.command.CommandSender;

@Service
public final class GreetingService {
    private final Zero zero;
    private final GreetingConfig config;
    private final Messages messages;

    public GreetingService(Zero zero, GreetingConfig config, Messages messages) {
        this.zero = zero;
        this.config = config;
        this.messages = messages;
    }

    public void greet(CommandSender sender, String name) {
        if (config.history()) {
            zero.data(Greeting.class).save(new Greeting(name));
        }
        messages.send(sender, "hello.greeting", Arg.string("name", name));
    }
}
```

### Greeting.java

```java
package com.example.hellozero;

import dev.akinova.zero.kernel.data.Column;
import dev.akinova.zero.kernel.data.Entity;
import dev.akinova.zero.kernel.data.Table;

@Table("greetings")
public final class Greeting extends Entity<String> {
    @Column("name")
    private String name;

    public Greeting() {}

    public Greeting(String name) {
        this.name = name;
    }
}
```

### Verify the port

Build and deploy the shaded plugin to a test server. Run `hello Alex` from the console and check
the greeting. Stop the server, set `history.enabled` to `true` in
`plugins/HelloZero/greetings.yml`, restart and run the command once. After a normal stop, inspect
`plugins/HelloZero/data/greetings.json` for a row containing `Alex` and a generated ID. Use test
names only. The example appends a new row on every call with history enabled.

This example uses the default JSON store and runs `save` on the command thread, which is the global
thread. If the plugin selects Zero Database, `save` blocks and must run through
`zero.executors().async()`; copy the player id and name first, and do not touch live Bukkit objects
in the worker. See [Backends and connections](/docs/guides/data/backends).

## Port a temporary listener

UltiTools' temporary listener builds a one-shot listener for the next matching event. Zero keeps
the builder shape and adds the cleanup that UltiTools left to the caller:

```java
// UltiTools
TempListener listener = TempListener.common(PlayerInteractEvent.class)
        .filter(event -> event.getPlayer().equals(target) && event.getClickedBlock() != null)
        .eventHandler(event -> {
            event.getPlayer().sendMessage(Component.text("Block selected."));
            return true;
        })
        .build();
listener.register();
```

```java
// Zero
ZeroListener listener = zero.listener(PlayerInteractEvent.class)
        .ignoreCancelled(true)
        .filter(event -> event.getPlayer().equals(target) && event.getClickedBlock() != null)
        .expiresAfter(Ticks.ofSeconds(30))
        .eventHandler(event -> {
            event.getPlayer().sendMessage(Component.text("Block selected."));
            return true;
        })
        .build();
listener.register();
```

Differences that matter when porting:

- `TempListener.common(...)` is a static entry. Zero has no static registry: build the listener
  from the `Zero` instance (`zero.listener(...)` or an injected `Zero`) so the instance owns it.
- `register()` must run on the global thread (`ZERO-5001`). A command, a component callback or a
  synchronous event handler already does. `unregister()` and `isRegistered()` run anywhere.
- `Zero.close()` removes every listener that is still registered; a handler that returns `true` and
  an `expiresAfter(...)` deadline remove it earlier. `unregister()` is idempotent and the handle can
  be registered again. `expiresAfter` counts from `register()`; a cancelled event skipped by
  `ignoreCancelled` does not consume the deadline.
- A filter or handler that throws is logged and ignored instead of propagating into the event
  system. The listener stays registered; keep handlers defensive.
- A component implementing `Listener` is still the right choice for listeners that live as long as
  the plugin. Use the builder only for scoped interactions.

## Group a session with a resource scope

UltiTools modules often repeat the same exit code around a match or a player session: remove an
event listener, cancel a task and unregister a temporary command. Zero replaces that code with one
`ZeroScope`:

```java
ZeroScope session = zero.scope("session");
session.listen(PlayerQuitEvent.class, event -> session.close());
session.scheduler().runRepeating(Ticks.of(20), Ticks.of(20), task -> { /* ... */ });
session.command(new SessionCommand(dependencies));

// On the normal end path, on the global thread:
session.close();
```

The scope closes listeners, tasks, commands, owned values, descendant scopes and its signal graph.
Commands are existing annotated command instances, not a new closure syntax. Scope registration and
close require the global thread; on Folia submit the close through `zero.executors().global()`.
`closeWithFailures()` returns the failures instead of only logging them. See
[the resource-scope guide](/docs/guides/scopes) for the full contract.

## Move existing data

Changing imports does not migrate an UltiTools data folder or existing SQL tables. Plan a separate
export and import for each entity:

1. Export legacy rows and record the mapping from legacy IDs to `String` or `Long`, including
   references from other tables.
2. Keep an explicit ID when it must be preserved: call `entity.id(value)` before `save`, or insert
   the row through a migration or SQL script.
3. For the JSON store, run the import on the global thread into a fresh directory and compare
   counts, keys and sample queries after a restart. Keep the old folder as a backup.

### Import to SQL or MongoDB [#database-import]

Run the migrations first, then import through the repository on an
   asynchronous worker, or load the rows with a one-off migration. A database transaction makes a
   large import atomic; a JSON import is flushed table by table and is not crash-atomic across
   files.

### Verify the import

Rehearse the import on a scratch server before switching live traffic. Switching from JSON to a
   database backend or between database products does not copy data automatically.

Keep repository operations on the global thread for JSON, and off the server thread for Zero
Database. Budget for synchronous table opens, `flush()` and commit waits on JSON, and for blocking
database I/O on MySQL, PostgreSQL, SQLite or MongoDB. A JSON transaction rolls back in-memory
changes if the callback throws before commit; a disk failure during commit can leave different
files at different revisions. Stop further writes, preserve the affected files and restore from a
verified backup before retrying. For database backends the commit is the durability point and a
failed commit can leave an unknown outcome; verify data before retrying. See the
[data guide](/docs/guides/data), [Zero Database](/docs/guides/data/backends),
[migrations](/docs/guides/data/migrations) and
[storage limits](/docs/api/compatibility).

## Deliberate differences

- Module loading, UltiCloud, `/ul`, `/upm` and the UltiTools panel are not part of Zero.
- `@ConditionalOnConfig`, `@Bean`/`@Configuration`, `@ContextEntry`, `@AsyncCommand(timeout)` /
  `@RunAsync`, `@ExceptionCatch`, class-level `@CmdTarget`, conditional beans/`BeanProvider` and AOP
  proxies are not in the `0.13.0` core. Method-level sender policy is expressed by the sender
  parameter type. `@UsageLimit`, config-bound `@Cooldown(key = ...)` and config-bound
  `@Scheduled(periodKey = ...)` are supported. See the [non-goals](/docs/api/compatibility).
- JSON data writes are durable only after `flush()` or `close()`; `save()` mutates memory first.
  `zero.dataStore().transaction(tx -> ...)` commits (and flushes) when the callback returns; a table
  first opened with `zero.data(...)` inside the callback joins that transaction. With Zero Database,
  statements autocommit outside a transaction, `flush()` is a no-op, and only `commit()` makes a
  transaction durable.
- Config `@Entry` fields accept `List<T>`/`Set<T>` of the supported scalar types, and all field
  errors are reported together.
- `Entity<String>` assigns UUIDs. `Entity<Long>` assigns 1, 2, 3… per table on JSON, uses the
  database identity/auto-increment on SQL and the `zero_counters` sequence on MongoDB.
- JSON equality conditions can use a lazy index, and a `key = true` column also enforces uniqueness
  in memory. With Zero Database, constraints and indexes come from the migrations, and a violation
  surfaces as `ZERO-3111`.
- A custom `CommandInstaller` must implement `register(Object)` since `0.10.0`; activation
  `install(List)` remains one-shot. See the [upgrade ledger](/docs/migration/upgrade).
- Public API changes are listed in the [0.13.0 release notes](/docs/migration/changes)
  and the [changelog](/docs/migration/changes).

## Before and after

The table maps the UltiTools surface used by the original modules to Zero `0.13.0`. Rows are
grouped loosely by concern; several Zero features have no direct UltiTools equivalent and are
covered in the notes after the table.

| UltiTools | Zero `0.13.0` |
| --- | --- |
| `UltiToolsPlugin` / `@UltiToolsModule` | Extend `ZeroPlugin` for automatic scanning and shutdown; on a plain `JavaPlugin` use `Zero.builder(this, PaperPlatform.create(this))` (or implement `PlatformFactory` and keep `Zero.builder(this)`). |
| `UltiToolsAPI.connect(this)` | No connection; one `Zero` instance per plugin. |
| `@Service` / `@Component` / `@Autowired` | Same names in `dev.akinova.zero.kernel.runtime`. |
| `@CmdExecutor` / `@CmdMapping` / `@CmdParam` | `@Command` / `@Subcommand` / `@Arg`. |
| `@CmdSender` / `@CmdTarget(PLAYER/CONSOLE/BOTH)` / `@CmdMapping(requireOp = true)` | Optional `@Sender`; the sender is inferred from the `CommandSender` parameter type (`Player`, `ConsoleCommandSender`, `CommandSender`); `@Subcommand(value = "reload", requireOp = true)` for an operator-only route. Class-level target policy is not mirrored. |
| `@CmdCD(seconds)` / `@CmdCD(config = X.class, key = "cooldowns.buy")` | `@Cooldown(seconds)` or `@Cooldown(key = "cooldowns.buy")` plus `builder.cooldown("cooldowns.buy", () -> config.buyCooldown())`. The provider is read on every invocation that reaches the cooldown check, so reloads apply immediately; a value of zero or less disables the cooldown. |
| `@UsageLimit(SENDER/ALL)` | `@UsageLimit(UsageLimit.Scope.SENDER)` or `@UsageLimit(UsageLimit.Scope.ALL)`. A concurrent invocation is refused non-blockingly; the console is always included and the guard is released on return, throw or asynchronous completion. |
| `@CmdSuggest` | `ZeroBuilder.suggestion(key, provider)` plus `@Arg(suggest = "key")`. Annotation scanning for suggestions is not mirrored; the explicit provider is the supported form. |
| `@ConfigEntity` / `@ConfigEntry` | `@ConfigFile` / `@Entry`. |
| `@ConfigConverterFor` | `ZeroBuilder.converter(MyType.class, new MyConverter())`; the converter applies to scalar fields and to collection elements. |
| `ConfigEntity.save()` | `ConfigModel.save()`; validation runs first and comments/unknown keys survive. |
| `plugin.getConfig(Class)` | `zero.config(Class)`. |
| `ConfigChangeListener` / `onConfigReload` | No listener registry; override `ConfigModel.onReload()`. The hook runs after the new snapshot is installed. |
| `@Scheduled` | Same annotation; `periodKey` / `delayKey` resolve through `ZeroBuilder.scheduleTicks(key, zero -> ...)`. `zero.reload()` re-resolves and restarts key-bound tasks with a fresh delay; a failing provider keeps the previous schedule and records a diagnostic. |
| `@PlayerCache` | Same annotation for `Map<UUID, ?>`, `Set<UUID>` and `Map<?, UUID>`. Entries are memory-only and purged on quit; `saveBeforeRemove` stays out because persistence belongs to the data slice. `AutoCloseable` removed values are closed after the purge; on Folia the runtime hands the purge to the global context first. |
| `BaseDataEntity<String>` | `Entity<String>` (or `Entity<Long>` for generated long ids). `save` keeps an explicit id; JSON auto-increments from the highest existing id, SQL uses database identity/auto-increment, and MongoDB uses the `zero_counters` sequence. |
| `DataOperator<T>` | `Repository<T, ID>` through `zero.data(Class)`; the same CRUD, query and transaction methods. |
| `Query.eq/ne/gt/lt/gte/lte/in` | Fluent `repository.query().where("col").eq(value)` / `.and("col").gt(value)`; the value API is `Query.Op` on `Query.where(column, op, value)` / `Query.and(...)`. `first()` maps to `Repository.findFirst(query)`, `exists()` to `exists(query)`. Null checks are `isNull()` / `isNotNull()` on the builder and `Query.Op.IS_NULL` / `IS_NOT_NULL` on `Query`. |
| `Query.like(column, value)` (`START`/`END`/`CONTAINS`) | `like("value%")`, `like("%value")` or `like("%value%")` (or `Query.Op.LIKE` with the same pattern). Matching is case-insensitive; `%` matches any sequence and `_` one character; there is no escape syntax. |
| `Query.orderByDesc(column)` / `Query.limit(n)` / `Query.offset(n)` | The same methods on `Query`, or `.orderByDesc(...)` / `.limit(...)` / `.offset(...)` on the fluent builder. Filtering and ordering happen before the window; `count`/`exists` ignore the window, `page` pages inside it. |
| `DataOperator#transaction(Callable<R>)` | `zero.dataStore().transactionReturning(tx -> ...)`; `transaction(Consumer)` remains a separate method because an expression lambda is ambiguous between the two. |
| `TransactionManager` / `@Transactional` | `zero.dataStore().transaction(tx -> ...)` with explicit boundaries. AOP proxies are not in the core. With Zero Database the transaction also runs off the main thread, is bound to the opening thread and cannot nest. |
| SQLite/MySQL storage | Add `dev.akinova:zero-database`, supply a `DataSource` (or `MongoClient`) and select it with `ZeroBuilder.dataBackend(...)`. SQLite, MySQL, PostgreSQL and MongoDB are supported; drivers and pools stay with the plugin. Schema changes are explicit `@Migration` classes, never entity-driven DDL. All database I/O is off-main (`ZERO-3107`). See [Zero Database](/docs/guides/data/backends). |
| `ItemStackUtils.serialize/deserialize` | `Items.encode`, `encodeAll`, `decode` and `decodeAll`. |
| `Menu` click-type callbacks | `Button.of(icon, (player, kind) -> ...)`. |
| `SlotUtils.toSlotIndex(row, col)` / declarative grid placement | `Menu.Builder.button(row, column, ...)` and `fillBorder(...)`. The declarative grid layer is not mirrored. |
| `ItemSpec.Builder#data(Valued)` / `data(NonValued)` | The same methods; components are applied on every render but stay out of the JSON snapshot. |
| `ItemSpec.Builder#glint` / `tooltipHidden` / `hiddenInTooltip` | `glint(Boolean)`, `tooltipHidden(boolean)` and `hiddenComponents(...)`; the typed fields are snapshot-safe. |
| `ItemSpec.Builder#amount` (1..64) | `amount(int)`, now 1..99 like `minecraft:max_stack_size`. |
| `ItemSpec.Builder#remove(...)` | `remove(DataComponentType)` for `unsetData`, or `reset(DataComponentType)` for `resetData`. |
| `ItemSpec` value equality | `equals` / `hashCode` compare every attribute, including text templates. |
| Persisted markers `marker(NamespacedKey, PersistentDataType, value)` | `Pdc.Key.of(plugin, name, PersistentDataType)` with `Pdc.of` / `Pdc.View.of` on item stacks, entities/players, tile states, chunks and worlds; `Pdc.Json` encodes and decodes the plugin's values for storage. Item data components remain the item contract (ADR-0023, ADR-0028). |
| `Menu#refresh` | `zero.ui().update(player, menu)`; the row count must match, and a title change reopens the menu. |
| A click that refreshes the menu | `Button.refresh(icon, player -> zero.ui().update(player, next))`; `Button.of` still closes first. |
| Paginated inventory | `PagedMenu.builder(title, rows, entries)`; the last row is reserved for navigation. |
| `Menu.Builder.fill(...)` | The same method; fill buttons are inert and keep the menu open. `fillBorder` wins the perimeter when combined with `fill`. |
| Menu close/cleanup callback | `Menu.Builder.onClose(Consumer<Player>)`. |
| Form cancel handling | `Form.Builder.onCancel(Consumer<Player>)`. |
| Session inspection | `zero.ui().isOpen(player)` / `current(player)`. |
| `Messages` / `MessageKey` / `Text` / `Arg` | Same names under `dev.akinova.zero.*`; `Text.of(key, args...)` carries deferred arguments. |
| `Messages.forEachRecipient` / `sendActionBar` | Same methods. |
| `Messages#isDefined(MessageKey, Locale)` | `messages.has(key)` / `has(path)` (any loaded locale); `has(key, audience)` and `has(key, locale)` also perform the locale-aware check. |
| `NotificationService#sendTitleNotification` / `sendSubTitleNotification` | `messages.sendTitle(audience, title, subtitle, fadeIn, stay, fadeOut, args...)` with two `Text` values and three `Duration`s. |
| `NotificationService#sendBossBarNotification` | Not in the core; use `Audience#showBossBar` directly. |
| `LocaleResolver` | `api.text.LocaleResolver`, installed through `ZeroBuilder.localeResolver(...)`. |
| `UltiToolsAPI.reload(this)` / `ReloadReport` | `zero.reload()` returns `api.runtime.ReloadReport` and aggregates per-model failures; key-bound schedules re-resolve after reload. |
| `Players.all()` / `Players.online()` | `zero.selection().onlinePlayers()`; `all()` was a synonym and is not mirrored. |
| `Players.near(location, radius)` / `Players.withPermission(node)` | `selection.playersNear(location, radius)` / `selection.playersWithPermission(node)`. |
| `Players.of(uuid)` / `Entities.of(uuid)` | `selection.player(uuid)` / `selection.entity(uuid)`; check `isPresent()` before acting on the live handle. |
| `Entities.near(location, radius)` / `Entities.type(type)` / `Entities.inWorld(world)` | `selection.entitiesNear(location, radius)` / `selection.entitiesOfType(type)` / `selection.entitiesInWorld(world)`. |
| `Chunks.inRadius(location, radius)` | `selection.loadedChunksNear(location, radius)`; only loaded chunks are selected. |
| `Selection` / `LiveSelection` / `SnapshotSelection` / `SingleSelection` / `Handle` / `ReadOnlyProperty` / `NumericProperty` | Same names under `dev.akinova.zero.api.runtime.selection`. Live selection runs on the global thread; a snapshot freezes membership. Copy UUIDs or plain values before handing work to another thread. |
| `@EventListener` | `@Component` plus `Listener` for listeners that live as long as the plugin. |
| `TempListener.common(Event.class)` / `SimpleTempListener` | `zero.listener(Event.class)` / `ZeroListener.Builder`; there is no static registry, the owning `Zero` instance tracks the listener and removes it at close. |
| Folia `Bukkit.getScheduler()` / manual `RegionScheduler` / `EntityScheduler` branching | `zero.executors().global()` / `async()` / `region(location)` / `entity(entity)`; `Execution.thenOn(...)` returns to the owning context. `Scheduler` keeps its global/async surface, and `Handle#execute` covers a resolved player or entity handle. |
| `EconomyUtils` / `TeleportService` / `EmailService` | Keep domain logic in your plugin. See the [cookbook](/docs/examples). |

Two notes on rows that are easy to miss:

- **Runtime commands.** Zero `0.13.0` can install a command after activation. Mark the class
  `@Command(runtimeOnly = true)` so the activation scan skips it, construct it with its
  dependencies, then call `zero.scope("session").command(instance)`. Closing the scope removes the
  command and refreshes online command trees. `CommandInstaller.register(Object)` is the
  lower-level platform seam; custom installer implementations must add that method.
- **Database schema.** Modules that relied on automatic SQL table creation or synchronization must
  write explicit `@Migration` classes and run `database.migrations().scan(...).run()` from an
  asynchronous startup task. Zero never derives tables from entity classes and never auto-runs
  migrations. See [Explicit migrations](/docs/guides/data/migrations) and
  [Transactions and limits](/docs/guides/data/limits).

Inject `SelectionService` or call `zero.selection()`. Evaluate live selections on the global
thread to avoid `ZERO-5005`. A snapshot freezes membership. Copy the UUIDs or other immutable
values you need before handing work to another thread. A snapshot containing a Bukkit object does
not transfer ownership of that object. See [Selection](/docs/guides/selection).

## Check the result

Compare a successful call, a rejected call and a restart on both plugins. Check record counts and representative IDs after importing into a copy.

**Related pages** · [Add Zero to a JavaPlugin](/docs/getting-started/progressive-adoption) · [Test a plugin](/docs/guides/testing)
