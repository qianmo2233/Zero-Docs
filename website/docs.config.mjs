// Documentation modules, navigation roots and content derived from shared
// repository files are configured here. Authored articles live under
// content/docs/<locale>/(latest)/<module>/.
export const docsModules = [
  {
    id: "zero-core",
    title: "Zero Core",
    description: {
      en: "Guides, core concepts, API reference and examples for the Zero library.",
      "zh-CN": "Zero 库的开发指南、核心概念、API 参考与示例。"
    },
    pages: {
      en: [
        "getting-started",
        "guides",
        "core-concepts",
        "cookbook",
        "advanced",
        "---Reference---",
        "api-reference",
        "development"
      ],
      "zh-CN": [
        "getting-started",
        "guides",
        "core-concepts",
        "cookbook",
        "advanced",
        "---参考---",
        "api-reference",
        "development"
      ]
    }
  },
  {
    id: "zero-database",
    title: "Zero Database",
    description: {
      en: "Optional SQL and MongoDB backends, explicit migrations and storage semantics.",
      "zh-CN": "可选的 SQL 与 MongoDB 后端、显式迁移和存储语义。"
    },
    pages: {
      en: ["guides", "---Reference---", "api-reference"],
      "zh-CN": ["guides", "---参考---", "api-reference"]
    }
  }
];

export const sharedPages = [
  {
    path: "(latest)/zero-core/guides/recipes.md",
    title: "Custom recipes",
    description: "Register native recipes and use Zero Ultraft for input costs, dynamic results and automation.",
    source: "reference/docs/recipes.md"
  },
  {
    path: "(latest)/zero-core/guides/recipes.md",
    locale: "zh-CN",
    title: "自定义配方",
    description: "注册原版配方，用 Zero Ultraft 设置原料消耗、动态产物和自动化规则。",
    source: "reference/docs/recipes.zh-CN.md"
  },
  {
    path: "(latest)/zero-core/getting-started/installation.md",
    locale: "zh-CN",
    title: "安装 Zero",
    description: "选择发行包与加载方式：使用 Maven Shade 打包，或通过 Paper libraries 或插件加载器解析依赖。",
    source: "docs/quickstart.zh-CN.md",
    split: "添加依赖"
  },
  {
    path: "(latest)/zero-core/getting-started/first-plugin.md",
    locale: "zh-CN",
    title: "创建第一个插件",
    description: "实现 HelloZero，在 Paper 上运行 /hello Alex 并验证消息目录。",
    source: "docs/quickstart.zh-CN.md",
    split: "创建插件"
  },
  {
    path: "(latest)/zero-core/development/adrs/index.md",
    source: "reference/docs/adr/README.md",
    title: "Architecture decisions",
    description: "Follow how the project chose its module boundaries, platform interfaces and lifecycle."
  },
  {
    path: "(latest)/zero-core/getting-started/installation.md",
    title: "Install the library",
    description: "Choose one artifact and one loading mode: shade Zero, or let Paper resolve it through libraries or a plugin loader.",
    source: "docs/quickstart.md",
    split: "Add the library"
  },
  {
    path: "(latest)/zero-core/getting-started/first-plugin.md",
    title: "Your first plugin",
    description: "Extend ZeroPlugin, register a command and verify the greeting from a YAML catalog.",
    source: "docs/quickstart.md",
    split: "Create the plugin"
  },
  {
    path: "(latest)/zero-core/guides/migration-from-ultitools.md",
    title: "Migrating from UltiTools",
    description: "Port an UltiTools module, match APIs and plan a safe data migration.",
    source: "docs/migration/ultitools.md"
  },
  {
    path: "(latest)/zero-core/cookbook/index.md",
    title: "Examples and recipes",
    description: "Complete example plugins and copyable recipes that combine commands, data, UI and runtime features.",
    source: "docs/cookbook.md"
  },
  {
    path: "(latest)/zero-core/cookbook/sample-plugin.md",
    title: "Sample plugin",
    description: "Build Zero Demo and try saved homes, paginated menus and item persistence on Paper.",
    source: "reference/examples/zero-demo/README.md"
  },
  {
    path: "(latest)/zero-core/cookbook/libraries-sample.md",
    title: "Paper libraries sample",
    description: "Check that Paper can resolve Zero before loading your plugin.",
    source: "reference/examples/zero-demo-libraries/README.md"
  },
  {
    path: "(latest)/zero-core/cookbook/plain-plugin-sample.md",
    title: "Plain JavaPlugin sample",
    description: "A command and a configuration on an ordinary JavaPlugin, without ZeroPlugin.",
    source: "reference/examples/zero-plain/README.md"
  },
  {
    path: "(latest)/zero-core/advanced/compatibility.md",
    title: "Compatibility policy",
    description: "Platform promises, access modes, class loading, reload semantics, capacity and non-goals.",
    source: "reference/COMPATIBILITY.md"
  },
  {
    path: "(latest)/zero-core/development/contributing.md",
    title: "Contributing",
    description: "Prerequisites, build and test lanes, public API workflow, pull requests and review routing.",
    source: "reference/CONTRIBUTING.md"
  },
  {
    path: "(latest)/zero-core/development/build-and-gates.md",
    title: "Build and gates",
    description: "Non-negotiables, toolchain, build commands, outputs and the gate map.",
    source: "reference/PROJECT.md"
  },
  {
    path: "(latest)/zero-core/development/architecture-rules.md",
    title: "Architecture rules",
    description: "Every rule, its checker, its owner and its current status.",
    source: "reference/docs/architecture/rules.md"
  },
  {
    path: "(latest)/zero-core/development/repository-tree.md",
    title: "Repository tree",
    description: "Where to find each module and contract, and how the implementation evolved.",
    source: "reference/docs/architecture/current-tree.md"
  },
  {
    path: "(latest)/zero-core/development/error-codes.md",
    title: "Error codes",
    description: "The ZERO-* catalog, its segments and how diagnostics are logged.",
    source: "reference/docs/error-codes/README.md"
  },
  {
    path: "(latest)/zero-core/development/deprecation.md",
    title: "Upgrade and deprecation ledger",
    description: "Breaking changes and migration steps for every 0.x release.",
    source: "reference/docs/deprecation.md"
  },
  {
    path: "(latest)/zero-core/development/benchmarks.md",
    title: "Benchmarks",
    description: "Benchmark methodology and the reproducible startup-scan baseline.",
    source: "reference/docs/benchmarks.md"
  },
  {
    path: "(latest)/zero-core/development/changelog.md",
    title: "Changelog",
    description: "What changed in each release.",
    source: "reference/CHANGELOG.md"
  },
  {
    path: "(latest)/zero-core/guides/query-dsl.md",
    title: "Fluent queries",
    description: "Filter, order and page repositories with QueryBuilder and the immutable Query value.",
    source: "docs/database.md",
    split: "Fluent queries"
  },
  {
    path: "(latest)/zero-core/guides/query-dsl.md",
    locale: "zh-CN",
    title: "流式查询",
    description: "使用 QueryBuilder 与不可变 Query 值筛选、排序和分页仓储数据。",
    source: "docs/database.zh-CN.md",
    split: "流式查询"
  },
  {
    path: "(latest)/zero-database/guides/backends.md",
    title: "Backends and connections",
    description: "Add the zero-database artifact and connect SQLite, MySQL, PostgreSQL or MongoDB.",
    source: "docs/database.md",
    split: "Select a backend"
  },
  {
    path: "(latest)/zero-database/guides/backends.md",
    locale: "zh-CN",
    title: "后端与连接",
    description: "添加 zero-database 产物并连接 SQLite、MySQL、PostgreSQL 或 MongoDB。",
    source: "docs/database.zh-CN.md",
    split: "选择后端"
  },
  {
    path: "(latest)/zero-database/guides/migrations.md",
    title: "Explicit migrations",
    description: "Declare versioned SQL and MongoDB migrations and apply or roll them back explicitly.",
    source: "docs/database.md",
    split: "Explicit migrations"
  },
  {
    path: "(latest)/zero-database/guides/migrations.md",
    locale: "zh-CN",
    title: "显式迁移",
    description: "声明带版本的 SQL 与 MongoDB 迁移，并显式执行或回滚。",
    source: "docs/database.zh-CN.md",
    split: "显式迁移"
  },
  {
    path: "(latest)/zero-database/guides/limits.md",
    title: "Transactions and limits",
    description: "Thread ownership, real transactions, dirty migration states and backend limitations.",
    source: "docs/database.md",
    split: "Semantics and limits"
  },
  {
    path: "(latest)/zero-database/guides/limits.md",
    locale: "zh-CN",
    title: "事务与限制",
    description: "线程归属、真实事务、迁移失败状态和后端能力限制。",
    source: "docs/database.zh-CN.md",
    split: "语义与限制"
  }
];

export const apiCatalogs = {
  entry: {
    module: "zero-core",
    slice: "entry"
  },
  commands: {
    module: "zero-core",
    slice: "command"
  },
  configuration: {
    module: "zero-core",
    slice: "config"
  },
  messages: {
    module: "zero-core",
    slice: "text"
  },
  items: {
    module: "zero-core",
    slice: "item"
  },
  data: {
    module: "zero-core",
    slice: "data",
    excludePackages: ["dev.akinova.zero.data.database"]
  },
  database: {
    module: "zero-database",
    slice: "data",
    packages: ["dev.akinova.zero.data.database"]
  },
  ui: {
    module: "zero-core",
    slice: "ui"
  },
  runtime: {
    module: "zero-core",
    slice: "runtime",
    types: [
      "Affinity",
      "Autowired",
      "Component",
      "Diagnostic",
      "Diagnostics",
      "ErrorCode",
      "ListenerRegistrar",
      "Name",
      "PlayerCache",
      "PostConstruct",
      "PreDestroy",
      "Priority",
      "ReloadReport",
      "RuntimeBackend",
      "Scheduled",
      "Scheduler",
      "Service",
      "TaskHandle",
      "Ticks",
      "ZeroException",
      "ZeroListener",
      "ZeroScope"
    ]
  },
  execution: {
    module: "zero-core",
    slice: "runtime",
    types: [
      "Execution",
      "ExecutionService",
      "Executor"
    ]
  },
  signals: {
    module: "zero-core",
    slice: "runtime",
    types: [
      "AsyncSignal",
      "AsyncValue",
      "ReadOnlySignal",
      "Ref",
      "Signal",
      "SignalScope",
      "Subscription"
    ]
  },
  selection: {
    module: "zero-core",
    slice: "runtime",
    types: [
      "EntityHandle",
      "Handle",
      "LiveSelection",
      "NumericProperty",
      "PlayerHandle",
      "ReadOnlyProperty",
      "Selection",
      "SelectionService",
      "SingleSelection",
      "SnapshotSelection"
    ]
  }
};
