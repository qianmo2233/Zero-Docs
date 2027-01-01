# ADR-0029: 原生配方与 Zero Ultraft

> English summary: Core owns native recipes and registration. The optional zero-ultraft
> artifact implements custom crafting rules and station events through an explicit extension.

- 状态：accepted
- 日期：2027-01-01
- 决策者：item owner / API owner
- 关联：`docs/zero-design.md` §3.7、§5.7；ADR-0014、ADR-0025、ADR-0027、ADR-0028

## 背景

普通合成可由 Paper 执行。自定义消耗和动态产物需要逐工作站处理事件，不能让基础插件承担这部分开销。

## 决策

1. `zero-paper` 在 item 切片提供 `Recipes` 和 `@RegisterRecipe`。每个 Zero 实例独立管理配方键、重载和清理。
2. 新增同版本可选坐标 `dev.akinova:zero-ultraft`，作为平台层的 item 扩展。仅编译依赖公开契约和 provided Paper。插件在启动前显式安装，不扫描服务文件。两个发布包不得重复包含对方的类。
3. 索引将 `dev.akinova.zero.ultraft` 作为公开扩展包。顶层预算从 112 增至 116，增量用于 Ultraft 入口、构建器、回调上下文和自动化规则。嵌套预算维持 40。模块纳入依赖、分层、覆盖率和发布检查。
4. 使用原生配方键选取候选项。特殊规则先在副本上计算并验证余量，再提交。需要玩家的规则在没有机器分支时禁止自动化。扩展必须遵守所在区域的线程约束。

## 后果

基础插件只需 Core。高级插件同时引入两个同版本的坐标。新增模块要独立检查归档、源码、Javadoc 和运行时行为。原生配方移除可能影响解锁记录。

## 替代方案

全部内建会将每个工作站适配器打进 Core。只提供注册服务会让普通烧炼也依赖可选包。两种方式均不符合基础配方独立可用的目标。

## 复核日期

2027-07-01
