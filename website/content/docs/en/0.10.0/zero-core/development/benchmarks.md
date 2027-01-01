---
title: "Benchmarks"
description: "Benchmark methodology and the reproducible startup-scan baseline."
---
<!-- Generated from reference/docs/benchmarks.md -->

Status: living record. Baseline: `0.10.0`. Owner: performance owner. Review: every release and
whenever a start-up or per-call hot path changes.

[StartupBenchmark.resolveAndClose](https://github.com/qianmo2233/Zero/blob/main/zero-benchmarks/src/main/java/dev/akinova/zero/benchmarks/StartupBenchmark.java)
measures container construction, resolution of three components and close. It is a container
resolve/close measurement: it excludes plugin activation, JAR scanning, server start-up, catalog
reads and data access. This standalone JMH project compiles against the locally installed
`zero-paper` JAR. See the
[capacity guide](/docs/zero-core/advanced/performance-and-capacity)
for checks on a live plugin.

The seed design's activation target — 100 components and 20 commands under 100 ms — is measured by
`StartupScanBudgetTest` in `zero-qa`: it compiles a synthetic plugin, then times directory
discovery, class loading, annotation matching and declaration validation through
`ComponentScanner`. The enforced CI threshold is **1500 ms** on shared runners; the documented
target remains **100 ms on a warm server**. In the `0.10.0` real-server probe on Paper
`26.3.build.258`, a plugin scanned 121 classes (100 components, 20 commands and the plugin entry)
in **39 ms** ([audit evidence](https://github.com/qianmo2233/Zero/blob/main/audit/evidence/04-startup-scan.txt)). That probe includes the
real server's class loading and is the reference data for a local smoke run; the unit test's
synthetic measurement is not a substitute for real-server numbers.

## Reproduce the smoke run

From the repository root with JDK 25 on `PATH`, install the library and build the standalone
harness (the same commands CI uses):

```bash
./mvnw -B -ntp -DskipTests -Djacoco.skip=true install
./mvnw -B -ntp -f zero-benchmarks/pom.xml package
java -jar zero-benchmarks/target/zero-benchmarks-0.10.0.jar StartupBenchmark.resolveAndClose \
    -f 1 -wi 1 -i 1 -w 1s -r 1s
```

CI builds the harness and runs the same benchmark as a smoke check
(`-f 1 -wi 0 -i 1 -w 500ms -r 500ms`) with no timing threshold; a compile error or a JMH failure
fails the job. The harness is not part of the Maven reactor and does not ship.

## Historical smoke baseline

Measured on 2026-12-08 with JDK 25 (Temurin 25.0.3), Apple Silicon macOS, one fork, one warm-up
iteration and one measurement second (`-f 1 -wi 1 -i 1 -w 1s -r 1s`):

| Benchmark | Mode | Score |
| --- | --- | --- |
| `StartupBenchmark.resolveAndClose` | `avgt` | `1.187 us/op` |

The result was recorded on 2026-12-08, before the `0.10.0` release; rerun it before using it as a
regression claim. For performance claims, compare multiple forks and iterations on the same machine
and JVM. Record the tested revision, flags, environment and variance alongside the numbers.

## Real-server validation in 0.10.0

The `0.10.0` audit additionally ran Paper `26.3.build.258` and Folia 26.3 build 31 smoke flows (see
the [release notes](/docs/zero-core/development/releases/0.10.0) and `audit/server/` evidence): the self-contained demo
bundle loads, `ZERO-SMOKE OK` is observed and the server stops cleanly. Paper also runs the arena
consumer plugin (`AUDIT-E2E OK stages=9`, `flush=ok`), and Folia passes the probe enable/disable,
item (78/78), scope (20/20), data persistence and command open/close checks. These are correctness
probes, not latency measurements. Real player and client interaction (dialogs, drag-and-drop and
Folia region interaction) remains a manual check; see the release notes' known limitations.
