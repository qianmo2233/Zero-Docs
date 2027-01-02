---
title: "Bind recipes to machines"
description: "Bind one Crafter to an Ultraft recipe and test a second device as a control."
extension: zero-ultraft
---

Two Crafters have identical ingredients. Only the one in your workshop should make arrows. A binding identifies that particular block. The automation rule separately grants permission to execute the recipe without a player.

**Ultraft automation is off by default since Zero 0.12.0.** Manual crafting still follows player rules. Native Core recipes keep the workstation’s normal behavior.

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

## Separate identity from permission [#try-it]

Give both machines the same inputs and pulse them separately. With `boundInstancesOnly()` and automation enabled, only the bound instance should produce an arrow. Count the flint and check the stick remains.

Now remove the automation declaration and repeat after a restart. Binding alone should not enable the recipe. If the block is replaced, compare its current machine ID with the one your controller stored.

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

See [machine context and persistence](/docs/api/zero-ultraft/recipes#craftcontext), [station behavior](/docs/guides/recipes#station-behavior) and the [runnable example](/docs/examples/ultraft).
