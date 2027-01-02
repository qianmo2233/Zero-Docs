---
title: "Register crafting recipes"
description: "Choose between native recipes and per-slot rules in Zero Ultraft."
advancedExtension: zero-ultraft
sectionExtensions:
  ultraft: zero-ultraft
  station-behavior: zero-ultraft
  test-ultraft: zero-ultraft
---

Use a native recipe when the station already knows how to consume each ingredient. Choose Ultraft if a tool should stay in a slot, lose durability or produce an item for a particular player. The two paths have different automation behavior. Check both manual crafting and the machine path.

## Start with a native recipe

Use `dev.akinova:zero-paper` for native Paper and Folia recipes. Put this method on a managed
`@Component` in the scan path, or declare its class with `ZeroBuilder.component(...)`.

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

Render the gem with `zero.items().render(gem)` to write your plugin's marker. A marked
`ItemSpec` matches that marker and material, even after renaming. Unmarked specs and explicit
`ItemStack` samples match all attributes except stack size. A `Material` input accepts any item
of that material. The stack size of a sample never sets the consumption cost.

## Registration and lifetime

For temporary recipes register the spec directly after enable. Each short path belongs to the
introducing plugin. Choose a single registration path for each key.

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

Use the global thread for registration, `handle.replace(newSpec)`, closure and reload.
`zero.close()` cleans up remaining registrations. Duplicate keys fail. To refresh a component
method after configuration changes, use `@RegisterRecipe(value = "magic_sword", reloadable = true)`.
A failed rebuild preserves the previous definition and appears in `zero.reload().failures()`.
Server resource reloads restore missing active registrations. Registration does not grant recipe-book
discovery. Removing or replacing a native recipe may reset its discovery history.

## Customize costs and outputs [#ultraft]

Add the matching version of `dev.akinova:zero-ultraft` alongside `dev.akinova:zero-paper`.
Shade both with the same relocation. In `ZeroPlugin.configure(ZeroBuilder builder)`, call
`builder.recipeExtension(Ultraft.extension())` before activation. Plain JavaPlugin callers use
the same method before `enable()`. Replace the factory owner with
`dev.akinova.zero.ultraft.Ultraft`. Both builders return `Recipes.Spec`.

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

- Use `Ultraft.matching(sample, predicate)` for a custom test on a copy of the stack. The sample
  represents the ingredient to the client. A throwing predicate fails the match.
- A strategy modifies the last declared input. Choose one of `consume(n)`, `damage(points)`,
  `keep()`, `returnItem(stack)` or `consumeWith(ctx -> ...)`. Return a **remaining stack** from
  `consumeWith`, or null for an empty cell. One symbol used twice charges each slot separately.
- `require(ctx -> ...)` applies to players and machines. `dynamicResult(ctx -> ...)` transforms
  the base output. **All Ultraft recipes default to manual use in 0.12.0.** A machine needs
  an `automation` branch or an applicable device default. Player-specific predicates or results
  always require the explicit branch. See [machine permissions](/docs/guides/machines).
- Callbacks can run multiple times for preview and validation. Use deterministic calculations on
  the owning thread. Avoid I/O, charging balances, sending messages or editing inventories in a
  callback. Item accessors supply copies. Keep callbacks local to the owning region on Folia.

## Station behavior [#station-behavior]

Player crafts check capacity for each complete output and any extra returns. Shift stops when the
next operation cannot fit or no longer matches. A click is bounded to 64 operations and stops on
a repeated input state. Unsupported result-click modes are cancelled for special recipes.

A crafter checks the facing inventory before spending inputs. It supports chests, barrels,
hoppers, dispensers, droppers and other crafters. It ejects output that does not fit, and stops
for unsupported containers or an unavailable neighboring region. Campfire multi-item batches
are stored in actual slots. Campfire returns are ejected, including the source on denied
completion. Brewing resolves each bottle and charges the top reagent once. Ambiguous mixed
rules stop the batch.

Native devices start processing before completion checks run. Fuel already burnt is not refunded.
A furnace checks its native output type before another cook starts. If the dynamic result has
different components or a different type, empty the output slot first, for example with a hopper.
Use a representative base result. An explicit machine match can override the native candidate when Paper fires a supported event.
Timed stations recheck the selected recipe and permissions before delivering the result.

## Factory guide

Call `.ingredient(...)` in the order shown. Finish with `.result(...).build()`, except for trim.
Core uses the native station's ingredient spending and output rules.

| Factory on Recipes | Inputs and options |
| --- | --- |
| `shaped()` | Up to three equal-width rows of up to three characters. Space denotes an empty cell. Declare each symbol once with `.ingredient('A', item)`. |
| `shapeless()` | One to nine inputs. Repeat a declaration for each occupied cell. |
| `furnace()`, `blasting()`, `smoking()`, `campfire()` | One input. Optional `.cookingTime(ticks)` and `.experience(float)`. Default times are 200, 100, 100 and 600 ticks respectively. |
| `stonecutting()` | One input. Supply an output stack to set the yield. |
| `smithingTransform()` | Template, equipment, addition. Use `.copyComponents(false)` to disable inheritance. |
| `smithingTrim()` | Template, equipment, addition, then `.pattern(NamespacedKey.minecraft("sentry")).build()`. The equipment determines the output. |
| `transmute()` | Main item and reagent. Pass just the target material as the result to preserve the main item's custom data. |
| `brewing()` | Bottle input and shared top reagent. |

## Test the extension [#test-ultraft]

Use the [Ultraft project](/docs/examples/ultraft) to check a four-flint recipe. Verify both the arrow count and the stick left on the grid, then repeat after a reload.

**Related pages** · [Items and recipes](/docs/api/zero-core/items) · [Zero Ultraft](/docs/examples/ultraft)
