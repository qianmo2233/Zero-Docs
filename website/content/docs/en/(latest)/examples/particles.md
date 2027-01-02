---
title: "Run the particle demo"
description: "Test the playback engine from the console and verify the visible effect in game."
extension: zero-particle
---

[ParticleDemo](https://github.com/qianmo2233/Zero/tree/0.13.0/examples/zero-particle) tests two different things. The console command checks the behavior of the engine. A player can then check the position, density and sequence of the visible effects.

The build relocates both `zero-paper` and `zero-particle` into the plugin’s own namespace. Use a clean test server and install the single bundled JAR.

Run these commands from the Zero 0.13.0 source directory with JDK 25.

```sh
./mvnw -B -ntp clean install
./mvnw -B -ntp -f examples/zero-particle/pom.xml clean package
```

Copy only `examples/zero-particle/target/particle-demo-1.0.0.jar` into `plugins/`, then start the server.

## Check both command paths

1. Enter `particle-smoke` in the server console and wait for `ZERO-PARTICLE OK`. This checks single draws, command parsing, the timeline, an unloaded boundary and cancellation. The repository’s isolated smoke scripts also spawn a distant target to verify hit callbacks.
2. Join as a player and run `/particle-smoke`. Look for a heart in front of you, a fire ring with a spiral, then a snowflake vortex. If the console check passes but you cannot see the effect, check the client particle settings and your viewpoint.

## Change the effect

In [ParticleSmoke.java](https://github.com/qianmo2233/Zero/blob/0.13.0/examples/zero-particle/src/main/java/com/example/particles/ParticleSmoke.java), change the radius in `ring(FLAME).radius(2)` to 3. Rebuild, replace the plugin with the server stopped and repeat the command. The ring grows while the final vortex stays the same.

[Compose an animation](/docs/guides/particles#animated) · [Inspect playback handles](/docs/api/zero-particle/animations)

## If the console passes but nothing appears [#try-it]

Check the viewer position and client particle settings. Try a single [static shape](/docs/guides/particles) at a known nearby location. Once that works, compare it with a moving effect at the same anchor. This isolates visibility from animation setup.
