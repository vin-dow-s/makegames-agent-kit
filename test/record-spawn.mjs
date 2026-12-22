// Loaded before the launcher by the tests (node --import). It records what the
// launcher would start instead of starting it, so no test ever runs the real
// app or a planted program. Signature checks (codesign) stay real.

import childProcess from 'node:child_process';
import { EventEmitter } from 'node:events';
import { appendFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

if (process.env.MAKEGAMES_TEST_PLATFORM) {
  Object.defineProperty(process, 'platform', { value: process.env.MAKEGAMES_TEST_PLATFORM });
}

childProcess.spawn = (command, args) => {
  appendFileSync(process.env.MAKEGAMES_TEST_SPAWN_LOG, JSON.stringify({ command, args }) + '\n');
  const child = new EventEmitter();
  child.kill = () => true;
  setImmediate(() => child.emit('exit', 0));
  return child;
};

if (process.env.MAKEGAMES_TEST_NO_SPOTLIGHT) {
  const execFileSync = childProcess.execFileSync;
  childProcess.execFileSync = (file, ...rest) => (file === '/usr/bin/mdfind' ? '' : execFileSync(file, ...rest));
}

// Lets a version test stand in for the signed app. Nothing is run: spawn is recorded above.
if (process.env.MAKEGAMES_TEST_TRUST) {
  const execFileSync = childProcess.execFileSync;
  childProcess.execFileSync = (file, args, ...rest) =>
    file === '/usr/bin/codesign' && args.at(-1) === process.env.MAKEGAMES_TEST_TRUST ? '' : execFileSync(file, args, ...rest);
}

syncBuiltinESMExports();
