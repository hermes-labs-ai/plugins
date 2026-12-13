import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('Qlty LintLang release pins agree across plugin metadata and setup instructions', () => {
  const plugin = read('qlty/linters/lintlang/plugin.toml');
  const readme = read('README.md');
  const qltyInstructions = readme.split(/^## Qlty\s*$/m)[1]?.split(/^## /m)[0];

  assert.ok(qltyInstructions, 'README contains a Qlty section');

  const latest = plugin.match(/^latest_version = "([^"]+)"$/m)?.[1];
  const knownGood = plugin.match(/^known_good_version = "([^"]+)"$/m)?.[1];
  const sourceTag = qltyInstructions.match(/^tag = "qlty-lintlang-(v[^"]+)"$/m)?.[1];
  const projectVersion = qltyInstructions.match(/^version = "([^"]+)"$/m)?.[1];

  assert.equal(latest, '0.9.1');
  assert.equal(knownGood, latest);
  assert.equal(projectVersion, latest);
  assert.equal(sourceTag, `v${latest}`);
  assert.ok(qltyInstructions.includes(`releases/tag/v${latest})`));
  assert.ok(qltyInstructions.includes('qlty sources fetch'));
  assert.ok(qltyInstructions.includes('qlty check --all --filter=lintlang'));
});
