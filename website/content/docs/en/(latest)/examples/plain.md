---
title: "Zero Plain"
description: "Verify a command, YAML model and message catalog using explicit registration."
---

Open the main class first. It still extends `JavaPlugin`. The builder declares the command and configuration by class, so a zero scan count is expected. Follow the constructor arguments into the greeting handler to see where its values come from.

Use this example after [adding Zero to an existing plugin](/docs/getting-started/progressive-adoption). This project registers `/greet`. The smaller tutorial uses `/hello`.

[Open the project](https://github.com/qianmo2233/Zero/tree/0.13.0/examples/zero-plain)

## Prerequisites

- JDK 25 on your `PATH`; Maven and `jar` both run on it (see
  [requirements](/docs/getting-started/requirements)).
- Commands run from the repository root, where the Maven wrapper `./mvnw` lives.
- A Paper `26.3` test server; a console is enough for the first checks, and a game client lets you
  try `/greet Alex`.
- Network access on the first build for the PaperMC repository and Maven Central.

## Build the sample and assemble the local test JAR

The sample POM declares `dev.akinova:zero-paper:0.13.0` with `provided` scope and has no shade
plugin, and its `plugin.yml` has no `libraries` entry. Run from the repository root with JDK 25's
`jar`:

```bash
./mvnw -B -ntp install
./mvnw -B -ntp -f examples/zero-plain/pom.xml clean package
out=examples/zero-plain/target
jar --extract --file zero-distribution/zero-paper/target/zero-paper-0.13.0.jar \
    --dir "$out/zero" dev/akinova/zero
jar --create --file "$out/zero-plain-local.jar" \
    -C "$out/classes" . -C "$out/zero" dev/akinova/zero -C . LICENSE
jar tf "$out/zero-plain-local.jar"
```

The first command installs the checkout as `dev.akinova:zero-paper:0.13.0` locally; skip it when
that artifact is already installed. Check the listing for `plugin.yml`, `messages/en.yml`,
`com/example/zeroplain/PlainPlugin.class` and `dev/akinova/zero/Zero.class`. The bundle keeps Zero's
original package name, so keep it to your own test server. For distribution, use
[Maven Shade](/docs/getting-started/installation#package-zero-with-maven-shade); to let Paper resolve Zero
instead, see [Zero Demo with Paper libraries](/docs/examples/libraries).

## Run it on a Paper test server

1. Stop the server, place **only** `examples/zero-plain/target/zero-plain-local.jar` in `plugins/`,
   and start Paper `26.3`.
2. Find the activation summary in the log. It should report no scan and two explicit declarations:

   ```text
   [Zero] Scanned 0 classes in 1 ms: 0 components, 1 configs, 1 commands (1 routes), 0 listeners, 0 scheduled tasks.
   ```

   Check that `plugins/ZeroPlain/plain.yml` and `plugins/ZeroPlain/messages/en.yml` were created.
3. Run `greet Alex` at the console or `/greet Alex` in game. Expect **Hello Alex.** followed by the
   explanatory line `This plugin still extends JavaPlugin; Zero owns only the declarations.`
4. Set `greet.announce` to `false` in `plugins/ZeroPlain/plain.yml`, restart the server and repeat
   the command. Only the greeting should appear.

The sample has no reload command, so configuration edits apply after a restart. A plugin that wants
live reloads calls `zero.reload()` from its own command; rebuilding the JAR never overwrites the
server's `plain.yml` or `messages/en.yml`, because `saveResource(..., false)` leaves existing files
alone.

## Follow the code

[PlainPlugin.java](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-plain/src/main/java/com/example/zeroplain/PlainPlugin.java) copies the English catalog
before enabling Zero, builds the instance explicitly and closes it in `onDisable()`:

```java
zero = Zero.builder(this, PaperPlatform.create(this))
        .command(GreetCommand.class)
        .config(PlainConfig.class)
        .enable();
```

[PlainConfig.java](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-plain/src/main/java/com/example/zeroplain/PlainConfig.java) declares `plain.yml` and one
typed entry, `greet.announce`. The model is bound during activation and registered as a bean, so
[GreetCommand.java](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-plain/src/main/java/com/example/zeroplain/GreetCommand.java) can request both
`Messages` and `PlainConfig` in its constructor. The command uses `@Subcommand("<name>")` and
`@Sender CommandSender`, so it runs from the console and from a player. The catalog is read from the
plugin data folder at runtime, not from the JAR; that is why `PlainPlugin` calls `saveResource`
before `enable()`.

### Try discovery

Replace the two declarations with `.scan("com.example.zeroplain")` and repeat the checks. The
lifecycle stays manual, but the startup summary now reports the scanned classes and finds
`GreetCommand` and `PlainConfig` in the package.

If you switch to `ZeroPlugin`, remove `onEnable()`/`onDisable()`, move the `saveResource` call and
any other builder calls into `configure(ZeroBuilder)` (it runs before activation), and extend
`ZeroPlugin`. Zero then owns the lifecycle, scans the main class package and closes the instance on
disable. See
[progressive adoption](/docs/getting-started/progressive-adoption)
for the trade-offs.

## Trace the greeting [#try-it]

Run `/greet Alex` and then `/greet Sam`. If only the name changes, argument binding is working. Look in the plugin’s data folder for `plain.yml` and `messages/en.yml`. Back up the files before comparing an edited greeting with the original one.

## Folia

`plugin.yml` does not declare `folia-supported: true`, so this sample targets Paper. The command only
sends messages and the configuration binds during activation, so enabling Folia support is mostly a
descriptor change: add `folia-supported: true`, read
[Folia and regions](/docs/guides/folia),
and keep any real world, inventory or repository work on the right context. `ZeroPlugin` and
`PaperPlatform.create(this)` both select the regionized backend automatically when the server is
Folia.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `ZERO-5004 message catalog directory is missing`, or `zeroplain:plain.greet` appears in chat | `plugins/ZeroPlain/messages/en.yml` was not written or was removed. | Check the data folder permissions; restart so `PlainPlugin` copies the bundled catalog again. |
| `greet` is not a registered command | The plugin failed to enable before commands were installed. | Read the earlier exception in the log; confirm only `zero-plain-local.jar` is deployed. |
| `NoClassDefFoundError: dev/akinova/zero/...` | The thin `zero-plain-0.13.0.jar` or the library JAR was deployed. | Deploy `zero-plain-local.jar`; rebuild it using the build instructions if needed. |
| `ZERO-2102` naming `plain.yml` | The YAML value failed conversion or a constraint. | Fix the value or delete the file to regenerate defaults. |
| A config edit has no effect | The server was not restarted; the sample has no reload command. | Restart, or add a command that calls `zero.reload()`. |

For other startup failures, see
[Troubleshooting](/docs/troubleshooting/first-run)
and the [error guide](/docs/troubleshooting/errors).

## Check the result

Run `/greet Alex`. Compare output with `greet.announce` on and off after separate restarts.

**Related pages** · [Add Zero to a JavaPlugin](/docs/getting-started/progressive-adoption) · [Validate and reload YAML](/docs/guides/configuration)
