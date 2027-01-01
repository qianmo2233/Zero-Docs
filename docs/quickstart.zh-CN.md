# 快速开始

本教程创建一个 Paper 插件：输入 `/hello Alex` 后回复 **Hello, Alex!**。教程会把 Zero 加入 Maven
工程，编写一个入口类、一条命令和一份消息目录，然后在测试服务端验证。默认路径会把 Zero 打进插件
JAR，因此只需把该 JAR 放入 `plugins/`。如果已有插件继承了 `JavaPlugin`，可以保留原主类，只
[显式注册一条命令](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/progressive-adoption.mdx)。

## 1. 添加依赖

本页会带你把一个空目录变成可构建的插件 JAR。你需要选择一种发行包和一种加载方式。主路径使用
Paper、`zero-paper` 和 Maven Shade；如果希望由 Paper 解析 Zero 而不是让插件 JAR 自带 Zero，请用
[Paper libraries](#使用-paper-的-libraries-声明-paper-libraries) 或 [Paper 插件加载器](#使用-paper-插件加载器-paper-plugin-loader)替换 Shade 配置。

请准备 JDK 25、Maven 和一台符合[环境要求](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/requirements.mdx)的测试服务器。
Zero 本身没有插件描述文件，也不需要 `depend` 条目，因此 `plugins/` 中只需放入你的插件 JAR。

### 选择发行包 [#choose-one-distribution]

| 目标平台 | `dev.akinova` 组下的构件 | 主类中要导入的类 |
| --- | --- | --- |
| Paper 和 Folia | `zero-paper` | `dev.akinova.zero.platform.paper.ZeroPlugin` |

`zero-paper` 是核心已发布坐标，同时服务两类服务器。它会在插件启动时选择 Paper 或 Folia 运行时
后端，因此面向 Folia 时构件和导入语句都保持不变。可选的 `zero-database` 坐标增加 SQL 与 MongoDB
后端，说明见 [Zero Database](../website/content/docs/zh-CN/%28latest%29/zero-database/index.mdx)。面向 Folia 的插件还须满足
[Folia 的线程要求](../website/content/docs/zh-CN/%28latest%29/zero-core/advanced/folia-and-regions.mdx)，之后才能在插件描述文件中声明
`folia-supported: true`。

### 选择一种加载方式 [#choose-one-loading-mode]

编写 POM 前先选好部署方式。每种方式都只在插件类路径上放置一份 Zero。

| 方式 | 适用情况 | 构建 | 描述文件 | 首次启动 |
| --- | --- | --- | --- | --- |
| [Maven Shade](#使用-maven-shade-打包-zero-package-zero-with-maven-shade)（教程默认） | 需要自包含插件、离线服务端或本地构建的 Zero 版本 | 用 Shade 重定位 `dev.akinova.zero`；Zero 保持编译作用域 | `plugin.yml` | 不需要联网获取 Zero |
| [Paper libraries](#使用-paper-的-libraries-声明-paper-libraries) | 已配置的镜像可以向 Paper 的解析器提供精确的已发布版本 | 移除 Shade；将 Zero 设为 `provided` | 带 `libraries:` 的 `plugin.yml` | 冷缓存时由 Paper 下载 Zero |
| [Paper 插件加载器](#使用-paper-插件加载器-paper-plugin-loader) | 插件已使用 `paper-plugin.yml` 和 `PluginLoader` | 移除 Shade；将 Zero 设为 `provided` 并在加载器中解析 | 带 `loader:` 的 `paper-plugin.yml` | 冷缓存时由 Paper 下载 Zero |

本节余下内容构建 Shade 方案。如果选择 Paper libraries 或插件加载器，请从同一份 POM 和插件描述
文件出发，应用对应小节中的改动，再继续[创建插件](#2-创建插件)。一个插件只保留一种加载
方式：既 Shade 又让 Paper 解析，可能让同一批类出现两份副本。

### 解析依赖 [#resolve-the-dependency]

[Zero 0.11.0](https://github.com/qianmo2233/Zero/releases/tag/0.11.0) 仅在 GitHub 发布，未上传 Maven Central。
可以按照发布页说明安装 JAR 和 POM，也可以下载 [0.11.0 源码](https://github.com/qianmo2233/Zero/tree/0.11.0)，用 JDK 25 在仓库根目录运行以下命令。

```bash
./mvnw -B -ntp install
```

本地安装的产物可供编译和 Shade 打包使用。Paper 服务端的依赖解析器有独立的缓存和仓库配置，与开发
机上的 `~/.m2` 互不影响，因此本地安装不会让 `libraries` 或加载器方式自动获取该构件。

### 从当前源码生成示例 [#generate-the-example-from-this-checkout]

**可选快捷方式。** 如果已安装 Python 3，请在 [Zero 仓库](https://github.com/qianmo2233/Zero)根目录运行 `python3 scripts/quickstart.py`。
[脚本](https://github.com/qianmo2233/Zero/blob/main/scripts/quickstart.py)会打包 `examples/hello-zero/` 下的五个示例文件，加入 MIT
许可声明，并写入 `target/hello-zero.zip`。请将 ZIP 解压到**仓库以外的目录**，避免 Maven 在 `clean`
阶段删除你的修改。打开解压后的 `hello-zero/pom.xml`，直接跳到[构建与验证](#构建与验证-build-and-verify)。生成
器只会创建 Shade 工程；其他加载方式请按下文手动创建文件并应用相应改动。

### 使用 Maven Shade 打包 Zero [#package-zero-with-maven-shade]

在单独的 `hello-zero/` 目录中创建以下 `pom.xml`。该 POM 使用 Java 25 编译，并把 Zero 重定位后打进
插件 JAR。Zero 依赖使用默认的 `compile` 作用域；运行时由服务器提供 Paper API 和 Adventure。

<!-- hello-zero: pom.xml -->

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>com.example</groupId>
  <artifactId>hello-zero</artifactId>
  <version>1.0.0</version>

  <properties>
    <maven.compiler.release>25</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <repositories>
    <repository>
      <id>papermc</id>
      <url>https://repo.papermc.io/repository/maven-public/</url>
    </repository>
  </repositories>

  <dependencies>
    <dependency>
      <groupId>dev.akinova</groupId>
      <artifactId>zero-paper</artifactId>
      <version>0.11.0</version>
    </dependency>
    <dependency>
      <groupId>io.papermc.paper</groupId>
      <artifactId>paper-api</artifactId>
      <version>26.3.build.258-stable</version>
      <scope>provided</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-compiler-plugin</artifactId>
        <version>3.16.0</version>
        <configuration>
          <parameters>true</parameters>
        </configuration>
      </plugin>
      <plugin>
        <groupId>org.apache.maven.plugins</groupId>
        <artifactId>maven-shade-plugin</artifactId>
        <version>3.6.2</version>
        <executions>
          <execution>
            <phase>package</phase>
            <goals><goal>shade</goal></goals>
            <configuration>
              <createDependencyReducedPom>false</createDependencyReducedPom>
              <relocations>
                <relocation>
                  <pattern>dev.akinova.zero</pattern>
                  <shadedPattern>com.example.libs.hellozero.zero</shadedPattern>
                </relocation>
              </relocations>
            </configuration>
          </execution>
        </executions>
      </plugin>
    </plugins>
  </build>
</project>
```

`<maven.compiler.release>25</maven.compiler.release>` 与 JDK 要求一致，`<parameters>true</parameters>`
会保留 Java 参数名，供省略名称的注解使用。重定位把 Zero 移到
`com.example.libs.hellozero.zero`，位于插件的扫描前缀（`com.example.hellozero`）之外。请保持 JAR
精简功能关闭，以免打包时移除通过注解发现的类。不要重定位 Paper、Adventure、SnakeYAML 或 Gson。若随
插件分发 Zero，请附上 Zero 的 [MIT 许可声明](../LICENSE)。

创建 `src/main/resources/plugin.yml` 并写入以下内容。Zero 会自己注册命令，因此不要填写 `commands`。

<!-- hello-zero: src/main/resources/plugin.yml -->

```yaml
name: HelloZero
main: com.example.hellozero.HelloZero
version: '1.0.0'
api-version: '1.21'
```

在这份描述文件中，`name` 同时决定插件名称和数据目录（`plugins/HelloZero/`）；`main` 指定入口类，对
`ZeroPlugin` 来说也决定默认扫描包；`version` 标识本次构建；`api-version: '1.21'` 声明支持的 API 基线。不写
`commands` 可以避免 `hello` 被重复注册，因为 Zero 会自行完成注册。

**使用 Shade 打包？** 到这里依赖配置就完成了，可以直接进入[创建插件](#2-创建插件)。如果
改为由 Paper 解析 Zero，请先阅读下文的 [Paper libraries](#使用-paper-的-libraries-声明-paper-libraries) 或
[Paper 插件加载器](#使用-paper-插件加载器-paper-plugin-loader)，完成后再进入创建插件。

### 使用 Paper 的 libraries 声明 [#paper-libraries]

当服务器能在首次启动时访问已配置的仓库并取得精确坐标时，可以使用 Paper 的依赖解析器。请从上面的
POM 与 `plugin.yml` 出发，做三处修改：

1. 从 `<build><plugins>` 中移除 `maven-shade-plugin`，并为 `zero-paper` 依赖添加
   `<scope>provided</scope>`。插件 JAR 中不再包含 Zero。
2. 在 `plugin.yml` 顶层追加以下内容：

```yaml
libraries:
  - dev.akinova:zero-paper:0.11.0
```

3. 照常构建，并按[构建与验证](#构建与验证-build-and-verify)检查 JAR。JAR 中不应出现 `dev/akinova/zero/`
   条目。只部署插件 JAR。

Paper 会在加载插件主类之前解析依赖。若此时解析失败，`onEnable()` 将不会执行。可使用
[libraries 示例](../website/content/docs/zh-CN/%28latest%29/zero-core/cookbook/libraries-sample.mdx)做一次最小化的类路径检查。

> **Paper 的依赖解析独立于 Maven。** 服务端使用自己的仓库和 `libraries/` 下的缓存；本机执行
> `./mvnw install` 不会填充这些内容。冷启动需要联网，而缓存中的旧副本可能掩盖新的下载。构建版本与
> 服务端解析版本必须一致，也不要把这种方式和 Shade 混用。

类加载和重定位约定见[兼容性策略](../website/content/docs/zh-CN/%28latest%29/zero-core/advanced/compatibility.mdx)。

### 使用 Paper 插件加载器 [#paper-plugin-loader]

如果插件已使用 `paper-plugin.yml`，可以在 Paper 加载插件类之前运行一个 `PluginLoader` 来解析 Zero。
先按 Paper libraries 一节完成构建改动（移除 Shade；将 Zero 设为 `provided`），然后：

1. 创建 `src/main/resources/paper-plugin.yml`，沿用四个描述字段并添加 `loader`。只保留这一份描述
   文件，省略 `libraries`。

```yaml
name: HelloZero
main: com.example.hellozero.HelloZero
version: '1.0.0'
api-version: '1.21'
loader: com.example.loader.ZeroLoader
```

2. 新建 `src/main/java/com/example/loader/ZeroLoader.java`：

```java
package com.example.loader;

import io.papermc.paper.plugin.loader.PluginClasspathBuilder;
import io.papermc.paper.plugin.loader.PluginLoader;
import io.papermc.paper.plugin.loader.library.impl.MavenLibraryResolver;
import org.eclipse.aether.artifact.DefaultArtifact;
import org.eclipse.aether.graph.Dependency;
import org.eclipse.aether.repository.RemoteRepository;

public final class ZeroLoader implements PluginLoader {
    @Override
    public void classloader(PluginClasspathBuilder builder) {
        MavenLibraryResolver resolver = new MavenLibraryResolver();
        resolver.addRepository(new RemoteRepository.Builder(
                "central", "default", MavenLibraryResolver.MAVEN_CENTRAL_DEFAULT_MIRROR).build());
        resolver.addDependency(new Dependency(
                new DefaultArtifact("dev.akinova:zero-paper:0.11.0"), null));
        builder.addLibrary(resolver);
    }
}
```

Paper 加载这个类时 Zero 还不可用，因此这里只能使用服务端提供的加载器 API。新建的
`MavenLibraryResolver` 不包含任何仓库；示例注册了 Paper 的 Maven Central 镜像，依赖坐标必须与编译
插件时使用的版本完全一致。这种方式使用 Paper 的实验性加载器 API。分发插件前，请在全新的服务器上使用
计划部署的镜像测试依赖解析；若解析失败，`onEnable()` 不会执行。

类加载和重定位约定见[兼容性策略](../website/content/docs/zh-CN/%28latest%29/zero-core/advanced/compatibility.mdx)。

## 2. 创建插件

Shade 示例会在[添加依赖](#1-添加依赖)的 POM 与描述文件之外再添加三个文件：一份消息目录、
入口类和一个命令类。`ZeroPlugin` 基类会扫描描述文件指定的主类包，因此命令无需注册调用即可被发现。
如果已用 `scripts/quickstart.py` 生成工程，这些文件已经在 `hello-zero/` 中；了解各文件作用后可直接
跳到[构建与验证](#构建与验证-build-and-verify)。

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

### 编写问候语 [#write-the-greeting]

新建 `src/main/resources/messages/en.yml`。文件名指定语言（`en.yml` 为英语），嵌套的键组成路径
`hello.greeting`。命令执行时会提供 `<name>` 的值。

<!-- hello-zero: src/main/resources/messages/en.yml -->

```yaml
hello:
  greeting: "<green>Hello, <name>!</green>"
```

Zero 在运行时从插件数据目录读取消息目录，而不是从 JAR 读取。下一节会在激活前把这份资源复制过去。

### 在激活前准备消息文件 [#prepare-the-catalog-before-activation]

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
[显式声明类](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/progressive-adoption.mdx)。`ZeroPlugin` 将 `onEnable` 与
`onDisable` 声明为 final；需要生命周期回调时，请使用[扩展插件](#扩展插件-extend-the-plugin)中介绍的
`onZeroEnabled` 与 `onZeroDisabled`。

### 通过注解注册命令 [#register-a-command-by-annotation]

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

### 构建与验证 [#build-and-verify]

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

### 排查首次运行中的问题 [#troubleshoot-the-first-run]

先确定最后一个成功的步骤。Maven 解析 Zero、服务端加载插件、Zero 发现命令、发送者执行命令是四个
不同的检查点；完整检查清单见[故障排查](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/troubleshooting.mdx)。

| 现象 | 检查方法 |
| --- | --- |
| Maven 无法解析 `dev.akinova` | 使用构建插件时的同一套 Maven 设置将当前检出的版本安装到本地，或确认仓库提供 `0.11.0`。 |
| Zero 类触发 `NoClassDefFoundError` | 使用 Shade 时，检查打包后的 JAR，确认 Zero 为编译作用域而非 `provided`。交由 Paper 解析时，检查服务器日志、镜像、版本和缓存。 |
| 无法解析 `ZeroPlugin` | 导入 `dev.akinova.zero.platform.paper.ZeroPlugin`，并确保编译类路径包含 `zero-paper`。 |
| 没有找到命令 | 将 `HelloCommand` 作为顶层类放在扫描范围内。普通 `JavaPlugin` 需要显式声明或扫描。 |
| 插件加载时出现 `UnsupportedClassVersionError` | 使用 Java 25 运行服务端。 |
| 启动时出现 `ZERO-1101` | 从描述文件中删除 `commands:` 或其他针对 `hello` 的重复路由，或换一个其他插件未使用的根命令名。 |
| 启动时出现 `ZERO-1102` | 将路由方法改为返回 `void` 的公开实例方法。 |
| 聊天中出现类似 `hellozero:hello.greeting` 的消息键，或日志记录 `ZERO-5004` | 检查 `plugins/HelloZero/messages/` 下的文件、YAML 缩进和完整键路径。 |
| 问候语未更新或消息缺失 | 修改 `plugins/HelloZero/messages/en.yml` 后重启；重新构建 JAR 不会覆盖服务器上已有的文件。 |

遇到激活失败时，请先读完异常中包含的全部诊断信息再重启。后续检查步骤见
[故障排查](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/troubleshooting.mdx)，各错误码的修复方法见
[错误码目录](../reference/docs/error-codes/README.md)。

### 扩展插件 [#extend-the-plugin]

`ZeroPlugin` 负责激活和关闭，其 `onEnable` 与 `onDisable` 为 final。需要访问运行中实例的工作可以
放在 `onZeroEnabled(Zero)` 中，清理工作则放在 `onZeroDisabled(Zero)` 中。执行后者时，`zero()` 访问器
持有的引用已被清空，请直接使用传入的实例。在命令和组件中优先使用构造器注入。当声明或访问器首次需要
某项服务时，Zero 才会初始化该服务。

| 目标 | 继续阅读 |
| --- | --- |
| 添加权限、冷却时间或输入建议 | [命令](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/commands.mdx) |
| 校验 YAML、保存修改并重载已绑定的模型 | [配置](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/configuration.mdx) |
| 本地化问候语、标题和动作栏 | [消息](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/messages.mdx) |
| 保存玩家记录或在事务中组合多次写入 | [数据](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/data.mdx) |
| 创建物品、菜单或表单 | [物品](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/items.mdx)和[菜单与对话框](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/menus-and-dialogs.mdx) |
| 执行延迟或重复任务 | [调度](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/scheduling.mdx) |
| 响应事件或等待下一次点击 | [监听器](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/listeners.mdx) |
| 把异步结果送回玩家上下文 | [调度](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/scheduling.mdx)和[执行上下文](../website/content/docs/zh-CN/%28latest%29/zero-core/api-reference/execution.mdx) |
| 观察状态或异步加载值 | [信号](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/signals.mdx) |
| 查找玩家、实体或已加载的区块 | [选择器](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/selection.mdx) |
| 保留每玩家状态并在退出时释放 | [资源作用域](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/scopes.mdx#8-玩家缓存-player-caches) |
| 保留现有 `JavaPlugin` 的生命周期 | [渐进式接入](../website/content/docs/zh-CN/%28latest%29/zero-core/getting-started/progressive-adoption.mdx) |
| 移植 UltiTools 模块 | [迁移指南](../website/content/docs/zh-CN/%28latest%29/zero-core/guides/migration-from-ultitools.mdx) |
| 组合多项功能 | [示例与配方](../website/content/docs/zh-CN/%28latest%29/zero-core/cookbook/index.mdx) |
