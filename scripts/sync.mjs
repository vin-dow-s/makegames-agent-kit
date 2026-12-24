#!/usr/bin/env node
// Brings the copies of the kit up to date: npm run sync.
//
// plugins/makegames-studio is the skills-only copy for the Claude directory. Every manifest takes its version from
// package.json. The tests compare the copies with their originals.

import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const kit = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(kit, 'package.json'), 'utf8'));

rmSync(join(kit, 'plugins/makegames-studio/skills'), { recursive: true, force: true });
cpSync(join(kit, 'skills'), join(kit, 'plugins/makegames-studio/skills'), { recursive: true });

for (const file of ['plugin.json', 'gemini-extension.json', 'server.json', '.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', 'plugins/makegames-studio/.claude-plugin/plugin.json']) {
  const text = readFileSync(join(kit, file), 'utf8');
  writeFileSync(join(kit, file), text.replace(/("version":\s*")\d+\.\d+\.\d+(")/g, `$1${version}$2`));
}
