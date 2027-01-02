---
title: "Install and package Zero"
description: "Resolve Zero 0.13.0 locally and bundle it in a plugin JAR."
---

Your plugin needs Zero twice. The compiler needs its classes when you build, and the server needs those same classes when the plugin starts. **Maven Shade** packages both into a single plugin JAR. Put only the finished plugin in `plugins/`.

1. [Install the exact release](#resolve-the-dependency) in your local Maven repository.
2. [Generate the sample](#generate-the-example-from-a-zero-checkout) or [create the POM and descriptor](#package-zero-with-maven-shade) yourself.
3. Go to [the plugin class](/docs/getting-started/first-plugin) or return to [your existing JavaPlugin](/docs/getting-started/progressive-adoption). The alternative loaders below require a repository that the server can reach.

## Choose one distribution

| Target | Artifact in group `dev.akinova` | Import for your main class |
| --- | --- | --- |
| Paper and Folia | `zero-paper` | `dev.akinova.zero.platform.paper.ZeroPlugin` |

`zero-paper` is the core published coordinate and serves both server families. It selects the
Paper or Folia runtime backend when your plugin starts, so the artifact and the import stay the
same for a Folia build. The optional `zero-database` coordinate adds SQL and MongoDB backends and
is documented in [Zero Database](/docs/guides/data/backends). A plugin targeting Folia must also meet
[Folia's threading requirements](/docs/guides/folia)
before declaring `folia-supported: true` in its descriptor.

Core includes single particle draws and native recipes. Add `zero-particle` for [animations](/docs/guides/particles#animated) or `zero-ultraft` for [custom crafting rules](/docs/guides/recipes). Match the Core version and use the same relocation prefix for all extensions.

## Resolve the dependency

[Zero 0.13.0](https://github.com/qianmo2233/Zero/releases/tag/0.13.0) is a GitHub-only release and is unavailable on Maven Central.
Use the JAR and POM installation instructions on the release page, or check out the
[0.13.0 source](https://github.com/qianmo2233/Zero/tree/0.13.0) and run this command from its root with JDK 25.

```bash
./mvnw -B -ntp install
```

A local install works for compiling and shading. Paper's server-side resolver has its own cache
and repository settings, independent of your developer machine's `~/.m2`, so a local install does
not make the artifact available to the `libraries` or loader modes.

## Generate the example from a Zero checkout

**Optional shortcut.** If you have Python 3, run `python3 scripts/quickstart.py` from the Zero
repository root. The [script](https://github.com/qianmo2233/Zero/blob/main/scripts/quickstart.py) packages the five files in
`examples/hello-zero/`, adds the MIT notice, and writes `target/hello-zero.zip`. Extract the ZIP
**outside the checkout** to keep your edits safe from Maven's `clean` phase. Open the extracted
`hello-zero/pom.xml` and continue at [Build and verify](/docs/getting-started/first-plugin#build-and-verify). The generator always
builds the shaded project; for another loading mode, create the files manually and apply the
changes in that section.

## Package Zero with Maven Shade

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
      <version>0.13.0</version>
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
[MIT notice](https://github.com/qianmo2233/Zero/blob/main/LICENSE) when distributing a bundled copy.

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
[Create the plugin](/docs/getting-started/first-plugin). If Paper should resolve Zero instead, follow
[Paper libraries](/docs/getting-started/installation#paper-libraries) or [Paper plugin loader](/docs/getting-started/installation#paper-plugin-loader) below, then
continue at Create the plugin.

## Choose one loading mode

Pick the mode that matches your deployment before you write the POM. Each mode puts Zero on the
plugin classpath exactly once.

| Mode | Use when | Build | Descriptor | First start |
| --- | --- | --- | --- | --- |
| [Maven Shade](/docs/getting-started/installation#package-zero-with-maven-shade) (tutorial default) | You want a self-contained plugin, an offline server, or a locally built Zero version | Shade and relocate `dev.akinova.zero`; Zero stays on compile scope | `plugin.yml` | No network needed for Zero |
| [Paper libraries](/docs/getting-started/installation#paper-libraries) | Paper's resolver can fetch the exact published version from a configured mirror | Remove Shade; set Zero to `provided` | `plugin.yml` with `libraries:` | Paper fetches Zero on a cold cache |
| [Paper plugin loader](/docs/getting-started/installation#paper-plugin-loader) | Your plugin already uses `paper-plugin.yml` and a `PluginLoader` | Remove Shade; set Zero to `provided` and resolve it in the loader | `paper-plugin.yml` with `loader:` | Paper fetches Zero on a cold cache |

The rest of this section builds the shaded setup. If you choose Paper libraries or the plugin
loader, start from the same POM and plugin descriptor, apply that section's changes, and continue
at [Create the plugin](/docs/getting-started/first-plugin). Keep one loading mode: shading Zero and also letting
Paper resolve it can put two copies of the same classes on the classpath.

## Paper libraries

Use Paper's library resolver when the server can reach the configured repository on the first
start and fetch the exact coordinate. Start from the POM and `plugin.yml` above, then apply three
changes:

1. Remove the `maven-shade-plugin` plugin from `<build><plugins>` and add `<scope>provided</scope>`
   to the `zero-paper` dependency. The plugin JAR no longer contains Zero.
2. Append these lines at the top level of `plugin.yml`:

```yaml
libraries:
  - dev.akinova:zero-paper:0.13.0
```

3. Build as usual and inspect the JAR as described in [Build and verify](/docs/getting-started/first-plugin#build-and-verify). It
   should contain no `dev/akinova/zero/` entries. Deploy the plugin JAR only.

Paper resolves the library before the plugin main class loads. A resolution failure there prevents
`onEnable()` from running. See the [libraries example](/docs/examples/libraries)
for a minimal classpath check.

> **Paper resolves libraries separately from Maven.** The server uses its own repositories and a
> cache under `libraries/`; a local `./mvnw install` does not populate them. A cold start needs
> network access, and a cached copy may hide a fresh download. Keep the build and server versions
> identical, and never combine this mode with Shade.

The [compatibility policy](/docs/api/compatibility) covers class loading and relocation.

## Paper plugin loader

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
                new DefaultArtifact("dev.akinova:zero-paper:0.13.0"), null));
        builder.addLibrary(resolver);
    }
}
```

Paper loads this class before Zero is available, so use only the server's loader APIs here. A new
`MavenLibraryResolver` starts without repositories; the example registers Paper's Maven Central
mirror, and the dependency coordinate must match the version used to compile the plugin. This
option uses Paper's experimental loader API. Test resolution on a clean server with the intended
mirror before distributing the plugin; a resolution failure prevents `onEnable()` from running.

The [compatibility policy](/docs/api/compatibility) covers class loading and relocation.

**Related pages** · [Build HelloZero](/docs/getting-started/first-plugin) · [Paper libraries](/docs/examples/libraries)
