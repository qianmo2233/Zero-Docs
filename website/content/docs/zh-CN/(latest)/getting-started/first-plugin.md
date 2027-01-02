---
title: "创建第一个插件"
description: "让 ZeroPlugin 自动发现命令，在 Paper 上验证回复。"
---

从[构建文件和插件描述文件](/docs/getting-started/installation#package-zero-with-maven-shade)开始，再添加三个文件就能运行第一条命令。消息文件保存问候语，`HelloZero` 在启动时准备好它，`HelloCommand` 则负责填入名字。

如果已经生成了示例工程，可以先[构建并验证](#build-and-verify)，再对照下面的文件，看看 `/hello Alex` 如何变成 `Hello, Alex!`。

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

在 `src/main/java/com/example/hellozero/HelloZero.java` 中继承 `ZeroPlugin`。基类会把描述文件中主类所在的包（`com.example.hellozero`）作为默认扫描前缀，其中包含当前 JAR 内的子包。`configure` 在激活前执行，因此可以在命令请求 `Messages` 前复制消息文件。先检查文件是否存在，就能在服务器重启后保留管理员的修改。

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

平台默认从插件数据目录（`plugins/HelloZero/messages/`）读取消息；仅将资源打进 JAR 时，消息加载器无法找到它。如果插件无需初始化或额外声明，可省略 `configure`。如需扫描同一 JAR 内的另一个包，可在此调用 `builder.scan("com.example.shared")`，也可以
[显式声明类](/docs/getting-started/progressive-adoption)。`ZeroPlugin` 将 `onEnable` 与
`onDisable` 声明为 final；需要生命周期回调时，请使用[扩展插件](/docs/getting-started/first-plugin#extend-the-plugin)中介绍的
`onZeroEnabled` 与 `onZeroDisabled`。

## 通过注解注册命令 [#register-a-command-by-annotation]

将以下顶层类保存为 `src/main/java/com/example/hellozero/HelloCommand.java`。Zero 会向构造器注入
`Messages` 实例，根据 `CommandSender` 推断发送者，并绑定必填参数 `<name>`。名字按普通文本处理，所以命令中提到的玩家无需在线。该类位于扫描包内，因此默认扫描会自动安装它，无需注册调用。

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
`@Subcommand("<name>")` 添加路由 `hello <name>`。不带参数执行 `/hello` 或执行 `/hello help` 会显示自动生成的帮助与用法。两种 `Arg` 各有用途：命令注解（`kernel.command.annotation.Arg`）读取参数，文本占位符（`kernel.text.Arg.string`）按字面值插入内容，避免将玩家输入解析为 MiniMessage 标签。两个类型的简单类名相同，因此示例只导入命令注解，在使用文本占位符时写出完整包名。

## 构建与验证 [#build-and-verify]

在 `hello-zero/` 目录中运行以下命令。如果只有 Zero 仓库提供的 Maven Wrapper，请将 `mvn` 替换为该仓库下 `mvnw` 脚本的路径。

```bash
mvn --version
mvn -B -ntp clean package
jar tf target/hello-zero-1.0.0.jar
```

1. 确认 `mvn --version` 报告使用 Java 25。`jar tf` 应列出描述文件（`plugin.yml`；加载器方式为
   `paper-plugin.yml` 与 `com/example/loader/ZeroLoader.class`）、`messages/en.yml`、
   `com/example/hellozero/HelloZero.class` 和 `com/example/hellozero/HelloCommand.class`。使用
   Shade 时还会列出 `com/example/libs/hellozero/zero/Zero.class`。使用 Paper libraries 或插件加载器时，JAR 中不应包含任何 Zero 类。
2. 停止测试服务器，将 `target/hello-zero-1.0.0.jar` 复制到 `plugins/`。**只复制这一份 JAR**，跳过
   Shade 保留的 `original-` 前缀文件以及 sources JAR。
3. 启动 Paper。找到 `[Zero] Scanned` 日志行，确认其中显示 `1 commands (1 routes)`。类数量统计的是扫描前缀下的顶层类数量（本例为两个：`HelloZero` 与 `HelloCommand`）。检查
   `plugins/HelloZero/messages/en.yml` 是否存在。
4. 在控制台执行 `hello Alex`，或在游戏内执行 `/hello Alex`。发送者应该看到 **Hello, Alex!**。执行 `/hello help` 可查看自动生成的用法说明。
5. 修改服务器上 `en.yml` 中的问候语并重启。下一次执行命令时应显示新内容。修改命令树同样需要重启：
   `zero.reload()` 只刷新消息目录与已绑定的配置，不重建命令或组件。

## 扩展插件 [#extend-the-plugin]

`ZeroPlugin` 负责激活和关闭，其 `onEnable` 与 `onDisable` 为 final。需要访问运行中实例的工作可以放在 `onZeroEnabled(Zero)` 中，清理工作则放在 `onZeroDisabled(Zero)` 中。执行后者时，`zero()` 访问器持有的引用已被清空，请直接使用传入的实例。在命令和组件中优先使用构造器注入。当声明或访问器首次需要某项服务时，Zero 才会初始化该服务。

现在可以[修改问候语](/docs/getting-started/next-steps)，也可以打开[指南目录](/docs/guides)选择感兴趣的功能。

## 验证结果

运行 `/hello Alex`，再换一个名字。若回执显示的是消息键，先检查复制到数据目录的消息文件，再看命令路由。

**相关文档** · [排查首次启动](/docs/troubleshooting/first-run) · [从第一条命令继续](/docs/getting-started/next-steps)
