---
title: "注册合成配方"
description: "先注册原版工作站配方，再按需定制原料消耗和产物。"
advancedExtension: zero-ultraft
sectionExtensions:
  ultraft: zero-ultraft
  station-behavior: zero-ultraft
  test-ultraft: zero-ultraft
---

一条配方要解决两个问题。放入的材料能否匹配？匹配之后工作站要扣除什么、产出什么？如果工作站原有的行为已经符合需求，从 Core 的原版配方开始。

当工具需要保留、扣除耐久，或产物要按玩家定制时，再引入 Ultraft。先验证玩家手动合成，然后再决定是否允许[机器](/docs/guides/machines)执行。

## 给插件添加一条配方

使用 JDK 25，依赖 `dev.akinova:zero-paper`。把下面的类放到 Zero 扫描的包里，或在启动前调用 `builder.component(Swords.class)`。

```java
import dev.akinova.zero.api.item.Items;
import dev.akinova.zero.api.item.Recipes;
import dev.akinova.zero.api.item.RegisterRecipe;
import dev.akinova.zero.kernel.runtime.Component;
import org.bukkit.Material;

@Component
public final class Swords {
    @RegisterRecipe("magic_sword")
    public Recipes.Spec sword() {
        var gem = Items.builder(Material.EMERALD).marker("magic:gem").build();
        return Recipes.shaped()
                .shape("G", "G", "S")
                .ingredient('G', gem)
                .ingredient('S', Material.STICK)
                .result(Material.IRON_SWORD)
                .build();
    }
}
```

在发放宝石时用 `zero.items().render(gem)` 写入当前插件的标记。带标记的 `ItemSpec` 按材质和插件标记匹配，铁砧改名后仍可使用。普通绿宝石即使改成同名也不能代替它。

无标记的 `ItemSpec` 和直接传入的 `ItemStack` 精确匹配物品属性，忽略堆叠数量。直接传入 `Material` 时只检查材质。

## 再合成一次 [#try-it]

记下合成前的原料数量。查看预览，取走一次产物，再检查每个原料格。不要补料，接着尝试第二次合成。只看预览无法确认第二次合成是否应该成功。

再拿掉一种原料重试。如果触发了别的配方，请换用独立的键和没有其他插件注册的材料组合来隔离测试。

## 手动管理和重载

临时配方可在 Zero 启用后手动注册。配方键使用插件命名空间。同一条配方选择一种注册方式，重复注册会报错。

```java
var recipe = Recipes.furnace()
        .ingredient(Material.FLINT)
        .cookingTime(100)
        .experience(0.5f)
        .result(Material.IRON_NUGGET)
        .build();
var handle = zero.recipes().register("festival/flint", recipe);
// When the event ends
handle.close();
```

在全局线程注册、调用 `handle.replace(newSpec)`、重载或注销。插件关闭时 `zero.close()` 会清理所有仍有效的注册。只有带 `@RegisterRecipe(value = "magic_sword", reloadable = true)` 的方法会随 `zero.reload()` 重新执行。新定义校验失败时保留旧规则，可从 `zero.reload().failures()` 读取错误。

服务器重载数据包后，Core 补回丢失的有效注册。玩家的配方书解锁由插件决定。移除原生配方可能清除解锁记录。

## 自定义消耗与产物 [#ultraft]

同时引入相同版本的 `dev.akinova:zero-paper` 和 `dev.akinova:zero-ultraft`，对两个包使用相同的重定位规则。在 `ZeroPlugin.configure(ZeroBuilder builder)` 或普通插件的 `enable()` 调用前执行 `builder.recipeExtension(Ultraft.extension())`。将工厂改为 `dev.akinova.zero.ultraft.Ultraft`，注册方式保持不变。

```java
var press = Ultraft.shapeless()
        .ingredient(Material.FLINT).consume(4)
        .ingredient(Material.STICK).keep()
        .requirePlayer(player -> player.hasPermission("example.press"))
        .result(Material.ARROW)
        .playerResult((player, ctx) -> ctx.result().asQuantity(3))
        .automation(machine -> machine
                .require(ctx -> ctx.world().getName().equals("factory"))
                .result(Material.ARROW))
        .build();
var handle = zero.recipes().register("press", press);
```

玩家每次消耗同一格的 4 个燧石，保留木棍，获得 3 支箭。只有名为 `factory` 的世界允许机器生产，每次得到 1 支箭。**从 0.12.0 起，所有 Ultraft 配方默认关闭自动合成。** 普通配方可继承设备默认值。使用玩家条件或玩家产物时必须单独声明 `.automation(...)`。详见[设备授权](/docs/guides/machines)。

- 在 `.ingredient(...)` 后选择一种消耗规则。`consume(n)` 扣除指定份数，`keep()` 保留，`damage(n)` 扣除耐久，`returnItem(...)` 扣一份并返还物品。图案中相同符号出现两次时，每格分别执行一次。
- `consumeWith(ctx -> ...)` 返回制作后应留在该槽的物品，返回 `null` 表示清空。`ctx.item()` 是该槽的副本。用 `Ultraft.matching(sample, predicate)` 自定义原料判断，样品用于客户端展示。
- `require(...)` 同时约束玩家和机器。`dynamicResult(...)` 可根据输入计算产物。预览和实际领取时都可能调用回调，计算应当可重复，避免扣款、发物品或直接修改背包。Folia 回调不得跨区域读写。

## 工作站行为 [#station-behavior]

- Shift 领取时逐次检查材料和空间，放不下产物或额外返还物时停止。单击最多执行 64 次，原料状态不再变化或出现循环时提前停止。特殊配方不支持的结果槽操作会被拦截。
- 自动合成器支持向箱子、木桶、漏斗、发射器、投掷器和其他合成器输出。装不下的物品向外弹出。遇到不支持的容器或无法安全访问的邻区时停止。营火把一批原料存入实际槽位，完成时弹出产物与返还物，条件不满足时退回原料。酿造按瓶计算结果，整批只扣一次共享药材。无法明确归属的混合规则会停止本批制作。
- 已经燃烧的燃料不会退回。熔炉开始下一轮前会按原生配方检查输出槽。如果动态产物与原生示例的材质或组件不同，需要先取走产物，可用漏斗自动收取。Paper 触发受支持的事件后，明确绑定的设备配方可优先于原生候选项。延时加工会在完成前复核配方和权限。

## 原版配方入口

下列工厂都位于 `Recipes`。除有序合成外，按表格顺序调用 `.ingredient(...)`。最后调用 `.result(...).build()`。纹饰的产物由装备决定，只需要指定图案。

| 入口 | 参数和行为 |
| --- | --- |
| `shaped()` | 用 `.shape(...)` 描述最多 3×3 的等宽图案。空格代表空位，每个符号声明一次。 |
| `shapeless()` | 依次传入 1 至 9 个原料。重复写同一原料会占用多个格子。 |
| `furnace()`、`blasting()`、`smoking()`、`campfire()` | 传入一个原料。默认耗时分别为 200、100、100、600 刻，可用 `.cookingTime(ticks)` 和 `.experience(xp)` 调整。 |
| `stonecutting()` | 传入一个原料。可用产物堆叠数量设置产量。 |
| `smithingTransform()` | 传入模板、装备、附加材料。可用 `.copyComponents(false)` 关闭组件继承。 |
| `smithingTrim()` | 传入模板、装备、附加材料，最后调用 `.pattern(NamespacedKey.minecraft("sentry")).build()`。 |
| `transmute()` | 传入主物品和辅料。产物只传目标材质，主物品保留自定义数据。 |
| `brewing()` | 先传下方的原料瓶，再传上方的药材。 |

## 验证扩展 [#test-ultraft]

使用 [Ultraft 示例](/docs/examples/ultraft) 验证四枚燧石合成箭的配方。既检查箭的数量，也检查木棍是否留在合成栏里。重载后再试一次。

**相关文档** · [物品与配方接口](/docs/api/zero-core/items) · [Zero Ultraft API](/docs/api/zero-ultraft/recipes) · [示例插件](/docs/examples/ultraft)
