# Installing the MakeGames Studio MCP server

Requirements: macOS 14 or later on Apple silicon, Node.js 18 or later and the MakeGames Studio app (https://makegames.studio, paid, one-time license).

1. Check that the app is installed: `ls "/Applications/MakeGames Studio.app" "$HOME/Applications/MakeGames Studio.app"`. If neither exists, tell the user to get the app and stop.
2. Check that the app is version 1.3.2 or later. If it is older, ask the user to choose MakeGames Studio → Check for Updates… in the app.
3. Add this server to the MCP client configuration. One entry covers every game: the app follows the folder the agent works in.

```json
{
  "mcpServers": {
    "makegames": {
      "command": "npx",
      "args": ["-y", "makegames-mcp"]
    }
  }
}
```

4. Restart the client in the game's own folder and call `current_stage`. For a folder that is not in the library yet, call `add_game`: the user allows it with one click in the app. A reply with the game name means it works. A reply starting with "MakeGames Studio is not connected yet" lists what is missing.

There is no API key. `npx` downloads the launcher from the npm registry. The launcher itself makes no network requests: it talks to the open app on the same Mac, and only starts a copy signed by the MakeGames Studio developer certificate.
