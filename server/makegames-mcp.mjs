#!/usr/bin/env node
// Launcher for the local MCP server built into MakeGames Studio for Mac.
//
// When the app is found, this process becomes a transparent stdio pipe to the
// app's own MCP mode. No project ID is needed: the app follows the folder the
// agent works in. A project ID ties the session to one game, and is required
// by apps older than 1.3.2. When something is missing, it answers the
// MCP handshake itself, lists the tools the app provides and explains the
// setup. It makes no network requests and reads no game files.
//
// The only program it ever starts is a copy of the app that macOS confirms is
// signed by the MakeGames Studio developer certificate. Configuration files
// found on disk supply a project ID and nothing else.
//
// With --stop it is a hook for Claude Code and Codex instead: see stopHook.

import { spawn, execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const BUNDLE_ID = 'studio.makegames.desktop';
const TEAM_ID = '7R63B7WZ54';
const BINARY = 'Contents/MacOS/MakeGamesStudio';
// Apple's Developer ID chain, this bundle identifier and this team. Both
// values are public: they are part of the signature of the released app.
const REQUIREMENT =
  `anchor apple generic and identifier "${BUNDLE_ID}"` +
  ' and certificate 1[field.1.2.840.113635.100.6.2.6] exists' +
  ' and certificate leaf[field.1.2.840.113635.100.6.1.13] exists' +
  ` and certificate leaf[subject.OU] = "${TEAM_ID}"`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SITE = 'https://makegames.studio';
const here = dirname(fileURLToPath(import.meta.url));

function binaryIn(path) {
  if (typeof path !== 'string' || !isAbsolute(path)) return null;
  const candidate = path.endsWith('.app') ? join(path, BINARY) : path;
  try {
    return statSync(candidate).isFile() ? candidate : null;
  } catch {
    return null;
  }
}

// A name or a bundle identifier is not proof: anyone can copy them. Ask macOS
// whether this code carries the MakeGames Studio developer signature.
function signedByMakeGames(binary) {
  const suffix = '/' + BINARY;
  const code = binary.endsWith(suffix) ? binary.slice(0, -suffix.length) : binary;
  try {
    execFileSync('/usr/bin/codesign', ['--verify', '--strict', `-R=${REQUIREMENT}`, code], {
      stdio: 'ignore',
      timeout: 20000,
    });
    return true;
  } catch {
    return false;
  }
}

// Returns { app } for a verified copy, or { rejected: true } when copies were
// found but none carries the expected signature.
function findApp() {
  // The app exists for macOS only, so nothing is ever started elsewhere.
  if (process.platform !== 'darwin') return {};
  const checked = new Set();
  let rejected = false;
  const verified = (path) => {
    const binary = binaryIn(path);
    if (!binary || checked.has(binary)) return null;
    checked.add(binary);
    if (signedByMakeGames(binary)) return binary;
    rejected = true;
    return null;
  };
  const fixed = [
    process.env.MAKEGAMES_APP,
    '/Applications/MakeGames Studio.app',
    join(homedir(), 'Applications/MakeGames Studio.app'),
  ];
  for (const path of fixed) {
    const app = verified(path);
    if (app) return { app };
  }
  try {
    const out = execFileSync('/usr/bin/mdfind', [`kMDItemCFBundleIdentifier == "${BUNDLE_ID}"`], {
      encoding: 'utf8',
      timeout: 3000,
    });
    for (const path of out.split('\n').slice(0, 20)) {
      const app = verified(path.trim());
      if (app) return { app };
    }
  } catch {}
  return { rejected };
}

// Apps from 1.3.2 on serve every game from one entry. Older ones need an ID.
const FOLLOWS_FOLDER = [1, 3, 2];

function followsFolder(binary) {
  const suffix = '/' + BINARY;
  if (!binary?.endsWith(suffix)) return false;
  try {
    const info = join(binary.slice(0, -suffix.length), 'Contents/Info.plist');
    const version = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', info], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
    if (!/^\d+(\.\d+){1,2}$/.test(version)) return false;
    const parts = version.split('.').map(Number);
    for (let i = 0; i < 3; i += 1) {
      const difference = (parts[i] ?? 0) - FOLLOWS_FOLDER[i];
      if (difference !== 0) return difference > 0;
    }
    return true;
  } catch {
    return false;
  }
}

// Reads the project ID out of one saved MCP configuration. The command that
// file names is deliberately ignored: a file found in a folder must never
// decide which program runs.
function projectIn(file, toml) {
  try {
    const info = statSync(file);
    if (!info.isFile() || info.size > 1_000_000) return undefined;
    const text = readFileSync(file, 'utf8');
    if (toml) {
      const id = text.match(/"--mcp"\s*,\s*"([0-9a-fA-F-]{36})"/)?.[1];
      return id && UUID.test(id) ? id : undefined;
    }
    const servers = JSON.parse(text)?.mcpServers;
    if (!servers || typeof servers !== 'object') return undefined;
    for (const server of Object.values(servers)) {
      const args = Array.isArray(server?.args) ? server.args : [];
      const id = args[args.indexOf('--mcp') + 1];
      if (args.includes('--mcp') && typeof id === 'string' && UUID.test(id)) return id;
    }
  } catch {}
  return undefined;
}

// The app's "Copy MCP setup" menu, for one game only, produces an entry whose
// arguments are ["--mcp", "<project id>"]. Reuse that ID when the entry
// is saved in the working directory or one of its parents.
function savedProject() {
  let dir = resolve(process.cwd());
  for (let depth = 0; depth < 12; depth += 1) {
    for (const name of ['.mcp.json', '.cursor/mcp.json', '.codex/config.toml']) {
      const id = projectIn(join(dir, name), name.endsWith('.toml'));
      if (id) return id;
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return undefined;
}

function resolveTarget() {
  const project = [process.argv[2], process.env.MAKEGAMES_PROJECT, savedProject()].find(
    (id) => typeof id === 'string' && UUID.test(id),
  );
  const found = findApp();
  return { project, ...found, everyGame: !project && followsFolder(found.app) };
}

function setupText({ app, project, rejected }) {
  const lines = ['MakeGames Studio is not connected yet.'];
  if (process.platform !== 'darwin') {
    lines.push('MakeGames Studio runs on macOS 14 or later with Apple silicon. This computer cannot run it.');
  } else if (!app && rejected) {
    lines.push(
      `A copy of MakeGames Studio was found, but macOS could not confirm that it is the signed app, so it was not started. Install it again from ${SITE} and move it to Applications.`,
    );
  } else if (!app) {
    lines.push(
      `The Mac app was not found in Applications. Get it at ${SITE} and move it to Applications, or set MAKEGAMES_APP to its path.`,
    );
  }
  if (app && !project) {
    lines.push(
      'This copy of MakeGames Studio is older than 1.3.2. Open it and choose MakeGames Studio → Check for Updates… to use one setup for all your games.',
    );
  }
  lines.push('Then restart this agent session.', `Setup guide: ${SITE}/support`);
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

function serve() {
  const target = resolveTarget();
  if (target.app && (target.project || target.everyGame)) {
    const child = spawn(target.app, target.project ? ['--mcp', target.project] : ['--mcp'], { stdio: 'inherit' });
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => child.kill(signal));
    child.on('error', () => serveGuide(target));
    child.on('exit', (code) => process.exit(code ?? 0));
  } else {
    serveGuide(target);
  }
}

function appIsOpen() {
  try {
    // -a counts the program that started this one, for an agent that the app runs itself.
    execFileSync('/usr/bin/pgrep', ['-a', '-x', 'MakeGamesStudio'], { stdio: 'ignore', timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}

function readInput() {
  return new Promise((done) => {
    let text = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (part) => {
      if (text.length < 4_000_000) text += part;
    });
    process.stdin.on('end', () => {
      try {
        done(JSON.parse(text) ?? {});
      } catch {
        done({});
      }
    });
    process.stdin.on('error', () => done({}));
  });
}

// Claude Code and Codex run this each time their agent says it is done (see
// hooks/hooks.json). The open app plays the game of that folder again. When
// something broke, the agent is sent back once with the list. Nothing happens
// in other folders, for games whose moments you did not choose in the app, or
// while the app is closed: it is never opened from here. Whatever goes wrong,
// the agent is free to stop. MAKEGAMES_STOP_CHECK=off turns it off.
async function stopHook() {
  let over = false;
  const finish = (output) => {
    if (over) return;
    over = true;
    if (!output) process.exit(0);
    process.stdout.write(JSON.stringify(output) + '\n', () => process.exit(0));
  };
  setTimeout(finish, 115_000);
  const input = await readInput();
  if (/^(0|off|no|false)$/i.test(process.env.MAKEGAMES_STOP_CHECK ?? '') || process.platform !== 'darwin' || !appIsOpen()) return finish();
  const { app } = findApp();
  if (!app || !followsFolder(app)) return finish();
  const cwd = typeof input.cwd === 'string' && isAbsolute(input.cwd) ? input.cwd : process.cwd();
  // Only Codex names the turn. The message is the agent's own business and stays here.
  const params = { again: input.stop_hook_active === true, client: input.turn_id ? 'codex' : 'claude-code' };
  const child = spawn(app, ['--mcp'], { cwd, stdio: ['pipe', 'pipe', 'ignore'] });
  child.on('error', () => finish());
  child.stdin.on('error', () => {});
  createInterface({ input: child.stdout }).once('line', (line) => {
    let answer;
    try {
      answer = JSON.parse(line)?.result;
    } catch {}
    if (typeof answer?.block === 'string') finish({ decision: 'block', reason: answer.block });
    else if (typeof answer?.say === 'string') finish({ systemMessage: answer.say });
    else finish();
  });
  child.on('close', () => finish());
  child.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'makegames/stopped', params }) + '\n');
}

if (process.argv[2] === '--stop') stopHook();
else serve();
