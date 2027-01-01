import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(readFileSync(resolve(root, relativePath), 'utf8'));
const digest = (relativePath) => createHash('sha256')
  .update(readFileSync(resolve(root, relativePath)))
  .digest('hex');

const catalog = readJson('catalog.json');
const claude = readJson('.claude-plugin/marketplace.json');
const codex = readJson('.agents/plugins/marketplace.json');
const copilot = readJson('.github/plugin/marketplace.json');

test('migration preserves the two installed marketplace namespaces', () => {
  assert.equal(claude.name, 'hermes-labs');
  assert.equal(codex.name, 'hermes-labs');
  assert.equal(copilot.name, 'hermes-labs-copilot');
});

test('the complete host inventories are mapped once per host in catalog.json', () => {
  assert.equal(catalog.plugins.length, 23);
  for (const host of ['claude', 'codex', 'copilot']) {
    const entries = catalog.plugins.filter((plugin) => plugin.targets.includes(host));
    assert.equal(new Set(entries.map((plugin) => plugin.id)).size, entries.length);
  }
  assert.equal(claude.plugins.length, 18);
  assert.equal(copilot.plugins.length, 15);
  assert.ok(claude.plugins.some(({ name }) => name === 'little-canary'));
  assert.ok(!copilot.plugins.some(({ name }) => name === 'little-canary'));
  assert.deepEqual(
    claude.plugins.map((plugin) => plugin.name),
    catalog.plugins.filter((plugin) => plugin.targets.includes('claude')).map((plugin) => plugin.id),
  );
  assert.deepEqual(
    copilot.plugins.map((plugin) => plugin.name),
    catalog.plugins.filter((plugin) => plugin.targets.includes('copilot')).map((plugin) => plugin.id),
  );
});

test('Copilot uses the same SuperSearch release as Claude Code and Codex', () => {
  const releases = [claude, codex, copilot].map(host => host.plugins.find(entry => entry.name === 'supersearch'));
  for (const entry of releases) {
    assert.equal(entry.version, releases[0].version);
    assert.deepEqual(entry.source, releases[0].source);
  }
});

test('every catalog source is immutable and avoids organization SSH dependencies', () => {
  for (const plugin of catalog.plugins) {
    assert.match(plugin.source.commit, /^[0-9a-f]{40}$/, plugin.id);
    assert.match(plugin.repository, /^https:\/\/github\.com\/hermes-labs-ai\//, plugin.id);
    for (const [host, manifest] of [['claude', claude], ['codex', codex], ['copilot', copilot]]) {
      if (!plugin.targets.includes(host)) continue;
      const entry = manifest.plugins.find((candidate) => candidate.name === plugin.id);
      assert.ok(entry, `${manifest.name}/${plugin.id}`);
      assert.equal(entry.source.sha, plugin.source.commit, `${manifest.name}/${plugin.id}`);
      assert.match(entry.source.url, /^https:\/\//, `${manifest.name}/${plugin.id}`);
      assert.doesNotMatch(entry.source.url, /^(git@|ssh:|git:)/, `${manifest.name}/${plugin.id}`);
    }
  }
});

test('LintLang keeps its stable name but selects the native Copilot package', () => {
  const claudeLintlang = claude.plugins.find((plugin) => plugin.name === 'lintlang');
  const copilotLintlang = copilot.plugins.find((plugin) => plugin.name === 'lintlang');
  assert.equal(claudeLintlang.source.path, 'integrations/claude-code');
  assert.equal(copilotLintlang.source.path, 'integrations/copilot-cli');
  assert.equal(copilotLintlang.version, '0.1.0');
});

test('LintLang host manifests install the same scanner release and document the portable skill', () => {
  const [shared, codexEntry, native] = [claude, codex, copilot].map(
    host => host.plugins.find(plugin => plugin.name === 'lintlang'),
  );
  assert.deepEqual(codexEntry.source, shared.source);
  assert.equal(codexEntry.version, shared.version);
  assert.equal(shared.source.ref, `v${shared.version}`);
  assert.equal(native.source.ref, shared.source.ref);
  assert.equal(native.source.sha, shared.source.sha);
  assert.ok(native.description.includes(`LintLang ${shared.version} scanner`));

  const skill = readJson('skillshare-hub.json').skills.find(entry => entry.name === 'lintlang');
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  assert.ok(guide.includes(`skillshare install -p --yes -T high ${skill.source}`));
  assert.ok(guide.includes(`https://pypi.org/project/lintlang/${shared.version}/`));
});

test('Little Canary links to its Claude hook release and keeps a separate Skillshare source', () => {
  const entry = claude.plugins.find(plugin => plugin.name === 'little-canary');
  assert.equal(entry.source.path, 'plugins/claude-code');
  assert.equal(entry.source.ref, `v${entry.version}`);
  assert.deepEqual(codex.plugins.find(plugin => plugin.name === entry.name).source, entry.source);
  assert.equal(copilot.plugins.some(plugin => plugin.name === entry.name), false);
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  const release = `https://github.com/hermes-labs-ai/little-canary/tree/${entry.source.ref}/${entry.source.path}`;
  assert.ok(guide.includes(`${release}#set-up`));
  assert.ok(guide.includes(`claude plugin install ${entry.name}@${claude.name}`));
  assert.ok(guide.includes(`claude plugin update ${entry.name}@${claude.name}`));
  const skill = readJson('skillshare-hub.json').skills.find(plugin => plugin.name === entry.name);
  assert.ok(guide.includes(`skillshare install -p --yes -T high ${skill.source}`));
});

test('Agent Signage selects the native Copilot hook without moving its Claude bundle', () => {
  const claudeSignage = claude.plugins.find((plugin) => plugin.name === 'agent-signage');
  const copilotSignage = copilot.plugins.find((plugin) => plugin.name === 'agent-signage');
  assert.equal(claudeSignage.source.path, 'claude-plugin');
  assert.equal(copilotSignage.source.path, 'integrations/copilot-cli');
  assert.equal(copilotSignage.version, '0.2.1');
});

test('LangState installs its handoff skill in Claude Code and Codex and states what it cannot do', () => {
  const entry = claude.plugins.find(({ name }) => name === 'langstate');
  assert.doesNotMatch(entry.source.sha, /^0{40}$/, 'replace the placeholder with the merged LangState commit');
  assert.equal(entry.source.path, 'claude-plugin');
  const codexEntry = codex.plugins.find(({ name }) => name === entry.name);
  assert.deepEqual(codexEntry.source, entry.source);
  assert.equal(codexEntry.version, entry.version);
  assert.ok(!copilot.plugins.some(({ name }) => name === entry.name));
  assert.match(entry.description, /Cannot prevent or undo compaction/);
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  assert.ok(guide.includes(`claude plugin install ${entry.name} --marketplace hermes-labs-ai/plugins`));
  assert.ok(guide.includes(`https://pypi.org/project/langstate/${entry.version}/`));
});

test('Fidelis exposes write tools through MCP only in Claude Code', () => {
  const pins = {
    claude: ['0.3.0', 'c0f5780e1eefcb1883f98095a75cf6fef88a4533'],
    codex: ['0.2.2', 'fec272d4cd163fc722cb0545d505bd5d7895edf5'],
    copilot: ['0.2.2', 'fec272d4cd163fc722cb0545d505bd5d7895edf5'],
  };
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  for (const [host, market, command] of [['claude', claude, 'claude plugin install'], ['codex', codex, 'codex plugin add'], ['copilot', copilot, 'copilot plugin install']]) {
    const entry = market.plugins.find(({ name }) => name === 'fidelis');
    assert.deepEqual([entry.version, entry.source.sha], pins[host], host);
    assert.equal(entry.source.path, 'claude-plugin');
    assert.equal(entry.source.ref, `v${entry.version}`);
    assert.ok(guide.includes(`${command} fidelis@${market.name}`));
    assert.ok(guide.includes(`/tree/${entry.source.ref}/claude-plugin`));
    if (host !== 'claude') assert.match(entry.description, /four read-only MCP tools/);
  }
});

test('Fidelis states the Claude Code write permission before its install command', () => {
  const { description } = claude.plugins.find(({ name }) => name === 'fidelis');
  assert.match(description, /adds two tools that write/);
  assert.match(description, /asks before each by default, but not if you allowed the whole Fidelis server or bypass permissions/);
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  const start = guide.indexOf('\n### Recall a decision with Fidelis\n');
  const install = guide.indexOf('claude plugin install fidelis@hermes-labs');
  assert.ok(start > 0 && install > start, 'the warning section comes first');
  const notice = guide.slice(start, install).replace(/\s+/g, ' ');
  for (const warning of [
    'gives your agent two tools that write',
    'asks before each of the two by default',
    'does not ask if you allowed the whole Fidelis server (`mcp__plugin_fidelis_fidelis`) or bypass permissions',
    'if you turned on auto-update for this marketplace',
    '"mcp__plugin_fidelis_fidelis__fidelis_store"',
    '"mcp__plugin_fidelis_fidelis__fidelis_correct"',
    '`fidelis_store` writes to that store too',
    'stores notes unencrypted on your machine',
    'goes to your model provider',
    '#upgrade-and-rollback',
  ]) assert.ok(notice.includes(warning), `say before the install command: ${warning}`);
});

test('the install guide routes other clients first and matches the editions in this catalog', () => {
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  const install = guide.slice(guide.indexOf('\n## Install\n'), guide.indexOf('\n### Evidence Review in VS Code\n'));
  const firstCommand = install.indexOf('```');
  for (const route of ['#qwen-code-extension', '#gemini-cli-extension', '/tree/main/plugins/evidence-review-antigravity']) {
    const position = install.indexOf(`https://github.com/hermes-labs-ai/.github${route}`);
    assert.ok(position > 0 && position < firstCommand, route);
  }
  const listed = (id) => claude.plugins.find(({ name }) => name === id);
  const blind = listed('hermes-blind');
  const row = install.split('\n').find((line) => line.startsWith('| `hermes-blind@hermes-labs` |'));
  assert.ok(row.includes(`[${blind.version}](${blind.source.url.replace(/\.git$/, '')}/tree/${blind.source.ref}/${blind.source.path})`));
  assert.ok(install.includes(`one \`hermes-blind\` entry at ${blind.version}`));
  assert.equal(listed('csv-quality-gate'), undefined);
  assert.match(install, new RegExp(`Quick Gate\\s+JS ${listed('quick-gate-js').version.replaceAll('.', '\\.')}, while`));
});

test('all three generated Evidence Review catalogs select the Droid-compatible source', () => {
  const plugin = catalog.plugins.find(({ id }) => id === 'evidence-review');
  assert.deepEqual(plugin.capabilities, ['mcp']);
  for (const market of [claude, codex, copilot]) {
    const entry = market.plugins.find(({ name }) => name === plugin.id);
    assert.equal(entry.version, '1.2.0');
    assert.equal(entry.source.url, 'https://github.com/hermes-labs-ai/.github.git');
    assert.equal(entry.source.path, 'plugins/evidence-review');
    // Earlier Codex and Copilot manifests omit assess_evidence_coverage from their allowlists.
    assert.equal(entry.source.sha, 'a0ee6de2f4e8fecee7127b195fe2dbd4541851c3');
    assert.match(entry.description, /coverage and pass rate bounds/i);
  }
});

test('the generator is byte-for-byte deterministic', () => {
  const paths = [
    '.claude-plugin/marketplace.json',
    '.agents/plugins/marketplace.json',
    '.github/plugin/marketplace.json',
    'skillshare-hub.json',
    'README.md',
    'llms.txt',
  ];
  const before = paths.map(digest);
  execFileSync(process.execPath, [resolve(root, 'scripts/generate.mjs')], { cwd: root });
  assert.deepEqual(paths.map(digest), before);
});

test('the historical Copilot feed is generated from the same catalog', () => {
  const temporary = mkdtempSync(resolve(tmpdir(), 'hermes-compat-'));
  const output = resolve(temporary, '.claude-plugin/marketplace.json');
  try {
    execFileSync(process.execPath, [
      resolve(root, 'scripts/generate.mjs'),
      '--only-compat',
      '--compat-output',
      output,
    ], { cwd: root });
    const compatibility = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(compatibility.name, 'hermes-labs-copilot');
    assert.deepEqual(
      compatibility.plugins.map((plugin) => plugin.name),
      copilot.plugins.map((plugin) => plugin.name),
    );
    assert.equal(compatibility.plugins.find(({ name }) => name === 'hermes-blind').source.source, 'git-subdir');
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

test('Codex entries include required policy metadata and only supported Git sources', () => {
  for (const plugin of codex.plugins) {
    assert.deepEqual(plugin.policy, {
      installation: 'AVAILABLE',
      authentication: 'ON_INSTALL',
    });
    assert.ok(['url', 'git-subdir'].includes(plugin.source.source));
    assert.equal(typeof plugin.category, 'string');
    assert.ok(plugin.category.length > 0);
  }
});

test('hermes-blind exercises portable skill generation', () => {
  const plugin = catalog.plugins.find((candidate) => candidate.id === 'hermes-blind');
  assert.deepEqual(plugin.capabilities, ['skill']);
  assert.deepEqual(plugin.targets, ['claude', 'codex', 'copilot']);
  assert.equal(plugin.source.path, 'claude-plugin');
});

test('Hermes Gate remains pinned and listed-unverified for Codex', () => {
  const plugin = catalog.plugins.find((candidate) => candidate.id === 'hermes-gate');
  assert.equal(plugin.version, '0.1.7');
  assert.deepEqual(plugin.source, {
    path: 'claude-plugin',
    ref: 'v0.1.7',
    commit: '3c2c17157a03da65ff8af5d60300e1e10957594c',
  });
  assert.deepEqual(plugin.targets, ['claude', 'codex', 'copilot']);
  assert.equal(plugin.compatibility.codex, 'listed-unverified');
  const entry = codex.plugins.find((candidate) => candidate.name === plugin.id);
  assert.ok(entry);
  assert.equal(entry.version, '0.1.7');
  assert.equal(entry.source.sha, plugin.source.commit);
  assert.equal(entry.source.path, 'claude-plugin');
});

test('Trash Guard selects its native Copilot package while preserving the Claude install', () => {
  const claudePlugin = catalog.plugins.find((candidate) => candidate.id === 'claude-trash-guard');
  const copilotPlugin = catalog.plugins.find(({ id, targets }) => id === 'agent-trash-guard' && targets.includes('copilot'));
  assert.deepEqual(claudePlugin.targets, ['claude']);
  assert.deepEqual(copilotPlugin.targets, ['copilot']);
  assert.equal(claude.plugins.find((candidate) => candidate.name === claudePlugin.id).source.path, 'integrations/claude');
  assert.equal(copilot.plugins.find((candidate) => candidate.name === copilotPlugin.id).source.path, undefined);
  assert.deepEqual(copilotPlugin.capabilities, ['skill', 'hook']);
});

test('agent-trash-guard keeps its name in Claude Code beside the older name', () => {
  const entry = (id) => claude.plugins.find(({ name }) => name === id);
  const guard = entry('agent-trash-guard');
  // The root manifest loads the Claude hook and the skill.
  assert.equal(guard.source.source, 'url');
  for (const { version, source } of [guard, entry('claude-trash-guard')]) {
    assert.equal(source.ref, `v${version}`);
    assert.equal(source.sha, guard.source.sha);
  }
  const guide = readFileSync(resolve(root, 'README.md'), 'utf8');
  assert.ok(guide.includes('claude plugin install agent-trash-guard@hermes-labs'));
});

test('the Codex guard is not listed before its next release', () => {
  const listed = codex.plugins.find(({ name }) => name === 'agent-trash-guard');
  assert.ok(!listed || listed.version !== '0.1.4');
});

test('Little Canary says that its Codex hook is off until it is trusted', () => {
  const { description } = codex.plugins.find(({ name }) => name === 'little-canary');
  assert.match(description, /Codex skips the check until you trust its hook with \/hooks/);
});

test('Copilot native manifest cannot be shadowed by a higher-precedence root path', async () => {
  await assert.rejects(access(resolve(root, 'marketplace.json')));
  await assert.rejects(access(resolve(root, '.plugin/marketplace.json')));
  await access(resolve(root, '.github/plugin/marketplace.json'));
});

test('repository is a distribution catalog, not a copy of product implementations', async () => {
  await assert.rejects(access(resolve(root, 'plugins')));
});
