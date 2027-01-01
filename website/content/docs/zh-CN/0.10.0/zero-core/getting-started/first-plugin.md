---
title: "创建第一个插件"
description: "实现 HelloZero，在 Paper 上运行 /hello Alex 并验证消息目录。"
---
<!-- Generated from docs/quickstart.zh-CN.md -->

Shade 示例会在[添加依赖](/docs/zero-core/getting-started/installation)的 POM 与描述文件之外再添加三个文件：一份消息目录、
入口类和一个命令类。`ZeroPlugin` 基类会扫描描述文件指定的主类包，因此命令无需注册调用即可被发现。
如果已用 `scripts/quickstart.py` 生成工程，这些文件已经在 `hello-zero/` 中；了解各文件作用后可直接
跳到[构建与验证](/docs/zero-core/getting-started/first-plugin#build-and-verify)。

```text
hello-zero/
├── pom.xml
└── src/main/
    ├── java/com/example/hellozero/
    │   ├── HelloZero.java
    │   └── HelloCommand.java
    └── resources/
        ├── plugin.yml
        └── messages/en.yml
```

libraries 方式在同一个 `plugin.yml` 中增加 `libraries:`。加载器方式用 `paper-plugin.yml` 和
`ZeroLoader.java` 替换 `plugin.yml`；`HelloZero.java`、`HelloCommand.java` 与 `messages/en.yml`
在所有方式中保持不变。

## 编写问候语 [#write-the-greeting]

新建 `src/main/resources/messages/en.yml`。文件名指定语言（`en.yml` 为英语），嵌套的键组成路径
`hello.greeting`。命令执行时会提供 `<name>` 的值。

<!-- hello-zero: src/main/resources/messages/en.yml -->

```yaml
hello:
  greeting: "<green>Hello, <name>!</green>"
```

Zero 在运行时从插件数据目录读取消息目录，而不是从 JAR 读取。下一节会在激活前把这份资源复制过去。

## 在激活前准备消息文件 [#prepare-the-catalog-before-activation]

在 `src/main/java/com/example/hellozero/HelloZero.java` 中继承 `ZeroPlugin`。基类会把描述文件中主类
所在的包（`com.example.hellozero`）作为默认扫描前缀，其中包含当前 JAR 内的子包。`configure` 在激活
前执行，因此可以在命令请求 `Messages` 前复制消息文件。先检查文件是否存在，就能在服务器重启后保留
管理员的修改。

<!-- hello-zero: src/main/java/com/example/hellozero/HelloZero.java -->

```java
package com.example.hellozero;

import dev.akinova.zero.ZeroBuilder;
import dev.akinova.zero.platform.paper.ZeroPlugin;
import java.io.File;

public class HelloZero extends ZeroPlugin {
    @Override
    protected void configure(ZeroBuilder builder) {
        String path = "messages/en.yml";
        if (!new File(getDataFolder(), path).exists()) {
            saveResource(path, false);
        }
    }
}
```

平台默认从插件数据目录（`plugins/HelloZero/messages/`）读取消息；仅将资源打进 JAR 时，消息加载器
无法找到它。如果插件无需初始化或额外声明，可省略 `configure`。如需扫描同一 JAR 内的另一个包，可在
此调用 `builder.scan("com.example.shared")`，也可以
[显式声明类](/docs/zero-core/getting-started/progressive-adoption)。`ZeroPlugin` 将 `onEnable` 与
`onDisable` 声明为 final；需要生命周期回调时，请使用[扩展插件](/docs/zero-core/getting-started/first-plugin#extend-the-plugin)中介绍的
`onZeroEnabled` 与 `onZeroDisabled`。

## 通过注解注册命令 [#register-a-command-by-annotation]

将以下顶层类保存为 `src/main/java/com/example/hellozero/HelloCommand.java`。Zero 会向构造器注入
`Messages` 实例，根据 `CommandSender` 推断发送者，并绑定必填参数 `<name>`。名字按普通文本处理，所以
命令中提到的玩家无需在线。该类位于扫描包内，因此默认扫描会自动安装它，无需注册调用。

<!-- hello-zero: src/main/java/com/example/hellozero/HelloCommand.java -->

```java
package com.example.hellozero;

import dev.akinova.zero.api.text.Messages;
import dev.akinova.zero.kernel.command.annotation.Arg;
import dev.akinova.zero.kernel.command.annotation.Command;
import dev.akinova.zero.kernel.command.annotation.Subcommand;
import org.bukkit.command.CommandSender;

@Command(name = "hello", description = "Greet someone")
public final class HelloCommand {
    private final Messages messages;

    public HelloCommand(Messages messages) {
        this.messages = messages;
    }

    @Subcommand("<name>")
    public void hello(CommandSender sender, @Arg("name") String name) {
        messages.send(sender, "hello.greeting",
                dev.akinova.zero.kernel.text.Arg.string("name", name));
    }
}
```

`@Command(name = "hello", description = "Greet someone")` 设置根命令名和帮助描述；
`@Subcommand("<name>")` 添加路由 `hello <name>`。不带参数执行 `/hello` 或执行 `/hello help` 会显示
自动生成的帮助与用法。两种 `Arg` 各有用途：命令注解（`kernel.command.annotation.Arg`）读取参数，
文本占位符（`kernel.text.Arg.string`）按字面值插入内容，避免将玩家输入解析为 MiniMessage 标签。由于
两者都以 `Arg` 导入，示例对文本占位符使用了全限定名；同一个类同时用到两种时请照此处理。

## 构建与验证 [#build-and-verify]

在 `hello-zero/` 目录中运行以下命令。如果只有 Zero 仓库提供的 Maven Wrapper，请将 `mvn` 替换为该
仓库下 `mvnw` 脚本的路径。

```bash
mvn --version
mvn -B -ntp clean package
jar tf target/hello-zero-1.0.0.jar
```

1. 确认 `mvn --version` 报告使用 Java 25。`jar tf` 应列出描述文件（`plugin.yml`；加载器方式为
   `paper-plugin.yml` 与 `com/example/loader/ZeroLoader.class`）、`messages/en.yml`、
   `com/example/hellozero/HelloZero.class` 和 `com/example/hellozero/HelloCommand.class`。使用
   Shade 时还会列出 `com/example/libs/hellozero/zero/Zero.class`。使用 Paper libraries 或插件
   加载器时，JAR 中不应包含任何 Zero 类。
2. 停止测试服务器，将 `target/hello-zero-1.0.0.jar` 复制到 `plugins/`。**只复制这一份 JAR**，跳过
   Shade 保留的 `original-` 前缀文件以及 sources JAR。
3. 启动 Paper。找到 `[Zero] Scanned` 日志行，确认其中显示 `1 commands (1 routes)`。类数量统计的是
   扫描前缀下的顶层类数量（本例为两个：`HelloZero` 与 `HelloCommand`）。检查
   `plugins/HelloZero/messages/en.yml` 是否存在。
4. 在控制台执行 `hello Alex`，或在游戏内执行 `/hello Alex`。发送者应该看到 **Hello, Alex!**。
   执行 `/hello help` 可查看自动生成的用法说明。
5. 修改服务器上 `en.yml` 中的问候语并重启。下一次执行命令时应显示新内容。修改命令树同样需要重启：
   `zero.reload()` 只刷新消息目录与已绑定的配置，不重建命令或组件。

## 排查首次运行中的问题 [#troubleshoot-the-first-run]

先确定最后一个成功的步骤。Maven 解析 Zero、服务端加载插件、Zero 发现命令、发送者执行命令是四个
不同的检查点；完整检查清单见[故障排查](/docs/zero-core/getting-started/troubleshooting)。

| 现象 | 检查方法 |
| --- | --- |
| Maven 无法解析 `dev.akinova` | 使用构建插件时的同一套 Maven 设置将当前检出的版本安装到本地，或确认仓库提供 `0.10.0`。 |
| Zero 类触发 `NoClassDefFoundError` | 使用 Shade 时，检查打包后的 JAR，确认 Zero 为编译作用域而非 `provided`。交由 Paper 解析时，检查服务器日志、镜像、版本和缓存。 |
| 无法解析 `ZeroPlugin` | 导入 `dev.akinova.zero.platform.paper.ZeroPlugin`，并确保编译类路径包含 `zero-paper`。 |
| 没有找到命令 | 将 `HelloCommand` 作为顶层类放在扫描范围内。普通 `JavaPlugin` 需要显式声明或扫描。 |
| 插件加载时出现 `UnsupportedClassVersionError` | 使用 Java 25 运行服务端。 |
| 启动时出现 `ZERO-1101` | 从描述文件中删除 `commands:` 或其他针对 `hello` 的重复路由，或换一个其他插件未使用的根命令名。 |
| 启动时出现 `ZERO-1102` | 将路由方法改为返回 `void` 的公开实例方法。 |
| 聊天中出现类似 `hellozero:hello.greeting` 的消息键，或日志记录 `ZERO-5004` | 检查 `plugins/HelloZero/messages/` 下的文件、YAML 缩进和完整键路径。 |
| 问候语未更新或消息缺失 | 修改 `plugins/HelloZero/messages/en.yml` 后重启；重新构建 JAR 不会覆盖服务器上已有的文件。 |

遇到激活失败时，请先读完异常中包含的全部诊断信息再重启。后续检查步骤见
[故障排查](/docs/zero-core/getting-started/troubleshooting)，各错误码的修复方法见
[错误码目录](/docs/zero-core/development/error-codes)。

## 扩展插件 [#extend-the-plugin]

`ZeroPlugin` 负责激活和关闭，其 `onEnable` 与 `onDisable` 为 final。需要访问运行中实例的工作可以
放在 `onZeroEnabled(Zero)` 中，清理工作则放在 `onZeroDisabled(Zero)` 中。执行后者时，`zero()` 访问器
持有的引用已被清空，请直接使用传入的实例。在命令和组件中优先使用构造器注入。当声明或访问器首次需要
某项服务时，Zero 才会初始化该服务。

| 目标 | 继续阅读 |
| --- | --- |
| 添加权限、冷却时间或输入建议 | [命令](/docs/zero-core/guides/commands) |
| 校验 YAML、保存修改并重载已绑定的模型 | [配置](/docs/zero-core/guides/configuration) |
| 本地化问候语、标题和动作栏 | [消息](/docs/zero-core/guides/messages) |
| 保存玩家记录或在事务中组合多次写入 | [数据](/docs/zero-core/guides/data) |
| 创建物品、菜单或表单 | [物品](/docs/zero-core/guides/items)和[菜单与对话框](/docs/zero-core/guides/menus-and-dialogs) |
| 执行延迟或重复任务 | [调度](/docs/zero-core/guides/scheduling) |
| 响应事件或等待下一次点击 | [监听器](/docs/zero-core/guides/listeners) |
| 把异步结果送回玩家上下文 | [调度](/docs/zero-core/guides/scheduling)和[执行上下文](/docs/zero-core/api-reference/execution) |
| 观察状态或异步加载值 | [信号](/docs/zero-core/guides/signals) |
| 查找玩家、实体或已加载的区块 | [选择器](/docs/zero-core/guides/selection) |
| 保留每玩家状态并在退出时释放 | [资源作用域](/docs/zero-core/guides/scopes#player-caches) |
| 保留现有 `JavaPlugin` 的生命周期 | [渐进式接入](/docs/zero-core/getting-started/progressive-adoption) |
| 移植 UltiTools 模块 | [迁移指南](/docs/zero-core/guides/migration-from-ultitools) |
| 组合多项功能 | [示例与配方](/docs/zero-core/cookbook) |
