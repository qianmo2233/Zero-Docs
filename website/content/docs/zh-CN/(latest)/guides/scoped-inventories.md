---
title: "切换玩家背包"
description: "给玩家发放临时装备，在多个活动重叠时恢复正确的背包。"
---

玩家进入副本后拿到铁剑，又进入决斗场借了一面盾牌。如果副本先结束，决斗仍要继续。此时马上恢复副本背包，会把盾牌也收走。

在 Zero 0.13.0 中，把两个会话交给不同的[作用域](/docs/guides/scopes)。需要下次接着用的装备放入命名背包，每次重新发放的装备放入临时背包。请先备份，用测试玩家验证，再接触有价值的物品。

## 准备测试玩家

先在测试世界中备份玩家数据和插件的背包记录。记下快捷栏、护甲、副手、选中槽、经验和末影箱的内容。放回光标上的物品，清空合成格并关闭其他容器。

在 `ZeroPlugin.configure(ZeroBuilder builder)` 中调用一次 `builder.scopedInventories()`。默认存储会独占 `plugins/<Plugin>/inventories` 目录，文件系统需要支持原子替换。保持插件名称稳定。进入和退出场景的时机由玩法插件决定，交易、丢弃、死亡掉落和外部容器也需要由它限制。

## 打开命名背包

以下代码放在会话控制器中，使用已激活的 `zero` 和在线玩家 `player`。在 Folia 上，用 `zero.executors().global().execute(...)` 把创建作用域、打开背包、关闭作用域的操作交给全局线程。初始化函数和 `thenOn(player, ...)` 中的操作在玩家所属线程执行。请自行实现 `startDungeon` 和 `reportFailure`。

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

在控制器中保留作用域和会话句柄。命名背包仅在首次创建时执行初始化。每次打开同一个键时保持组件选项一致。`ready()` 表示首次激活成功，操作玩家前仍需用 `isCurrent()` 确认当前背包。

## 进入决斗，让副本先结束

确认副本背包生效后，在全局线程创建第二个作用域。以下示例中的 `refreshHud` 由插件提供。每次创建临时背包时，初始内容都为空。

```java
var match = zero.scope("duel");
var duel = zero.inventory(player)
        .temporary()
        .initial(kit -> kit.offHand(new ItemStack(Material.SHIELD)))
        .open(match);
duel.closed().thenOn(player, ended -> refreshHud(player))
        .onError(this::reportFailure);
```

1. 等 `duel.ready()` 完成，调用 `game.close()`。在 `dungeon.closed()` 完成后检查副手，盾牌仍在，经验和末影箱已恢复到进入副本前的状态。
2. 调用 `match.close()`，观察 `duel.closed()`。确认原先的随身物品已经恢复，临时盾牌已经收回。再次打开 `rpg`，核对副本装备的变化是否已保存。
3. 如需在副本结束时一起结束决斗，改用 `game.child("duel")` 创建子作用域。如果只让一名玩家退出多人比赛，调用 `duel.close()`。

用异步回调观察完成状态，避免阻塞游戏线程。取消观察后，清理操作仍会继续。计划停用插件时，趁调度器仍在运行，先关闭会话并等待清理完成。

## 先推演当前背包 [#try-it]

先记下进入副本前的物品。副本开启后应看到剑，决斗开始后应看到盾。先关闭副本，盾应保留。最后关闭决斗，检查物品是否与最初一致。

`ready()` 成功只说明会话曾经激活过。应用延迟返回的结果之前，仍需检查 `isCurrent()`。

## 掉线后恢复背包 [#recovery]

玩家重连时，Zero 会结束原有会话，核对玩家数据和存储中的凭据。恢复后由插件决定是否重新进入场景。异常停服可能丢失最近一次确认保存之后的变化。其他服务器或忽略占用标记的插件仍可能修改玩家数据。

恢复失败时，默认行为是断开玩家连接。保留两侧记录，检查 [ZERO-4301 至 ZERO-4305](/docs/troubleshooting/codes#inventories)。修复存储期间应隔离玩家。仅当插件已完成隔离时，才在 `onInventoryRecoveryFailure` 回调中调用 `failure.takeOver()`。回调在玩家所属线程运行，接管后仍会阻止新会话。

在全局线程调用 `zero.retryInventoryRecovery(player)`。恢复成功返回 `true`，没有待恢复记录返回 `false`。发放奖励前先核对物品数量，保留原有凭据。

[背包接口与自定义存储](/docs/api/zero-core/items#inventories) · [资源作用域](/docs/guides/scopes)
