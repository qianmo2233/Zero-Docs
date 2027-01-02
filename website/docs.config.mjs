// Only the 0.10.0 archive uses nested module tabs. Never derive its order from latest.
export const archiveModules = [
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

export const modules = ['zero-core', 'zero-database', 'zero-ultraft', 'zero-particle'];
export const sections = [
  'getting-started', 'guides', 'concepts', 'examples', 'api', 'troubleshooting', 'migration',
];

// Reviewed upstream facts. These are inputs to validation, never published verbatim.
export const records = ['COMPATIBILITY.md', 'CHANGELOG.md', 'docs/deprecation.md', 'docs/error-codes/README.md'];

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
    slice: "item",
    excludePackages: ["dev.akinova.zero.ultraft"]
  },
  particles: {
    module: "zero-core",
    slice: "particle",
    excludePackages: ["dev.akinova.zero.particle"]
  },
  data: {
    module: "zero-core",
    slice: "data",
    excludePackages: ["dev.akinova.zero.data.database"]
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
  },
  database: {
    module: "zero-database",
    slice: "data",
    packages: ["dev.akinova.zero.data.database"]
  },
  recipes: {
    module: "zero-ultraft",
    slice: "item",
    packages: ["dev.akinova.zero.ultraft"]
  },
  animations: {
    module: "zero-particle",
    slice: "particle",
    packages: ["dev.akinova.zero.particle"]
  },
};

// Navigation is independent of public paths. Expand the small groups inline
// and keep large reference collections collapsible. Freeze this order on release.
export function readingOrder(locale) {
  const label = (en, zh) => `---${locale === 'zh-CN' ? zh : en}---`;
  return [
    label('Getting started', '开始'), '...getting-started',
    label('Essentials', '基础'), '...guides',
    label('Zero in depth', '深入理解 Zero'), '...concepts', 'guides/scopes',
    label('Player interaction', '游戏交互'),
    'guides/items', 'guides/menus-and-dialogs', 'guides/scoped-inventories',
    'guides/recipes', 'guides/machines', 'guides/particles',
    label('Data management', '数据管理'), '...guides/data',
    label('Advanced topics', '进阶主题'),
    'guides/scheduling', 'guides/folia', 'guides/signals', 'guides/selection',
    'guides/adapters', 'guides/platforms',
    label('Best practices', '最佳实践'),
    'guides/testing', 'api/capacity', 'api/compatibility', 'troubleshooting',
    label('Examples and reference', '示例与参考'), 'examples', 'api', 'migration',
  ];
}
