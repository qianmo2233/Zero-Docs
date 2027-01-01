---
title: "Your first plugin"
description: "Extend ZeroPlugin, register a command and verify the greeting from a YAML catalog."
---
<!-- Generated from docs/quickstart.md -->

The shaded example adds three files to the POM and descriptor from
[Add the library](/docs/zero-core/getting-started/installation): a message catalog, the entry class and one command class.
The `ZeroPlugin` base class scans the main class package from the descriptor, so the command is
discovered without a registration call. If you generated the project with
`scripts/quickstart.py`, these files are already in `hello-zero/`; continue at
[Build and verify](/docs/zero-core/getting-started/first-plugin#build-and-verify) after reading what each file does.

```text
hello-zero/
├── pom.xml
└── src/main/
    ├── java/com/example/hellozero/
    │   ├── HelloZero.java
    │   └── HelloCommand.java
    └── resources/
        ├── plugin.yml
        └── messages/en.yml
```

The libraries mode adds `libraries:` to the same `plugin.yml`. The loader mode replaces
`plugin.yml` with `paper-plugin.yml` and adds `ZeroLoader.java`; `HelloZero.java`,
`HelloCommand.java` and `messages/en.yml` stay identical in every mode.

## Write the greeting

Add `src/main/resources/messages/en.yml`. The file name selects the locale (`en.yml` is English),
and the nested keys form the path `hello.greeting`. The command supplies the value of `<name>`.

<!-- hello-zero: src/main/resources/messages/en.yml -->

```yaml
hello:
  greeting: "<green>Hello, <name>!</green>"
```

Zero reads catalogs from the plugin data folder at runtime, not from the JAR. The next section
copies this bundled file there before activation.

## Prepare the catalog before activation

In `src/main/java/com/example/hellozero/HelloZero.java`, extend `ZeroPlugin`. The superclass uses
the package of the main class in the descriptor (`com.example.hellozero`) as its default scan
prefix, which includes subpackages in this JAR. `configure` runs before activation, so it can copy
the catalog before the command requests `Messages`. The existence check preserves the operator's
edits across restarts.

<!-- hello-zero: src/main/java/com/example/hellozero/HelloZero.java -->

```java
package com.example.hellozero;

import dev.akinova.zero.ZeroBuilder;
import dev.akinova.zero.platform.paper.ZeroPlugin;
import java.io.File;

public class HelloZero extends ZeroPlugin {
    @Override
    protected void configure(ZeroBuilder builder) {
        String path = "messages/en.yml";
        if (!new File(getDataFolder(), path).exists()) {
            saveResource(path, false);
        }
    }
}
```

The platform reads catalogs from the plugin data directory (`plugins/HelloZero/messages/` by
default); packaging a resource in the JAR alone leaves it invisible to the catalog loader.
`configure` is optional for plugins that have no setup work or extra declarations. Use
`builder.scan("com.example.shared")` here to add another package in the same JAR, or
[declare classes explicitly](/docs/zero-core/getting-started/progressive-adoption).
`ZeroPlugin` declares `onEnable` and `onDisable` as final; use `onZeroEnabled` and `onZeroDisabled`
described in [Extend the plugin](/docs/zero-core/getting-started/first-plugin#extend-the-plugin) for lifecycle work.

## Register a command by annotation

Save the following top-level class as `src/main/java/com/example/hellozero/HelloCommand.java`.
Zero supplies the constructor's `Messages` instance, infers the sender from `CommandSender` and
binds the required `<name>` argument. A name is ordinary text, so the player named in the command
doesn't have to be online. The class sits in the scanned package, so the default scan installs it
without a registration call.

<!-- hello-zero: src/main/java/com/example/hellozero/HelloCommand.java -->

```java
package com.example.hellozero;

import dev.akinova.zero.api.text.Messages;
import dev.akinova.zero.kernel.command.annotation.Arg;
import dev.akinova.zero.kernel.command.annotation.Command;
import dev.akinova.zero.kernel.command.annotation.Subcommand;
import org.bukkit.command.CommandSender;

@Command(name = "hello", description = "Greet someone")
public final class HelloCommand {
    private final Messages messages;

    public HelloCommand(Messages messages) {
        this.messages = messages;
    }

    @Subcommand("<name>")
    public void hello(CommandSender sender, @Arg("name") String name) {
        messages.send(sender, "hello.greeting",
                dev.akinova.zero.kernel.text.Arg.string("name", name));
    }
}
```

`@Command(name = "hello", description = "Greet someone")` sets the root name and help description;
`@Subcommand("<name>")` adds the route `hello <name>`. Running `/hello` with no arguments or
`/hello help` shows the generated help and usage. The two `Arg` types have different jobs: the
command annotation (`kernel.command.annotation.Arg`) reads the argument, while the text placeholder
(`kernel.text.Arg.string`) inserts its value literally, which prevents player input from becoming
MiniMessage tags. Because both import as `Arg`, the example qualifies the text placeholder; do the
same in a class that uses both.

## Build and verify

Run these commands from `hello-zero/`. If you only have the Zero checkout's Maven wrapper, replace
`mvn` with the path to its `mvnw` script.

```bash
mvn --version
mvn -B -ntp clean package
jar tf target/hello-zero-1.0.0.jar
```

1. Check that `mvn --version` reports Java 25. `jar tf` should list the descriptor
   (`plugin.yml`, or `paper-plugin.yml` with `com/example/loader/ZeroLoader.class` for the loader
   mode), `messages/en.yml`, `com/example/hellozero/HelloZero.class` and
   `com/example/hellozero/HelloCommand.class`. With Shade it also lists
   `com/example/libs/hellozero/zero/Zero.class`. With Paper libraries or a plugin loader the JAR
   must instead contain no Zero classes at all.
2. Stop the test server and copy **only** `target/hello-zero-1.0.0.jar` into `plugins/`. Skip the
   `original-` JAR that Shade retains and any sources JAR.
3. Start Paper. Find the `[Zero] Scanned` line and check that it reports `1 commands (1 routes)`.
   The class count is the number of top-level classes under the scan prefix (two here:
   `HelloZero` and `HelloCommand`). Check that `plugins/HelloZero/messages/en.yml` exists.
4. Run `hello Alex` in the console or `/hello Alex` in game. The sender should see
   **Hello, Alex!**. Run `/hello help` to see the generated usage.
5. Change the greeting in the server's copy of `en.yml` and restart. The next greeting should use
   your edit. Changing the command tree also requires a restart: `zero.reload()` refreshes catalogs
   and bound configuration, not commands or components.

## Troubleshoot the first run

Start with the last step that worked. Maven resolving Zero, the server loading your plugin, Zero
discovering commands and a sender running one are four separate checks; [troubleshooting](/docs/zero-core/getting-started/troubleshooting)
has the complete checklists for the tutorial.

| Symptom | First check |
| --- | --- |
| Maven cannot resolve `dev.akinova` | Install this checkout locally with the same Maven settings used to build the plugin, or confirm your repositories serve `0.10.0`. |
| `NoClassDefFoundError` for a Zero class | With Shade, inspect the packaged JAR and make sure Zero is compile scope, not `provided`. With Paper resolution, check the server log, mirror, version and cache. |
| `ZeroPlugin` cannot be resolved | Import `dev.akinova.zero.platform.paper.ZeroPlugin` and keep `zero-paper` on the compile classpath. |
| No commands were found | Put `HelloCommand` in the scanned package as a top-level class. An ordinary `JavaPlugin` needs an explicit declaration or scan. |
| `UnsupportedClassVersionError` when the plugin loads | Run the server on Java 25. |
| `ZERO-1101` at startup | Remove `commands:` or other duplicate routing for `hello`, or choose a root name unused by other plugins. |
| `ZERO-1102` at startup | Make the route a public instance method returning `void`. |
| A key such as `hellozero:hello.greeting` appears in chat or `ZERO-5004` is logged | Check the file in `plugins/HelloZero/messages/`, its YAML indentation and the exact key path. |
| The greeting is stale or a message is missing | Edit `plugins/HelloZero/messages/en.yml` and restart; rebuilding the JAR does not overwrite an existing server file. |

Read all the diagnostics inside an activation failure before restarting. See
[troubleshooting](/docs/zero-core/getting-started/troubleshooting) for the next checks and the
[error catalog](/docs/zero-core/development/error-codes) for code-specific fixes.

## Extend the plugin

`ZeroPlugin` owns activation and shutdown; its `onEnable` and `onDisable` are final. Use
`onZeroEnabled(Zero)` for work that needs a running instance and `onZeroDisabled(Zero)` for
cleanup. The latter receives the instance directly because the `zero()` accessor has already been
cleared. In commands and components, prefer constructor injection. Zero initializes each service
when a declaration or accessor first needs it.

| Goal | Follow-up |
| --- | --- |
| Add permissions, cooldowns or suggestions | [Commands](/docs/zero-core/guides/commands) |
| Validate YAML, save changes and reload bound models | [Configuration](/docs/zero-core/guides/configuration) |
| Localize greetings, titles and action bars | [Messages](/docs/zero-core/guides/messages) |
| Save player records or combine writes in a transaction | [Data](/docs/zero-core/guides/data) |
| Build an item, menu or form | [Items](/docs/zero-core/guides/items) and [Menus and dialogs](/docs/zero-core/guides/menus-and-dialogs) |
| Run delayed or repeating tasks | [Scheduling](/docs/zero-core/guides/scheduling) |
| React to events or wait for the next click | [Listeners](/docs/zero-core/guides/listeners) |
| Return asynchronous work to a player's context | [Scheduling](/docs/zero-core/guides/scheduling) and [Execution contexts](/docs/zero-core/api-reference/execution) |
| Watch state or load values asynchronously | [Signals](/docs/zero-core/guides/signals) |
| Find players, entities or loaded chunks | [Selection](/docs/zero-core/guides/selection) |
| Keep per-player state and release it on quit | [Resource scopes](/docs/zero-core/guides/scopes#player-caches) |
| Keep an existing `JavaPlugin` lifecycle | [Incremental adoption](/docs/zero-core/getting-started/progressive-adoption) |
| Port an UltiTools module | [Migration guide](/docs/zero-core/guides/migration-from-ultitools) |
| Combine several features | [Cookbook](/docs/zero-core/cookbook) |
