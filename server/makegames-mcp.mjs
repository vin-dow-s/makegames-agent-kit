#!/usr/bin/env node
// Launcher for the local MCP server built into MakeGames Studio for Mac.
//
// When the app and a project ID are found, this process is replaced by a
// transparent stdio pipe to the app's own MCP mode. Otherwise it answers the
// MCP handshake itself, lists the tools the app provides and explains the
// setup. It makes no network requests and reads no game files.

import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const BUNDLE_ID = 'studio.makegames.desktop';
const BINARY = 'Contents/MacOS/MakeGamesStudio';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SITE = 'https://makegames.studio';
const here = dirname(fileURLToPath(import.meta.url));

function binaryIn(path) {
  if (!path) return null;
  const candidate = path.endsWith('.app') ? join(path, BINARY) : path;
  try {
    return statSync(candidate).isFile() ? candidate : null;
  } catch {
    return null;
  }
}

function findApp(hint) {
  const fixed = [
    process.env.MAKEGAMES_APP,
    hint,
    '/Applications/MakeGames Studio.app',
    join(homedir(), 'Applications/MakeGames Studio.app'),
  ];
  for (const path of fixed) {
    const found = binaryIn(path);
    if (found) return found;
  }
  if (process.platform !== 'darwin') return null;
  try {
    const out = execFileSync('/usr/bin/mdfind', [`kMDItemCFBundleIdentifier == "${BUNDLE_ID}"`], {
      encoding: 'utf8',
      timeout: 3000,
    });
    for (const path of out.split('\n')) {
      const found = binaryIn(path.trim());
      if (found) return found;
    }
  } catch {}
  return null;
}

// The app's "Copy MCP config" and "Copy Codex TOML" buttons produce an entry
// whose arguments are ["--mcp", "<project id>"]. Reuse it when it is present
// in the working directory or one of its parents.
function fromSavedConfig() {
  let dir = resolve(process.cwd());
  for (let depth = 0; depth < 12; depth += 1) {
    for (const name of ['.mcp.json', '.cursor/mcp.json', '.codex/config.toml']) {
      const file = join(dir, name);
      if (!existsSync(file)) continue;
      try {
        const text = readFileSync(file, 'utf8');
        if (name.endsWith('.toml')) {
          const id = text.match(/"--mcp"\s*,\s*"([0-9a-fA-F-]{36})"/);
          const command = text.match(/command\s*=\s*"([^"]*MakeGamesStudio)"/);
          if (id && UUID.test(id[1])) return { project: id[1], app: command?.[1] };
          continue;
        }
        const servers = JSON.parse(text).mcpServers ?? {};
        for (const server of Object.values(servers)) {
          const args = Array.isArray(server?.args) ? server.args : [];
          const at = args.indexOf('--mcp');
          if (at >= 0 && UUID.test(args[at + 1] ?? '')) {
            return { project: args[at + 1], app: server.command };
          }
        }
      } catch {}
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return {};
}

function resolveTarget() {
  const argument = process.argv[2];
  const saved = fromSavedConfig();
  const project = [argument, process.env.MAKEGAMES_PROJECT, saved.project].find((id) => id && UUID.test(id));
  return { project, app: findApp(saved.app) };
}

function setupText({ app, project }) {
  const lines = ['MakeGames Studio is not connected yet.'];
  if (process.platform !== 'darwin') {
    lines.push('MakeGames Studio runs on macOS 14 or later with Apple silicon. This computer cannot run it.');
  } else if (!app) {
    lines.push(
      `The Mac app was not found in Applications. Get it at ${SITE} and move it to Applications, or set MAKEGAMES_APP to its path.`,
    );
  }
  if (!project) {
    lines.push(
      'No project is selected. In MakeGames Studio, open your game, choose Agents, enable MCP and copy the configuration. Then either save it as .mcp.json in your game folder, or set MAKEGAMES_PROJECT to the project ID shown after "--mcp".',
    );
  }
  lines.push('Keep the game open in the app, then restart this agent session.', `Setup guide: ${SITE}/support`);
  return lines.join('\n');
}

function serveGuide(target) {
  const tools = JSON.parse(readFileSync(join(here, 'tools.json'), 'utf8'));
  const version = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8')).version;
  const supported = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
  const send = (message) => process.stdout.write(JSON.stringify(message) + '\n');
  createInterface({ input: process.stdin }).on('line', (line) => {
    let request;
    try {
      request = JSON.parse(line);
    } catch {
      return;
    }
    if (request?.id === undefined || typeof request.method !== 'string') return;
    const reply = (result) => send({ jsonrpc: '2.0', id: request.id, result });
    switch (request.method) {
      case 'initialize': {
        const asked = request.params?.protocolVersion;
        reply({
          protocolVersion: supported.includes(asked) ? asked : supported[0],
          serverInfo: { name: 'MakeGames Studio', version },
          capabilities: { tools: { listChanged: false } },
          instructions: setupText(target),
        });
        break;
      }
      case 'ping':
        reply({});
        break;
      case 'tools/list':
        reply({ tools });
        break;
      case 'tools/call':
        reply({ content: [{ type: 'text', text: setupText(target) }], isError: true });
        break;
      default:
        send({ jsonrpc: '2.0', id: request.id, error: { code: -32601, message: 'Method not found' } });
    }
  });
}

const target = resolveTarget();
if (target.app && target.project) {
  const child = spawn(target.app, ['--mcp', target.project], { stdio: 'inherit' });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => child.kill(signal));
  child.on('error', () => serveGuide(target));
  child.on('exit', (code) => process.exit(code ?? 0));
} else {
  serveGuide(target);
}
