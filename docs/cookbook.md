# Cookbook

Focused recipes for common plugin tasks on Zero 0.11.0. Each recipe is a fragment that assumes the
declarations shown earlier in the same section, plus the services, players and domain objects named
in the snippet. For a complete project with imports, resources and a build, start from the
[sample plugin](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/README.md) or the [quick start](quickstart.md).

## Example projects

| Project | What it gives you |
| --- | --- |
| [Sample plugin](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/README.md) | Zero Demo: scan discovery, commands, typed config, JSON tables, menus, items and scheduling in one runnable Paper plugin. |
| [Plain JavaPlugin sample](https://github.com/qianmo2233/Zero/blob/main/examples/zero-plain/README.md) | The same building blocks with explicit declarations on an ordinary `JavaPlugin`: one command and one config, no scan. |
| [Paper libraries sample](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo-libraries/README.md) | A minimal plugin whose `plugin.yml` lets Paper resolve Zero before load. |

> **Before you copy.** Recipes are numbered (for example 4.2) so you can point to one in review. Put
> each public top-level class in its own file, keep route methods in an `@Command` class, and make
> builder calls before `enable()`. The command annotation `@Arg` and the message placeholder `Arg`
> share a name, so qualify one when both appear in a file. Run live server state and, with the
> default JSON store, repository work on the global thread; a database backend rejects repository
> calls on the main thread. Review
> [Folia and regions](../website/content/docs/en/%28latest%29/zero-core/advanced/folia-and-regions.mdx)
> before deploying player or world code to Folia.

## Recipe map

| Area | Recipes | Guides |
| --- | --- | --- |
| **1. Entry and commands** | [Adopt an existing JavaPlugin](#11-adopt-zero-on-an-existing-javaplugin-adopt-javaplugin) · [Typed arguments and suggestions](#12-command-with-typed-arguments-and-suggestions-typed-args) · [Reset a cooldown](#13-reset-a-cooldown-from-a-command-reset-cooldown) | [Commands](../website/content/docs/en/%28latest%29/zero-core/guides/commands.mdx) · [Progressive adoption](../website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx) |
| **2. Configuration and timing** | [Reload hooks](#21-react-after-a-configuration-reload-reload-hooks) · [Config-bound cooldown](#22-config-bound-cooldown-config-cooldown) · [Config-bound schedule](#23-tune-a-schedule-from-configuration-config-schedule) · [Save runtime settings](#24-save-runtime-settings-save-settings) | [Configuration](../website/content/docs/en/%28latest%29/zero-core/guides/configuration.mdx) · [Scheduling](../website/content/docs/en/%28latest%29/zero-core/guides/scheduling.mdx) |
| **3. Menus and dialogs** | [Paginated menu](#31-paginated-menu-without-flicker-paged-menu) · [Close cleanup](#32-clean-up-when-a-menu-closes-menu-close) · [Form](#33-collect-typed-input-with-a-form-form) | [Menus and dialogs](../website/content/docs/en/%28latest%29/zero-core/guides/menus-and-dialogs.mdx) |
| **4. Messages and items** | [Data components](#41-data-components-glint-and-tooltips-data-components) · [Persist a stack](#42-persist-an-item-stack-persist-stack) · [Typed PDC](#43-typed-persistent-data-with-pdc-typed-pdc) | [Messages](../website/content/docs/en/%28latest%29/zero-core/guides/messages.mdx) · [Items](../website/content/docs/en/%28latest%29/zero-core/guides/items.mdx) |
| **5. Repositories and queries** | [Internal wallet](#51-economy-with-an-internal-wallet-wallet) · [Offline mail](#52-mail-and-offline-delivery-mail) · [Multi-table transaction](#53-multi-table-write-with-rollback-transaction) · [Query and QueryBuilder](#54-query-rows-with-query-and-querybuilder-queries) · [Database backend](#55-switch-to-a-sql-or-mongodb-backend-database-backend) | [Data](../website/content/docs/en/%28latest%29/zero-core/guides/data.mdx) · [Fluent queries](database.md) · [Zero Database](../website/content/docs/en/%28latest%29/zero-database/index.mdx) |
| **6. Player state and background work** | [Selection](#61-select-nearby-players-or-entities-selection) · [Child scope](#62-per-player-state-with-a-child-scope-child-scope) · [Async file load](#63-load-data-without-blocking-the-server-async-load) · [Return to the player](#64-load-once-then-return-to-the-players-context-return-to-player) · [ZeroScope session](#65-own-a-session-with-zeroscope-zeroscope-session) | [Selection](../website/content/docs/en/%28latest%29/zero-core/guides/selection.mdx) · [Signals](../website/content/docs/en/%28latest%29/zero-core/guides/signals.mdx) · [Resource scopes](../website/content/docs/en/%28latest%29/zero-core/guides/scopes.mdx) · [Execution](../website/content/docs/en/%28latest%29/zero-core/api-reference/execution.mdx) |

## 1. Plugin entry and commands [#entry-commands]

Sender inference, route syntax, permissions, usage limits, cooldowns and error receipts are covered
in [Commands](../website/content/docs/en/%28latest%29/zero-core/guides/commands.mdx).

### 1.1 Adopt Zero on an existing JavaPlugin [#adopt-javaplugin]

Keep your superclass and declare only what Zero should manage. Pass the platform with
`PaperPlatform.create(this)`; a plugin that implements `PlatformFactory` can keep the one-argument
builder. This example assumes the plugin bundles `messages/en.yml`.

```java
public class MyPlugin extends JavaPlugin {
    private Zero zero;

    @Override
    public void onEnable() {
        saveResource("messages/en.yml", false);
        zero = Zero.builder(this, PaperPlatform.create(this))
                .config(ShopConfig.class)
                .command(ShopCommand.class)
                .enable();
    }

    @Override
    public void onDisable() {
        if (zero != null) {
            zero.close();
            zero = null;
        }
    }
}
```

Installing a command initializes the message catalog during activation; the UI and data store stay
unopened until first use. Add `.component(...)` for one service or `.scan("com.example.shop")` to
discover a package. The catalog is read from the plugin data folder at runtime, so copy it before
activation; see [progressive adoption](../website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx).

### 1.2 Command with typed arguments and suggestions [#typed-args]

```java
@Subcommand(value = "give <player> <item> [amount]", permission = "shop.give")
public void give(
        Player sender,
        @Arg(value = "player", suggest = "players") Player target,
        @Arg(value = "item", suggest = "materials") Material item,
        @Arg(value = "amount", defaultValue = "1") int amount) {
    if (!item.isItem() || item.isAir() || amount < 1 || amount > item.getMaxStackSize()) {
        sender.sendMessage("Choose a valid item and stack size.");
        return;
    }
    var leftovers = target.getInventory().addItem(new ItemStack(item, amount));
    sender.sendMessage(leftovers.isEmpty() ? "Delivered" : "Some items did not fit");
}
```

The parameter type selects the sender (`Player`, `ConsoleCommandSender` or `CommandSender`); `@Arg`
marks a target argument and `suggest` only completes input, so keep permission and value checks in
the method. `players`, `worlds`, `materials` and `booleans` are built-in keys; register a custom one
with `builder.suggestion("homes", provider)`. A `defaultValue` is source text parsed by the same
parser. Handle a partial inventory insertion before charging.

### 1.3 Reset a cooldown from a command [#reset-cooldown]

`@Cooldown` has a literal form (`@Cooldown(3)`, three seconds) and a keyed form backed by
`builder.cooldown(...)`. Neither has a per-player reset, so keep the timer in the command class when
operators must clear one player's timer.

```java
private final Map<UUID, Long> lastUse = new ConcurrentHashMap<>();

@Subcommand("claim")
public void claim(Player player) {
    long now = System.nanoTime();
    UUID id = player.getUniqueId();
    Long previous = lastUse.get(id);
    if (previous != null && now - previous < Duration.ofSeconds(30).toNanos()) {
        player.sendMessage("Please wait before claiming again.");
        return;
    }
    lastUse.put(id, now);
    player.sendMessage("Claim accepted");
}

@Subcommand(value = "reset <player>", permission = "shop.cooldown.reset")
public void reset(CommandSender sender, @Arg("player") Player target) {
    lastUse.remove(target.getUniqueId());
    sender.sendMessage("Cooldown cleared");
}
```

`ConcurrentHashMap` keeps the map safe when Folia region threads run commands concurrently. Entries
survive a reconnect within the same runtime and disappear on restart; periodically drop expired
entries or move the map to a service with a retention policy.

## 2. Configuration and timing [#configuration-timing]

Field types, constraints, custom `ConfigConverter` types, multiple files and YAML write-back are in
[Configuration](../website/content/docs/en/%28latest%29/zero-core/guides/configuration.mdx); tick
scheduling is in
[Scheduling](../website/content/docs/en/%28latest%29/zero-core/guides/scheduling.mdx), and event
listeners are in
[Listeners](../website/content/docs/en/%28latest%29/zero-core/guides/listeners.mdx).

### 2.1 React after a configuration reload [#reload-hooks]

`onBound()` runs once after the first file read; `onReload()` runs after every successful reload with
the new values already installed. Use them to rebuild derived state that commands and components
then inject.

```java
@ConfigFile("config.yml")
public final class ShopConfig extends ConfigModel {
    @Entry(path = "shop.title") private String title = "Shop";
    @Entry(path = "shop.enabled") private boolean enabled = true;
    @Entry(path = "shop.cooldown") private int cooldown = 5;
    @Entry(path = "shop.period") @Range(min = 1) private int period = 200;
    private Text caption;

    @Override
    protected void onBound() { refreshCaption(); }

    @Override
    protected void onReload() { refreshCaption(); }

    private void refreshCaption() { caption = Text.plain(title.strip()); }

    public Text caption() { return caption; }
    public boolean enabled() { return enabled; }
    public void enabled(boolean value) { enabled = value; }
    public int buyCooldown() { return cooldown; }
    public int restockTicks() { return period; }
}
```

The file is `plugins/<PluginName>/config.yml`; declare the model with `builder.config(...)` or scan
its package. Lists and sets convert element by element and missing ones are appended as YAML block
sequences. A failed reload keeps the previous values; if `onReload()` throws, the new values stay
installed and the report records the failure.

### 2.2 Config-bound cooldown [#config-cooldown]

Register the provider in `ZeroPlugin.configure`. The lambda runs on each invocation that reaches the
cooldown check, so the bound model is available then even though `zero()` is not available during
`configure` itself.

```java
builder.cooldown("cooldowns.buy", () -> zero().config(ShopConfig.class).buyCooldown());
```

```java
@Subcommand("buy <item>")
@Cooldown(key = "cooldowns.buy")
public void buy(Player player, @Arg("item") Material item) {
    player.sendMessage("Selected " + item.name());
}
```

The provider is read after argument binding and usage-limit checks. It returns seconds; zero or less
disables the check for that invocation, and a provider exception rejects the command with
`command.error`. A literal `@Cooldown(3)` is simpler when the duration is fixed.

### 2.3 Tune a schedule from configuration [#config-schedule]

The provider receives the activating `Zero` instance, so it can read a bound model before
`onZeroEnabled` runs.

```java
// Inside ZeroPlugin.configure(ZeroBuilder builder).
builder.scheduleTicks("shop.restock", zero -> zero.config(ShopConfig.class).restockTicks());
```

```java
@Component
public final class Restock {
    private int stock;

    @Scheduled(delay = 20, periodKey = "shop.restock")
    void tick() { stock = Math.min(stock + 1, 64); }
}
```

Declare the configuration and component by scan or explicitly. `@Scheduled` needs exactly one of
`period`/`periodKey`; `delay` and `delayKey` cannot both be set. A period provider that returns zero
or less fails activation; a negative delay result becomes zero. `Zero.reload()` resolves providers
again and restarts key-bound tasks from phase zero; a failing provider keeps the previous schedule
and adds a diagnostic to the report.

### 2.4 Save runtime settings [#save-settings]

A bound model is a live object: change fields through its setters, then call `save()` to validate
and write the file.

```java
ShopConfig config = zero.config(ShopConfig.class);
config.enabled(false);
config.save();
```

`save()` validates every field, replaces values in place (comments and unknown keys survive) and
appends missing keys. On a validation or write failure it throws and restores the fields to the last
successful bind or reload, so a rejected edit never stays in memory. `zero.reload()` re-reads every
bound model, reloads the catalog and restarts key-bound tasks:

```java
ReloadReport report = zero.reload();
report.failures().forEach(failure -> zero.logger().warning(failure.format()));
```

The report lists config and schedule failures; missing message keys are logged separately by the
catalog.

## 3. Menus and dialogs [#menus-dialogs]

Slots, the click pipeline, update semantics, close hooks and dialog behaviour are in
[Menus and dialogs](../website/content/docs/en/%28latest%29/zero-core/guides/menus-and-dialogs.mdx).
Menus need the global thread; dialogs need a live Paper dialog registry. For a dynamic title with a
row/column grid and filled border, see
[HomeCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/HomeCommand.java); the
guide covers `ClickKind`, `Button.refresh`, `Confirm` and `Notice`.

### 3.1 Paginated menu without flicker [#paged-menu]

```java
List<Material> items = Arrays.stream(Material.values())
        .filter(material -> material.isItem() && !material.isAir())
        .toList();
PagedMenu<Material> shop = PagedMenu.builder(Text.key(messages.key("shop.title")), 6, items)
        .icon(material -> Items.builder(material).name(Text.plain(material.name())).build())
        .onSelect((viewer, material) -> viewer.sendMessage(material.name()))
        .build();
shop.open(zero.ui(), player, 0);
```

`PagedMenu` re-renders the open inventory in place. Rows are 2 to 6 and the last row is reserved for
navigation: the first and last slots by default, or the slots given to `previous(slot, icon)` and
`next(slot, icon)` (use distinct slots). Pages are clamped, an empty list keeps one empty page and a
single page has no arrows. `onSelect` runs after the menu closes, like `Button.of`, and `onClose`
runs once for the whole paged session. See
[ShopCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/ShopCommand.java).

### 3.2 Clean up when a menu closes [#menu-close]

```java
Menu menu = Menu.builder(Text.plain("Shop"), 6)
        .button(49, Button.of(closeIcon, viewer -> viewer.sendMessage("Closed")))
        .onClose(viewer -> sessions.remove(viewer.getUniqueId()))
        .build();
zero.ui().open(player, menu);
```

`onClose` runs once per session when the inventory closes, the player quits, `close`/`open` replaces
it, a size-changing `update` replaces it, or Zero shuts down. It does not run for a same-size
`update`. A `Button.of` click closes the menu first, so the hook runs before the click action.
Because `update` replaces the stored menu value, keep `onClose` on every menu you pass to `update`.
After `Zero.close()`, new UI interactions fail with `ZERO-5002`.

### 3.3 Collect typed input with a form [#form]

```java
Form form = Form.builder(Text.plain("Configure"))
        .text("name", Text.plain("Name"), true)
        .toggle("enabled", Text.plain("Enabled"), true)
        .number("amount", Text.plain("Amount"), 1, 64, 1, 8)
        .choice("mode", Text.plain("Mode"), List.of(
                new Form.Option("buy", Text.plain("Buy")),
                new Form.Option("sell", Text.plain("Sell"))), "buy")
        .onSubmit(answers -> {
            boolean enabled = Boolean.parseBoolean(answers.get("enabled"));
            int amount = Integer.parseInt(answers.get("amount"));
            String mode = answers.get("mode");
            player.sendMessage(answers.get("name") + " " + mode + " " + amount + " " + enabled);
        })
        .build();
zero.ui().form(player, form);
```

Answers arrive as `Map<String, String>`. Toggles produce `"true"`/`"false"`, choices return the option
ID, and a blank required text field re-prompts instead of cancelling. Whole numbers have no trailing
`.0`, while decimal steps keep the shortest decimal text (`0.1` stays `0.1`), so use
`Double.parseDouble` for fractional steps and validate the range. `onCancel` runs for the cancel
button; Escape does not dismiss the form. `Confirm`, `Notice` and the dialog fallback (`ZERO-5008`)
are covered in the guide.

## 4. Messages and items [#messages-items]

Locale resolution, titles and action bars are in
[Messages](../website/content/docs/en/%28latest%29/zero-core/guides/messages.mdx); item rendering,
snapshots, components, markers and PDC in
[Items](../website/content/docs/en/%28latest%29/zero-core/guides/items.mdx).

### 4.1 Data components, glint and tooltips [#data-components]

```java
ItemSpec blade = Items.builder(Material.DIAMOND_SWORD)
        .name(Text.parsed("<gold>Blade"))
        .enchant(Enchantment.SHARPNESS, 5)
        .glint(true)
        .tooltipHidden(false)
        .addHiddenComponent(DataComponentTypes.ATTRIBUTE_MODIFIERS)
        .customModelDataComponent(CustomModelData.customModelData().addString("blade").build())
        .remove(DataComponentTypes.UNBREAKABLE)
        .build();

ItemStack stack = zero.items().render(blade, player);
ItemSpec restored = Items.read(stack, ItemMarker.forPlugin(zero.plugin())).orElseThrow();
```

Typed fields — glint, enchantments, tooltip hiding, hidden components and modern custom model data —
are snapshot-safe and come back from `Items.read`. `component(...)` and `flag(...)` cover the small
controlled allowlist (max stack, max damage, damage, glint override, item model, tooltip style,
unbreakable); `remove(...)` maps to `unsetData`, `reset(...)` to `resetData`, and both run last.
`glow()` is shorthand for `glint(true)` and sets `enchantment_glint_override`, not a hidden
enchantment.

> **Raw components are render-only.** `data(...)` values reach the rendered stack but stay out of
> the JSON snapshot, so `Items.read` does not return them; use them outside the allowlist, for
> example `.data(DataComponentTypes.RARITY, ItemRarity.EPIC)`. The snapshot carries `"version": 1`,
> validates known fields strictly, caps nesting at 64 levels and input at 1 MiB, and rejects
> non-item materials such as `AIR`. Render items on the global thread.

### 4.2 Persist an item stack [#persist-stack]

```java
@Table("kits")
public final class Kit extends Entity<String> {
    @Column("icon") private String icon;

    public Kit() {}

    public Kit(String owner, ItemStack stack) {
        id(owner);
        icon = Items.encode(stack);
    }

    public ItemStack icon() { return Items.decode(icon); }
}
```

```java
Repository<Kit, String> kits = zero.data(Kit.class);
String owner = player.getUniqueId().toString();
kits.save(new Kit(owner, stack));
ItemStack restored = kits.find(owner).orElseThrow().icon();
```

Using the owner's UUID string as the ID keeps one row per player: `save` replaces it. `Items.encode`
stores Paper's versioned NBT as Base64 and `decode` throws `IllegalArgumentException` for invalid
data. `encodeAll`/`decodeAll` preserve inventory order and empty slots; `isEncoded` only checks that
one string decodes. Treat the encoded text as opaque persisted data.

### 4.3 Typed persistent data with Pdc [#typed-pdc]

`Pdc` stores plugin-namespaced values with their `PersistentDataType`. Keep keys as constants.

```java
@Component
public final class KillBoard {
    private final Pdc.Key<Integer> kills;

    public KillBoard(Zero zero) {
        this.kills = Pdc.Key.of(zero.plugin(), "kills", PersistentDataType.INTEGER);
    }

    public void record(Player player) {
        Pdc data = Pdc.of(player);
        int next = data.get(kills).orElse(0) + 1;
        data.set(kills, next);
        player.sendMessage("Kills: " + next);
    }
}
```

The same API covers items, tile states, chunks and worlds, and can transfer plugin data as JSON:

```java
Pdc.Key<String> owner = Pdc.Key.of(zero.plugin(), "owner", PersistentDataType.STRING);
Pdc.of(prize).set(owner, player.getUniqueId().toString());
String restored = Pdc.View.of(prize).get(owner).orElse("");

Pdc.View view = Pdc.View.of(tileState);
String backup = Pdc.Json.encode(zero.plugin(), view);
Pdc.Json.decode(zero.plugin(), backup, Pdc.of(prize));
```

`Pdc.of(holder)` is writable and `Pdc.View.of(holder)` read-only; holders are `ItemStack`, `Entity`
(including `Player`), `TileState`, `Chunk` and `World`. Reads return empty for an absent, differently
typed or unreadable value. Item writes commit metadata once, and an item without metadata rejects
writes; tile-state writes call `update()` once. `Pdc.Json.encode` exports only your plugin's
namespace in the version 1 `entries` format; `decode` validates the whole document before replacing
your top-level keys. `Pdc` does not hop threads or check ownership, so use the holder's thread.

## 5. Repositories, queries and transactions [#repositories]

Repository contracts, indexes, transactions, capacity and schema changes are in
[Data](../website/content/docs/en/%28latest%29/zero-core/guides/data.mdx), the staged query builder in
[Fluent queries](database.md), and SQL/MongoDB backends in [Zero Database](../website/content/docs/en/%28latest%29/zero-database/index.mdx). With
the default JSON store, repository calls and transactions run on the global thread.

### 5.1 Economy with an internal wallet [#wallet]

```java
@Table("wallet")
public final class Wallet extends Entity<String> {
    @Column("balance") private long balance;

    public Wallet() {}

    public Wallet(String playerId, long balance) {
        id(playerId);
        this.balance = balance;
    }

    public long balance() { return balance; }
}
```

```java
Repository<Wallet, String> wallets = zero.data(Wallet.class);
long balance = wallets.find(playerId).map(Wallet::balance).orElse(0L);
```

Store integer minor units to avoid rounding errors; integrate Vault or another economy plugin if you
need one. Repository reads return live entities: build a replacement with the same ID and save it
instead of mutating a returned object, which can leave an index pointing at the old value. A missing
row reads as zero here; create the wallet before the first debit.

### 5.2 Mail and offline delivery [#mail]

```java
@Table("mail")
public final class Mail extends Entity<String> {
    @Column("recipient") private String recipient;
    @Column("body") private String body;

    public Mail() {}

    public Mail(String recipient, String body) {
        this.recipient = recipient;
        this.body = body;
    }

    public String body() { return body; }
}
```

A managed component that implements `Listener` and injects `Zero` delivers queued messages on join:

```java
@EventHandler
public void onJoin(PlayerJoinEvent event) {
    Player player = event.getPlayer();
    Repository<Mail, String> mail = zero.data(Mail.class);
    for (Mail row : mail.query(Query.where("recipient", player.getUniqueId().toString()))) {
        player.sendMessage(row.body());
        mail.delete(row.id());
    }
}
```

The query returns a snapshot list, so deleting rows while iterating is safe. A crash between sending
and deleting can duplicate a message; for valuable rewards, record a stable claim ID and check it
before granting.

### 5.3 Multi-table write with rollback [#transaction]

The wallet and mail tables belong to the same store. With the default JSON store, record the debit
and the receipt together on the global thread. Here `playerId` is a UUID string and `price` is a
positive amount in minor units.

```java
Repository<Wallet, String> wallets = zero.data(Wallet.class);
zero.dataStore().transaction(tx -> {
    Wallet wallet = wallets.find(playerId).orElseThrow();
    if (price <= 0 || wallet.balance() < price) {
        throw new IllegalArgumentException("Invalid amount or insufficient balance");
    }
    wallets.save(new Wallet(playerId, wallet.balance() - price));
    Repository<Mail, String> mail = zero.data(Mail.class);
    mail.save(new Mail(playerId, "Payment received: " + price));
});
```

A table first opened inside the callback joins the transaction. Throwing restores the in-memory
snapshots; re-fetch rows after a rollback because the store restores fresh instances. Commit waits
for a flush that drains on the calling thread, so a global-thread command or event needs no
scheduler heartbeat, and only touched tables are rewritten. Transactions cannot be nested. A crash or
disk failure during commit can still leave some files persisted and others pending, and a
transaction cannot undo an external payment or a sent message. See
[persistence and recovery](https://github.com/qianmo2233/Zero/blob/main/COMPATIBILITY.md#6-persistence-and-capacity-json-default-optional-database-backends).

### 5.4 Query rows with Query and QueryBuilder [#queries]

```java
Repository<Order, String> orders = zero.data(Order.class);
List<Order> largeOrders = orders.query(
        Query.where("amount", Query.Op.GREATER_OR_EQUAL, 10)
                .and("item", Query.Op.IN, List.of("DIAMOND", "EMERALD"))
                .orderByDesc("amount"));
```

`Query` is immutable and AND-only. The first equality condition narrows candidates through an index;
without equality the table is scanned. Operators are `EQUAL`, `NOT_EQUAL`, `GREATER`,
`GREATER_OR_EQUAL`, `LESS`, `LESS_OR_EQUAL`, `IN` (non-empty collection) and `LIKE` (case-insensitive
strings with `%` and `_`); a stored `null` never matches a range operator, and values are validated
against the column type. `offset`/`limit` apply after filtering and ordering; `findFirst(query)`
honors the window while `count(query)` and `exists(query)` ignore it. `Order` is declared in
[Data](../website/content/docs/en/%28latest%29/zero-core/guides/data.mdx). `Repository.query()`
offers the same filters as an immutable staged builder that also works with database backends:

```java
List<Order> page = orders.query()
        .where("player_id").eq(playerId)
        .and("amount").gte(10)
        .and("item").in(List.of("DIAMOND", "EMERALD"))
        .orderByDesc("amount")
        .offset(0)
        .limit(20)
        .list();

Optional<Order> largest = orders.query()
        .where("player_id").eq(playerId)
        .orderByDesc("amount")
        .first();

long count = orders.query().where("player_id").eq(playerId).count();
int removed = orders.query().where("item").eq("DIAMOND").and("amount").lte(0).delete();
```

Comparisons are `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `like`, `in`, `isNull` and `isNotNull`;
terminals are `list`, `first`, `exists`, `count`, `page` and `delete`. Collection columns cannot be
filtered or ordered; `count`/`exists` ignore the window and `delete` requires a condition. When a
query orders, pages or limits rows, a final ascending `id` tie-breaker keeps pages stable. See
[Fluent queries](database.md).

### 5.5 Switch to a SQL or MongoDB backend [#database-backend]

Add `dev.akinova:zero-database` and supply the driver and data source or client yourself.
`dataBackend(...)` replaces only the data store; call it in `configure` or on a manual builder before
`enable()`.

```java
private ZeroDatabase database;

@Override
protected void configure(ZeroBuilder builder) {
    SQLiteDataSource source = new SQLiteDataSource();
    source.setUrl("jdbc:sqlite:" + getDataFolder().toPath().resolve("shop.db"));
    database = ZeroDatabase.jdbc(
            "shop", DatabaseKind.SQLITE, source, getClass().getClassLoader());
    builder.dataBackend(database);
}

@Override
protected void onZeroEnabled(Zero zero) {
    zero.executors().async(() -> database.migrations()
            .scan("com.example.shop.migrations")
            .run())
            .onError(failure -> zero.logger().log(Level.SEVERE, "Migration failed", failure));
}
```

`ZeroDatabase.jdbc(namespace, kind, dataSource, classLoader)` covers SQLite, MySQL and PostgreSQL;
`MongoZeroDatabase.mongo(namespace, client, databaseName, classLoader)` covers MongoDB. Schema is
never inferred: write `@Migration` classes implementing `SqlMigration` or `MongoMigration`, apply
them with `database.migrations().scan(package).run()` (idempotent), and roll back only in a
maintenance window with `revertLast()`. Database calls are blocking and reject the server main
thread with `ZERO-3107`, so run them through `zero.executors().async()`; transactions are real
JDBC/MongoDB transactions and MongoDB needs a replica set. Gate repository access until migrations
finish if players can join immediately. See [Zero Database](../website/content/docs/en/%28latest%29/zero-database/index.mdx),
[backends](database.md#select-a-backend) and
[migrations](database.md#explicit-migrations).

## 6. Player state and background work [#player-state]

Selection, listeners, scheduling, signals, execution contexts and resource scopes have dedicated
guides: [Selection](../website/content/docs/en/%28latest%29/zero-core/guides/selection.mdx),
[Listeners](../website/content/docs/en/%28latest%29/zero-core/guides/listeners.mdx) (components and
one-shot listeners), [Scheduling](../website/content/docs/en/%28latest%29/zero-core/guides/scheduling.mdx)
(tasks, `@Scheduled`, async hand-offs), [Signals](../website/content/docs/en/(latest)/zero-core/guides/signals.mdx)
(computed values, config-model pattern), [Execution](../website/content/docs/en/%28latest%29/zero-core/api-reference/execution.mdx)
and [Resource scopes](../website/content/docs/en/%28latest%29/zero-core/guides/scopes.mdx) (including
`@PlayerCache`). The recipes below connect them to real tasks.

### 6.1 Select nearby players or entities [#selection]

```java
@Subcommand("near")
public void near(Player sender) {
    zero.selection()
            .playersNear(sender.getLocation(), 10)
            .filter(other -> !other.equals(sender))
            .forEach(other -> other.sendMessage("You are near " + sender.getName()));
}
```

`playersNear(location, radius)` measures blocks, sorts nearest first and returns a live selection;
`entitiesNear(...)` includes players. `filter` and `limit` run in call order, and terminal operations
(`forEach`, `toList`, `count`, `exists`) require the global thread. `snapshot()` freezes membership
but keeps live references, so copy UUIDs before handing the result to a worker.

### 6.2 Per-player state with a child scope [#child-scope]

```java
@Component
public final class PlayerSessions {
    private final SignalScope signals;
    @PlayerCache private final Map<UUID, Session> sessions = new ConcurrentHashMap<>();

    public PlayerSessions(SignalScope signals) {
        this.signals = signals;
    }

    public Signal<Integer> score(Player player) {
        return sessions.computeIfAbsent(
                player.getUniqueId(), id -> new Session(signals.fork("player-" + id))).score();
    }

    private record Session(SignalScope scope, Signal<Integer> score) implements AutoCloseable {
        Session(SignalScope scope) {
            this(scope, scope.state(0));
        }

        @Override
        public void close() { scope.close(); }
    }
}
```

Each session forks a child of the root signal scope, and `@PlayerCache` closes it when the player
quits. Keep the field initialized, mutable, non-static and without `@Autowired`; a failing close logs
`ZERO-4105` and the purge continues. Because the runtime hands the Folia purge, including `close()`,
to the global thread, `scope.close()` is allowed there; if you remove an entry yourself, close the
session too. A child may watch its own signals and its ancestors' (for example a shared price), and
closing it disposes its nodes without touching the root; see
[Signals](../website/content/docs/en/%28latest%29/zero-core/guides/signals.mdx) for computed values
and the config-model pattern, and
[Resource scopes](../website/content/docs/en/%28latest%29/zero-core/guides/scopes.mdx#8-per-player-caches-player-caches)
for the supported `@PlayerCache` shapes, close failures and the Folia hand-off.

### 6.3 Load data without blocking the server [#async-load]

`AsyncSignal` handles independent file I/O. This example reads a plugin-owned text file, one
announcement per line, using a path captured on the global thread.

```java
@Component
public final class Announcements {
    private final AsyncSignal<List<String>> lines;

    public Announcements(SignalScope signals, Scheduler scheduler, JavaPlugin plugin) {
        Path file = plugin.getDataFolder().toPath().resolve("announcements.txt");
        lines = signals.async(scheduler, () -> {
            try {
                return List.copyOf(Files.readAllLines(file));
            } catch (IOException failure) {
                throw new UncheckedIOException(failure);
            }
        });
    }

    public void refresh() { lines.refresh(); }

    public void send(Player player) {
        AsyncValue<List<String>> state = lines.get();
        if (state.error().isPresent()) {
            player.sendMessage("Could not load announcements");
        } else if (state.previousValue().isPresent()) {
            state.previousValue().orElseThrow().forEach(player::sendMessage);
        } else {
            player.sendMessage("Loading...");
        }
    }
}
```

Keep live server state out of the loader; with the default JSON store, repository calls also stay on
the global thread, while a database-backed repository must run off the main thread. Call `refresh()`
on the global thread after replacing the file. A refresh keeps the last successful value while
loading, superseded loads cannot publish, and closing the scope stops delivery.

### 6.4 Load once, then return to the player's context [#return-to-player]

`ExecutionService` fits when a value is needed once and the work must return to the player. The
supplier runs on a worker; `thenOn(player, ...)` delivers on the player's own context (the main thread
on Paper, the owning region on Folia).

```java
@Component
public final class ProfileLoader {
    private final ExecutionService executors;
    private final PlayerDatabase database;
    private final Logger logger;

    public ProfileLoader(ExecutionService executors, PlayerDatabase database, Logger logger) {
        this.executors = executors;
        this.database = database;
        this.logger = logger;
    }

    public void load(Player player) {
        UUID id = player.getUniqueId();
        executors.async(() -> database.load(id))
                .thenOn(player, profile -> player.sendMessage("Level: " + profile.level()))
                .onError(failure -> logger.log(Level.WARNING, "Could not load " + id, failure));
    }
}
```

`executors.entity(player)` follows teleports and skips the action if the player has left; a queued
execution is cancelled when `Zero.close()` runs. `onError` runs on the producing context, so an error
handler that touches the player must hop with `thenOn(player, ...)` or
`executors.entity(player).execute(...)`. The supplier must not touch live server state: with the JSON
store keep repository and configuration access on the global thread; with a database backend the
repository call belongs on a worker. Prefer the live `Player` and `executors.entity(player)` in a
Folia region handler.

### 6.5 Own a session with ZeroScope [#zeroscope-session]

When a listener, task, command and state start and end together, register them on one `ZeroScope`.
The scope closes children first, releases its own resources in reverse registration order and
disposes its signal graph last.

```java
public final class MatchSession {
    private final Zero zero;
    private final ZeroScope scope;
    private final Signal<Integer> score;
    private final Set<UUID> players;

    public MatchSession(Zero zero, Set<UUID> players) {
        this.zero = zero;
        this.players = Set.copyOf(players);
        this.scope = zero.scope("match");
        this.score = scope.signals().state(0);
        scope.listen(PlayerQuitEvent.class, event -> {
            if (this.players.contains(event.getPlayer().getUniqueId())) {
                end();
            }
        });
        scope.scheduler().runRepeating(Ticks.of(20), Ticks.of(20),
                task -> score.update(value -> value + 1));
        scope.command(new EndMatchCommand(this));
    }

    /** Safe on the main thread and from a Folia region callback. */
    public void end() {
        if (zero.executors().global().isCurrent()) {
            scope.close();
        } else {
            zero.executors().global().execute(scope::close);
        }
    }
}

@Command(name = "endmatch", runtimeOnly = true)
public final class EndMatchCommand {
    private final MatchSession session;

    public EndMatchCommand(MatchSession session) { this.session = session; }

    @Subcommand("")
    public void end(@Sender Player player) { session.end(); }
}
```

Opening a scope, creating a child, and registering or closing resources require the global thread;
`isClosed()` is safe anywhere. Closing logs cleanup failures as `ZERO-5007`; `closeWithFailures()`
returns them. `@Command(runtimeOnly = true)` keeps the session command out of the activation scan:
register the instance with `scope.command(...)` and do not also declare it with `builder.command(...)`.
A scope command receives no injection or `@PostConstruct`. On Folia, hand the close to
`zero.executors().global().execute(scope::close)` as `end()` does. `Zero.close()` closes any top-level
scope still open; `Zero.reload()` leaves scopes in place.
