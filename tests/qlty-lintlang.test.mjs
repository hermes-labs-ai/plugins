import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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
  const sourcePin = qltyInstructions.match(/^git -C \.qlty\/hermes-plugins checkout --detach ([0-9a-f]{40})$/m)?.[1];
  const projectVersion = qltyInstructions.match(/^version = "([^"]+)"$/m)?.[1];

  const catalog = JSON.parse(read('catalog.json'));
  const scanner = catalog.plugins.find(({id, targets}) => id === 'lintlang' && targets.includes('claude'));
  assert.equal(`v${latest}`, scanner.source.ref);
  assert.equal(knownGood, latest);
  assert.equal(projectVersion, latest);
  assert.ok(sourcePin, 'setup pins the catalog to a full commit');
  assert.match(qltyInstructions, /^directory = '\/absolute\/path\/to\/your-project\/\.qlty\/hermes-plugins'$/m);
  assert.ok(qltyInstructions.includes(`releases/tag/v${latest})`));
  assert.ok(qltyInstructions.includes('qlty sources fetch'));
  assert.ok(qltyInstructions.includes('qlty check --all --filter=lintlang'));
});

test('Qlty receives literal filenames without dropping or reassigning escaped paths', () => {
  const plugin = read('qlty/linters/lintlang/plugin.toml');
  assert.ok(plugin.includes('"**/.windsurfrules"'));
  assert.ok(plugin.includes('"**/.kiro/steering/**/?*.md"'));
  assert.ok(plugin.includes('"**/.claude/agents/**/?*.md"'));
  const driver = plugin.match(/python -I -c '([\s\S]+?)' \$\{target\}/)?.[1];
  assert.ok(driver, 'expected the isolated Qlty driver');
  const paths = [
    'a b/SKILL.md', 'a%20b/SKILL.md', 'a+b/AGENTS.md',
    'literal%2Fslash/AGENTS.md', '工具/AGENTS.md', "-project's/AGENTS.md",
  ];
  const report = {runs: [{results: paths.map((path, i) => ({
    ruleId: `R${i}`,
    message: {text: 'preserve %20 here'},
    locations: [{physicalLocation: {artifactLocation: {uri: encodeURI(path)}}}],
  }))}]};
  // Exercise the actual adapter with a simulated scanner response, without a package install.
  const run = (code, input = report) => spawnSync(process.platform === 'win32' ? 'python' : 'python3', [
    '-I', '-c', `
import subprocess, sys
def fake_scan(args, stdout):
    assert args == [sys.executable, "-I", "-m", "lintlang", "scan", "--format", "sarif", "--", *sys.argv[1:]]
    return subprocess.CompletedProcess(args, ${code}, stdout=sys.stdin.buffer.read())
subprocess.run = fake_scan
${driver}`, ...paths,
  ], {input: JSON.stringify(input), encoding: 'utf8'});
  const success = run(0);
  assert.equal(success.status, 0, success.stderr);
  const expected = structuredClone(report);
  expected.runs[0].results.forEach((result, i) => {
    result.locations[0].physicalLocation.artifactLocation.uri = paths[i];
  });
  assert.deepEqual(JSON.parse(success.stdout), expected);
  const failure = run(2);
  assert.notEqual(failure.status, 0);
  assert.equal(failure.stdout, '');
  assert.match(failure.stderr, /LintLang exited with status 2/);

  const invocations = [{toolExecutionNotifications: [{descriptor: {id: 'LL_PARTIAL_INSPECTION'}}]}];
  const unread = run(0, {runs: [{invocations, results: []}]});
  assert.notEqual(unread.status, 0);
  assert.equal(unread.stdout, '');
  assert.match(unread.stderr, /could not inspect some content/);
  const withFindings = run(0, {runs: [{invocations, results: report.runs[0].results}]});
  assert.equal(withFindings.status, 0, withFindings.stderr);
});
