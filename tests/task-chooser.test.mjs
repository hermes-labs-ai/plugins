import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readCatalog, root } from '../scripts/catalog-lib.mjs';
import { taskChooser, updateChooser } from '../scripts/task-chooser.mjs';

const catalog = await readCatalog();
const guide = await readFile(resolve(root, 'README.md'), 'utf8');
const chooser = taskChooser(catalog);
const rows = chooser.split('\n').filter(line => /^\| [^|]+ \| `[a-z.-]+` \| /.test(line));
const hosts = [
  ['Claude Code', '.claude-plugin/marketplace.json', 'claude plugin install'],
  ['Codex', '.agents/plugins/marketplace.json', 'codex plugin add'],
  ['Copilot CLI', '.github/plugin/marketplace.json', 'copilot plugin install'],
];

test('chooser is current, near Install, and changes only the marked section', () => {
  assert.equal(updateChooser(guide, catalog), guide);
  const start = guide.indexOf('## Install\n');
  assert.ok(start > 0 && guide.indexOf(chooser) > start && guide.indexOf(chooser) - start < 1000);
  assert.equal(updateChooser(guide.replace('Check a handoff for omissions', 'stale'), catalog), guide);
  assert.throws(() => updateChooser(guide + chooser, catalog), /single task chooser/);
  assert.throws(() => updateChooser('', catalog), /single task chooser/);
});

test('each ID appears once and every host and split version matches the shipped manifests', async () => {
  const manifests = await Promise.all(hosts.map(async ([label, path, command]) => {
    const { name, plugins } = JSON.parse(await readFile(resolve(root, path), 'utf8'));
    assert.ok(chooser.includes('`' + command + ' ID@' + name + '`'));
    return { label, plugins };
  }));
  const ids = new Set(manifests.flatMap(({ plugins }) => plugins.map(p => p.name)));
  assert.equal(rows.length, ids.size);
  for (const id of ids) {
    const row = rows.find(line => line.includes('| `' + id + '` |'));
    assert.ok(row, id);
    const editions = manifests.flatMap(({ label, plugins }) =>
      plugins.filter(p => p.name === id).map(p => ({ label, version: p.version })));
    const split = new Set(editions.map(e => e.version)).size > 1;
    const expected = editions.map(e => e.label + (split ? ' ' + e.version : '')).join(', ');
    assert.equal(row.split('|')[3].trim(), expected, id);
  }
});

test('chooser preserves host limits and routes report-only and no-install tasks separately', () => {
  assert.match(chooser, /pasted report[\s\S]*cannot scan local files or search live/);
  assert.match(chooser, /browser example.*without installing/);
  assert.match(chooser, /claude-trash-guard.*Never install both/);
  assert.match(chooser, /hermeneutic-gate.*warning delivery is unsupported/);
  assert.match(chooser, /fidelis.*Check permissions first.*MCP tools only read.*write over HTTP with shell access/);
  assert.match(chooser, /little-canary.*trust the hook/);
  assert.match(chooser, /hermes-blind.*Copilot logs are unsupported/);
});

test('all chooser links resolve to headings or the public saved-search example', () => {
  const headings = [...guide.matchAll(/^#+ (.+)$/gm)].map(([, title]) =>
    '#' + title.toLowerCase().replace(/[^a-z0-9 -]/g, '').replaceAll(' ', '-'));
  const links = [...chooser.matchAll(/\]\(([^)]+)\)/g)].map(m => m[1]);
  assert.ok(links.length > 0);
  for (const link of links) {
    if (link.startsWith('#')) assert.equal(headings.filter(anchor => anchor === link).length, 1, link);
    else assert.equal(link, 'https://hermes-labs-ai.github.io/supersearch/START.html');
  }
});

test('unmapped, retired, duplicate or unsupported entries fail generation', () => {
  const first = catalog.plugins[0];
  const withExtra = p => ({ ...catalog, plugins: [...catalog.plugins, p] });
  assert.throws(() => taskChooser(withExtra({ ...first, id: 'unmapped' })), /Missing task/);
  assert.throws(() => taskChooser({ ...catalog, plugins: catalog.plugins.filter(p => p.id !== first.id) }), /Stale/);
  assert.throws(() => taskChooser(withExtra(first)), /Invalid chooser route/);
  const broken = structuredClone(catalog);
  broken.plugins[0].compatibility[first.targets[0]] = 'unsupported';
  assert.throws(() => taskChooser(broken), /Invalid chooser route/);
});
