# Quick start

Build a Paper plugin that answers `/hello Alex` with **Hello, Alex!**. The tutorial adds Zero to a
Maven project, creates one entry class, one command and one message catalog, then verifies the
plugin on a test server. The default path shades Zero into your plugin JAR, so only that JAR goes
in `plugins/`. If you already extend `JavaPlugin`, you can keep your main class and
[register one command explicitly](../website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx).

## 1. Add the library

This page takes you from an empty directory to a buildable plugin JAR. You choose one artifact and
one loading mode. The main path uses Paper, `zero-paper` and Maven Shade; the
[Paper libraries](#paper-libraries) and [Paper plugin loader](#paper-plugin-loader) sections
replace the Shade setup when Paper should resolve Zero instead of your JAR carrying it.

Start with JDK 25, Maven and a test server matching the [requirements](../website/content/docs/en/%28latest%29/zero-core/getting-started/requirements.mdx).
Zero has no plugin descriptor and needs no `depend` entry, so only your plugin JAR goes in
`plugins/`.

### Choose one distribution

| Target | Artifact in group `dev.akinova` | Import for your main class |
| --- | --- | --- |
| Paper and Folia | `zero-paper` | `dev.akinova.zero.platform.paper.ZeroPlugin` |

`zero-paper` is the core published coordinate and serves both server families. It selects the
Paper or Folia runtime backend when your plugin starts, so the artifact and the import stay the
same for a Folia build. The optional `zero-database` coordinate adds SQL and MongoDB backends and
is documented in [Zero Database](../website/content/docs/en/%28latest%29/zero-database/index.mdx). A plugin targeting Folia must also meet
[Folia's threading requirements](../website/content/docs/en/%28latest%29/zero-core/advanced/folia-and-regions.mdx)
before declaring `folia-supported: true` in its descriptor.

### Choose one loading mode

Pick the mode that matches your deployment before you write the POM. Each mode puts Zero on the
plugin classpath exactly once.

| Mode | Use when | Build | Descriptor | First start |
| --- | --- | --- | --- | --- |
| [Maven Shade](#package-zero-with-maven-shade) (tutorial default) | You want a self-contained plugin, an offline server, or a locally built Zero version | Shade and relocate `dev.akinova.zero`; Zero stays on compile scope | `plugin.yml` | No network needed for Zero |
| [Paper libraries](#paper-libraries) | Paper's resolver can fetch the exact published version from a configured mirror | Remove Shade; set Zero to `provided` | `plugin.yml` with `libraries:` | Paper fetches Zero on a cold cache |
| [Paper plugin loader](#paper-plugin-loader) | Your plugin already uses `paper-plugin.yml` and a `PluginLoader` | Remove Shade; set Zero to `provided` and resolve it in the loader | `paper-plugin.yml` with `loader:` | Paper fetches Zero on a cold cache |

The rest of this section builds the shaded setup. If you choose Paper libraries or the plugin
loader, start from the same POM and plugin descriptor, apply that section's changes, and continue
at [Create the plugin](#2-create-the-plugin). Keep one loading mode: shading Zero and also letting
Paper resolve it can put two copies of the same classes on the classpath.

### Resolve the dependency

These examples target Zero `0.10.0`. Maven resolves `dev.akinova:zero-paper` from your configured
repositories (Maven Central by default). If your repositories do not serve that version yet, or
you are building against this checkout, run the following command **from the [Zero repository](https://github.com/qianmo2233/Zero) root**
with JDK 25. It installs the artifact into your local Maven repository.

```bash
./mvnw -B -ntp install
```

A local install works for compiling and shading. Paper's server-side resolver has its own cache
and repository settings, independent of your developer machine's `~/.m2`, so a local install does
not make the artifact available to the `libraries` or loader modes.

### Generate the example from a Zero checkout

**Optional shortcut.** If you have Python 3, run `python3 scripts/quickstart.py` from the Zero
repository root. The [script](https://github.com/qianmo2233/Zero/blob/main/scripts/quickstart.py) packages the five files in
`examples/hello-zero/`, adds the MIT notice, and writes `target/hello-zero.zip`. Extract the ZIP
**outside the checkout** to keep your edits safe from Maven's `clean` phase. Open the extracted
`hello-zero/pom.xml` and continue at [Build and verify](#build-and-verify). The generator always
builds the shaded project; for another loading mode, create the files manually and apply the
changes in that section.

### Package Zero with Maven Shade

In a separate `hello-zero/` directory, create this `pom.xml`. It compiles with Java 25 and shades
Zero into the plugin JAR with a relocation. The default compile scope includes Zero; the server
provides the Paper API and Adventure at runtime.

<!-- hello-zero: pom.xml -->

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>hello-zero</artifactId>
  <version>1.0.0</version>

  <properties>
    <maven.compiler.release>25</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <repositories>
    <repository>
      <id>papermc</id>
      <url>https://repo.papermc.io/repository/maven-public/</url>
    </repository>
  </repositories>

  <dependencies>
    <dependency>
      <groupId>dev.akinova</groupId>
      <artifactId>zero-paper</artifactId>
      <version>0.10.0</version>
    </dependency>
    <dependency>
      <groupId>io.papermc.paper</groupId>
      <artifactId>paper-api</artifactId>
      <version>26.3.build.258-stable</version>
      <scope>provided</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-compiler-plugin</artifactId>
        <version>3.16.0</version>
        <configuration>
          <parameters>true</parameters>
        </configuration>
      </plugin>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-shade-plugin</artifactId>
        <version>3.6.2</version>
        <executions>
          <execution>
            <phase>package</phase>
            <goals><goal>shade</goal></goals>
            <configuration>
              <createDependencyReducedPom>false</createDependencyReducedPom>
              <relocations>
                <relocation>
                  <pattern>dev.akinova.zero</pattern>
                  <shadedPattern>com.example.libs.hellozero.zero</shadedPattern>
                </relocation>
              </relocations>
            </configuration>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>
```

`<maven.compiler.release>25</maven.compiler.release>` matches the JDK requirement, and
`<parameters>true</parameters>` keeps Java parameter names for annotations that omit a name. The
relocation moves Zero under `com.example.libs.hellozero.zero`, outside the plugin's scan prefix
(`com.example.hellozero`). Keep JAR minimization disabled so classes discovered by annotation
survive packaging. Avoid relocating Paper, Adventure, SnakeYAML or Gson. Include Zero's
[MIT notice](../LICENSE) when distributing a bundled copy.

Create `src/main/resources/plugin.yml` with the following contents. Zero registers the command
itself, so leave out `commands`.

<!-- hello-zero: src/main/resources/plugin.yml -->

```yaml
name: HelloZero
main: com.example.hellozero.HelloZero
version: '1.0.0'
api-version: '1.21'
```

In this descriptor, `name` sets the plugin name and its data folder (`plugins/HelloZero/`); `main`
names the entry class and, for `ZeroPlugin`, the default scan package; `version` identifies this
build; and `api-version: '1.21'` declares the supported API baseline. Leaving `commands` out avoids
a second registration of `hello`, which Zero performs itself.

**Shaded build?** That completes the library setup; continue to
[Create the plugin](#2-create-the-plugin). If Paper should resolve Zero instead, follow
[Paper libraries](#paper-libraries) or [Paper plugin loader](#paper-plugin-loader) below, then
continue at Create the plugin.

### Paper libraries

Use Paper's library resolver when the server can reach the configured repository on the first
start and fetch the exact coordinate. Start from the POM and `plugin.yml` above, then apply three
changes:

1. Remove the `maven-shade-plugin` plugin from `<build><plugins>` and add `<scope>provided</scope>`
   to the `zero-paper` dependency. The plugin JAR no longer contains Zero.
2. Append these lines at the top level of `plugin.yml`:

```yaml
libraries:
  - dev.akinova:zero-paper:0.10.0
```

3. Build as usual and inspect the JAR as described in [Build and verify](#build-and-verify). It
   should contain no `dev/akinova/zero/` entries. Deploy the plugin JAR only.

Paper resolves the library before the plugin main class loads. A resolution failure there prevents
`onEnable()` from running. See the [libraries example](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo-libraries/README.md)
for a minimal classpath check.

> **Paper resolves libraries separately from Maven.** The server uses its own repositories and a
> cache under `libraries/`; a local `./mvnw install` does not populate them. A cold start needs
> network access, and a cached copy may hide a fresh download. Keep the build and server versions
> identical, and never combine this mode with Shade.

The [compatibility policy](https://github.com/qianmo2233/Zero/blob/main/COMPATIBILITY.md) covers class loading and relocation.

### Paper plugin loader

For a plugin already using `paper-plugin.yml`, resolve Zero in a `PluginLoader` that Paper runs
before your plugin classes. Apply the Paper libraries build changes (remove Shade; set Zero to
`provided`), then:

1. Create `src/main/resources/paper-plugin.yml` with the same four descriptor fields and a
   `loader` entry. Keep only this descriptor and omit `libraries`.

```yaml
name: HelloZero
main: com.example.hellozero.HelloZero
version: '1.0.0'
api-version: '1.21'
loader: com.example.loader.ZeroLoader
```

2. Add `src/main/java/com/example/loader/ZeroLoader.java`:

```java
package com.example.loader;

import io.papermc.paper.plugin.loader.PluginClasspathBuilder;
import io.papermc.paper.plugin.loader.PluginLoader;
import io.papermc.paper.plugin.loader.library.impl.MavenLibraryResolver;
import org.eclipse.aether.artifact.DefaultArtifact;
import org.eclipse.aether.graph.Dependency;
import org.eclipse.aether.repository.RemoteRepository;

public final class ZeroLoader implements PluginLoader {
    @Override
    public void classloader(PluginClasspathBuilder builder) {
        MavenLibraryResolver resolver = new MavenLibraryResolver();
        resolver.addRepository(new RemoteRepository.Builder(
                "central", "default", MavenLibraryResolver.MAVEN_CENTRAL_DEFAULT_MIRROR).build());
        resolver.addDependency(new Dependency(
                new DefaultArtifact("dev.akinova:zero-paper:0.10.0"), null));
        builder.addLibrary(resolver);
    }
}
```

Paper loads this class before Zero is available, so use only the server's loader APIs here. A new
`MavenLibraryResolver` starts without repositories; the example registers Paper's Maven Central
mirror, and the dependency coordinate must match the version used to compile the plugin. This
option uses Paper's experimental loader API. Test resolution on a clean server with the intended
mirror before distributing the plugin; a resolution failure prevents `onEnable()` from running.

The [compatibility policy](https://github.com/qianmo2233/Zero/blob/main/COMPATIBILITY.md) covers class loading and relocation.

## 2. Create the plugin

The shaded example adds three files to the POM and descriptor from
[Add the library](#1-add-the-library): a message catalog, the entry class and one command class.
The `ZeroPlugin` base class scans the main class package from the descriptor, so the command is
discovered without a registration call. If you generated the project with
`scripts/quickstart.py`, these files are already in `hello-zero/`; continue at
[Build and verify](#build-and-verify) after reading what each file does.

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

### Write the greeting

Add `src/main/resources/messages/en.yml`. The file name selects the locale (`en.yml` is English),
and the nested keys form the path `hello.greeting`. The command supplies the value of `<name>`.

<!-- hello-zero: src/main/resources/messages/en.yml -->

```yaml
hello:
  greeting: "<green>Hello, <name>!</green>"
```

Zero reads catalogs from the plugin data folder at runtime, not from the JAR. The next section
copies this bundled file there before activation.

### Prepare the catalog before activation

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
[declare classes explicitly](../website/content/docs/en/%28latest%29/zero-core/getting-started/progressive-adoption.mdx).
`ZeroPlugin` declares `onEnable` and `onDisable` as final; use `onZeroEnabled` and `onZeroDisabled`
described in [Extend the plugin](#extend-the-plugin) for lifecycle work.

### Register a command by annotation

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

### Build and verify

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

### Troubleshoot the first run

Start with the last step that worked. Maven resolving Zero, the server loading your plugin, Zero
discovering commands and a sender running one are four separate checks; [troubleshooting](../website/content/docs/en/%28latest%29/zero-core/getting-started/troubleshooting.mdx)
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
[troubleshooting](../website/content/docs/en/%28latest%29/zero-core/getting-started/troubleshooting.mdx) for the next checks and the
[error catalog](https://github.com/qianmo2233/Zero/blob/main/docs/error-codes/README.md) for code-specific fixes.

### Extend the plugin

`ZeroPlugin` owns activation and shutdown; its `onEnable` and `onDisable` are final. Use
`onZeroEnabled(Zero)` for work that needs a running instance and `onZeroDisabled(Zero)` for
cleanup. The latter receives the instance directly because the `zero()` accessor has already been
cleared. In commands and components, prefer constructor injection. Zero initializes each service
when a declaration or accessor first needs it.

| Goal | Follow-up |
| --- | --- |
| Add permissions, cooldowns or suggestions | [Commands](../website/content/docs/en/%28latest%29/zero-core/guides/commands.mdx) |
| Validate YAML, save changes and reload bound models | [Configuration](../website/content/docs/en/%28latest%29/zero-core/guides/configuration.mdx) |
| Localize greetings, titles and action bars | [Messages](../website/content/docs/en/%28latest%29/zero-core/guides/messages.mdx) |
| Save player records or combine writes in a transaction | [Data](../website/content/docs/en/%28latest%29/zero-core/guides/data.mdx) |
| Build an item, menu or form | [Items](../website/content/docs/en/%28latest%29/zero-core/guides/items.mdx) and [Menus and dialogs](../website/content/docs/en/%28latest%29/zero-core/guides/menus-and-dialogs.mdx) |
| Run delayed or repeating tasks | [Scheduling](../website/content/docs/en/%28latest%29/zero-core/guides/scheduling.mdx) |
| React to events or wait for the next click | [Listeners](../website/content/docs/en/%28latest%29/zero-core/guides/listeners.mdx) |
| Return asynchronous work to a player's context | [Scheduling](../website/content/docs/en/%28latest%29/zero-core/guides/scheduling.mdx) and [Execution contexts](../website/content/docs/en/%28latest%29/zero-core/api-reference/execution.mdx) |
| Watch state or load values asynchronously | [Signals](../website/content/docs/en/%28latest%29/zero-core/guides/signals.mdx) |
| Find players, entities or loaded chunks | [Selection](../website/content/docs/en/%28latest%29/zero-core/guides/selection.mdx) |
| Keep per-player state and release it on quit | [Resource scopes](../website/content/docs/en/%28latest%29/zero-core/guides/scopes.mdx#8-per-player-caches-player-caches) |
| Keep an existing `JavaPlugin` lifecycle | [Incremental adoption](../website/content/docs/en/(latest)/zero-core/getting-started/progressive-adoption.mdx) |
| Port an UltiTools module | [Migration guide](migration/ultitools.md) |
| Combine several features | [Cookbook](cookbook.md) |
