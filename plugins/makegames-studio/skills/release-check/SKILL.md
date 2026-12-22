---
name: release-check
description: Find release blockers before a game ships - verify the release build in a clean environment, check save migration, first input, recovery, asset licenses, offline behavior, error logging and secrets, then prepare a packaging checklist, build identifier and rollback plan. Use when the user is about to publish, submit, upload or share a build with players.
license: MIT
---

# Release check

A build that works on the developer's machine is not a release. Check it the way a player will first meet it, report what blocks, and stop before publishing.

## 1. Pin the build

Name the exact build being released: a commit, a tag or a saved build. With the `makegames` MCP server connected, use `history` to pick it and `name_build` to give it a player-facing title if it has none. Never release a build that has changes not yet saved: `save_build` keeps them first.

## 2. Run it clean

Use a fresh browser profile, a new user account or a clean machine, with no developer tools, caches or local servers the player will not have. Record what you ran it on.

## 3. Check the blockers

Go through each line and mark it **pass**, **fail** or **not checked**.

| Check | What to verify |
| --- | --- |
| First input | The game reaches play from a cold start, and the first key, click or touch works. |
| Saves | A save from the previous release loads in this one. Test on a copy, never on the only save. |
| Recovery | Losing focus, reloading, going offline and coming back do not break the run or the save. |
| Offline | The game says what it needs the network for, and behaves when it is missing. |
| Asset licenses | Every image, sound, font and model has a source and a license that allows this release. |
| Secrets | No API keys, tokens, private URLs or debug credentials in the build or its source maps. |
| Error logging | Errors are caught and visible to you, and collect nothing about the player that was not disclosed. |
| Tests | The project's tests pass. With the app, `request_tests` asks the creator to approve running them. |

## 4. Prepare the release

- A packaging checklist for the target: web host, itch.io, a store or a ZIP. Follow that platform's own documentation.
- The build identifier players and support will see.
- A rollback plan: which build goes back up, and how, if this one fails.

## Report

List every **fail** first, then every **not checked**, then the passes. Stop there. Publishing, uploading and submitting are the creator's decisions: never do them without an explicit yes.
