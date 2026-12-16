# Installing the MakeGames Studio MCP server

Requirements: macOS 14 or later on Apple silicon, Node.js 18 or later and the MakeGames Studio app (https://makegames.studio, paid, one-time license).

1. Check that the app is installed: `ls "/Applications/MakeGames Studio.app" "$HOME/Applications/MakeGames Studio.app"`. If neither exists, tell the user to get the app and stop.
2. Ask the user to open their game in the app, choose Agents, enable MCP and select Copy MCP config. The copied JSON contains `"args": ["--mcp", "<project id>"]`.
3. Add this server to the MCP client configuration, with the project ID from step 2:

```json
{
  "mcpServers": {
    "makegames": {
      "command": "npx",
      "args": ["-y", "makegames-mcp"],
      "env": { "MAKEGAMES_PROJECT": "<project id>" }
    }
  }
}
```

4. Restart the client and call `project_status`. A reply with the game name means it works. A reply starting with "MakeGames Studio is not connected yet" lists what is missing.

There is no API key. `npx` downloads the launcher from the npm registry. The launcher itself makes no network requests: it talks to the open app on the same Mac, and only starts a copy signed by the MakeGames Studio developer certificate.
