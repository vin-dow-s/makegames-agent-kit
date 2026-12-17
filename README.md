# MakeGames Studio agent kit

Connect your coding agent to [MakeGames Studio](https://makegames.studio), the Mac app for people who make games with Claude Code, Codex or Cursor. This repository holds two things:

- **Four game-dev skills** that work in any agent, with or without the app.
- **A launcher for the MCP server built into the app**, so your agent can read your game brief, replay your playtests and compare builds.

The skills and the launcher are free and MIT licensed. The Mac app is a separate paid product ($29 launch price, one-time, macOS 14 or later on Apple silicon). The MCP tools need it. The skills do not.

## Skills

| Skill | Use it when |
| --- | --- |
| `game-brief` | You start a game or the project has no one-page brief. |
| `playtest-loop` | You changed something and want proof on the running game, before and after. |
| `scope-guard` | A new idea arrives mid-build and the game still is not finished. |
| `game-feel-pass` | The game feels stiff, floaty, slow or flat. |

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

## Connect the app

1. Open your game in MakeGames Studio, choose **Agents** and enable MCP.
2. Select **Copy MCP config**. The copied text contains a project ID after `--mcp`.
3. Give that ID to the launcher in one of two ways:
   - set the environment variable `MAKEGAMES_PROJECT` to the ID, or
   - save the copied configuration as `.mcp.json` in your game folder. The launcher reads the ID from it. In that case you do not need the plugin's own server entry. Use one or the other.
4. Restart your agent and ask: "Read my Studio toolkit and my game brief."

Keep the game open in the app. Screenshot sharing, playtests and local controls are separate permissions that you enable in the app when you need them.

## What the launcher does

`makegames-mcp` is one small JavaScript file with no dependencies. Read it in [server/makegames-mcp.mjs](server/makegames-mcp.mjs).

- It looks for MakeGames Studio in `/Applications`, `~/Applications`, Spotlight, or the path in `MAKEGAMES_APP`.
- Before starting a copy, it asks macOS to confirm that the copy is signed by the MakeGames Studio developer certificate. A copy that fails this check is never started. On other systems it starts nothing.
- If it finds the app and a project ID, it starts the app's own executable with `--mcp <project id>` and passes standard input and output through unchanged. The app answers every request.
- If something is missing, it answers the MCP handshake itself, lists the tools and returns setup steps when a tool is called. This is also what directory scanners see.
- It makes no network requests, stores nothing and reads no game files. `npx` downloads the package from the npm registry. It reads `.mcp.json`, `.cursor/mcp.json` and `.codex/config.toml` in the working directory and its parents only to find the project ID. It never runs a command named in those files.

Run the launcher's security tests with `npm test`.

## Tools

The app provides 17 tools. Each one is limited to the open project and to the permissions you enabled.

| Tool | What it does |
| --- | --- |
| `project_status` | Current game, task list, test status and live Inspector statistics. |
| `iteration_brief` | The active Game Guide brief. |
| `project_resources` | Chosen platform and the local guides you approved. |
| `list_references` | Selected moodboard title and image IDs. |
| `list_captures` | The 30 latest screenshots and clips. |
| `read_screenshot` | A scaled JPEG of a listed image, with screenshot sharing on. |
| `history` | Saved builds, their differences, metrics and media. No source code. |
| `save_build` | Save an immutable checkpoint of the project. |
| `start_playtest` | Start the local HTML game in Inspector. |
| `play_sequence` | Hold keys in order on the running game, up to 30 seconds. |
| `capture_frame` | Queue a screenshot of the running game. |
| `record_chrome` | Record a keyboard route in Google Chrome with a clip, a still and metrics. |
| `repeat_chrome` | Run the saved route again on the new build. |
| `compare_latest` | Show the current and latest capture side by side. |
| `export_comparison` | Render two matching runs as a before/after MP4. |
| `suggest_task` | Add one task to the project checklist. |
| `request_tests` | Ask you to approve running the project's npm tests. |

The server gives no access to arbitrary files or commands.

## Glama listing

[![MakeGames Studio MCP server](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit/badges/score.svg)](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit)

Browse the tools and the quality score on the [Glama listing](https://glama.ai/mcp/servers/vin-dow-s/makegames-agent-kit).

## Requirements

- macOS 14 or later on Apple silicon, with MakeGames Studio 1.1 or later, for the MCP tools.
- Node.js 18 or later for the launcher.
- Google Chrome for recorded playtests.

## Support

[makegames.studio/support](https://makegames.studio/support) · contact@vynse.dev · [Privacy](https://makegames.studio/privacy) · [Terms](https://makegames.studio/terms)
