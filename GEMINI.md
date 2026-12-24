# MakeGames Studio

The `makegames` MCP server connects to MakeGames Studio, a Mac app the creator uses to plan, version and playtest their game. It answers for the game whose folder you work in. From app version 1.3.3, it opens the app in the background when needed.

- Start with `current_stage`: the game plan, the current step with its check and the creator's notes. `game_bible` and `game_design` return the vision and the design.
- If the folder is not in the library yet, call `add_game` once. The creator allows it in the app.
- After each change that works, call `save_build` with a title that says what changed for the player. It answers with what the new version broke: repair that first.
- To improve something that already works, use `list_actions` and `start_action`. Suggest direction changes with the `propose_` tools.
- Use `check_game` and `compare_versions` to check a change on the real build, and `test_players` for an online game. `pointed_object` is what the creator last clicked on.
- If a tool answers that the app is not connected, relay its setup steps to the creator and continue without it.
- The creator decides what ships. Propose a change and wait for approval.
