---
name: game-brief
description: Write or update a one-page game brief before coding - player fantasy, core loop, three pillars, scope for the next playable build and what is out. Use when starting a game, when a project has no brief, or when the user asks for a feature that may not fit the game.
license: MIT
---

# Game brief

A game built with an agent drifts when nothing says what the game is. Keep one page that does, and read it before every change.

## When the project has no brief

1. If the `makegames` MCP server is connected, call `game_bible`, `current_stage`, `iteration_brief` and `project_resources` first. Use what the creator already chose there and do not ask for it again. When `game_bible` returns a vision, that is the brief: do not write a second one in the project. Suggest changes with `propose_vision`, only the fields that change. The creator uses or declines them in the app. If the folder is not in the app yet, see the `game-plan` skill.
2. Otherwise read the code and any README, then ask at most four questions, one at a time: who the player is, what they do every ten seconds, what makes this game different, and what the next playable build must prove.
3. Write `GAME_BRIEF.md` at the project root with exactly these sections. Keep the whole file under 60 lines.

```markdown
# <Game title>
One sentence: who you are and what you do.

## Core loop
Three to five steps the player repeats.

## Pillars
Three short statements. Every feature must serve at least one.

## Next playable build
What it must prove, in one sentence. Up to five tasks.

## Not in this game
Things that were considered and left out, with the reason.

## Look and platform
Art direction, camera, target platform and engine.
```

## Before any change

- Read the brief, or `game_bible` and `current_stage` when the app is connected. Name the pillar the change serves in one line, and check it against the current milestone's acceptance check.
- If it serves none, say so and offer two options: park the idea (see the `scope-guard` skill) or change a pillar on purpose. Never refuse and never rewrite a pillar silently.
- When the creator decides something that changes the game, update the brief in the same change and say which line moved. With the app, send it as a `propose_vision` suggestion.

## Rules

- The creator decides. Propose, then wait for approval before writing the brief or changing a pillar.
- No lore, no backstory, no monetization plan. One page.
- Do not invent facts about the game. Mark anything you inferred from code as "inferred".
