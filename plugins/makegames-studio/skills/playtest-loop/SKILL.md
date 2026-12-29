---
name: playtest-loop
description: Verify a gameplay or visual change by replaying the same inputs on the build before and after, then reporting what actually changed. Use after editing a browser game, when the user asks whether a change worked, or when asked to compare two builds or prove that nothing regressed.
license: MIT
---

# Playtest loop

Reading a diff does not tell you how a game plays. Run the same moves on both builds and compare.

## With MakeGames Studio connected

Use the `makegames` MCP server. The app plays the game in a browser without a window, so nothing opens on the creator's screen. You get facts, pictures, and can send inputs of your own. A creator can turn off **See the game** or **Play the game** for one game in Settings, then Connect: if a call is refused, tell them which one is off and carry on with the facts.

1. `project_status` to confirm the game, that versions are kept, and what the last check said.
2. Make the change. When the game is built from source files, run its build: the creator plays the build, not your source.
3. `save_build` with a short player-facing title such as "Faster drift recovery". When the creator chose moments of the game, it plays them again and answers with what broke, what got heavier and what changed since the last version that worked. Repair what broke before you go on.
4. Look at the pictures before you say anything about the result. The app reports facts. Whether it looks better is for you and the creator to judge.

Other checks:

- `check_game` does the same for files that are not saved yet. In a game without moments it presses the start button, tries the usual keys and reports errors, missing files, text too small to read and files that are too heavy. Give it `steps` and `moments` to play the part you changed. If the creator has no moments yet, offer to keep yours with `keep`.
- `compare_versions` shows any two versions at the same instant.
- `test_players` plays an online game with 2 to 10 players at once, with slow or lost connections. The players get in by the start button of the menu. Give `routes` when it takes more than that, such as a room code. Use it after a change to the server or to anything the players share.
- `pointed_object` is what the creator last clicked on in the game. Call it when they say "this" or "the one I clicked".

When the creator asks you to improve the game for a while, call `quality_pass` with `minutes`, then once after each change. Stop when it says stop. Do not call it outside such a session.

For footage, `record_chrome` records a labeled route of 5 to 15 seconds with a clip, `repeat_chrome` runs it on the new build, `compare_latest` opens both and `export_comparison` makes a before/after clip. `check_game`, `compare_versions` and `test_players` need MakeGames Studio 1.4. With an older app, these recordings are the way to compare two builds.

If you played the game in your own browser, file the screenshot or clip with `save_media` so the creator sees it next to that version. For a saved build that has no title yet, `name_build` sets one. Never replace a title the creator wrote.

## Without the app

1. Write the route down first: the start state and the exact keys with durations.
2. Keep the previous build runnable, for example with a git worktree at the previous commit.
3. Run the route on both builds with a browser automation tool the project already uses. Take a screenshot at the same step on each.
4. If no automation is available, give the creator the route and ask them to play it on both builds.

## Report

- Start state matched: yes or no. If no, the comparison is invalid. Say so.
- Visual changes, each tied to a frame.
- Timing changes, reported separately from visual ones. Frame times vary between runs. Call a difference real only if it repeats.
- Anything you could not check, such as audio or the feel of the controls.

Never claim a change works from the code alone. Never run the project's tests without approval (`request_tests` asks for it in the app).
