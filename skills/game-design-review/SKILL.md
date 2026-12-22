---
name: game-design-review
description: Review what players decide, learn and want to repeat - trace one attempt from input to the next choice, find dominant strategies, dead time, runaway rewards and difficulty spikes, and rank the top three issues with evidence. Use when the user asks whether the game is fun, why players quit, how to balance it, or what to fix in the design.
license: MIT
---

# Game design review

Code shows what the game does. Only play shows what the player decides. Review one real attempt, find the few issues that matter most, and leave the fixing to a separate change.

## 1. Read what the creator intends

With the `makegames` MCP server connected, call `game_bible` (core and mechanics), `current_stage` and `game_design` for the approved play loops and the balance model. The balance model is hypothetical: it says what the creator expects, not what players do. Without the app, read the brief (see the `game-brief` skill) or ask for the core loop in one sentence.

## 2. Trace one attempt

Play, record or watch one attempt from start to the first failure or success. For each step, write one line:

| Step | What the player sees | What they choose | Cost | Reward | What they learn |
| --- | --- | --- | --- | --- | --- |

Then connect three timescales: the moment (one action), the session (one run) and mastery (what gets better over many runs). A loop that works at one scale and breaks at another is usually the real issue.

## 3. Look for these

- **Dominant strategy**: one choice that is always best, so the others never matter.
- **Dead time**: stretches with no decision, no new information and no risk.
- **Runaway rewards**: a lead that grows on its own, or a reward that removes the next challenge.
- **Abrupt difficulty**: a step the earlier play did not teach.
- **Unclear failure**: the player cannot tell why they lost.

## 4. Report up to three issues

Rank them by impact on whether a player retries. For each one give the evidence (the step in the trace, a frame or a capture) and a repeatable test: the start state, the inputs and what a fix should change. The `playtest-loop` skill runs that test before and after.

With the app connected, offer the next move for the issue the creator picks:

- `list_actions` and `start_action` for a focused fix with its own check, such as balance, difficulty spikes or repetition.
- `propose_play_loops` when the map of what brings players back no longer matches the game.
- `propose_balance` for the economy. Set `preview` to see the 30-round simulation without suggesting anything.

The creator uses or declines each suggestion in the app. A declined suggestion is an answer: do not send it again.

## Rules

- Change nothing during the review. Fix one issue at a time, only in the scope the creator picks.
- Ask a person whether they chose to retry. Never infer fun from code, simulations or a balance model alone.
- Do not invent numbers. Mark anything you estimated as an estimate.
