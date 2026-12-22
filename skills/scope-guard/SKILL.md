---
name: scope-guard
description: Keep a game finishable by parking new ideas instead of building them straight away, and by closing every experiment with a keep, drop or park decision. Use when the user proposes a new feature mid-build, when the task list keeps growing, or when the game has not had a playable build in a while.
license: MIT
---

# Scope guard

Most games made with an agent are never finished. The agent says yes to every idea and the pile grows. This skill makes "later" a real place.

## Where parked ideas go

With the `makegames` MCP server connected, park ideas with `park_idea` (a title and a note with the reason and when to revisit). Read them back with `game_bible` and the section `parking`. The app keeps them with the game's vision across agents.

Without the app, keep `PARKING.md` at the project root. One line per idea:

```markdown
- [parked 2026-12-16] Online leaderboard. Why later: needs a server. Revisit when: the solo loop is fun for 5 minutes.
```

## When a new idea arrives

1. Restate it in one line.
2. Check it against the current goal. If the `makegames` MCP server is connected, read `current_stage` (the milestone and its acceptance check) and `iteration_brief`. Otherwise, if `GAME_BRIEF.md` exists, use its "Next playable build" section.
3. If it serves the current goal and fits in under an hour of work, do it.
4. Otherwise ask one question: "Build it now and move the current goal back, or park it?" Give your recommendation in one sentence. Then do what the creator chooses.
5. If parked, call `park_idea`, or add the line to `PARKING.md` without the app. Parking does not start work. If the creator wants it on the checklist instead, `suggest_task` adds it there, and `complete_task` ticks it once the work is in the game.

Never refuse an idea and never park one silently.

## Closing an experiment

When you try something uncertain, such as a new camera, a mechanic or a shader:

1. Name it before you start and say what would make it a success.
2. Build the smallest version that can be played.
3. End with a decision from the creator: **keep** (it stays and the brief is updated), **drop** (revert it fully) or **park** (revert it and park it with a note that points at the commit or saved build).

Leave no half-finished experiment in the build.

## Review

When asked what to work on, or when ten ideas are parked, read the parked ideas with the creator. For each line: promote, keep parked or delete. Deleting is a good outcome.
