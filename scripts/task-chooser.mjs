// Editorial copy is grouped by the job. IDs, host editions and namespaces come
// from catalog.json. Keep the legacy entries visible to existing users.
const tasks = [
  ['lintlang', 'Scan local agent instructions', 'Python 3.10+ with LintLang CLI or uvx. See conflicting lines. Only Claude Code offers the post-edit hook, which needs the installed CLI.'],
  ['rule-audit', 'Find contradictions in a system prompt', 'rule-audit or uvx. See conflicting rules. Static checks cannot predict model behavior.'],
  ['little-canary', 'Screen submitted prompts', '[Local service](#screen-prompts-in-claude-code-with-little-canary). Get a prompt verdict. Tool calls are outside scope. Codex skips screening until you trust the hook in /hooks.'],
  ['supersearch', 'Search public sources', 'SuperSearch CLI and network. See URLs and provider failures. Check the sources before citing them.'],
  ['evidence-review', 'Bound a pass rate with missing grades', 'Hosted MCP and shareable counts. Get best and worst cases. Missing grades stay unknown.'],
  ['hermes-rubric', 'Assess a document against evidence', 'Give the agent the artifact and criteria. Get cited findings. A score needs a model and cannot authorize release.'],
  ['hermes-blind', 'Recover the first request', 'CLI or uvx and a local Claude Code or Codex log. Check the recovered turn against later edits. Copilot logs are unsupported.'],
  ['langstate', 'Check a handoff for omissions', '[Original and handoff](#check-a-handoff-with-langstate), uv or Python 3.10+. See missing phrases. Review meaning separately.'],
  ['fidelis', 'Recall a saved decision', 'uvx and a local service. [Check permissions first](#recall-a-decision-with-fidelis). Claude Code can also write notes. Codex and Copilot MCP tools only read. The skill can also write over HTTP with shell access.'],
  ['intent-verify', 'Compare a spec with a repository', 'Markdown requirements and intent-verify or uvx. Review possible matches. A mention cannot prove implementation.'],
  ['quick-gate-python', 'Check Python changes', 'Python 3.10+, pygate-ci and project checks. Read the first failure. Later checks may not have run.'],
  ['quick-gate-js', 'Check JS or TypeScript changes', 'Node 18+, quick-gate and project dependencies. Get a verdict for configured checks only.'],
  ['hermes-gate', 'Check completion evidence', 'Adopted repo with a Gate profile and runner. Review receipts. Installation alone cannot confirm hook enforcement.'],
  ['agent-signage', 'Notice a checkout falling behind', 'Git upstream and Python 3.9+. Claude Code warns before file operations. Copilot needs the agent-signage package and reports after supported operations. Neither syncs.'],
  ['agent-kickstart', 'Start a first project', 'Empty folder and Node 18+. Pick a guided starting point. You still build and test it.'],
  ['agent-trash-guard', 'Catch permanent shell deletes', '[Python 3 and hooks](#block-permanent-deletes-with-agent-trash-guard). Block common deletes and use recoverable trash. Keep backups.'],
  ['claude-trash-guard', 'Keep an existing deletion hook', 'Legacy Python 3 hook only. No trash skill. Never install both guard names.'],
  ['hermes-jailbench', 'Review a refusal regression', 'Compare refusal labels in saved reports. Live evaluation requires an authorized model endpoint and may need an API key. Keyword scoring can miss context. A clean run cannot certify safety.'],
  ['hermeneutic-gate', 'Get a warning when Claude stops', 'Skip this legacy hook. Current warning delivery is unsupported. Run the Hermeneutic CLI explicitly for a draft check.'],
];

const hosts = {
  claude: ['Claude Code', 'claude', 'install'],
  codex: ['Codex', 'codex', 'add'],
  copilot: ['Copilot CLI', 'copilot', 'install'],
};
const begin = '<!-- task-chooser:start -->';
const end = '<!-- task-chooser:end -->';

export function taskChooser(catalog) {
  const editions = new Map(tasks.map(([id]) => [id, new Map()]));
  for (const plugin of catalog.plugins) {
    const byHost = editions.get(plugin.id);
    if (!byHost) throw new Error('Missing task for ' + plugin.id);
    for (const host of plugin.targets) {
      if (!Object.hasOwn(hosts, host) || byHost.has(host) ||
          !['listed-unverified', 'verified'].includes(plugin.compatibility[host])) {
        throw new Error('Invalid chooser route ' + plugin.id + '/' + host);
      }
      byHost.set(host, plugin.version);
    }
  }
  const commands = Object.entries(hosts).map(([key, [label, cli, verb]]) =>
    '| ' + label + ' | `' + cli + ' plugin marketplace add hermes-labs-ai/plugins` | `' +
    cli + ' plugin ' + verb + ' ID@' + catalog.catalog.namespaces[key] + '` |');
  const rows = tasks.map(([id, job, detail]) => {
    const byHost = editions.get(id);
    if (!byHost.size) throw new Error('Stale chooser task ' + id);
    const showVersion = new Set(byHost.values()).size > 1;
    const names = Object.keys(hosts).filter(key => byHost.has(key)).map(key =>
      hosts[key][0] + (showVersion ? ' ' + byHost.get(key) : ''));
    return '| ' + job + ' | `' + id + '` | ' + names.join(', ') + ' | ' + detail + ' |';
  });
  return [
    begin, '### Choose a plugin by task', '',
    '**Only have a pasted report?** Use the [Claude directory editions](#claude-directory-editions) for redacted LintLang or SuperSearch summaries. They cannot scan local files or search live.', '',
    '**Only want to try a saved search comparison?** [Try the browser example](https://hermes-labs-ai.github.io/supersearch/START.html) without installing anything.',
    '',
    'Find your task, then replace `ID` in your host’s terminal command. Add the marketplace once. If already added, refresh a stale catalog with `codex plugin marketplace upgrade hermes-labs` or `copilot plugin marketplace update hermes-labs-copilot` in the relevant client. Restart after installing.',
    '',
    '| Host | First setup | Install one plugin |',
    '|---|---|---|',
    ...commands, '',
    'These are [catalog listings](#capability-language). Runtime checks vary by host. Check prerequisites before installing. Share only inputs your model provider may see.',
    '',
    '| I want to… | Plugin ID | Listed hosts and plugin versions where they differ | What you need and what to expect |',
    '|---|---|---|---|',
    ...rows, end,
  ].join('\n');
}

export function updateChooser(guide, catalog) {
  const start = guide.indexOf(begin);
  const stop = guide.indexOf(end);
  if (start < 0 || stop <= start || start !== guide.lastIndexOf(begin) || stop !== guide.lastIndexOf(end)) {
    throw new Error('Expected a single task chooser block in README.md');
  }
  return guide.slice(0, start) + taskChooser(catalog) + guide.slice(stop + end.length);
}
