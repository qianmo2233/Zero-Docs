# 自定义配方

[英文版](recipes.md) · [Core 示例](https://github.com/qianmo2233/Zero/blob/main/examples/zero-demo/src/main/java/com/example/zerodemo/RecipeExamples.java) · [Zero Ultraft 示例](https://github.com/qianmo2233/Zero/blob/main/examples/zero-ultraft/src/main/java/com/example/ultraft/Forge.java)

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

## 手动管理和重载

临时配方可在 Zero 启用后手动注册。配方键使用插件命名空间。同一条配方选择一种注册方式，重复注册会报错。

```java
var spec = Recipes.furnace()
        .ingredient(Material.FLINT)
        .cookingTime(100)
        .experience(0.5f)
        .result(Material.IRON_NUGGET)
        .build();
var handle = zero.recipes().register("festival/flint", spec);
// 活动结束时移除
handle.close();
```

在全局线程注册、调用 `handle.replace(newSpec)`、重载或注销。插件关闭时 `zero.close()` 会清理所有仍有效的注册。只有带 `@RegisterRecipe(value = "magic_sword", reloadable = true)` 的方法会随 `zero.reload()` 重新执行。新定义校验失败时保留旧规则，可从 `zero.reload().failures()` 读取错误。

服务器重载数据包后，Core 补回丢失的有效注册。玩家的配方书解锁由插件决定。移除原生配方可能清除解锁记录。

## 高级规则

同时引入相同版本的 `dev.akinova:zero-paper` 和 `dev.akinova:zero-ultraft`，对两个包使用相同的重定位规则。在 `ZeroPlugin.configure(ZeroBuilder builder)` 或普通插件的 `enable()` 调用前执行 `builder.recipeExtension(Ultraft.extension())`。将工厂改为 `dev.akinova.zero.ultraft.Ultraft`，注册方式保持不变。

```java
var press = Ultraft.shapeless()
        .ingredient(Material.FLINT).consume(4)
        .ingredient(Material.STICK).keep()
        .requirePlayer(p -> p.hasPermission("example.press"))
        .result(Material.ARROW)
        .playerResult((p, ctx) -> ctx.result().asQuantity(3))
        .automation(machine -> machine
                .require(ctx -> ctx.world().getName().equals("factory"))
                .result(Material.ARROW))
        .build();
var handle = zero.recipes().register("press", press);
```

玩家每次消耗同一格的 4 个燧石，保留木棍，获得 3 支箭。只有名为 `factory` 的世界允许机器生产，每次得到 1 支箭。省略 `.automation(...)` 时，要求玩家身份的配方默认禁止自动化。

- 在 `.ingredient(...)` 后选择一种消耗规则。`consume(n)` 扣除指定份数，`keep()` 保留，`damage(n)` 扣除耐久，`returnItem(...)` 扣一份并返还物品。图案中相同符号出现两次时，每格分别执行一次。
- `consumeWith(ctx -> ...)` 返回制作后应留在该槽的物品，返回 `null` 表示清空。`ctx.item()` 是该槽的副本。用 `Ultraft.matching(sample, predicate)` 自定义原料判断，样品用于客户端展示。
- `require(...)` 同时约束玩家和机器。`dynamicResult(...)` 可根据输入计算产物。预览和实际领取时都可能调用回调，计算应当可重复，避免扣款、发物品或直接修改背包。Folia 回调不得跨区域读写。
- Shift 领取时逐次检查材料和空间，放不下产物或额外返还物时停止。单击最多执行 64 次，原料状态不再变化或出现循环时提前停止。特殊配方不支持的结果槽操作会被拦截。
- 自动合成器支持向箱子、木桶、漏斗、发射器、投掷器和其他合成器输出。装不下的物品向外弹出。遇到不支持的容器或无法安全访问的邻区时停止。营火把一批原料存入实际槽位，完成时弹出产物与返还物，条件不满足时退回原料。酿造按瓶计算结果，整批只扣一次共享药材。无法明确归属的混合规则会停止本批制作。
- 已经燃烧的燃料不会退回。熔炉开始下一轮前会按原生配方检查输出槽。如果动态产物与原生示例的材质或组件不同，需要先取走产物，可用漏斗自动收取。避免让多个配方使用相同的输入条件，具体候选配方由 Paper 先选定。

## 运行示例

在仓库根目录用 JDK 25 构建。将 `examples/zero-ultraft/target/ultraft-demo-1.0.0.jar` 放入测试服的 `plugins/` 目录。示例已打包两个模块。

```bash
./mvnw -B -ntp clean install -P relocation
./mvnw -B -ntp -f examples/zero-ultraft/pom.xml clean package
```

## 验证记录

`StationCostsTest` 验证 11 种配方与 5 种消耗策略的组合。Core 示例的 `zero-smoke` 验证注册与清理。Paper 26.3 build 258 和 Folia 26.3 build 31 另用隔离测试服和本地客户端验证了工作台、切石、锻造、保留物品名称的转换、烧炼、营火、混合酿造和红石自动化。[实测输入和结果](recipes.md#verification-record)列出了各场景的数量变化。区块卸载、跨区域并发和第三方插件事件冲突尚未穷尽验证。
