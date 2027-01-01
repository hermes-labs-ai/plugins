import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readCatalog, root } from '../scripts/catalog-lib.mjs';
import { render, checkBytes, syncDiscovery } from '../scripts/discovery.mjs';

const catalog = await readCatalog();
const load = file => readFile(resolve(root, file), 'utf8');

test('current Codex count and generated routes stay visible', async () => {
  const guide = await load('README.md');
  const agent = await load('llms.txt');
  assert.doesNotMatch(guide, /the five Codex\s+`verified` entries predate/i);
  assert.match(agent, /skillshare-hub\.json/);
  await syncDiscovery(catalog);
});

test('regeneration corrects a stale count, missing route and broken destination', async () => {
  const guide = await load('README.md');
  const agent = await load('llms.txt');
  const stale = guide.replace(/(Codex — \d+ listed, )\d+ marked/, '$1999 marked');
  const missing = agent.split('\n').filter(line => !line.includes('skillshare-hub.json')).join('\n');
  const broken = agent.replace('plugins/main/skillshare-hub.json', 'plugins/main/404.json');
  for (const [file, change, expected] of [['README.md', stale, guide], ['llms.txt', missing, agent], ['llms.txt', broken, agent]]) {
    assert.notEqual(change, expected);
    assert.equal(render(catalog, file, change), expected);
  }
});

test('unsupported hosts cannot appear in the listing counts', async () => {
  const bad = structuredClone(catalog);
  const plugin = bad.plugins.find(p => p.compatibility.codex === 'unsupported');
  plugin.targets.push('codex');
  const text = await load('README.md');
  assert.throws(() => render(bad, 'README.md', text), /Unsupported listing/);
});

test('a changed byte or digest invalidates a pinned skill', () => {
  const skill = { name: 'example', source: 'fixture' };
  const record = { source: 'fixture', sha256: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' };
  checkBytes(skill, Buffer.from('abc'), record);
  assert.throws(() => checkBytes(skill, Buffer.from('abd'), record), /digest/);
  assert.throws(() => checkBytes(skill, Buffer.from('abc'), { ...record, sha256: '0'.repeat(64) }), /digest/);
});
