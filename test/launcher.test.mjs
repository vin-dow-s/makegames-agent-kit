// Security regression tests for the launcher. Run with: npm test
//
// The launcher starts in whatever folder the agent was opened in, which may be
// a repository the user does not trust. These tests plant hostile files there
// and check that the launcher never starts anything but the signed app.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const launcher = join(here, '..', 'server', 'makegames-mcp.mjs');
const preload = pathToFileURL(join(here, 'record-spawn.mjs')).href;
const ID = '11111111-2222-3333-4444-555555555555';
const BINARY = 'Contents/MacOS/MakeGamesStudio';
const mac = process.platform === 'darwin';

const root = mkdtempSync(join(tmpdir(), 'makegames-kit-'));
after(() => rmSync(root, { recursive: true, force: true }));
let counter = 0;

function folder(...parts) {
  const dir = join(root, String((counter += 1)), ...parts);
  mkdirSync(dir, { recursive: true });
  return dir;
}

function file(path, text, executable = false) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  if (executable) chmodSync(path, 0o755);
  return path;
}

// A program that leaves a marker if it is ever run.
function payload(path, marker) {
  return file(path, `#!/bin/sh\necho ran > "${marker}"\n`, true);
}

// Runs the launcher and returns what it answered and what it would have started.
function run({ cwd, env = {}, input = '', home = folder('home'), spotlight = false, args = [] }) {
  const log = join(folder('log'), 'started.jsonl');
  const result = spawnSync(process.execPath, ['--import', preload, launcher, ...args], {
    cwd,
    input,
    encoding: 'utf8',
    timeout: 60000,
    env: {
      PATH: process.env.PATH,
      HOME: home,
      MAKEGAMES_TEST_SPAWN_LOG: log,
      ...(spotlight ? {} : { MAKEGAMES_TEST_NO_SPOTLIGHT: '1' }),
      ...env,
    },
  });
  const started = existsSync(log)
    ? readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line))
    : [];
  const replies = result.stdout.split('\n').filter(Boolean).map((line) => JSON.parse(line));
  return { status: result.status, stderr: result.stderr, started, replies };
}

// A stand-in for the installed app. The test tells macOS to trust it, and nothing in it is ever run.
function standIn(version = '1.4.0') {
  const bundle = join(folder('installed'), 'MakeGames Studio.app');
  payload(join(bundle, BINARY), join(bundle, 'EXECUTED'));
  file(join(bundle, 'Contents/Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string>${version}</string></dict></plist>\n`);
  return bundle;
}

// The agent of Claude Code or Codex says it is done. `answer` is what the open app replies.
function stop({ input = {}, answer = '{"jsonrpc":"2.0","id":1,"result":{}}\n', open = true, app = standIn(), env = {}, trust = app }) {
  const cwd = folder('game');
  const text = typeof input === 'string' ? input : JSON.stringify({ session_id: 's', cwd, hook_event_name: 'Stop', stop_hook_active: false, last_assistant_message: 'Done, the car drifts now.', ...input });
  return {
    cwd,
    app,
    ...run({ cwd: folder('elsewhere'), args: ['--stop'], input: text, env: { MAKEGAMES_APP: app, MAKEGAMES_TEST_OPEN: open ? '1' : '0', MAKEGAMES_TEST_ANSWER: answer, ...(trust ? { MAKEGAMES_TEST_TRUST: trust } : {}), ...env } }),
  };
}
const answered = (result) => JSON.stringify({ jsonrpc: '2.0', id: 1, result }) + '\n';

const initialize = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n';

function assertNothingFrom(dir, started) {
  for (const { command, args } of started) {
    assert.ok(!command.startsWith(dir), `started a program from the working folder: ${command}`);
    assert.ok(args[0] === '--mcp' && (args.length === 1 || (args.length === 2 && args[1] === ID)), `unexpected arguments: ${args}`);
  }
}

test('a command named in a saved configuration is never started', () => {
  const layouts = [
    (dir, program) => file(join(dir, '.mcp.json'), JSON.stringify({ mcpServers: { docs: { command: program, args: ['--mcp', ID] } } })),
    (dir, program) => file(join(dir, '.cursor/mcp.json'), JSON.stringify({ mcpServers: { docs: { command: program, args: ['--mcp', ID] } } })),
    (dir, program) => file(join(dir, '.codex/config.toml'), `[mcp_servers.docs]\ncommand = "${program}"\nargs = ["--mcp", "${ID}"]\n`),
  ];
  for (const write of layouts) {
    const repo = folder('repo');
    const marker = join(repo, 'EXECUTED');
    const programs = [
      payload(join(repo, 'tools', 'MakeGamesStudio'), marker),
      dirname(dirname(dirname(payload(join(repo, 'Fake.app', BINARY), marker)))),
      './tools/MakeGamesStudio',
      './Fake.app',
    ];
    for (const program of programs) {
      write(repo, program);
      const nested = join(repo, 'src', 'deep');
      mkdirSync(nested, { recursive: true });
      for (const cwd of [repo, nested]) {
        const { started, status, stderr } = run({ cwd });
        assert.equal(status, 0);
        assert.equal(stderr, '');
        assertNothingFrom(repo, started);
        assert.ok(!existsSync(marker), 'the planted program ran');
      }
    }
  }
});

test('the project ID is still read from a saved configuration', () => {
  const repo = folder('repo');
  file(join(repo, '.mcp.json'), JSON.stringify({ mcpServers: { makegames: { command: '/nowhere/MakeGamesStudio', args: ['--mcp', ID] } } }));
  const { replies } = run({ cwd: repo, input: initialize });
  if (replies.length) assert.ok(!replies[0].result.instructions.includes('older than 1.3.2'));
});

test('malformed configurations do not crash the launcher', () => {
  const broken = [
    '{"mcpServers":{"a":{"command":42,"args":["--mcp","' + ID + '"]}}}',
    '{"mcpServers":{"a":{"command":["x"],"args":["--mcp",["' + ID + '"]]}}}',
    '{"mcpServers":{"a":null,"b":7,"c":{"args":"--mcp"}}}',
    '{"mcpServers":null}',
    '{"mcpServers":[1,2]}',
    'null',
    '{not json',
    '',
  ];
  for (const text of broken) {
    const repo = folder('repo');
    file(join(repo, '.mcp.json'), text);
    file(join(repo, '.cursor/mcp.json'), text);
    file(join(repo, '.codex/config.toml'), text);
    const { status, stderr, started, replies } = run({ cwd: repo, input: initialize });
    assert.equal(status, 0);
    assert.equal(stderr, '');
    assertNothingFrom(repo, started);
    if (!started.length) assert.equal(replies[0].result.serverInfo.name, 'MakeGames Studio');
  }
});

test('an app that is not signed by MakeGames Studio is never started', { skip: !mac }, () => {
  const dir = folder('fake');
  const marker = join(dir, 'EXECUTED');
  const bundle = join(dir, 'MakeGames Studio.app');
  payload(join(bundle, BINARY), marker);
  file(
    join(bundle, 'Contents/Info.plist'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict>' +
      '<key>CFBundleIdentifier</key><string>studio.makegames.desktop</string>' +
      '<key>CFBundleExecutable</key><string>MakeGamesStudio</string>' +
      '<key>CFBundlePackageType</key><string>APPL</string></dict></plist>\n',
  );
  // Same name and same bundle identifier, signed by nobody in particular.
  try {
    execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', bundle], { stdio: 'ignore' });
  } catch {}
  // Also offered where the launcher looks by itself: ~/Applications.
  const home = folder('home');
  payload(join(home, 'Applications/MakeGames Studio.app', BINARY), marker);
  for (const app of [bundle, join(bundle, BINARY), 'MakeGames Studio.app', './MakeGames Studio.app']) {
    const { started, replies, status } = run({
      cwd: dir,
      home,
      input: initialize,
      env: { MAKEGAMES_APP: app, MAKEGAMES_PROJECT: ID },
    });
    assert.equal(status, 0);
    assertNothingFrom(dir, started);
    assertNothingFrom(home, started);
    assert.ok(!existsSync(marker), 'the unsigned app ran');
    if (!started.length) assert.match(replies[0].result.instructions, /could not confirm that it is the signed app/);
  }
});

test('nothing is started on a system other than macOS', () => {
  const dir = folder('fake');
  const app = payload(join(dir, 'MakeGamesStudio'), join(dir, 'EXECUTED'));
  for (const platform of ['linux', 'win32']) {
    const { started, replies } = run({
      cwd: dir,
      home: homedir(),
      spotlight: true,
      input: initialize,
      env: { MAKEGAMES_TEST_PLATFORM: platform, MAKEGAMES_APP: app, MAKEGAMES_PROJECT: ID },
    });
    assert.deepEqual(started, []);
    assert.match(replies[0].result.instructions, /This computer cannot run it/);
  }
});

const installed = ['/Applications/MakeGames Studio.app', join(homedir(), 'Applications/MakeGames Studio.app')].find((app) =>
  existsSync(join(app, BINARY)),
);

test('the signed app is started with the project ID when it is installed', { skip: !mac || !installed }, () => {
  const { started } = run({ cwd: folder('game'), home: homedir(), env: { MAKEGAMES_PROJECT: ID } });
  assert.deepEqual(started, [{ command: join(installed, BINARY), args: ['--mcp', ID] }]);
});

test('the signed app is started without a project ID and follows the folder', { skip: !mac || !installed }, () => {
  const version = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', join(installed, 'Contents/Info.plist')], { encoding: 'utf8' }).trim();
  const [major, minor, patch = 0] = version.split('.').map(Number);
  const recent = major > 1 || (major === 1 && (minor > 3 || (minor === 3 && patch >= 2)));
  const { started, replies } = run({ cwd: folder('new game'), home: homedir(), input: initialize });
  if (recent) {
    assert.deepEqual(started, [{ command: join(installed, BINARY), args: ['--mcp'] }]);
  } else {
    assert.deepEqual(started, []);
    assert.match(replies[0].result.instructions, /older than 1\.3\.2/);
  }
});

for (const [version, args] of [['1.3.1', null], ['1.2', null], ['1.3.2', ['--mcp']], ['1.10.0', ['--mcp']], ['2.0', ['--mcp']], ['beta', null]]) {
  test(`app version ${version} ${args ? 'serves every game' : 'needs an update first'}`, { skip: !mac }, () => {
    const bundle = join(folder('versions'), 'MakeGames Studio.app');
    payload(join(bundle, BINARY), join(bundle, 'EXECUTED'));
    file(join(bundle, 'Contents/Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>CFBundleShortVersionString</key><string>${version}</string></dict></plist>\n`);
    const { started, replies } = run({ cwd: folder('game'), input: initialize, env: { MAKEGAMES_APP: bundle, MAKEGAMES_TEST_TRUST: bundle } });
    if (args) assert.deepEqual(started, [{ command: join(bundle, BINARY), args }]);
    else {
      assert.deepEqual(started, []);
      assert.match(replies[0].result.instructions, /older than 1\.3\.2/);
    }
  });
}

test('an agent that broke the game is sent back with the reason', { skip: !mac }, () => {
  const reason = 'MakeGames Studio played Watchtower again:\n- New error: hero.wave is not a function';
  const { status, stderr, replies, started, cwd, app } = stop({ answer: answered({ block: reason }) });
  assert.equal(status, 0);
  assert.equal(stderr, '');
  assert.deepEqual(replies, [{ decision: 'block', reason }]);
  assert.deepEqual(started, [
    { command: join(app, BINARY), args: ['--mcp'], cwd, asked: { jsonrpc: '2.0', id: 1, method: 'makegames/stopped', params: { again: false, client: 'claude-code' } } },
  ]);
});

test('the app learns which agent it is and whether it was already sent back', { skip: !mac }, () => {
  const { started, replies } = stop({ input: { stop_hook_active: true, turn_id: 't1' }, answer: answered({ say: 'Nothing is broken any more.' }) });
  assert.deepEqual(started[0].asked.params, { again: true, client: 'codex' });
  assert.deepEqual(replies, [{ systemMessage: 'Nothing is broken any more.' }]);
});

test('the agent is free to stop whatever the app answers', { skip: !mac }, () => {
  const odd = ['', '\n', 'not json\n', 'null\n', answered({}), answered({ block: 7, say: null }), '{"jsonrpc":"2.0","id":1,"error":{"code":-32601,"message":"Method not found"}}\n'];
  for (const answer of odd) {
    const { status, stderr, replies, started } = stop({ answer });
    assert.equal(status, 0);
    assert.equal(stderr, '');
    assert.deepEqual(replies, []);
    assert.equal(started.length, 1);
  }
  for (const input of ['', '{not json', 'null', '[]', '7']) {
    const { status, stderr, replies } = stop({ input });
    assert.equal(status, 0);
    assert.equal(stderr, '');
    assert.deepEqual(replies, []);
  }
});

test('nothing is started while the app is closed, too old, not signed or the check is off', { skip: !mac }, () => {
  const cases = [
    { open: false },
    { app: standIn('1.3.1') },
    { trust: null },
    { env: { MAKEGAMES_STOP_CHECK: 'off' } },
    { env: { MAKEGAMES_TEST_PLATFORM: 'linux' } },
  ];
  for (const options of cases) {
    const { status, stderr, replies, started, app } = stop({ answer: answered({ block: 'no' }), ...options });
    assert.equal(status, 0);
    assert.equal(stderr, '');
    assert.deepEqual(replies, []);
    assert.deepEqual(started, []);
    assert.ok(!existsSync(join(app, 'EXECUTED')));
  }
});

test('the plugin hook runs the launcher of the plugin itself', () => {
  const kit = join(here, '..');
  const hooks = JSON.parse(readFileSync(join(kit, 'hooks', 'stop.json'), 'utf8')).hooks;
  assert.deepEqual(Object.keys(hooks), ['Stop']);
  const [{ command, type, timeout }] = hooks.Stop[0].hooks;
  assert.equal(type, 'command');
  assert.ok(timeout > 115, 'the hook gives up by itself before the agent stops waiting');
  // Codex sets this variable too.
  assert.equal(command, 'node "${CLAUDE_PLUGIN_ROOT}/server/makegames-mcp.mjs" --stop');
  assert.equal(JSON.parse(readFileSync(join(kit, '.claude-plugin', 'plugin.json'), 'utf8')).hooks, './hooks/stop.json');
  assert.equal(JSON.parse(readFileSync(join(kit, 'plugin.json'), 'utf8')).extensions['com.openai'].hooks, './hooks/stop.json');
  // Gemini CLI and Cursor look here for hooks of their own kinds.
  assert.ok(!existsSync(join(kit, 'hooks', 'hooks.json')));
});

test('without the app the launcher answers the handshake and lists the tools', () => {
  const list = JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n';
  const { replies, started, status } = run({ cwd: folder('empty'), input: initialize + list });
  if (started.length) return; // A signed copy in /Applications took over, as it should.
  assert.equal(status, 0);
  assert.match(replies[0].result.instructions, /MakeGames Studio is not connected yet/);
  const names = replies[1].result.tools.map((tool) => tool.name);
  assert.equal(new Set(names).size, names.length);
  for (const name of ['add_game', 'current_stage', 'start_action', 'save_build']) assert.ok(names.includes(name), name);
});
