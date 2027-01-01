---
title: "ADR-0024: Resource scopes own listeners, tasks, commands and child lifetimes"
description: "0.10.0 adds ZeroScope in the runtime slice behind Zero#scope()/Zero#scope(String). A scope owns listeners, tasks, commands, closeable values, cleanup callbacks and child scopes; closing it marks the whole subtree closed, closes children first, releases resources in reverse registration order and disposes its SignalScope last. Scope structure and close require the global thread, task scheduling keeps the scheduler's caller contract, and close() does not wait for callbacks already running. CommandInstaller gains runtime registration for one annotated command, with a source-incompatible new method for custom platforms. No new port, module, slice or controlled platform type is added; the top-level type budget moves from 94 to 95 of 100."
---
<!-- Generated from reference/docs/adr/0024-resource-scopes.md -->

> English summary: `0.10.0` adds `ZeroScope` in the `runtime` slice behind `Zero#scope()`/`Zero#scope(String)`.
A scope owns listeners, tasks, commands, closeable values, cleanup callbacks and child scopes;
closing it marks the whole subtree closed, closes children first, releases resources in reverse
registration order and disposes its `SignalScope` last. Scope structure and close require the
global thread, task scheduling keeps the scheduler's caller contract, and `close()` does not wait
for callbacks already running. `CommandInstaller` gains runtime registration for one annotated
command, with a source-incompatible new method for custom platforms. No new port, module, slice or
controlled platform type is added; the top-level type budget moves from 94 to 95 of 100.

- 状态：accepted
- 日期：2026-12-15
- 决策者：runtime owner / architecture owner
- 关联：`docs/zero-design.md` §3.8、§5.3、§5.10、§6.5；ADR-0003；ADR-0014；ADR-0018；ADR-0019；ADR-0020；ADR-0021；`ARCH-Z14`、`ARCH-Z15`

## 背景

同一份插件代码会为不同长度的生命周期登记资源：组件监听器与插件同寿；临时监听器由
`ZeroListener` 逐个注销；`Scheduler` 的任务归 `Zero` 所有；注解命令只能在激活时一次性安装；
`SignalScope` 有自己的父子树和关闭顺序。结果是「开始一个比赛或玩家会话」时，作者要同时保存
监听器句柄、任务句柄、命令，以及为信号单独 fork 一个子作用域，再在退出路径上按相反顺序逐一
释放。漏掉一个关闭点就会留下监听器、重复任务或仍然可执行的命令。

现有约束决定了做法：

1. `Zero` 已拥有临时监听器、任务和命令安装器，但没有一个统一的对象让调用方表达「这些资源
   一起消失」。给每个对象再包一层立即关闭的句柄不能解决跨资源顺序和失败隔离。
2. 信号树已经有成熟的所有权语义。若资源生命周期另起一棵树，同一个会话会有两个嵌套层级，
   关闭顺序和失败路径无法对齐。
3. 命令编译、参数绑定、权限、冷却和帮助都建立在 `@Command`/`@Subcommand` 上，而且
   `CommandInstaller` 只能在激活时整批安装。运行期命令需要真正的单条登记和撤销，不能用
   「始终已安装但加一个关闭标记」冒充。
4. Folia 上命令表与信号图需要全局线程；区域事件和区域命令运行在其他线程。关闭不能偷偷
   阻塞区域线程，也不能用 `ThreadLocal` 隐式传播当前作用域（`ARCH-Z06`）。
5. 公共顶层类型预算是 100，当前 94；命令端口已有九个，不能为本能力再加一个端口、平台类型
   或模块。

## 决策

1. **新增 `ZeroScope` 作为唯一顶层公共类型。** 位于
   `dev.akinova.zero.api.runtime.scope`，顶层类型预算从 94 增至 **95/100**，包状态
   experimental。`Zero#scope()` 创建无名称的顶层作用域，`Zero#scope(String)` 创建带诊断名称
   的顶层作用域；两者都归该 `Zero` 所有，彼此独立。`child()`/`child(String)` 创建子作用域。
   不提供共享根，不提供接收初始化回调的 `scope(Consumer)` 重载——闭包无法区分「配置完成」
   与「离开闭包即关闭」。
2. **一次关闭，先标记整棵子树。** 关闭先拒绝子树上的新登记，再按创建逆序关闭子作用域，按
   登记逆序释放本作用域资源（监听器、命令、任务、通用资源、关闭回调和清理动作），最后关闭
   本作用域拥有的 `SignalScope`。子作用域始终先于父资源关闭，因为子作用域可能依赖父资源。
   关闭幂等且可重入；关闭后界面抛 `ZERO-5002`，作用域不可重新打开。显式关闭的子作用域或
   顶层作用域会从父级/`Zero` 的跟踪中脱离。
3. **关闭优先于现有登记台账和容器。** `Zero.close()` 先关闭顶层作用域，再执行全局登记台账、
   容器 `@PreDestroy`、根信号和数据/平台关闭。作用域资源可能依赖组件，必须在组件销毁前停止；
   这使 `ARCH-Z14` 的「所有登记都有归属」由作用域树和 `Zero` 共同兑现，而不是把所有作用域
   登记倒进一个只能后进先出的全局台账。`Zero.reload()` 不关闭作用域；启动失败时回滚走同一
   关闭路径。
4. **清理失败不阻断清理。** 一个资源的释放失败记录为 `ZeroScope.Failure(scope, action,
   cause)` 后继续；`closeWithFailures()` 返回全部失败，`close()` 把每项按新错误码
   `ZERO-5007` 记录为 warning。单独关闭某个 `Registration` 时失败直接抛给调用方，句柄已脱离，
   不会在后续作用域关闭时重试。`AutoCloseable` 的受检异常包装为 `ZERO-5007`。关闭不等待已经
   开始的事件处理器、命令或异步回调，也不中断它们；尚未开始的任务回调由作用域闸门拦下。
5. **线程边界显式。** 创建、子作用域、`signals()`、`listen`、`command`、`own`、`onClose` 和
   关闭作用域要求在服务器 GLOBAL 线程，违反抛 `ZERO-5001`；`isClosed()` 可在任意线程读取。
   Folia 的区域事件或区域命令若要关闭作用域，必须显式提交
   `zero.executors().global().execute(scope::close)`。这保留了项目「不隐藏 Folia 并发边界」的
   原则；代价是关闭会排到全局线程的下一个执行点，期间由调用方避免继续使用该作用域。
6. **任务视图复用 `Scheduler`，不新造任务 DSL。** `scope.scheduler()` 返回一个绑定作用域的
   `Scheduler` 视图，保留现有 global/async、一次性/重复和传入句柄自取消的语义，调用线程仍是
   CALLER。每个任务在启动用户代码前检查自己的闸门；关闭与任务登记并发时，任务要么未登记，
   要么登记后在启动前被取消。已经接受但尚未拿到调度器句柄的登记会在句柄返回时立即取消。
   关闭作用域只撤销通过该视图创建的任务；区域/实体工作仍使用 `zero.executors()`，不伪装成
   `Scheduler` 的同一契约。
7. **监听器与通用资源。** `listen(Class, Consumer)` 及带优先级/取消过滤的重载直接使用现有
   `ListenerRegistrar`，每次登记独立监听器，不进入 `Zero.listener` 的临时监听器注册表。
   处理器异常按既有语义记录并忽略，监听器保持注册到作用域关闭。一次性与到期监听器继续使用
   `Zero.listener(...)`。`own(AutoCloseable)`、`own(T, Consumer)` 和 `onClose(Runnable)`
   覆盖没有专用便利方法的资源；每个 `Registration` 可提前关闭并脱离。
8. **信号是作用域的一部分。** `scope.signals()` 返回由该作用域拥有的子 `SignalScope`，按需沿
   祖先链创建，使子作用域能依赖祖先信号；关闭作用域时它在其他资源之后销毁。提前直接关闭这个
   信号子作用域是允许的，但不会为同一资源作用域重建。这样 `SignalScope` 不需要复制一套资源
   表，资源作用域也不会与信号树产生两个互不相干的父子关系。
9. **命令按注解实例登记，不新增闭包式命令 DSL。** `scope.command(commandInstance)` 绑定一个
   已构造的 `@Command` 实例，复用现有编译、路由、权限、冷却、消息和帮助；Scope 只拥有安装
   关系，不做成员注入也不调用 `@PostConstruct`。`CommandInstaller` 增加
   `register(Object)`，返回嵌套的 `CommandInstaller.Registration`；激活期 `install(List)` 仍是
   一次性整批安装，运行期登记在任意激活后时刻可用，即使此前从未安装静态命令。静态与作用域
   命令共用根名命名空间，撤销一条不影响其他根及其状态；每条命令维护自己的冷却、占用与异步
   任务。命令树变化后平台尝试刷新在线玩家的命令树，刷新失败只记录日志；撤销不打断已经开始
   的调用。
10. **端口与兼容性。** 不新增端口、平台方法、模块或切片；实现沿用 `ListenerRegistrar`、
    `Scheduler`、`SignalScope`，并扩展 `CommandInstaller`。`CommandInstaller` 的新必需方法使
    自定义安装器的源码不兼容，记入迁移台账并提供最小实现样板。新错误码只有
    `ZERO-5007`；`ZERO-1201` 明确为「激活期整批安装只能发生一次」，不再阻止作用域命令。
    命令必须通过 GLOBAL 线程登记/撤销；作用域层负责检查，命令端口自身仍依赖平台约定。
11. **版本与文档。** 变更按 `0.10.0` 的未发布车道落地（POM 暂不提前改为 0.10.0），新 API 标
    `@since 0.10.0`。同步更新 API 索引、兼容性说明、作用域指南与 API 参考、Folia/命令/生命周期
    文档、错误目录、规则测试清单、当前树、迁移表和 CHANGELOG。

## 后果

- 正面：会话、比赛和临时功能的开始与结束终于只有一个关闭点；监听器、任务、命令、信号和
  通用资源按确定的逆序释放，失败不会留下半关闭状态。
- 正面：信号树与资源树合并为同一条所有权链，不需要先 `fork()` 信号再手工维护第二套关闭
  顺序；`Zero.close()` 也能保证作用域资源先于组件销毁。
- 正面：运行期命令是真正的单条登记；移除一条作用域命令不触碰其他命令的状态、冷却或任务。
- 正面：没有新的公共工厂、平台类型或端口；预算增长只有一个顶层类型，Folia 的区域边界保持
  显式。
- 负面：关闭必须显式跳回 GLOBAL；在 Folia 区域回调里，关闭不是同步生效的。关闭也不等待
  正在运行的回调，因此业务代码仍需为跨作用域的在途工作设计幂等和取消后的状态。
- 负面：自定义 `CommandInstaller` 实现必须实现新方法；不实现 `Platform` 的插件作者不受
  影响，直接实现该端口的平台作者需要补充。
- 负面：作用域命令只能接收已构造的注解命令实例；需要容器注入的命令仍应声明为组件，不能
  通过 `scope.command` 获得构造注入。
- 负面：任务视图只覆盖 `Scheduler` 的 global/async；区域/实体重复任务不在本次语义内。

## 替代方案

- **扩展 `SignalScope` 承载所有资源。** 信号切片已经稳定且职责清晰；把监听器、命令和任务
  放进信号作用域会让滑动窗口调度与信号图相互依赖，并扩大信号 API 的破坏面。
- **只提供 `onClose(Runnable)` 的通用作用域。** 这需要作者自己写注销监听器、取消任务和移除
  命令的样板，也无法为并发任务提供取消闸门或单条命令隔离；本决策把这些收进运行时。
- **关闭允许任意线程并内部转投 GLOBAL。** 返回时资源尚未释放会让 RAII 和
  `closeWithFailures()` 失去意义；等待全局线程又可能阻塞 Folia 区域线程。显式 hop 是项目已有
  的线程哲学。
- **为作用域增加闭包式命令 DSL。** 会与注解命令产生两套参数、权限、冷却和帮助语义，并超出
  当前公共面预算；登记注解实例已经覆盖动态生命周期的需求。
- **复用 `Zero.listener` 的注册表或新增作用域监听器端口。** 前者会让作用域监听器的句柄可被
  重新注册而逃出作用域，后者只为一个运行时消费者增加第九个以上的端口；直接使用
  `ListenerRegistrar` 已足够。

## 复核日期

2027-06-30（与下一次公共 API 盘点和 Folia 命令/信号基线复核同步；若 Paper 提供安全的命令
注销 API 或 `ExecutionService` 增加重复任务语义，重新评估对应落点）。
