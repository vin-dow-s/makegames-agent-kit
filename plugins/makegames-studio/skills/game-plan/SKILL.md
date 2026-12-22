---
name: game-plan
description: Start a new game or pick up an existing one with a plan of 5 to 8 playable steps, then build one step at a time and check each before moving on. Use when the user wants to make a game, asks what to do next, or returns to a game after a break.
license: MIT
---

# Game plan

A game moves forward when each step ends in something the player can try. Plan a few steps, build one, check it, keep it, then take the next.

## With MakeGames Studio connected

The `makegames` MCP server answers for the game whose folder you work in. From app version 1.3.3, it opens the app in the background when needed.

1. Call `current_stage`. It returns the plan, the current step with its check, and the creator's notes. Follow the notes.
2. If the folder is not in the library yet, call `add_game` once, with the creator's idea in their own words. The app asks them to allow it. If you get no answer, tell them in one line to click **Allow** in MakeGames Studio, and call it again once they have.
3. For a new game in an empty folder, call `list_starters` and suggest the closest one. `use_starter` copies it with tested recipes. Skip this when the creator wants to start from nothing.
4. If there is no plan, propose one in chat and wait for a yes. Then save it with `set_game_plan`. For a game that already runs, plan only when the creator asks.
5. Build the current step only. Before you write a common feature such as a camera, car handling or saving, look for it in `read_recipe`.
6. Run the step's check in the real game. When it passes, call `save_build` with a title that says what changed for the player, then `complete_step`. Never complete a step whose check you did not run.

After a break, start again at 1. When the creator asks to improve something that already works, call `list_actions` and `start_action` instead of adding a step: the brief carries the method and the check.

## Without the app

Keep the plan in `GAME_PLAN.md` at the project root and commit after each step.

```markdown
# <Game title>
One sentence: who you are and what you do.

- [x] 1. Move and fail. Check: a new player can start, fail once and restart.
- [ ] 2. One full round. Check: a round ends with a win or a loss in under 3 minutes.
```

## A good plan

- Step 1 is the core action with placeholder art. If it is not fun to repeat, later steps will not save it.
- Each step names one thing the player gains and one check that anyone can run.
- 5 to 8 steps. Art, sound and menus come after the loop works.
- New ideas go to the `scope-guard` skill, not into the current step.

## Rules

- The creator decides. Do not change the plan or skip a step without telling them.
- Report a failed check as failed, with what you saw.
