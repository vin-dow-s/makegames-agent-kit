# MakeGames Studio agent kit

Connect your coding agent to [MakeGames Studio](https://makegames.studio), the Mac app for people who make games with Claude Code, Codex or Cursor. This repository holds two things:

- **Seven game-dev skills** that work in any agent, with or without the app.
- **A launcher for the MCP server built into the app**, so your agent can plan your game, keep its versions, run quick actions and compare builds.

The skills and the launcher are free and MIT licensed. The Mac app is a separate paid product (one-time license, macOS 14 or later on Apple silicon, [current price](https://makegames.studio/pricing)). The MCP tools need it. The skills do not.

## Skills

| Skill | Use it when |
| --- | --- |
| `game-plan` | You start a game, or want to know what to build next. |
| `game-brief` | You start a game or the project has no one-page brief. |
| `playtest-loop` | You changed something and want proof on the running game, before and after. |
| `scope-guard` | A new idea arrives mid-build and the game still is not finished. |
| `game-feel-pass` | The game feels stiff, floaty, slow or flat. |
| `game-design-review` | You want to know what players decide, learn and want to repeat, and where the design breaks. |
| `release-check` | The game is about to ship and you want the blockers found first. |

Install them in any agent that supports [Agent Skills](https://agentskills.io):

```sh
npx skills add vin-dow-s/makegames-agent-kit
```

## Plugin

**Claude Code**

```
/plugin marketplace add vin-dow-s/makegames-agent-kit
/plugin install makegames-studio@makegames
```

**Codex**

```sh
codex plugin marketplace add vin-dow-s/makegames-agent-kit
codex mcp add makegames -- npx -y makegames-mcp
```

**Gemini CLI**

```sh
gemini extensions install https://github.com/vin-dow-s/makegames-agent-kit
```

**Cursor and other MCP clients**: add this to `.cursor/mcp.json` or your client's MCP configuration.

```json
{
  "mcpServers": {
    "makegames": { "command": "npx", "args": ["-y", "makegames-mcp"] }
  }
}
```

**T3 Code**: add a server in the settings, with the command `npx` and the arguments `-y makegames-mcp`. It then works in all your projects.

## Connect the app

1. Install [MakeGames Studio](https://makegames.studio) 1.3.3 or later and activate your license.
2. Add the server above to your agent, once. There is no project ID to copy: the app follows the folder your agent works in.
3. Open your game folder in your agent, start a new session and ask: "Add this game to MakeGames Studio and make a plan."

The app keeps the plan, versions, tasks and ideas while you prompt in your own tool. Looking at the game, playing it and reading its screenshots are separate permissions that you turn on in the app.

From version 1.3.3, the app opens by itself in the background when your agent needs it, and asks you with one click before an agent adds a game. In 1.3.2, open the app first and turn on **Let my agents add the games they work on** in Settings → Agents.

To tie a session to one game, set `MAKEGAMES_PROJECT` to the project ID from **Copy MCP config** in the app, or save that configuration as `.mcp.json` in the game folder.

## What the launcher does

`makegames-mcp` is one small JavaScript file with no dependencies. Read it in [server/makegames-mcp.mjs](server/makegames-mcp.mjs).

- It looks for MakeGames Studio in `/Applications`, `~/Applications`, Spotlight, or the path in `MAKEGAMES_APP`.
- Before starting a copy, it asks macOS to confirm that the copy is signed by the MakeGames Studio developer certificate. A copy that fails this check is never started. On other systems it starts nothing.
- If it finds the app, it starts the app's own executable with `--mcp`, followed by the project ID when there is one, and passes standard input and output through unchanged. The app answers every request.
- If something is missing, it answers the MCP handshake itself, lists the tools and returns setup steps when a tool is called. This is also what directory scanners see.
- It makes no network requests, stores nothing and reads no game files. `npx` downloads the package from the npm registry. It reads `.mcp.json`, `.cursor/mcp.json` and `.codex/config.toml` in the working directory and its parents only to find a project ID. It never runs a command named in those files.

Run the launcher's security tests with `npm test`.

## Tools

These are the tools you will use most. Each one is limited to the game you work on and to the permissions you enabled.

**Direction and planning**

| Tool | What it does |
| --- | --- |
| `game_bible` | The creator's vision: core, art, world, audio, mechanics, and parked ideas. |
| `park_idea` | Set an out-of-scope idea aside without starting work. |
| `current_stage` | The current milestone, its acceptance check and the project's direction. Only the creator approves progress. |
| `game_design` | The approved play loops and the balance model. No game code runs. |
| `iteration_brief` | The active Game Guide brief. |
| `project_resources` | Chosen platform, the local guides you approved and the skill methods enabled for the project. |
| `project_status` | Current game, task list, test status and live Inspector statistics. |
| `suggest_task`, `complete_task` | Add one task to the project checklist, or tick one that is done. |
| `add_game` | Add the folder you work in to the creator's library, once they allow it. |
| `set_game_plan`, `complete_step` | Write the game sheet with 5 to 8 steps, then finish them one by one. |
| `propose_vision`, `propose_play_loops`, `propose_balance` | Suggest changes to the creator's direction. They use or decline each one in the app. |
| `list_references` | Selected moodboard title and image IDs. |

**Building and improving**

| Tool | What it does |
| --- | --- |
| `list_starters`, `use_starter` | Tested starter games by genre and engine, copied into an empty folder. |
| `read_recipe` | Tested recipes for cameras, car handling, juice, audio, saving and more. |
| `list_actions`, `start_action` | The app's Quick actions: focused improvements with their method and check. |
| `find_assets`, `add_asset` | Free game assets, downloaded with their license or credit line. |

**Playtests and captures**

| Tool | What it does |
| --- | --- |
| `start_playtest` | Start the local HTML game in Inspector. |
| `play_sequence` | Hold keys in order on the running game, up to 30 seconds. |
| `capture_frame` | Queue a screenshot of the running game. |
| `look_at_game`, `watch_game` | See the latest build, still or in motion, once the creator allows it. |
| `save_media` | File a screenshot or clip your agent made. |
| `list_captures` | The 30 latest screenshots and clips. |
| `read_screenshot` | A scaled JPEG of a listed image, with screenshot sharing on. |
| `record_chrome` | Record a keyboard route in Google Chrome with a clip, a still and metrics. |
| `repeat_chrome` | Run the saved route again on the new build. |
| `compare_latest` | Show the current and latest capture side by side. |
| `quality_pass` | Before and after evidence for an improvement loop that you start in the app. |

**Builds and history**

| Tool | What it does |
| --- | --- |
| `history` | Saved builds, their differences, metrics and media. No source code. |
| `save_build` | Save an immutable checkpoint, with an optional player-facing title. |
| `name_build` | Give a saved build a player-facing title. Never overwrites one you wrote. |
| `export_comparison` | Render two matching runs as a before/after MP4. |
| `request_tests` | Ask you to approve running the project's npm tests. |

**Tools and 3D**

| Tool | What it does |
| --- | --- |
| `tool_check` | Read the browser test of a matched tool as text, for review. Never installs or runs it. |
| `blender_export` | Queue one temporary GLB blockout through your installed Blender, with session approval. |
| `blender_status` | Status and output location of that export. |

The server gives no access to arbitrary files or commands.

## Glama listing

[![MakeGames Studio MCP server](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit/badges/score.svg)](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit)

Browse the tools and the quality score on the [Glama listing](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit).

## Requirements

- macOS 14 or later on Apple silicon, with MakeGames Studio 1.3.2 or later, for the MCP tools. Older versions need a project ID and provide fewer tools.
- Node.js 18 or later for the launcher.
- Google Chrome for recorded playtests.

## Support

[makegames.studio/support](https://makegames.studio/support) · contact@vynse.dev · [Privacy](https://makegames.studio/privacy) · [Terms](https://makegames.studio/terms)
