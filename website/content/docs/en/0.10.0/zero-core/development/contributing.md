---
title: "Contributing"
description: "Prerequisites, build and test lanes, public API workflow, pull requests and review routing."
---
<!-- Generated from reference/CONTRIBUTING.md -->

This page covers the day-to-day workflow for changing Zero: what to read first, how to build and
verify a change, and what a pull request must contain. [PROJECT.md](/docs/zero-core/development/build-and-gates) is the binding
statement of invariants, toolchain versions, the gate map and the definition of done; the
[rule inventory](/docs/zero-core/development/architecture-rules) records each check and its status; decisions live in
the [ADR index](/docs/zero-core/development/adrs).

Using Zero in a plugin rather than changing it? Start with the [quick start](/docs/zero-core/getting-started/installation) and
the [examples](/docs/zero-core/cookbook/sample-plugin).

## 1. Before you start

- Read [PROJECT.md](/docs/zero-core/development/build-and-gates) and the relevant rows in
  [docs/architecture/rules.md](/docs/zero-core/development/architecture-rules).
- Check the [architecture decisions](/docs/zero-core/development/adrs). If your change contradicts an accepted
  ADR, write a new ADR that supersedes it; do not rewrite history.
- Check the seed design's non-goals in [`docs/zero-design.md`](https://github.com/qianmo2233/Zero/blob/main/docs/zero-design.md) before proposing
  a feature. "UltiTools has it" is not a reason to add it here.
- For a structural change (layer, slice, module, package topology, public entry point or rule),
  open an issue or draft pull request with the proposed ADR before writing the implementation.

Reporting a bug? Include the smallest reproduction, the artifact and loading method, and redacted
diagnostics; see the [error-code catalog](/docs/zero-core/development/error-codes).

## 2. Prerequisites

- JDK 25 on `JAVA_HOME` (Temurin in CI). The build rejects other Java versions.
- No global Maven is needed: the wrapper in this repository pins Maven 3.9.11. On Windows use
  `mvnw.cmd`.
- Documentation work: Node.js 24 and the pnpm version pinned in
  [`website/package.json`](https://github.com/qianmo2233/Zero-Docs/blob/main/website/package.json).
- Quick-start and example checks: Python 3 (standard library only) and `unzip`.

The first build downloads the wrapper and dependencies.

## 3. Build, format and test

Run commands from the repository root. Start with the smallest relevant module while iterating,
then run the full gate before review.

| Goal | Command | Notes |
| --- | --- | --- |
| Full gate set | `./mvnw -B -ntp clean verify` | Enforcer, all unit and integration tests, POM/JAR checks, coverage, Spotless, aggregated Javadoc |
| Relocation deep check | `./mvnw -B -ntp clean verify -P relocation` | CI and release run this; asserts the relocated JAR exists and loads it |
| Kernel lane | `./mvnw -B -ntp -pl zero-kernel test` | Kernel has no Paper on its classpath |
| Composition-root lane | `./mvnw -B -ntp -pl zero-bootstrap -am test` | Bootstrap plus upstream modules; end-to-end activation tests live in `zero-paper-platform` |
| Standalone module | `./mvnw -B -ntp -pl zero-data test` | Replace with the module you are changing |
| Format | `./mvnw spotless:apply` | Spotless 3.12.0 with google-java-format 1.32.0 AOSP (100 columns); inspect the diff |

`verify` is required on a clean checkout. Earlier modules write JaCoCo execution data at `verify`,
and `zero-qa` merges the **seven library modules** with `report-aggregate` before `CoverageGateTest`
runs. That gate enforces aggregate line coverage ≥70% plus per-module floors: kernel 75%, api 75%,
data 55%, database 55%, bukkit 65%, bootstrap 30%, paper-platform 50%. The merged report attributes
the integration tests in `zero-paper-platform` to `zero-bootstrap`. A root `test` run can miss
these reports or reuse old ones. Add `-Dzero.coverage.skip=true` only when a standalone gate run
must not evaluate coverage (for example the API-index refresh); do not use it as a substitute for
`verify` in review.

For packaging or class-loading changes, also run `./mvnw -B -ntp clean verify -P relocation`: CI
and release assert that the relocated JAR exists so `RelocationIT` cannot silently skip its deep
check.

Changing a rule or a check: a rule change requires an ADR and an implementation in the same pull
request, and the current tree must pass. Never edit a test or lower a budget to make a violation
disappear; record an exception in [`docs/architecture/debt.md`](https://github.com/qianmo2233/Zero/blob/main/docs/architecture/debt.md) only
with an accepted ADR and an expiry version.

### Public API changes

Public API includes top-level types and public nested types (builders, handles, failure records,
value variants). Both are indexed under separate budgets and need `@since`, Javadoc, an audience,
lifecycle and thread contract, and a place in a contract package.

1. Declare the type with `@since`, Javadoc audience/lifecycle/thread contract and `API status` in
   its package documentation where applicable.
2. Refresh the committed index from the sources; do not edit
   [`compatibility/api-index.json`](https://github.com/qianmo2233/Zero/blob/main/compatibility/api-index.json) by hand. The command works on a
   clean tree without coverage data:

   ```bash
   ./mvnw -B -ntp -pl zero-qa -am test -Dtest=ApiIndexTest \
       -DfailIfNoTests=false -Dzero.api-index.write=true
   git diff -- compatibility/api-index.json
   ```

   `typeCount` is the sum of top-level and nested types. Budgets are **112 top-level types**
   (ADR-0027 raised the original 100 from ADR-0025) and **40 nested public types** (ADR-0025); the
   `0.10.0` index contains 110 top-level + 29 nested = 139 types. `ApiIndexTest` rejects public
   types in unassigned packages and requires Javadoc and `@since` for nested types too.
3. Assign any new type to exactly one catalog in `apiCatalogs` in
   [`website/docs.config.mjs`](https://github.com/qianmo2233/Zero-Docs/blob/main/website/docs.config.mjs). The sync script generates the catalog
   fragment and the module's reference summary. If a slice is split across several API reference
   pages, include the matching generated fragment for that catalog slug in the owning page and
   check the synchronization failure if the include is missing. Public database types live in the
   `data.database` extension package and belong to the `database` catalog under `zero-database`
   (ADR-0027).
4. Update the hand-written API reference page, Javadoc, examples, the
   [migration guide](/docs/zero-core/guides/migration-from-ultitools), the [deprecation ledger](/docs/zero-core/development/deprecation),
   the [changelog](/docs/zero-core/development/changelog) and release notes together. Verify again without the write flag.

### Sample plugins and quick start

The three standalone examples and the [benchmarks](https://github.com/qianmo2233/Zero/blob/main/zero-benchmarks/README.md) build separately
against the installed artifact. This sequence mirrors the CI sample job:

```bash
./mvnw -B -ntp -DskipTests -Djacoco.skip=true install
./mvnw -B -ntp -f examples/zero-plain/pom.xml package
./mvnw -B -ntp -f examples/zero-demo/pom.xml package
./mvnw -B -ntp -f examples/zero-demo-libraries/pom.xml package
python3 scripts/quickstart.py
hello_dir="$(mktemp -d)"
unzip -q target/hello-zero.zip -d "$hello_dir"
./mvnw -B -ntp -f "$hello_dir/hello-zero/pom.xml" package
```

The last build produces `$hello_dir/hello-zero/target/hello-zero-1.0.0.jar`; confirm `plugin.yml`,
`HelloCommand.class` and the relocated `com/example/libs/hellozero/zero/Zero.class` are inside it,
then [verify it on Paper](/docs/zero-core/getting-started/first-plugin#build-and-verify). On Windows, extract the zip with
your archive tool. The [plain](/docs/zero-core/cookbook/plain-plugin-sample) and
[demo](/docs/zero-core/cookbook/sample-plugin) POMs produce thin JARs; follow their packaging instructions
before testing. The [libraries example](/docs/zero-core/cookbook/libraries-sample) also requires a
resolvable version on the server.

The smoke scripts use the same self-contained demo bundle, so `--bundle-only` validates packaging
without a server or secret. The full scripts wait for readiness, send `zero-smoke`, require
`ZERO-SMOKE OK` and verify a clean stop:

```bash
./scripts/smoke-bundle.sh --bundle-only
PAPER_JAR=/path/to/paper.jar ./scripts/paper-smoke.sh
FOLIA_JAR=/path/to/folia.jar ./scripts/folia-smoke.sh
```

The Paper and Folia scripts default to ports 25577 and 25578 (`SMOKE_PORT` overrides). For the
supply-chain job, resolve the test dependency graph and generate the SBOM plus OSV report
(`target/sbom/zero-sbom.cdx.json`, `target/sbom/osv-report.json`):

```bash
./mvnw -B -ntp -DskipTests -Djacoco.skip=true dependency:list \
    -DincludeScope=test -DoutputFile=target/dependencies.txt
python3 scripts/supply-chain.py --scan
```

CI blocks HIGH/CRITICAL advisories in compile/runtime dependencies.

### Documentation site

Use [Zero-Docs](https://github.com/qianmo2233/Zero-Docs) for guides, translations and the website.
This repository owns the API index, [engineering records](https://github.com/qianmo2233/Zero/blob/main/docs/README.md) and the runnable
[HelloZero example](https://github.com/qianmo2233/Zero/tree/main/examples/hello-zero). To preview changes to these inputs, run the following
from the separate Zero-Docs checkout.

```bash
cd website
pnpm install --frozen-lockfile
pnpm import:zero /path/to/Zero
pnpm types:check
pnpm build
```

Review the generated reference changes in Zero-Docs alongside the source changes in Zero.

## 4. Branches and commits

- Branch names: `feat/<slice>-<description>`, `fix/<slice>-<description>`, `docs/<description>`,
  `chore/<description>`.
- Do not push directly to `main`.
- Use Conventional Commits with one logical change per commit, for example:

```text
feat(command): compile subcommand trees at validation
fix(config): preserve unknown keys when writing defaults
docs(architecture): record the compaction decision
ci: cache the Maven repository by POM hash
```

- Keep a pull request under roughly 400 net lines unless it is a structural change; explain the
  exception in the description.

## 5. Pull request requirements

Fill in [`.github/pull_request_template.md`](https://github.com/qianmo2233/Zero/blob/main/.github/pull_request_template.md). In particular:

- state the layer and slice of the change;
- list any new public type, including its refreshed API-index entry and catalog assignment;
- confirm no `.internal` type entered a public signature;
- confirm no new platform type, `Bukkit.*` call, static mutable state, `ThreadLocal`, package-name
  string, relative resource path or `ServiceLoader`;
- confirm no new runtime dependency or published-POM change, and that both published coordinates
  (when affected) still build self-contained artifacts;
- list the commands you ran and their actual results (counts, not "tests pass");
- update the error catalog, docs, changelog and release notes when behaviour changes.

The [ADR workflow](https://github.com/qianmo2233/Zero/blob/main/.github/workflows/adr-check.yml) checks structural paths (POMs, `zero-qa` gates,
ADRs, `rules.md`, the API index and the distribution) from the changed files and requires an
`ADR-NNNN` reference in the pull-request body. The referenced record must exist.

Structural changes (layer, slice, module, rule, public entry point) require an ADR in `docs/adr/`
with a review date. Debt must be recorded in [`docs/architecture/debt.md`](https://github.com/qianmo2233/Zero/blob/main/docs/architecture/debt.md)
with an owner and an expiry version; the ledger may hold at most ten open rows.

## 6. Review routing

Request the reviewers responsible for each affected slice using the
[slice owners and review routing](https://github.com/qianmo2233/Zero/blob/main/docs/architecture/owners.md). In short:

- one slice, no public API change: that slice owner plus one reviewer;
- cross-slice change: every involved slice owner; the architecture owner decides the boundary;
- public API change: API owner plus maintainer;
- structure change: ADR plus architecture owner plus maintainer;
- release: release owner confirms the API index, migration ledger, changelog, Javadoc and the
  published POMs.

## 7. Language and documentation style

- Code, comments, Javadoc and commit messages: English-first.
- User guides and the authored development pages are translated under matching `zh-CN/` paths.
  Generated contributor, reference and history pages stay English with a fallback notice; ADRs
  keep their Chinese text with an English summary. See the
  [site workflow](/docs/zero-core/development/docs-site).
- The seed design document stays Chinese; ADRs are Chinese with an English summary and follow the
  template in [`docs/adr/README.md`](/docs/zero-core/development/adrs).
- One fact, one place. Link to the single source instead of copying it.
- Numbers in documents need a command or a snapshot date.
- Update source files, not generated output. Add a release note in `docs/releases/<version>.md`
  and its row in `/docs/zero-core/development/releases`; add an ADR and link it from the ADR index.

## 8. Definition of Done

Use the [completion checklist](/docs/zero-core/development/build-and-gates#8-definition-of-done) in PROJECT.md. Before requesting
review, confirm that the relevant gates are green, the API index is refreshed when the public
surface changed, rule/test/debt rows and error codes are updated, documentation and changelog
changes are linked, and no debt was added without an ADR and an expiry.
