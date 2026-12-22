---
name: playtest-loop
description: Verify a gameplay or visual change by replaying the same inputs on the build before and after, then reporting what actually changed. Use after editing a browser game, when the user asks whether a change worked, or when asked to compare two builds or prove that nothing regressed.
license: MIT
---

# Playtest loop

Reading a diff does not tell you how a game plays. Run the same moves on both builds and compare.

## With MakeGames Studio connected

Use the `makegames` MCP server. Seeing or playing the game needs the creator's permission in the Mac app. If a call is refused, tell the creator which permission to enable and stop.

1. `project_status` to confirm the game and that history is on. `history` to see saved builds.
2. Before editing, record a baseline: `record_chrome` with a short labeled route of 5 to 15 seconds that reaches the thing you will change. Use only keys the game supports.
3. Make the change. `save_build` with a short player-facing title such as "Faster drift recovery". For a saved build that has no title yet, `name_build` sets one. Never replace a title the creator wrote.
4. `repeat_chrome` to run the same route on the new build.
5. `compare_latest` to open both in Capture Lab. With screenshot sharing on you receive both frames. Look at them before you say anything about the result.
6. `export_comparison` when the creator wants a before/after clip.

When the creator starts an improvement loop in the app, follow it with `quality_pass`: once before editing, once after each change. Read the evidence it returns and stop when it says stop. Do not call it outside such a loop.

For a quick look without a route, `look_at_game` returns a still with recent console messages and `watch_game` returns frames in motion. If you played the game in your own browser, file the screenshot or clip with `save_media` so the creator sees it next to that version.

Chrome recording works with standalone HTML games. For a game served from a local server, use `start_playtest`, `play_sequence` and `capture_frame` instead.

## Without the app

1. Write the route down first: the start state and the exact keys with durations.
2. Keep the previous build runnable, for example with a git worktree at the previous commit.
3. Run the route on both builds with a browser automation tool the project already uses. Take a screenshot at the same step on each.
4. If no automation is available, give the creator the route and ask them to play it on both builds.

## Report

- Start state matched: yes or no. If no, the comparison is invalid. Say so.
- Visual changes, each tied to a frame.
- Timing changes, reported separately from visual ones. Frame times vary between runs. Call a difference real only if it repeats.
- Anything you could not check, such as audio, gamepad or text drawn inside the canvas.

Never claim a change works from the code alone. Never run the project's tests without approval (`request_tests` asks for it in the app).
