---
title: "Bind recipes to machines"
description: "Allow one crafter to make an arrow and check that a second crafter cannot use the same recipe."
extension: zero-ultraft
---

**Zero 0.12.0 disables automation by default for all Ultraft recipes.** Decide which devices can match a recipe and whether the recipe authorizes automation. Manual crafting keeps its player rules. Native Core recipes are unaffected.

## Restrict an arrow recipe to selected crafters

Package `dev.akinova:zero-ultraft:0.13.0` with the same version of `zero-paper` and relocate both together. Back up the test world before changing block data. Keep one configurable extension per plugin. In a `ZeroPlugin` subclass, add the field and register it before activation.

```java
private final Ultraft machines = Ultraft.machines();

@Override
protected void configure(ZeroBuilder builder) {
    builder.recipeExtension(machines);
}
```

In `onZeroEnabled(Zero zero)`, register on the global thread. Save the returned key in your controller. This recipe uses one slot for four flints and a second for a reusable stick.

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

After registration, on the owning region of a loaded crafter at `location`, bind the key. Save the ID so delayed actions can detect replacement of the block.

```java
String id = machines.machineId(location);
boolean added = machines.bind(location, id, recipeKey);
boolean present = machines.bindings(location).contains(recipeKey);
```

1. Put four flints and one stick in separate slots in each of two crafters. Pulse each once. Only the bound crafter should produce one arrow. Check that the stick remains.
2. Bind the same key again. Expect `false` because the association already exists. Restart the test server with the same plugin and confirm the association survived.
3. Call `machines.unbind(location, id, recipeKey)` on the owning region. Refill and repeat. Neither crafter should produce the arrow. An old ID must fail after replacing the device.

## Choose the match and permission separately

| Recipe selector | Eligible device |
| --- | --- |
| `bindInstance(id)` | One stable string or UUID |
| `bindModel(key)` | A model returned by the plugin's `modelResolver` |
| `bindType(Material.CRAFTER)` | Every crafter, including custom models |
| `boundInstancesOnly()` | Declared or runtime-bound instances only. Cannot combine with type or model selectors. |

Multiple selectors are alternatives. An instance outranks a model, then a device type, then a generic recipe. Binding a generic recipe raises its priority on that machine while keeping it eligible elsewhere. A tie at the highest tier or a failed permission check stops the operation without trying a lower tier.

- `.automation(m -> {})` permits machines subject to shared conditions. Use `.automation(m -> m.require(ctx -> canRun(ctx.machine(), ctx.recipeKey())))` with your own permission check. `ctx.player()` is empty on this path. Supply a machine result when the common result is unsuitable.
- Before activation, `machines.automationDefault(Material.FURNACE, true)` allows ordinary furnace recipes. A model default takes precedence over the material. `requirePlayer` or `playerResult` always requires a recipe-specific automation branch for automatic use. `.denyAutomation()` overrides an enabled default. The last explicit machine branch wins.
- Keep callbacks free of side effects. Furnaces, smokers, blast furnaces, campfires and brewing stands recheck the machine, recipe, inputs and permissions before completion. A permission change can invalidate a batch. Fuel already burning may continue to burn.

See [machine context and persistence](/docs/api/zero-core/items#ultraft), [station behavior](/docs/guides/recipes#station-behavior) and the [runnable example](/docs/examples/ultraft).
