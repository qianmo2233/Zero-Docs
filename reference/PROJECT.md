# Building and maintaining Zero

Status: living document. Baseline: `0.11.0` (native recipes and Zero Ultraft). Owner: maintainer.
Review: every release and whenever the build, CI or branch workflow changes.

This file is the single source of truth for **how the repository is built and changed**. Product
intent lives in [`docs/zero-design.md`](https://github.com/qianmo2233/Zero/blob/main/docs/zero-design.md); behaviour promises live
in [`COMPATIBILITY.md`](COMPATIBILITY.md); rule status lives in
[`docs/architecture/rules.md`](docs/architecture/rules.md).

## 1. Non-negotiables

The build checks these constraints to the extent recorded in the [rule inventory](docs/architecture/rules.md).
Exceptions require an ADR and an expiring debt entry.

1. **Four layers and ten top-level modules.** The reactor lists ten modules: the eight library
   modules `zero-kernel`, `zero-api`, `zero-data`, `zero-database`, `zero-bukkit`, `zero-bootstrap`,
   `zero-ultraft` and `zero-paper-platform`; the internal `zero-distribution` aggregator (which holds the
   `zero-paper` distribution); and `zero-qa`. The platform layer contains `zero-data`,
   `zero-database` (optional and not shaded into core), `zero-ultraft`, `zero-bukkit` and `zero-paper-platform`;
   `zero-bootstrap` is the composition root and `zero-paper-platform` depends on it.
   `zero-kernel` has no `paper-api` on its classpath, `zero-api` has no implementation module,
   and the `zero-bootstrap` **compile** classpath contains no implementation module (`ARCH-Z22`).
   The compile edges are `zero-paper-platform → zero-bootstrap, zero-kernel, zero-api, zero-data,
   zero-bukkit`; `zero-bootstrap → zero-kernel, zero-api`; `zero-bukkit → zero-kernel, zero-api,
   zero-data`; `zero-data → zero-kernel, zero-api`; `zero-api → zero-kernel`; and the optional
   `zero-ultraft → zero-api, zero-kernel` and `zero-database → zero-kernel`. `zero-qa` sits outside the layers: it depends on the eight
   library modules at runtime scope for the gates and coverage aggregation, carries the repository
   gates and ships no production classes.
2. **Eight owned slices.** `runtime`, `command`, `config`, `text`, `item`, `data`, `ui`, `entry`.
   A slice may import another slice's contract packages (its root package, `.spi` and declared
   subpackages such as `.annotation`); it may never import another slice's `.internal` package.
3. **`.internal` is not public API.** Another slice may not import it; the composition root and the
   two platform entry packages may instantiate lower-layer internals (ADR-0006, ADR-0014).
4. **The root package holds exactly two types:** `Zero` and `ZeroBuilder`. `ZeroPlugin` lives in
   `dev.akinova.zero.platform.paper` and is the Paper-family entry base class (ADR-0022).
5. **No static mutable state, no static registries, no `getInstance()`.** Every plugin owns its
   `Zero` instance. Static members are constants, pure functions or immutable stateless singletons.
6. **No third-party runtime dependency.** Every published POM has no `<dependencies>`; only
   `paper-api`, Adventure and optional database drivers appear as `provided` in the build. Never
   shade `org.bukkit`, `net.kyori`,
   `com.google`, `io.papermc`, `org.yaml`, `com.mojang` or JetBrains annotations into an artifact.
7. **No `ServiceLoader`, `META-INF/services`, package-name string literals, relative resource paths,
   runtime downloads or Bukkit internals.** Shade relocation only rewrites bytecode references.
8. **No `Bukkit.*` static call outside `platform` and `bootstrap`.** `platform` includes the
   `zero-bukkit` and `zero-paper-platform` modules. Direct Bukkit use by consumer plugins is always
   allowed; the rule
   constrains this library's layers, not its users.
9. **Three published coordinates:** `dev.akinova:zero-paper`, which carries the Paper and Folia
   runtime backends and the composition root, and the optional
   `dev.akinova:zero-database`, which carries JDBC and MongoDB stores and explicit migrations.
   `dev.akinova:zero-ultraft` is a separate optional item extension (`zero-api`, `zero-kernel` and provided Paper).
   Neither optional JAR is shaded into core. Plugins select database support through
   `ZeroBuilder.dataBackend(...)` and supply their own drivers. Internal modules, `zero-qa` and
   the `zero-distribution` aggregator never deploy.
10. **No baseline file.** A rule violation fails the build; exceptions are ADR + debt rows with an
    owner, an expiry version and an exit condition.

## 2. Toolchain

| Item | Value |
| --- | --- |
| JDK | 25 (Temurin in CI); `JAVA_HOME` must point at JDK 25 |
| Maven | 3.9.11 via `./mvnw` (no global install required) |
| Paper API | `26.3.build.258-stable` (`provided`) |
| Adventure | `5.2.0` (`provided`) |
| Formatter | Spotless 3.12.0 + google-java-format 1.32.0, AOSP style |
| Test stack | JUnit 6.1.3, AssertJ 3.27.7, ArchUnit 1.5.1 |
| Docs site | Node.js 24 and pnpm in the separate [Zero-Docs](https://github.com/qianmo2233/Zero-Docs) checkout |

`google-java-format` fixes its column limit at 100 characters; the design document's 120 is not
configurable with this formatter. **Formatting authority is Spotless**; the AOSP style gives the
required 4-space indentation.

## 3. Build commands

```bash
export JAVA_HOME=/path/to/jdk-25

./mvnw -B -ntp clean verify                 # full gate set: Enforcer, tests, package, POM/JAR ITs, Spotless
./mvnw -B -ntp clean verify -P relocation   # additionally builds and loads the relocated JAR (CI and release)
./mvnw -B -ntp -pl zero-bootstrap -am test        # composition-root tests plus upstream modules (end-to-end MockBukkit activation tests live in zero-paper-platform)
./mvnw -B -ntp -pl zero-kernel test              # kernel lane: no Paper on the classpath
./mvnw -B -ntp -pl zero-bootstrap -am dependency:tree -Dscope=compile   # composition root: no implementation on the compile classpath
./mvnw -B -ntp -pl zero-distribution/zero-paper -am verify
./mvnw -B -ntp -pl zero-qa -am test -Dtest=ApiIndexTest -Dsurefire.failIfNoSpecifiedTests=false -Dzero.api-index.write=true   # refresh compatibility/api-index.json
./mvnw spotless:apply                        # rewrite Java sources with the canonical format
python3 scripts/quickstart.py                     # export examples/hello-zero
```

Use `verify` when the reactor includes the `zero-qa` gates. `zero-qa` runs the JaCoCo
`report-aggregate` goal over the eight library modules and `CoverageGateTest` reads
`target/site/jacoco-aggregate/jacoco.xml`, so integration tests in `zero-paper-platform` are
attributed to `zero-bootstrap` instead of being invisible to it. The gate enforces aggregate line
coverage ≥70% and per-module floors: kernel 75%, api 75%, data 55%, database 55%, ultraft 65%, bukkit 65%,
bootstrap 30%, paper-platform 50%. `-Dzero.coverage.skip=true` skips only that coverage test (it is
the documented way to run the API index refresh on a clean tree). Standalone examples,
the tutorial project and benchmarks have [separate build steps](CONTRIBUTING.md#sample-plugins-and-quick-start).

Real-server smoke:

```bash
./scripts/smoke-bundle.sh --bundle-only        # self-contained demo bundle; no server/secret needed
PAPER_JAR=/path/to/paper.jar ./scripts/paper-smoke.sh
FOLIA_JAR=/path/to/folia.jar ./scripts/folia-smoke.sh
```

The full scripts wait for `Done (`, send `zero-smoke`, require `ZERO-SMOKE OK` and a clean stop, and
use ports 25577 (Paper) / 25578 (Folia) unless `SMOKE_PORT` overrides them. For the dependency
SBOM/OSV scan, resolve the test graph and then run the scanner:

```bash
./mvnw -B -ntp -DskipTests -Djacoco.skip=true package dependency:list \
    -DincludeScope=test -DoutputFile=target/dependencies.txt
python3 scripts/supply-chain.py --scan
```

### Outputs

| File | Produced by |
| --- | --- |
| `zero-distribution/zero-paper/target/structure-report.md` / `.json` | `StructureReportIT` |
| `zero-distribution/zero-paper/target/zero-paper-<version>.jar` | jar + shade |
| `zero-distribution/zero-paper/target/zero-paper-<version>-sources.jar` / `-javadoc.jar` | source and Javadoc plugins |
| `zero-distribution/zero-paper/.flattened-pom.xml` | flatten plugin (gitignored) |
| `zero-ultraft/target/zero-ultraft-<version>.jar` / `-sources.jar` / `-javadoc.jar` | optional Ultraft binaries and API documentation |
| `zero-database/target/zero-database-<version>.jar` / `-sources.jar` / `-javadoc.jar` | jar, source and Javadoc plugins for the optional coordinate |
| `zero-database/.flattened-pom.xml` | flatten plugin (gitignored) |
| `zero-qa/target/site/jacoco-aggregate/jacoco.xml` | merged JaCoCo report consumed by `CoverageGateTest` |
| `target/sbom/zero-sbom.cdx.json` / `target/sbom/osv-report.json` | `scripts/supply-chain.py` in the CI supply-chain job |

## 4. Gate map

| Gate | Location | Blocks |
| --- | --- | --- |
| JDK/Maven/upper-bound/banned dependencies | `pom.xml` (Enforcer) | `validate` |
| Layer direction and back edges | module dependency graph + Enforcer | `validate` |
| POM scopes and allowlists | `DependencyPolicyTest` | `test` |
| Layers, slices, cycles, internal leaks, kernel purity, data purity, Bukkit access, root package, bootstrap abstraction | `ArchitectureTest` | `test` |
| Gate non-vacuity | `ArchitectureRuleSelfTest`, `SourceRulesSelfTest` | `test` |
| Forbidden APIs, package names, resource paths, static state, file length, unassigned packages | `SourceRulesTest` (javac syntax tree) | `test` |
| Contract package documentation, docs presence, ADR enumeration/template/dates, error catalog, debt expiry | `RepositoryPolicyTest` | `test` |
| Kernel lane has no Paper | `KernelLaneTest` + CI | `test` |
| Self-contained published POM, third-party-free JAR, size budget, platform isolation, driver-free optional database artifact | `PublishArtifactIT` (zero-paper, zero-ultraft and zero-database) | `verify` |
| Structure report | `StructureReportIT` | `verify` |
| Formatting | Spotless | `verify` |
| Public platform-type allowlist (fields, generics, arrays, superclasses; single-sourced with the API index) | `PlatformTypeAllowlistTest` | `test` |
| Public API index, layered budgets, Javadoc/`@since`, nested types | `ApiIndexTest` | `test` |
| Version/baseline/toolchain facts, API counts, quickstart and example versions, CHANGELOG head | `DocumentationConsistencyTest` | `test` |
| Startup scan budget (100 components + 20 commands; CI threshold 1500 ms, target 100 ms) | `StartupScanBudgetTest` | `test` |
| CI workflow policy (jobs, pinned actions, secrets, smoke/supply-chain lanes) | `CiWorkflowPolicyTest` | `test` |
| Published JAR integrity and relocated JAR class loading | `RelocationIT` | `verify`; the deep relocated check needs `-P relocation`, and CI/release assert the artifact exists |
| Merged coverage and per-module floors | JaCoCo `report-aggregate` + `CoverageGateTest` | `verify` (skip with `-Dzero.coverage.skip=true`) |
| Aggregated Javadoc | `maven-javadoc-plugin` | `verify` |
| Central publishing profile | `maven-gpg-plugin`, `central-publishing-maven-plugin` | `release` profile / tag |
| Quick-start project and standalone samples | `scripts/quickstart.py` and example POMs | CI sample job |
| Self-contained demo bundle and real Paper/Folia smoke | `scripts/paper-smoke.sh` / `scripts/folia-smoke.sh` (`--bundle-only` needs no server) | CI smoke jobs; real-server step needs the download secret |
| Dependency SBOM and vulnerability scan | `scripts/supply-chain.py` | CI supply-chain job |
| Documentation site build, type-check, internal links and generated type catalog (154 rows, nested types) | `Zero-Docs/website/scripts/sync-docs.mjs`, `Zero-Docs/website/scripts/check-export.mjs` + `next build` (`Zero-Docs/.github/workflows/docs.yml`) | Zero-Docs workflow |
| Structural pull request names a resolvable ADR | `.github/workflows/adr-check.yml` | `pull_request` |

The detailed rule inventory and current status are in [`docs/architecture/rules.md`](docs/architecture/rules.md).

## 5. Branch, commit and review workflow

- Branches: `feat/<slice>-<desc>`, `fix/<slice>-<desc>`, `docs/<desc>`, `chore/<desc>`. Do not push
  directly to `main` after the initial scaffold.
- Commits: Conventional Commits with a slice scope where possible, e.g. `feat(command): ...`,
  `fix(config): ...`, `docs(architecture): ...`, `ci: ...`. One logical change per commit.
- Pull requests: target `main`, keep the net change under ~400 lines unless structural, and fill the
  PR template. Structural PRs state the ADR number in the description.
- Review routing: the owning slice reviewer plus one reviewer; cross-slice changes require all
  involved owners; public API, layer, slice or module changes require maintainer approval.
- Merge: squash with the PR number retained; no force-push to shared branches.
- Changes to a rule, a layer, a slice, the module topology, or a public entry point require an ADR.
  A new rule must make the current tree pass in the same PR; there is no "rule plus baseline" path.

## 6. Documentation rules

- Code, comments, javadoc and commit messages are English-first. User guides are English-first with
  a Chinese translation that may lag but must be marked as such.
- The seed design document stays Chinese; ADRs are Chinese with an English summary and follow the
  template in [`docs/adr/README.md`](docs/adr/README.md).
- One fact, one place. Link instead of copying.
- Follow the [document map](https://github.com/qianmo2233/Zero/blob/main/docs/README.md) and [site workflow](https://github.com/qianmo2233/Zero-Docs/blob/main/website/content/docs/en/%28latest%29/zero-core/development/docs-site.mdx).
  In [Zero-Docs](https://github.com/qianmo2233/Zero-Docs), update guides and API reference pages.
  Refresh published records from this checkout with `pnpm import:zero /path/to/Zero` in
  `Zero-Docs/website/` and verify the resulting site there.
- The development section (`Contributing and project`) publishes authored pages plus generated
  contributor, reference and history pages. Internal repository records (slice owners, the debt
  ledger, the UltiTools gap audit and the seed design record) stay in the repository and are
  linked through GitHub, never as site pages. Authored development pages carry Simplified Chinese
  translations where present; generated pages stay English with a fallback notice.
- Every public type must carry `@since`, audience, lifecycle and thread contract, and an
  API-index entry before it is considered stable.

## 7. Instructions for coding agents

1. Read this file, `COMPATIBILITY.md`, `docs/architecture/rules.md` and the relevant ADR before
   editing. The seed design document is the intent source, not executable truth.
2. Run `./mvnw -B -ntp clean verify` with JDK 25 before declaring any task done; add
   `-P relocation` when packaging or class loading changes. Do not skip a gate, lower a budget or
   edit a test to make a violation disappear.
3. Never add a runtime dependency, a `Bukkit.*` call outside `platform`/`bootstrap`, a static mutable
   field, a project package-name string or a `ServiceLoader` entry. The only permitted runtime probe
   is the Folia class check in `PaperPlatforms` (ADR-0014, ADR-0022). If a task seems to need another one,
   stop and write an ADR instead.
4. Do not edit generated files (`target/`, `.flattened-pom.xml`) and do not commit build output.
5. Keep `docs/architecture/rules.md`, the error catalog and the changelog in sync with behaviour
   changes in the same commit.
6. Preserve `.gitattributes` line endings: LF everywhere except `*.cmd` and `*.bat`.

## 8. Definition of Done

A change is done only when:

- it lives in the correct layer and slice, and every gate is green;
- new public API has an index entry, `@since`, audience, lifecycle and thread contract;
- unit tests plus at least one integration test cover the slice;
- error codes, documentation and the changelog are updated;
- performance budgets (startup, JAR size, main-thread blocking) are unaffected;
- the merged JaCoCo report covers the eight library modules and passes the aggregate threshold plus
  the per-module floors;
- the published distributions (`zero-paper`, `zero-ultraft` and `zero-database`) build self-contained
  artifacts and their artifact ITs pass;
- when the documentation site changes, `pnpm build` (including the export and link checks) passes;
- no new debt was added, or an ADR and an expiring debt row were added with it;
- the example plugin or cookbook has a runnable snippet.
