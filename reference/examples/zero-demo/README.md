# Zero Demo

Zero Demo is a standalone Paper plugin that exercises Zero's main pieces in one runnable project:
package scan discovery, annotated commands with a message catalog, a typed configuration file,
JSON-backed repositories, item rendering, grid and paginated menus, a scheduled signal graph, a
managed listener and key-bound task timing. Use it to try Zero on an isolated Paper `26.3` test
server; players can teleport and receive items without an economy or permission plugin.

This sample is built for local testing. The POM compiles against
`dev.akinova:zero-paper:0.11.0` with `provided` scope and has no shade plugin, and `plugin.yml` has
no `libraries` entry, so the plain Maven JAR is thin. The manual flow below merges the sample with
the Zero library JAR into one local test bundle. For distribution, use
[Maven Shade](https://github.com/qianmo2233/Zero-Docs/blob/main/docs/quickstart.md#package-zero-with-maven-shade); to let Paper resolve Zero
instead, see [Zero Demo with Paper libraries](../zero-demo-libraries/README.md).

## What you will have

| File | What it is |
| --- | --- |
| `examples/zero-demo/target/zero-demo-0.11.0.jar` | Thin Maven JAR: demo classes, resources and `plugin.yml`. Paper cannot load it alone. |
| `zero-distribution/zero-paper/target/zero-paper-0.11.0.jar` | The Zero library. It has no `plugin.yml`, so Paper cannot load it as a plugin. |
| `examples/zero-demo/target/zero-demo-local.jar` | Local test bundle: demo classes and resources plus Zero's `dev/akinova/zero` classes, unrelocated. Deploy only this file. |

## Prerequisites

- JDK 25 on your `PATH`; Maven and `jar` both run on it (see
  [requirements](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/requirements.mdx)).
- Commands run from the repository root, where the Maven wrapper `./mvnw` lives.
- A Paper `26.3` test server with a game client for the in-game checks, or a server JAR for the
  [smoke scripts](#smoke-scripts).
- Network access on the first build for the PaperMC repository and Maven Central.

## 1. Build the library and the sample

```bash
./mvnw -B -ntp install
./mvnw -B -ntp -f examples/zero-demo/pom.xml clean package
```

The first command installs the checkout as `dev.akinova:zero-paper:0.11.0` in your local Maven
repository so the sample's `provided` dependency resolves; skip it when that artifact is already
installed. The second produces `examples/zero-demo/target/zero-demo-0.11.0.jar`.

## 2. Assemble the local test JAR

Run from the repository root with JDK 25's `jar`:

```bash
out=examples/zero-demo/target
jar --extract --file zero-distribution/zero-paper/target/zero-paper-0.11.0.jar \
    --dir "$out/zero" dev/akinova/zero
jar --create --file "$out/zero-demo-local.jar" \
    -C "$out/classes" . -C "$out/zero" dev/akinova/zero -C . LICENSE
jar tf "$out/zero-demo-local.jar"
```

Check the listing for `plugin.yml`, `messages/en.yml`, `messages/zh.yml`,
`com/example/zerodemo/ZeroDemoPlugin.class`, `com/example/zerodemo/SmokeCommand.class` and
`dev/akinova/zero/Zero.class`. The bundle keeps Zero's original package name, so keep it to your own
test server. Stop the test server and place **only** `zero-demo-local.jar` in `plugins/`.

## 3. Install the message catalogs

Zero reads message catalogs from the plugin data folder at runtime, not from the JAR. The demo
bundles `messages/en.yml` and `messages/zh.yml` but does not extract them, so copy them to the
server before the first start. Set `SERVER` to the server root and run from the repository:

```bash
SERVER=/path/to/test-server
mkdir -p "$SERVER/plugins/ZeroDemo/messages"
cp -n examples/zero-demo/src/main/resources/messages/*.yml "$SERVER/plugins/ZeroDemo/messages/"
```

If the directory is missing, startup logs a `ZERO-5004` warning, the plugin still enables and
catalog keys render literally (for example `zerodemo:spawn.success`). Copy the files and restart.
The language files are independent of `config.yml`; edit the server copies under
`plugins/ZeroDemo/messages/`, not the ones in the JAR.

## 4. Start the server and check activation

Start Paper `26.3` and wait for `Done (`. On the first start Zero creates
`plugins/ZeroDemo/config.yml` and logs a summary such as:

```text
[Zero] Scanned 13 classes in 12 ms: 3 components, 1 configs, 5 commands (10 routes), 1 listeners, 2 scheduled tasks.
```

Timings depend on the machine; the declaration counts should match: 3 components, 1 config,
5 commands, 1 listener and 2 scheduled tasks. The config file holds `demo.greeting`,
`demo.welcome-delay`, `demo.shop-title`, `demo.heartbeat-ticks` and `demo.heartbeat-delay`, plus a
typed `demo.owner` UUID and a `demo.welcome` entry that this sample does not read (the join line
comes from the `demo.welcome` catalog key).

## 5. Run the smoke check and the commands

At the server console, run `zero-smoke`. On an empty server expect **ZERO-SMOKE OK selection=0**.
The [smoke command](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/SmokeCommand.java) saves and reads back one
row in `zero_smoke`, renders a stone item and counts online players; `selection=N` is the online
player count, so it is `1` while a player is connected. It does not call `zero.reload()`.

| In-game command | What it does | What to check |
| --- | --- | --- |
| `/spawn` or `/hub` | Teleports to the current world's spawn, sends `spawn.success`, then the `demo.greeting` text. | Repeat within three seconds to see the built-in `command.cooldown` reply. |
| `/home set base` | Saves the current location; the same name replaces the row, and a player can keep 10 homes. | `home.saved`, then `/home list`. |
| `/home tp base` | Teleports to a saved home. Tab completion suggests the player's home names. | Try tab completion after `tp`; an unknown name reports `home.missing`. |
| `/home list` | Lists the player's homes by name. | Header shows the count, followed by one line per home. |
| `/home menu` | Opens a three-row menu with the first seven homes in the middle row and a filled border. | Clicking a bed sends `home.selected`; the menu does not teleport. |
| `/home delete base` | Deletes a home by name. | `home.deleted`, or `home.missing` when absent. |
| `/shop` or `/items` | Opens a six-row paginated browser (45 items per page); the last row is navigation. | Page with the arrows, then select an item: you receive one, the action bar shows `shop.taken`, and the browser closes. Icons use a raw Paper `RARITY` component. |
| `/kit save` | Saves the main-hand item into the `kits` table. | An empty hand reports `kit.empty`; success reports `kit.saved`. |
| `/kit give` | Restores the saved item and shows the `kit.title` / `kit.subtitle` title. | With no saved item it reports `kit.missing`. |

The catalog keys live in [messages/en.yml](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/resources/messages/en.yml) and
[messages/zh.yml](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/resources/messages/zh.yml); a client set to `zh-CN` receives the Chinese
lines. The demo sends no Vault, permission or economy calls.

### Persistence check

1. Save a home with `/home set base` and a kit with `/kit save`.
2. Stop the server normally with `stop` in the console; do not kill the process.
3. Restart the server and run `/home list` and `/kit give`.

Expected: the home and the saved item are still there. Rows live under `plugins/ZeroDemo/data/`
(`homes.json`, `kits.json`, `zero_smoke.json`). Normal saves are coalesced in the background and
`zero.close()` rewrites every open table synchronously during shutdown, so a hard kill can lose the
newest rows.

### Reload behaviour

`DemoConfig` invalidates its cached shop title in `onReload()`, and the heartbeat uses the
key-bound providers `demo.heartbeat` and `demo.heartbeat-delay`. The demo has no reload command, so
editing `config.yml` and restarting is the supported path. In a plugin that exposes a reload command,
`zero.reload()` applies the new title and reschedules the heartbeat without a restart; changing a
file on disk alone does nothing until that call runs.

## Smoke scripts

[scripts/paper-smoke.sh](https://github.com/qianmo2233/Zero/blob/main/scripts/paper-smoke.sh) and
[scripts/folia-smoke.sh](https://github.com/qianmo2233/Zero/blob/main/scripts/folia-smoke.sh) assemble the same self-contained bundle,
install it as the only plugin with both catalogs, write a minimal `eula.txt` and `server.properties`
into a scratch server directory, wait for `Done (`, send `zero-smoke`, wait for `ZERO-SMOKE OK`, then
send `stop`. A timeout, a plugin load/enable/disable error or a missing marker fails the run.

```bash
# Validate the bundle only: no server JAR or download secret needed (this is what CI runs).
./scripts/paper-smoke.sh --bundle-only

# Run against a real Paper server; either point PAPER_JAR at a cached JAR or set PAPER_DOWNLOAD_URL.
PAPER_JAR=/path/to/paper.jar ./scripts/paper-smoke.sh
FOLIA_JAR=/path/to/folia.jar ./scripts/folia-smoke.sh
```

`SMOKE_REBUILD=1` forces a rebuild of the library and demo first, and `SMOKE_READY_TIMEOUT` changes
the default 240-second readiness wait. The scratch directories are `target/paper-smoke` and
`target/folia-smoke`, and the default ports are 25577 and 25578 (`SMOKE_PORT` overrides them).

**Folia.** `plugin.yml` declares `folia-supported: true`, and Zero selects the regionized backend on
Folia automatically, so the same bundle loads on both servers. The Folia script only verifies
console startup, `zero-smoke` and a clean stop. The in-game flows above target Paper: on Folia,
player commands run on region threads while repository contracts in this sample assume the global
thread, so player and region interaction on Folia is untested. Read
[Folia and regions](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/advanced/folia-and-regions.mdx)
and add the thread hand-offs your plugin needs before enabling it on a Folia server.

## Follow the implementation

| File | What it demonstrates |
| --- | --- |
| [ZeroDemoPlugin.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/ZeroDemoPlugin.java) | Package scan via `ZeroPlugin`, a `homes` suggestion provider and key-bound timing providers. |
| [DemoConfig.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/DemoConfig.java) | Typed config with paths, comments, `@NotEmpty`/`@Range`, and an `onReload()` cache invalidation. |
| [JoinListener.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/JoinListener.java) | A component that is also a Bukkit listener; schedules the `demo.welcome` message from `demo.welcome-delay`. |
| [Home.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/Home.java) and [HomeCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/HomeCommand.java) | Entity and repository queries, suggestions, tab completion and a row/column menu with `fillBorder`. |
| [Kit.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/Kit.java) and [KitCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/KitCommand.java) | `Items.encode`/`decode` in a repository column, plus titles from the catalog. |
| [ShopCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/ShopCommand.java) | `PagedMenu` with a raw data-component icon, `onSelect` delivery and action-bar feedback. |
| [MarketStock.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/MarketStock.java) | `SignalScope`, a computed signal and a `@Scheduled` update. It has no command; read it as the signal reference. |
| [SmokeCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/SmokeCommand.java) | The console check: data round trip, item render and online-player count. |

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Server log says the plugin failed to load or `NoClassDefFoundError: dev/akinova/zero/...` | The thin `zero-demo-0.11.0.jar` or the library JAR was deployed instead of the bundle. | Deploy only `zero-demo-local.jar`; re-run step 2. |
| `ZERO-5004 message catalog directory is missing` or keys such as `zerodemo:spawn.success` appear in chat | `plugins/ZeroDemo/messages/` is missing or empty. | Run step 3 and restart. |
| `ZERO-5004 missing message key` in the log | The key is absent from the server's catalog copy or from the requested locale. | Compare with [messages/en.yml](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/resources/messages/en.yml) and restore the key. |
| `/home`, `/shop`, `/kit` or `zero-smoke` are unknown | The plugin did not enable, or another plugin owns the command root. | Check earlier log lines for the activation summary and the failure cause. |
| A saved home disappears after restart | The server was killed before a clean stop, or `plugins/ZeroDemo/data/` is not writable. | Stop with `stop`; check directory permissions. |
| `ZERO-2102` naming `config.yml` | A value in `config.yml` failed conversion or a constraint. | Read the `file:path` in the message; delete the file to regenerate defaults or fix the value. |

For errors outside this sample, see [Troubleshooting](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/troubleshooting.mdx)
and the [error guide](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/guides/errors.mdx).

## Next steps

- [Zero Plain](../zero-plain/README.md) uses explicit declarations on an ordinary `JavaPlugin`.
- [Zero Demo with Paper libraries](../zero-demo-libraries/README.md) lets Paper resolve Zero before load.
- [Cookbook](https://github.com/qianmo2233/Zero-Docs/blob/main/docs/cookbook.md) turns these pieces into copyable recipes.
- [Quick start](https://github.com/qianmo2233/Zero-Docs/blob/main/docs/quickstart.md#package-zero-with-maven-shade) builds a distributable shaded plugin.
