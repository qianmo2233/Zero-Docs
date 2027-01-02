---
title: "运行粒子示例"
description: "先在控制台验证播放引擎，再进游戏观察画面。"
extension: zero-particle
---

[ParticleDemo](https://github.com/qianmo2233/Zero/tree/0.13.0/examples/zero-particle) 分两步验证。控制台命令检查引擎行为，玩家则可以观察画面的位置、密度和先后顺序。

构建时，`zero-paper` 和 `zero-particle` 都会重定位到插件自己的包名下。准备干净的测试服，只部署打包后的一个 JAR。

用 JDK 25 在 Zero 0.13.0 源码根目录运行以下命令。

```sh
./mvnw -B -ntp clean install
./mvnw -B -ntp -f examples/zero-particle/pom.xml clean package
```

把 `examples/zero-particle/target/particle-demo-1.0.0.jar` 放进 `plugins/`，然后启动服务器。只需复制这一个 JAR。

## 分两步检查

1. 在服务端控制台输入 `particle-smoke`。等待日志出现 `ZERO-PARTICLE OK`。这条路径检查单次绘制、指令解析、时间线、未加载区块边界和取消操作。仓库的隔离测试脚本还会创建远处的目标，验证命中回调。
2. 玩家登录后输入 `/particle-smoke`。先看前方的爱心，再观察火圈与螺旋，最后是雪花旋涡。如果控制台检查通过但看不到效果，请核对客户端粒子设置和当前观察位置。

## 修改效果

打开 [ParticleSmoke.java](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-particle/src/main/java/com/example/particles/ParticleSmoke.java)，将 `ring(FLAME).radius(2)` 的半径改为 3。重新打包，停服替换插件后再运行同一条命令。火圈会变大，后面的旋涡不变。

[学习编排动画](/docs/guides/particles#animated) · [查看播放句柄](/docs/api/zero-particle/animations)

## 控制台通过却看不到效果 [#try-it]

检查观察位置和客户端粒子设置。在附近一个已知位置尝试绘制[静态图形](/docs/guides/particles)。确认看得见之后，在同一锚点比较动态效果，这样可以区分可见性问题和动画配置问题。
