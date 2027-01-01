# Zero Plain

Zero Plain keeps your own `JavaPlugin` lifecycle while letting Zero construct one annotated command
and bind one typed configuration model. It uses explicit declarations and performs no package scan,
so it is the smallest example of
[progressive adoption](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx):
no `ZeroPlugin`, no discovery, no framework-owned lifecycle.

The plugin copies its English catalog before activating Zero, declares `GreetCommand` and
`PlainConfig` on the builder, and closes the instance in `onDisable()`. The command receives
`Messages` and the bound `PlainConfig` through constructor injection, which also shows that a
manual lifecycle still uses the container for declared classes.

## What you will have

| File | What it is |
| --- | --- |
| `examples/zero-plain/target/zero-plain-0.10.0.jar` | Thin Maven JAR: sample classes, resources and `plugin.yml`. Paper cannot load it alone. |
| `zero-distribution/zero-paper/target/zero-paper-0.10.0.jar` | The Zero library. It has no `plugin.yml`, so Paper cannot load it as a plugin. |
| `examples/zero-plain/target/zero-plain-local.jar` | Local test bundle: sample classes and resources plus Zero's `dev/akinova/zero` classes, unrelocated. Deploy only this file. |

## Prerequisites

- JDK 25 on your `PATH`; Maven and `jar` both run on it (see
  [requirements](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/requirements.mdx)).
- Commands run from the repository root, where the Maven wrapper `./mvnw` lives.
- A Paper `26.3` test server; a console is enough for the first checks, and a game client lets you
  try `/greet Alex`.
- Network access on the first build for the PaperMC repository and Maven Central.

## 1. Build the sample and assemble the local test JAR

The sample POM declares `dev.akinova:zero-paper:0.10.0` with `provided` scope and has no shade
plugin, and its `plugin.yml` has no `libraries` entry. Run from the repository root with JDK 25's
`jar`:

```bash
./mvnw -B -ntp install
./mvnw -B -ntp -f examples/zero-plain/pom.xml clean package
out=examples/zero-plain/target
jar --extract --file zero-distribution/zero-paper/target/zero-paper-0.10.0.jar \
    --dir "$out/zero" dev/akinova/zero
jar --create --file "$out/zero-plain-local.jar" \
    -C "$out/classes" . -C "$out/zero" dev/akinova/zero -C . LICENSE
jar tf "$out/zero-plain-local.jar"
```

The first command installs the checkout as `dev.akinova:zero-paper:0.10.0` locally; skip it when
that artifact is already installed. Check the listing for `plugin.yml`, `messages/en.yml`,
`com/example/zeroplain/PlainPlugin.class` and `dev/akinova/zero/Zero.class`. The bundle keeps Zero's
original package name, so keep it to your own test server. For distribution, use
[Maven Shade](https://github.com/qianmo2233/Zero-Docs/blob/main/docs/quickstart.md#package-zero-with-maven-shade); to let Paper resolve Zero
instead, see [Zero Demo with Paper libraries](../zero-demo-libraries/README.md).

## 2. Run it on a Paper test server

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

### Folia

`plugin.yml` does not declare `folia-supported: true`, so this sample targets Paper. The command only
sends messages and the configuration binds during activation, so enabling Folia support is mostly a
descriptor change: add `folia-supported: true`, read
[Folia and regions](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/advanced/folia-and-regions.mdx),
and keep any real world, inventory or repository work on the right context. `ZeroPlugin` and
`PaperPlatform.create(this)` both select the regionized backend automatically when the server is
Folia.

## Follow the code

[PlainPlugin.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-plain/src/main/java/com/example/zeroplain/PlainPlugin.java) copies the English catalog
before enabling Zero, builds the instance explicitly and closes it in `onDisable()`:

```java
zero = Zero.builder(this, PaperPlatform.create(this))
        .command(GreetCommand.class)
        .config(PlainConfig.class)
        .enable();
```

[PlainConfig.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-plain/src/main/java/com/example/zeroplain/PlainConfig.java) declares `plain.yml` and one
typed entry, `greet.announce`. The model is bound during activation and registered as a bean, so
[GreetCommand.java](https://github.com/qianmo2233/Zero/blob/main/examples/zero-plain/src/main/java/com/example/zeroplain/GreetCommand.java) can request both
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
[progressive adoption](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx)
for the trade-offs.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `ZERO-5004 message catalog directory is missing`, or `zeroplain:plain.greet` appears in chat | `plugins/ZeroPlain/messages/en.yml` was not written or was removed. | Check the data folder permissions; restart so `PlainPlugin` copies the bundled catalog again. |
| `greet` is not a registered command | The plugin failed to enable before commands were installed. | Read the earlier exception in the log; confirm only `zero-plain-local.jar` is deployed. |
| `NoClassDefFoundError: dev/akinova/zero/...` | The thin `zero-plain-0.10.0.jar` or the library JAR was deployed. | Deploy `zero-plain-local.jar`; rebuild it with step 1 if needed. |
| `ZERO-2102` naming `plain.yml` | The YAML value failed conversion or a constraint. | Fix the value or delete the file to regenerate defaults. |
| A config edit has no effect | The server was not restarted; the sample has no reload command. | Restart, or add a command that calls `zero.reload()`. |

For other startup failures, see
[Troubleshooting](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/troubleshooting.mdx)
and the [error guide](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/guides/errors.mdx).

## Next steps

- [Zero Demo](../zero-demo/README.md) is the full example with scan discovery, data, menus and items.
- [Zero Demo with Paper libraries](../zero-demo-libraries/README.md) lets Paper resolve Zero before load.
- [Progressive adoption](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx)
  compares the manual and managed tiers.
- [Quick start](https://github.com/qianmo2233/Zero-Docs/blob/main/docs/quickstart.md#package-zero-with-maven-shade) builds a distributable shaded plugin.
