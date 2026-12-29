---
name: game-feel-pass
description: Review and improve how a game feels to control - input response, movement curves, camera, hit feedback, sound timing and readability of the HUD. Use when the user says the game feels stiff, floaty, slow, flat or boring, or asks for juice, polish or better controls.
license: MIT
---

# Game feel pass

Make one thing feel better, prove it, then stop. Do not restyle the whole game.

## 1. Find the worst ten seconds

Ask the creator which moment feels wrong, or watch a recording. With the `makegames` MCP server connected, use `watch_game` to see the moment in motion, or `list_captures` and `read_screenshot` for saved images. If one is refused, the creator turned off **See the game** in Settings, then Connect: ask them what they see instead. Read HUD notes from `iteration_brief`. `list_actions` has focused passes for feel, sound and the HUD: when one fits, `start_action` gives its method and check.

Put the complaint into one of these groups and work on that group only.

| Complaint | Look at first |
| --- | --- |
| Stiff, unresponsive | Input read once per frame, input delay, missing buffering, animation that blocks control |
| Floaty, slippery | Acceleration and friction curves, gravity on the way down, air control |
| Slow | Time to top speed, camera distance and field of view, not the top speed number |
| Flat, no impact | Hit pause, screen shake, particles, sound on the same frame as the hit |
| Hard to read | Contrast of player and threats against the background, HUD text size, too many effects at once |

## 2. Change numbers before code

- Put the values that matter in one place with names: acceleration, friction, jump height, coyote time, buffer window.
- Change one group at a time and state the old and new values.
- Common starting points: 80 to 120 ms of coyote time and jump buffering, a faster fall than rise, 2 to 4 frames of hit pause, a camera that leads in the direction of travel.
- Shake and flashes must be short and must have an off switch.

## 3. Keep it fast

- No allocation in the update loop for effects. Pool particles.
- Check the frame time before and after. A juicy effect that drops frames feels worse than none.

## 4. Prove it

Replay the same inputs on both builds with the `playtest-loop` skill and show the before and after. With the app, `save_build` keeps the new version so the creator can go back. The creator plays it and decides. If they prefer the old feel, revert without argument.

## Do not

- Add new mechanics, enemies or levels during a feel pass.
- Tune by reading code alone.
- Change controls the creator did not complain about.
