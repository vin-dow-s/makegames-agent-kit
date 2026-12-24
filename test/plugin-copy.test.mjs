// The Claude directory accepts only inert files from unverified publishers, so
// plugins/makegames-studio holds a skills-only copy of the kit. These tests keep
// that copy identical to the canonical skills/ and free of anything it refuses.
// Run with: npm test

import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const kit = join(dirname(fileURLToPath(import.meta.url)), '..');
const plugin = join(kit, 'plugins', 'makegames-studio');

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

test('the plugin copy of every skill matches skills/', () => {
  const canonical = files(join(kit, 'skills')).map((f) => relative(kit, f)).sort();
  const copied = files(join(plugin, 'skills')).map((f) => relative(plugin, f)).sort();
  assert.deepEqual(copied, canonical, 'run npm run sync');
  for (const path of canonical) {
    assert.equal(readFileSync(join(plugin, path), 'utf8'), readFileSync(join(kit, path), 'utf8'), path + ': run npm run sync');
  }
});

test('every manifest carries the version of the package', () => {
  const { version } = JSON.parse(readFileSync(join(kit, 'package.json'), 'utf8'));
  for (const path of ['plugin.json', 'gemini-extension.json', 'server.json', '.claude-plugin/plugin.json', '.cursor-plugin/plugin.json', 'plugins/makegames-studio/.claude-plugin/plugin.json']) {
    const found = readFileSync(join(kit, path), 'utf8').match(/"version":\s*"[^"]+"/g);
    assert.ok(found.length && found.every((v) => v.endsWith(`"${version}"`)), path + ': run npm run sync');
  }
});

test('the plugin folder holds only Markdown, JSON, PNG and the license', () => {
  for (const path of files(plugin)) {
    const name = relative(plugin, path);
    assert.ok(['.md', '.json', '.png'].includes(extname(path)) || name === 'LICENSE', name);
  }
});

test('the plugin declares no MCP server, hook or unknown field', () => {
  const manifest = JSON.parse(readFileSync(join(plugin, '.claude-plugin', 'plugin.json'), 'utf8'));
  const allowed = ['name', 'displayName', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'supportUrl', 'privacyPolicyUrl', 'termsOfServiceUrl'];
  assert.deepEqual(Object.keys(manifest).filter((key) => !allowed.includes(key)), []);
  assert.equal(manifest.name, 'makegames-studio');
  assert.equal(manifest.version, JSON.parse(readFileSync(join(kit, 'package.json'), 'utf8')).version);
});
