---
title: "Paper libraries"
description: "Test server-side resolution before moving a production plugin away from Shade."
---

This project has no gameplay commands. Its observable result is a successful startup with Zero supplied by Paper. It lets you separate a dependency resolution problem from a command or configuration problem.

Installing Zero 0.13.0 in your local Maven repository does not make it available to Paper. You need a repository the test server can reach that actually serves this version. Otherwise use [Shade](/docs/getting-started/installation#package-zero-with-maven-shade).

[Open the project](https://github.com/qianmo2233/Zero/tree/0.13.0/examples/zero-demo-libraries)

## Prerequisites

- JDK 25 on your `PATH`; Maven and `jar` both run on it (see
  [requirements](/docs/getting-started/requirements)).
- Commands run from the repository root, where the Maven wrapper `./mvnw` lives.
- A Paper `26.3` test server that can reach the repository or mirror on first start. A fresh server
  directory or a cleared `libraries/` cache makes the resolution visible again.
- Network access on the first build for the PaperMC repository and Maven Central.

## The two declarations

| Where | Declaration | What it does |
| --- | --- | --- |
| [pom.xml](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-demo-libraries/pom.xml) | `dev.akinova:zero-paper:0.13.0` with `provided` scope | Supplies the compile-time API. Maven leaves the classes out of the plugin JAR. |
| [plugin.yml](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-demo-libraries/src/main/resources/plugin.yml) | `libraries: - dev.akinova:zero-paper:0.13.0` | Tells Paper to fetch and load the same coordinate before the plugin main class is loaded. |

A local `./mvnw install` satisfies only the first row. Paper's resolver uses its own repository
configuration and its `libraries/` cache; it does not read your build machine's `~/.m2` repository.
The exact version must be reachable through Paper's configured repository (or mirror) on the first
start. If the artifact is not published there or the server cannot reach the network, use
[Maven Shade](/docs/getting-started/installation#package-zero-with-maven-shade) instead; never mix the two
modes in one plugin.

## Build and verify

```bash
./mvnw -B -ntp install
./mvnw -B -ntp -f examples/zero-demo-libraries/pom.xml clean package
jar tf examples/zero-demo-libraries/target/zero-demo-libraries-0.13.0.jar
```

The first command installs the checkout locally so compilation resolves; skip it when
`dev.akinova:zero-paper:0.13.0` is already available to Maven. In the JAR listing, check that
`plugin.yml` and `com/example/zerolibraries/LibrariesDemoPlugin.class` are present and that there are
**no** `dev/akinova/zero/` entries. A plugin JAR that contains Zero was built in Shade mode; pick one
loading mode per plugin.

1. Stop the Paper test server and copy only `zero-demo-libraries-0.13.0.jar` into `plugins/`. Keep the
   standalone `zero-paper-0.13.0.jar` out of `plugins/`; it has no `plugin.yml` and is not a server
   plugin.
2. Start the server with access to the configured repository and wait for `Done (`. Paper resolves
   `dev.akinova:zero-paper:0.13.0` before the plugin's main class loads.
3. Check the log for `ZeroDemoLibraries` enabling and the Zero activation summary:

   ```text
   [Zero] Scanned 1 classes in 1 ms: 0 components, 0 configs, 0 commands (0 routes), 0 listeners, 0 scheduled tasks.
   ```

   The single scanned class is `LibrariesDemoPlugin`; the zero declaration counts are expected.
   Run `/plugins` and confirm `ZeroDemoLibraries` is listed and enabled.
4. If Paper already cached the coordinate under the server's `libraries/` directory, it may reuse it
   without a fresh download. Start from a fresh server directory or remove that cached entry when
   you need to test resolution again.

If startup fails before the summary, the resolution step failed: compare the version in `pom.xml`
and `plugin.yml`, read Paper's resolution log, and confirm that the repository or mirror serves both
the POM and the JAR for that coordinate.

## Compare two starts [#try-it]

Start a new test directory with an empty library cache. Save the dependency resolution log. Stop the server and start that same directory again. Success on the second run alone can be a cache hit. A clean start is the important test for a new installation.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Startup stops while resolving `dev.akinova:zero-paper:0.13.0` | The version is unpublished or unreachable from the server, or the mirror lacks the POM/JAR. | Publish both artifacts to a reachable repository, fix the server mirror, or switch to [Maven Shade](/docs/getting-started/installation#package-zero-with-maven-shade). |
| The plugin is missing or disabled with a dependency error | `libraries:` is absent from the deployed `plugin.yml`, or its coordinate differs from the build. | Copy the descriptor from this sample and keep both versions at `0.13.0`. |
| `NoClassDefFoundError: dev/akinova/zero/...` after the plugin loads | Zero was not resolved onto the plugin classpath. | Check Paper's log for an earlier resolution error; re-run this sample from a clean server directory. |
| Zero appears twice or classes clash | The plugin also shades Zero or `zero-paper-0.13.0.jar` is in `plugins/`. | Pick one loading mode and remove the library JAR from `plugins/`. |
| No commands respond | Expected: this sample registers nothing. | Use [Zero Plain](/docs/examples/plain) or [Zero Demo](/docs/examples/demo) for interactive checks. |

## Folia and other modes

This sample targets Paper. It has no runtime behavior, so there is nothing Folia-specific to verify
here; see [Folia and regions](/docs/guides/folia)
for the threading rules a real Folia plugin must follow. For the resolver's contract and the other
loading modes, see [Paper libraries](/docs/getting-started/installation#paper-libraries) in the quick start.

## Check the result

Inspect the thin JAR and server resolution log independently. Successful compilation alone cannot prove a cold server can load the dependency.

**Related pages** · [Install and package Zero](/docs/getting-started/installation) · [Diagnose startup](/docs/troubleshooting/first-run)
