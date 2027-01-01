---
title: "Architecture decisions"
description: "Follow how the project chose its module boundaries, platform interfaces and lifecycle."
---
<!-- Generated from reference/docs/adr/README.md -->

Status: active. Owner: architecture owner. Review: each new ADR and each release.

Each architecture decision record (ADR) covers one structural decision. To reverse a decision,
add a superseding ADR and retain the original record.

For the current entry path, follow [platform interfaces](/docs/zero-core/development/adrs/0015-platform-entry-interfaces),
[default discovery](/docs/zero-core/development/adrs/0016-zeroplugin-default-scan) and
[explicit declarations](/docs/zero-core/development/adrs/0019-progressive-adoption). For current package names and checks,
use the [repository map](/docs/zero-core/development/repository-tree) and [rules](/docs/zero-core/development/architecture-rules).

## Index

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](/docs/zero-core/development/adrs/0001-four-layers-and-eight-slices) | Four layers and eight slices; `.internal` is implementation, not API | accepted |
| [0002](/docs/zero-core/development/adrs/0002-adventure-as-text-vocabulary) | Adventure value types are allowed in `kernel`; runtime text machinery is not | accepted |
| [0003](/docs/zero-core/development/adrs/0003-controlled-platform-types) | A closed allowlist of platform types may appear in public signatures | accepted |
| [0004](/docs/zero-core/development/adrs/0004-one-artifact-four-modules) | Four reactor modules, one shaded published artifact with a flattened POM | superseded by [0013](/docs/zero-core/development/adrs/0013-ten-modules-three-artifacts) |
| [0005](/docs/zero-core/development/adrs/0005-zero-baseline-and-rules-as-code) | No structural baseline; violations fail; exceptions need an ADR and an expiring debt row | accepted |
| [0006](/docs/zero-core/development/adrs/0006-bootstrap-internal-access) | The composition root may import lower-layer internals; no other slice may | accepted |
| [0007](/docs/zero-core/development/adrs/0007-data-slice-and-async-json) | Data contracts live in `kernel.data`; the JSON backend is a platform adapter with an async writer | accepted |
| [0008](/docs/zero-core/development/adrs/0008-ui-dialog-and-item-mechanism) | Paper dialogs are the UI mechanism; item rendering stays in `game.item` under a narrow exception | accepted |
| [0009](/docs/zero-core/development/adrs/0009-release-and-publishing) | Maven Central is the release channel; releases are version-agnostic and signed | accepted |
| [0010](/docs/zero-core/development/adrs/0010-api-budget-and-v02-surface) | The public-top-level-type budget is 100; `0.2.0` adds `ClickKind` and `LocaleResolver` and fills the designed API gaps | accepted; public nested types and the separate 40-type budget are added by [0025](/docs/zero-core/development/adrs/0025-nested-api-budget) |
| [0011](/docs/zero-core/development/adrs/0011-0.4.0-entry-surface-and-policy-additions) | `0.4.0` adds five public types and `Zero.reload()` to close deferred developer-experience gaps; the layers, slices, modules and allowlist stay unchanged | accepted |
| [0012](/docs/zero-core/development/adrs/0012-rule-inventory-and-package-map) | The rule budget is 26 and the current-state documents (rules, current tree) govern the shipped package and port inventory | accepted, budget raised by [0014](/docs/zero-core/development/adrs/0014-platform-spi-and-explicit-injection) |
| [0013](/docs/zero-core/development/adrs/0013-ten-modules-three-artifacts) | Ten leaf modules, three distributions under `distribution/`, and the `game→api`/`platform.data→data`/`bukkit`/`paper`/`folia` package renames | superseded by [0022](/docs/zero-core/development/adrs/0022-single-paper-family-artifact) |
| [0014](/docs/zero-core/development/adrs/0014-platform-spi-and-explicit-injection) | The composition root depends on the `Platform` SPI only; `Zero.builder(plugin, platform)` and `ZeroPlugin.platform()` inject the implementation explicitly | accepted |
| [0015](/docs/zero-core/development/adrs/0015-platform-entry-interfaces) | The three platform entries are plugin interfaces extending `PlatformFactory`; a plugin class declares `implements XxxPlatform` and static factories replace the public constructors | superseded by [0022](/docs/zero-core/development/adrs/0022-single-paper-family-artifact) |
| [0016](/docs/zero-core/development/adrs/0016-zeroplugin-default-scan) | `ZeroPlugin` scans the plugin main class package by default and `configure(...)` becomes an optional, additive no-op | accepted; the "scan is required" clause is superseded by ADR-0019 |
| [0017](/docs/zero-core/development/adrs/0017-selection-api) | The UltiTools selection API lands in the `runtime` slice behind `Zero#selection()`/`Platform#selection()`, with two new controlled platform types and `ZERO-5005` | accepted |
| [0018](/docs/zero-core/development/adrs/0018-signal-api) | `0.7.0` adds a scope-owned signal graph in the `runtime` slice behind `Zero#signals()`; the container keeps object identity, the graph is confined to the global thread and uses 42xx errors | accepted |
| [0019](/docs/zero-core/development/adrs/0019-progressive-adoption) | `0.8.0` makes adoption progressive: `scan` is optional, `command`/`component`/`config` declare one class, slices are created on first use, and `Zero.builder(JavaPlugin)` is the ordinary-plugin entry | accepted |
| [0020](/docs/zero-core/development/adrs/0020-temporary-listener-api) | `0.9.0` ports the UltiTools temporary listener as `Zero#listener(Class)`/`ZeroListener` in the `runtime` slice, adds the `ListenerRegistrar` port and two controlled platform types, and makes the owning instance clean up at close | accepted |
| [0021](/docs/zero-core/development/adrs/0021-execution-contexts) | `0.9.0` adds `ExecutionService`/`Executor`/`Execution` in the `runtime` slice behind `Zero#executors()`; global, async, region and entity contexts are explicit, result chains return to the owning context, and no API hides Folia's concurrency boundaries | accepted |
| [0022](/docs/zero-core/development/adrs/0022-single-paper-family-artifact) | `paper` absorbs `folia`; one `zero-paper` coordinate serves both; `ZeroPlugin` declares the platform and the entry interfaces are removed; the gates move to `qa` | accepted |
| [0023](/docs/zero-core/development/adrs/0023-item-data-components) | `ItemSpec` exposes typed, snapshot-safe data-component fields (glint, enchantments, tooltip hiding, modern custom model data), component `remove`/`reset`, value equality and amount 1..99; two controlled platform types are appended | accepted |
| [0024](/docs/zero-core/development/adrs/0024-resource-scopes) | `0.10.0` adds `ZeroScope`: listeners, tasks, commands, closeable values and child scopes share one owned lifetime; closing is global-thread, children-first and failure-isolated, and `CommandInstaller` gains runtime registration for one annotated command | accepted |
| [0025](/docs/zero-core/development/adrs/0025-nested-api-budget) | `0.10.0` indexes public nested types (builders, handles, failure records) with status/`@since`/Javadoc, splits the API budget into 100 top-level and 40 nested public types with schemaVersion 2, and rejects public types in unassigned packages | accepted; top-level budget raised to 112 by [0027](/docs/zero-core/development/adrs/0027-zero-database) |
| [0026](/docs/zero-core/development/adrs/0026-audit-remediation-and-overdesign) | `0.10.0` dispositions the audit's over-design findings: keep the architecture, explicit Folia ownership, scopes, item components and 0.9.0 compatibility APIs; converge implementation duplication, split `ItemSpec`, unify the allowlist, index nested types, harden both JSON codecs and replace the YAML line writer with structured writing | accepted |
| [0027](/docs/zero-core/development/adrs/0027-zero-database) | `0.10.0` adds the optional `zero-database` artifact, a `kernel.data.spi.DataBackend` hook, the staged fluent `Repository.query()` DSL and explicitly scanned SQL/MongoDB migrations; the public extension package raises the indexed budget to 112 top-level types | accepted |
| [0028](/docs/zero-core/development/adrs/0028-typed-pdc) | `0.10.0` adds the plugin-scoped typed PDC API (`Pdc`, `Pdc.Key`, `Pdc.View`, `Pdc.Json`) in the item slice, covers item/entity/tile-state/chunk/world containers, adds two controlled platform types and a strict storage-level JSON codec | accepted |

## Format

```markdown
# ADR-NNNN: Title

> English summary: one sentence stating the binding decision.

- 状态：proposed / accepted / superseded by ADR-XXXX / rejected
- 日期：YYYY-MM-DD
- 决策者：owner
- 关联：`docs/zero-design.md` §X；rule IDs

## 背景
## 决策
## 后果
## 替代方案
## 复核日期
```

## Rules

- One decision per record. Split a record that needs two independent decisions.
- State what becomes binding; list what becomes harder, not only what becomes easier.
- Link the governing section of the seed design so a reader can find the evidence.
- Every ADR has a review date. A review that finds the decision still valid updates the date and the
  evidence without rewriting the decision.
- `superseded` records stay in the tree and keep their number.
- The repository policy test enumerates `docs/adr/[0-9]{4}-*.md` from disk: every record must use
  this template, link the seed design, have a non-expired review date and be linked from the index;
  the index may not link a file that does not exist.
- A structural pull request names its ADR in the description; `GOV-Z01` remains the automated
  check for references supplied in the PR body. Reviewers check that structural changes include one.
