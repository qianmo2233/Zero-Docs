---
title: "Switch player inventories"
description: "Give a player a temporary kit and restore the right inventory even when activities overlap."
---

A player enters a dungeon with a sword and then starts a duel with a shield. If the dungeon ends first, the duel should continue. Restoring the dungeon inventory immediately would take the shield away.

In Zero 0.13.0, tie the two sessions to separate [scopes](/docs/guides/scopes). Use a named inventory for equipment you want to revisit and a temporary inventory for a fresh kit. Test with a disposable player and a backup before touching valuable items.

## Prepare a test player

Use a test world. Back up player data and the plugin's inventory records together. Record the hotbar, armor, off hand, selected slot, experience and ender chest. Clear the cursor and crafting grid and close other containers.

In `ZeroPlugin.configure(ZeroBuilder builder)`, enable the feature once with `builder.scopedInventories()`. The default store locks `plugins/<Plugin>/inventories` and needs atomic file replacement. Keep the plugin name stable. Your plugin decides when to enter or leave a game and restricts trading, drops, death loot and external containers during play.

## Open a named inventory

Run the following in a session controller with the active `zero` instance and a live `player`. On Folia, queue scope creation, opening and scope closure with `zero.executors().global().execute(...)`. The initializer and the body of `thenOn(player, ...)` run on the player's thread. Supply your own `startDungeon` and `reportFailure` methods.

```java
var game = zero.scope("dungeon");
var dungeon = zero.inventory(player)
        .persistent("rpg")
        .includeExperience()
        .includeEnderChest()
        .initial(kit -> kit.slot(0, new ItemStack(Material.IRON_SWORD)))
        .open(game);

dungeon.ready().thenOn(player, session -> {
    if (session.isCurrent()) startDungeon(player);
}).onError(this::reportFailure);
```

Keep the scope and handle in the controller. A named inventory uses its initializer only on first creation. Keep the same component options every time you open that key. `ready()` reports the first activation. Check `isCurrent()` again before changing the player.

## Start a duel and close the dungeon first

After the first session becomes current, open a second scope on the global thread. The plugin supplies `refreshHud`. Each temporary session starts blank.

```java
var match = zero.scope("duel");
var duel = zero.inventory(player)
        .temporary()
        .initial(kit -> kit.offHand(new ItemStack(Material.SHIELD)))
        .open(match);
duel.closed().thenOn(player, ended -> refreshHud(player))
        .onError(this::reportFailure);
```

1. Wait for `duel.ready()`. Close `game` with `game.close()` and wait for `dungeon.closed()`. The shield stays equipped. The original experience and ender chest return.
2. Call `match.close()` and observe `duel.closed()`. Check that the original carried items return and the borrowed shield is gone. Open `rpg` again to confirm that changes to the dungeon kit persisted.
3. To end both sessions together, use `game.child("duel")` instead of an independent scope. To remove only one player from a shared match, call `duel.close()`.

Observe completion asynchronously. Never wait on a tick thread. Cancelling an observer leaves cleanup running. Close sessions and wait for completion while the scheduler still runs before a planned plugin unload.

## Predict the active inventory [#try-it]

Write down the contents before entering. After the dungeon opens, expect the sword. After the duel opens, expect the shield. Close the dungeon first. The shield should remain. Close the duel last and compare the result with the original inventory.

A successful `ready()` signal tells you the session became active once. Check `isCurrent()` again before applying a delayed update.

## Recover after a disconnect [#recovery]

On reconnect Zero ends the sessions and reconciles matching receipts in player data and storage. Reopen the game explicitly after recovery. A crash can lose changes after the last confirmed save. Another server or a plugin that ignores the ownership marker can still modify player data.

If recovery fails, the default action is to disconnect the player. Preserve both records and check [ZERO-4301 through ZERO-4305](/docs/troubleshooting/codes#inventories). Keep the player isolated while repairing the store. Only call `failure.takeOver()` in `onInventoryRecoveryFailure` after your plugin has isolated the player. The handler runs on the player thread and takeover keeps new sessions blocked.

Retry on the global thread with `zero.retryInventoryRecovery(player)`. The result is `true` after recovery or `false` when nothing was pending. Verify item counts before granting any rewards. Leave the receipts intact.

[Inventory contracts and custom stores](/docs/api/zero-core/items#inventories) · [Resource scopes](/docs/guides/scopes)
