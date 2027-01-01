import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { root, pluginsFor } from './catalog-lib.mjs';

const hosts = [
  ['claude', 'Claude Code', '.claude-plugin/marketplace.json'],
  ['codex', 'Codex', '.agents/plugins/marketplace.json'],
  ['copilot', 'GitHub Copilot CLI', '.github/plugin/marketplace.json'],
];

export function render(catalog, file, text) {
  const start = '<!-- distribution:start -->';
  const end = '<!-- distribution:end -->';
  const [before, rest, extra] = text.split(start);
  if (extra !== undefined || rest === undefined || text.split(end).length !== 2 || !rest.includes(end)) {
    throw new Error(file + ' needs a single distribution block');
  }
  const summary = hosts.map(([key, host, path]) => {
    const entries = pluginsFor(catalog, key);
    const verified = entries.filter(p => p.compatibility[key] === 'verified');
    if (entries.some(p => !['verified', 'listed-unverified'].includes(p.compatibility[key]))) {
      throw new Error('Unsupported listing for ' + host);
    }
    const counts = entries.length + ' listed, ' + verified.length + ' marked `verified`';
    return file === 'README.md' ? '- ' + host + ' — ' + counts :
      '- `' + path + '` — ' + host + ' namespace `' + catalog.catalog.namespaces[key] + '` (' + counts + ')';
  });
  if (catalog.portableSkills?.length) {
    const url = 'https://raw.githubusercontent.com/hermes-labs-ai/plugins/main/skillshare-hub.json';
    summary.push('- [Skillshare hub](' + url + ') — ' + catalog.portableSkills.length +
      ' individually installable skills. Check each pinned source before installation.');
  }
  return before + start + '\n' + summary.join('\n') + '\n' + end + rest.split(end)[1];
}

export function checkBytes(skill, bytes, record) {
  if (skill.source !== record?.source ||
      createHash('sha256').update(bytes).digest('hex') !== record?.sha256) {
    throw new Error(skill.name + ' pinned SKILL.md digest or source changed');
  }
}

export async function syncDiscovery(catalog, write = false) {
  for (const file of ['README.md', 'llms.txt']) {
    const path = resolve(root, file);
    const original = await readFile(path, 'utf8');
    const expected = render(catalog, file, original);
    if (expected === original) continue;
    if (!write) throw new Error(file + ' distribution summary is stale. Run npm run generate.');
    await writeFile(path, expected);
  }
}
