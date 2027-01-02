---
title: "绑定设备配方"
description: "让一台自动合成器获得指定配方，用另一台设备对照验证。"
extension: zero-ultraft
---

两台自动合成器装着相同的材料，但只有工坊里的那台可以制箭。绑定关系用来识别那一个方块，自动化规则则决定没有玩家操作时能否执行配方。

**从 Zero 0.12.0 起，Ultraft 配方默认关闭自动合成。** 手动合成仍遵循玩家规则，Core 原版配方保留工作站本身的行为。

## 只允许指定的自动合成器制箭

把 `dev.akinova:zero-ultraft:0.13.0` 与同版本的 `zero-paper` 一起打包，使用相同的重定位规则。写入方块数据前先备份测试世界。每个插件保留一个可配置的扩展实例。在 `ZeroPlugin` 子类中声明字段，并在激活前注册。

```java
private final Ultraft machines = Ultraft.machines();

@Override
protected void configure(ZeroBuilder builder) {
    builder.recipeExtension(machines);
}
```

在全局线程的 `onZeroEnabled(Zero zero)` 中注册配方，把返回的配方键保存在控制器中。下例从一个槽位扣除四枚燧石，另一格的木棍可重复使用。

```java
var recipe = Ultraft.shapeless()
        .ingredient(Material.FLINT).consume(4)
        .ingredient(Material.STICK).keep()
        .result(Material.ARROW)
        .boundInstancesOnly()
        .automation(machine -> {})
        .build();
var recipeKey = zero.recipes().register("arrow_press", recipe).key();
```

注册完成后，确认 `location` 指向已加载的自动合成器，在设备所属区域线程执行绑定。保存设备 ID，以便延迟操作时检查方块是否已被替换。

```java
String id = machines.machineId(location);
boolean added = machines.bind(location, id, recipeKey);
boolean present = machines.bindings(location).contains(recipeKey);
```

1. 准备两台自动合成器，分别在两个槽位放入四枚燧石和一根木棍。各给一个红石脉冲，应该只有绑定的设备产出一支箭。检查木棍是否保留。
2. 再次绑定同一配方。关联已存在，应返回 `false`。保持插件不变，重启测试服，核对绑定是否保留。
3. 在所属区域线程调用 `machines.unbind(location, id, recipeKey)`，补齐材料后重试。两台设备都不应产出箭。如果替换了设备，再使用原 ID 操作应当失败。

## 区分设备身份和执行许可 [#try-it]

给两台机器放入相同的材料，分别提供红石信号。使用 `boundInstancesOnly()` 并开启自动合成时，只有已绑定的设备应产出箭。数一下燧石，确认木棍仍然保留。

现在移除自动合成声明，重启后再试。仅有绑定关系不应允许自动执行。如果方块被替换，请对照控制器保存的设备编号和当前编号。

## 分别设置匹配条件和权限

| 配方选择条件 | 能匹配的设备 |
| --- | --- |
| `bindInstance(id)` | 使用稳定字符串或 UUID 指定的单台设备 |
| `bindModel(key)` | 插件的 `modelResolver` 识别出的型号 |
| `bindType(Material.CRAFTER)` | 所有自动合成器，含自定义型号 |
| `boundInstancesOnly()` | 只接受声明过或运行时绑定的实例，不能与类型或型号条件混用 |

多项条件满足任意一项即可。优先级依次为实例、型号、方块类型、通用配方。给通用配方绑定实例后，它在该机器上优先，其他设备仍可能使用它。最高优先级有多条配方命中，或选中的配方未获授权时，操作停止，不再尝试低优先级配方。

- `.automation(m -> {})` 允许满足共用条件的机器使用配方。若插件有自己的权限函数，可用 `.automation(m -> m.require(ctx -> canRun(ctx.machine(), ctx.recipeKey())))`。此时 `ctx.player()` 为空。若通用产物不适用，可在机器分支指定产物。
- 激活前调用 `machines.automationDefault(Material.FURNACE, true)`，允许普通熔炉配方自动执行。型号默认值优先于方块类型。声明了 `requirePlayer` 或 `playerResult` 的配方始终需要单独开启自动化。`.denyAutomation()` 可覆盖允许自动化的设备默认值。最后一次设置的机器分支生效。
- 回调应保持无副作用。熔炉、烟熏炉、高炉、营火和酿造台在完成前会再次检查设备、配方、原料和权限。撤销权限可能使本轮加工失效，已点燃的燃料可能继续燃烧。

参阅[设备上下文与持久化](/docs/api/zero-ultraft/recipes#craftcontext)、[工作站行为](/docs/guides/recipes#station-behavior)和[可运行示例](/docs/examples/ultraft)。
