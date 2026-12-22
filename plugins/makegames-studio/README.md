# MakeGames Studio skills for Claude Code

Plan, version and playtest games from your coding agent. Needs MakeGames Studio for Mac.

This folder is the Claude directory edition of the [MakeGames Studio agent kit](https://github.com/vin-dow-s/makegames-agent-kit). It holds the seven game-dev skills, which work on their own in any project:

- **game-plan**: start a game or pick one up with 5 to 8 playable steps, and check each one before the next.
- **game-brief**: write or update a one-page game brief before coding.
- **playtest-loop**: replay the same inputs on the build before and after a change, then report what actually changed.
- **scope-guard**: keep a game finishable by parking new ideas and closing every experiment with a keep, drop or park decision.
- **game-feel-pass**: review and improve how a game feels to control.
- **game-design-review**: review what players decide, learn and want to repeat, and rank the top three design issues with evidence.
- **release-check**: find release blockers in a clean environment and stop before publishing.

Install it in Claude Code:

```
/plugin install makegames-studio --marketplace vin-dow-s/makegames-agent-kit
```

The MCP tools require the MakeGames Studio Mac app (paid, one-time license, macOS 14+, Apple silicon). The skills work without it. To connect the app's tools, follow the setup in the [agent kit's README](https://github.com/vin-dow-s/makegames-agent-kit#readme) or in the app.

Website: https://makegames.studio · Support: https://makegames.studio/support · contact@vynse.dev
