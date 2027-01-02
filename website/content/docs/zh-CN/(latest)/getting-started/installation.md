---
title: "安装并打包 Zero"
description: "在本地解析 Zero 0.13.0，构建可以直接部署的插件 JAR。"
---

插件在两个时刻需要 Zero。编译时，编译器要找到依赖中的类。启动时，服务端也要加载这些类。**Maven Shade** 会把 Zero 和你的代码打进同一个插件 JAR。只需将打包完成的插件放入 `plugins/`。

1. 先把[指定版本的依赖](#resolve-the-dependency)安装到本地 Maven 仓库。
2. 可以[生成示例](#generate-the-example-from-this-checkout)，也可以自己[编写 POM 和插件描述文件](#package-zero-with-maven-shade)。
3. 接着编写[插件主类](/docs/getting-started/first-plugin)，或回到[已有 JavaPlugin](/docs/getting-started/progressive-adoption)。只有服务器能从仓库下载依赖时，才需要考虑后文的其他加载方式。

## 选择发行包 [#choose-one-distribution]

| 目标平台 | `dev.akinova` 组下的构件 | 主类中要导入的类 |
| --- | --- | --- |
| Paper 和 Folia | `zero-paper` | `dev.akinova.zero.platform.paper.ZeroPlugin` |

`zero-paper` 是核心已发布坐标，同时服务两类服务器。它会在插件启动时选择 Paper 或 Folia 运行时后端，因此面向 Folia 时构件和导入语句都保持不变。可选的 `zero-database` 坐标增加 SQL 与 MongoDB
后端，说明见 [Zero Database](/docs/guides/data/backends)。面向 Folia 的插件还须满足
[Folia 的线程要求](/docs/guides/folia)，之后才能在插件描述文件中声明
`folia-supported: true`。

单次粒子绘制和原版合成配方都包含在 Core 中。需要[粒子动画](/docs/guides/particles#animated)时加入 `zero-particle`，需要[自定义合成规则](/docs/guides/recipes)时加入 `zero-ultraft`。扩展与 Core 采用同一版本和重定位前缀。

## 解析依赖 [#resolve-the-dependency]

[Zero 0.13.0](https://github.com/qianmo2233/Zero/releases/tag/0.13.0) 仅在 GitHub 发布，未上传 Maven Central。可以按照发布页说明安装 JAR 和 POM，也可以下载 [0.13.0 源码](https://github.com/qianmo2233/Zero/tree/0.13.0)，用 JDK 25 在仓库根目录运行以下命令。

```bash
./mvnw -B -ntp install
```

本地安装的产物可供编译和 Shade 打包使用。Paper 服务端的依赖解析器有独立的缓存和仓库配置，与开发机上的 `~/.m2` 互不影响，因此本地安装不会让 `libraries` 或加载器方式自动获取该构件。

## 从当前源码生成示例 [#generate-the-example-from-this-checkout]

**可选快捷方式。** 如果已安装 Python 3，请在 [Zero 仓库](https://github.com/qianmo2233/Zero)根目录运行 `python3 scripts/quickstart.py`。
[脚本](https://github.com/qianmo2233/Zero/blob/main/scripts/quickstart.py)会打包 `examples/hello-zero/` 下的五个示例文件，加入 MIT
许可声明，并写入 `target/hello-zero.zip`。请将 ZIP 解压到**仓库以外的目录**，避免 Maven 在 `clean`
阶段删除你的修改。打开解压后的 `hello-zero/pom.xml`，直接跳到[构建与验证](/docs/getting-started/first-plugin#build-and-verify)。生成器只会创建 Shade 工程；其他加载方式请按下文手动创建文件并应用相应改动。

## 使用 Maven Shade 打包 Zero [#package-zero-with-maven-shade]

在单独的 `hello-zero/` 目录中创建以下 `pom.xml`。该 POM 使用 Java 25 编译，并把 Zero 重定位后打进插件 JAR。Zero 依赖使用默认的 `compile` 作用域；运行时由服务器提供 Paper API 和 Adventure。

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
      <version>0.13.0</version>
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
精简功能关闭，以免打包时移除通过注解发现的类。不要重定位 Paper、Adventure、SnakeYAML 或 Gson。若随插件分发 Zero，请附上 Zero 的 [MIT 许可声明](https://github.com/qianmo2233/Zero/blob/main/LICENSE)。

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

**使用 Shade 打包？** 到这里依赖配置就完成了，可以直接进入[创建插件](/docs/getting-started/first-plugin)。如果改为由 Paper 解析 Zero，请先阅读下文的 [Paper libraries](/docs/getting-started/installation#paper-libraries) 或
[Paper 插件加载器](/docs/getting-started/installation#paper-plugin-loader)，完成后再进入创建插件。

## 选择一种加载方式 [#choose-one-loading-mode]

编写 POM 前先选好部署方式。每种方式都只在插件类路径上放置一份 Zero。

| 方式 | 适用情况 | 构建 | 描述文件 | 首次启动 |
| --- | --- | --- | --- | --- |
| [Maven Shade](/docs/getting-started/installation#package-zero-with-maven-shade)（教程默认） | 需要自包含插件、离线服务端或本地构建的 Zero 版本 | 用 Shade 重定位 `dev.akinova.zero`；Zero 保持编译作用域 | `plugin.yml` | 不需要联网获取 Zero |
| [Paper libraries](/docs/getting-started/installation#paper-libraries) | 已配置的镜像可以向 Paper 的解析器提供精确的已发布版本 | 移除 Shade；将 Zero 设为 `provided` | 带 `libraries:` 的 `plugin.yml` | 冷缓存时由 Paper 下载 Zero |
| [Paper 插件加载器](/docs/getting-started/installation#paper-plugin-loader) | 插件已使用 `paper-plugin.yml` 和 `PluginLoader` | 移除 Shade；将 Zero 设为 `provided` 并在加载器中解析 | 带 `loader:` 的 `paper-plugin.yml` | 冷缓存时由 Paper 下载 Zero |

本节余下内容构建 Shade 方案。如果选择 Paper libraries 或插件加载器，请从同一份 POM 和插件描述文件出发，应用对应小节中的改动，再继续[创建插件](/docs/getting-started/first-plugin)。一个插件只保留一种加载方式：既 Shade 又让 Paper 解析，可能让同一批类出现两份副本。

## 使用 Paper 的 libraries 声明 [#paper-libraries]

当服务器能在首次启动时访问已配置的仓库并取得精确坐标时，可以使用 Paper 的依赖解析器。请从上面的
POM 与 `plugin.yml` 出发，做三处修改：

1. 从 `<build><plugins>` 中移除 `maven-shade-plugin`，并为 `zero-paper` 依赖添加
   `<scope>provided</scope>`。插件 JAR 中不再包含 Zero。
2. 在 `plugin.yml` 顶层追加以下内容：

```yaml
libraries:
  - dev.akinova:zero-paper:0.13.0
```

3. 照常构建，并按[构建与验证](/docs/getting-started/first-plugin#build-and-verify)检查 JAR。JAR 中不应出现 `dev/akinova/zero/`
   条目。只部署插件 JAR。

Paper 会在加载插件主类之前解析依赖。若此时解析失败，`onEnable()` 将不会执行。可使用
[libraries 示例](/docs/examples/libraries)做一次最小化的类路径检查。

> **Paper 的依赖解析独立于 Maven。** 服务端使用自己的仓库和 `libraries/` 下的缓存；本机执行
> `./mvnw install` 不会填充这些内容。冷启动需要联网，而缓存中的旧副本可能掩盖新的下载。构建版本与
> 服务端解析版本必须一致，也不要把这种方式和 Shade 混用。

类加载和重定位约定见[兼容性策略](/docs/api/compatibility)。

## 使用 Paper 插件加载器 [#paper-plugin-loader]

如果插件已使用 `paper-plugin.yml`，可以在 Paper 加载插件类之前运行一个 `PluginLoader` 来解析 Zero。先按 Paper libraries 一节完成构建改动（移除 Shade；将 Zero 设为 `provided`），然后：

1. 创建 `src/main/resources/paper-plugin.yml`，沿用四个描述字段并添加 `loader`。只保留这一份描述文件，省略 `libraries`。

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
                new DefaultArtifact("dev.akinova:zero-paper:0.13.0"), null));
        builder.addLibrary(resolver);
    }
}
```

Paper 加载这个类时 Zero 还不可用，因此这里只能使用服务端提供的加载器 API。新建的
`MavenLibraryResolver` 不包含任何仓库；示例注册了 Paper 的 Maven Central 镜像，依赖坐标必须与编译插件时使用的版本完全一致。这种方式使用 Paper 的实验性加载器 API。分发插件前，请在全新的服务器上使用计划部署的镜像测试依赖解析；若解析失败，`onEnable()` 不会执行。

类加载和重定位约定见[兼容性策略](/docs/api/compatibility)。

**相关文档** · [创建第一个插件](/docs/getting-started/first-plugin) · [Paper libraries](/docs/examples/libraries)
