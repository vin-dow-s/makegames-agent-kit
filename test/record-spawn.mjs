// Loaded before the launcher by the tests (node --import). It records what the
// launcher would start instead of starting it, so no test ever runs the real
// app or a planted program. Signature checks (codesign) stay real.

import childProcess from 'node:child_process';
import { EventEmitter } from 'node:events';
import { appendFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { PassThrough } from 'node:stream';

if (process.env.MAKEGAMES_TEST_PLATFORM) {
  Object.defineProperty(process, 'platform', { value: process.env.MAKEGAMES_TEST_PLATFORM });
}

childProcess.spawn = (command, args, options) => {
  const child = new EventEmitter();
  child.kill = () => true;
  // The Stop hook talks to the app. This stand-in keeps what it was asked and gives the answer of the test.
  if (process.env.MAKEGAMES_TEST_ANSWER !== undefined) {
    let asked = '';
    child.stdin = new PassThrough();
    child.stdout = new PassThrough();
    child.stdin.on('data', (part) => (asked += part));
    child.stdin.on('end', () => {
      appendFileSync(process.env.MAKEGAMES_TEST_SPAWN_LOG, JSON.stringify({ command, args, cwd: options.cwd, asked: JSON.parse(asked) }) + '\n');
      child.stdout.end(process.env.MAKEGAMES_TEST_ANSWER);
      child.stdout.on('end', () => setImmediate(() => child.emit('close', 0)));
      child.stdout.resume();
    });
    return child;
  }
  appendFileSync(process.env.MAKEGAMES_TEST_SPAWN_LOG, JSON.stringify({ command, args }) + '\n');
  setImmediate(() => child.emit('exit', 0));
  return child;
};

if (process.env.MAKEGAMES_TEST_NO_SPOTLIGHT) {
  const execFileSync = childProcess.execFileSync;
  childProcess.execFileSync = (file, ...rest) => (file === '/usr/bin/mdfind' ? '' : execFileSync(file, ...rest));
}

// Whether the app is open is the test's choice, never the state of this Mac.
if (process.env.MAKEGAMES_TEST_OPEN !== undefined) {
  const execFileSync = childProcess.execFileSync;
  childProcess.execFileSync = (file, ...rest) => {
    if (file !== '/usr/bin/pgrep') return execFileSync(file, ...rest);
    if (process.env.MAKEGAMES_TEST_OPEN !== '1') throw new Error('not running');
    return '4242\n';
  };
}

// Lets a version test stand in for the signed app. Nothing is run: spawn is recorded above.
if (process.env.MAKEGAMES_TEST_TRUST) {
  const execFileSync = childProcess.execFileSync;
  childProcess.execFileSync = (file, args, ...rest) =>
    file === '/usr/bin/codesign' && args.at(-1) === process.env.MAKEGAMES_TEST_TRUST ? '' : execFileSync(file, args, ...rest);
}

syncBuiltinESMExports();
