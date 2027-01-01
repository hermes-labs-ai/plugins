# hermes-labs-ai/plugins

[![validate-catalog](https://github.com/hermes-labs-ai/plugins/actions/workflows/validate-marketplace.yml/badge.svg)](https://github.com/hermes-labs-ai/plugins/actions/workflows/validate-marketplace.yml)

Canonical distribution catalog for Hermes Labs agent plugins. Product
implementations, MCP servers, skills, hooks, and release workflows remain in
their product repositories. This repository owns:

- `catalog.json` for plugin metadata, `scripts/task-chooser.mjs` for task descriptions and `evidence/skillshare-digests.json` for reviewed skill hashes;
- `scripts/generate.mjs`, which deterministically emits native host manifests;
- `scripts/verify.mjs`, which checks identifiers, host claims, immutable pins,
  generated output, and optionally the pinned upstream manifests.
- `adapters/<host>/<plugin>/`, small native adapters for hosts whose APIs need
  a bridge to an existing product. `catalog.json` records these separately as
  `nativeAdapters`; they are installed with the host's own installer.

## Generated manifests

| Host | Manifest | Marketplace name |
|---|---|---|
| Claude Code | `.claude-plugin/marketplace.json` | `hermes-labs` |
| Codex | `.agents/plugins/marketplace.json` | `hermes-labs` |
| GitHub Copilot CLI | `.github/plugin/marketplace.json` | `hermes-labs-copilot` |

The names are intentionally stable. Existing installs keep their current
plugin namespace while the repository moves from `claude-plugins` to
`plugins`. GitHub redirects the former repository URL after the rename.

## Install

Using Qwen Code, Gemini CLI or Antigravity? Set up Evidence Review from
`hermes-labs-ai/.github` instead of adding this marketplace. You install each
one yourself.

- **Qwen Code:** [native extension](https://github.com/hermes-labs-ai/.github#qwen-code-extension)
- **Gemini CLI:** [native extension](https://github.com/hermes-labs-ai/.github#gemini-cli-extension)
- **Antigravity:** [separate plugin package](https://github.com/hermes-labs-ai/.github/tree/main/plugins/evidence-review-antigravity). For other Hermes tools, see [Antigravity](#antigravity).

Then [check one tool call](https://github.com/hermes-labs-ai/.github#verify-the-connection).
The example returns 20 missing cases and a pass rate between 72% and 92%.

<!-- task-chooser:start -->
### Choose a plugin by task

**Only have a pasted report?** Use the [Claude directory editions](#claude-directory-editions) for redacted LintLang or SuperSearch summaries. They cannot scan local files or search live.

**Only want to try a saved search comparison?** [Try the browser example](https://hermes-labs-ai.github.io/supersearch/START.html) without installing anything.

Find your task, then replace `ID` in your host’s terminal command. Add the marketplace once. If already added, refresh a stale catalog with `codex plugin marketplace upgrade hermes-labs` or `copilot plugin marketplace update hermes-labs-copilot` in the relevant client. Restart after installing.

| Host | First setup | Install one plugin |
|---|---|---|
| Claude Code | `claude plugin marketplace add hermes-labs-ai/plugins` | `claude plugin install ID@hermes-labs` |
| Codex | `codex plugin marketplace add hermes-labs-ai/plugins` | `codex plugin add ID@hermes-labs` |
| Copilot CLI | `copilot plugin marketplace add hermes-labs-ai/plugins` | `copilot plugin install ID@hermes-labs-copilot` |

These are [catalog listings](#capability-language). Runtime checks vary by host. Check prerequisites before installing. Share only inputs your model provider may see.

| I want to… | Plugin ID | Listed hosts and plugin versions where they differ | What you need and what to expect |
|---|---|---|---|
| Scan local agent instructions | `lintlang` | Claude Code 1.0.1, Codex 1.0.1, Copilot CLI 0.1.0 | Python 3.10+ with LintLang CLI or uvx. See conflicting lines. Only Claude Code offers the post-edit hook, which needs the installed CLI. |
| Find contradictions in a system prompt | `rule-audit` | Claude Code, Codex, Copilot CLI | rule-audit or uvx. See conflicting rules. Static checks cannot predict model behavior. |
| Screen submitted prompts | `little-canary` | Claude Code, Codex | [Local service](#screen-prompts-in-claude-code-with-little-canary). Get a prompt verdict. Tool calls are outside scope. Codex skips screening until you trust the hook in /hooks. |
| Search public sources | `supersearch` | Claude Code, Codex, Copilot CLI | SuperSearch CLI and network. See URLs and provider failures. Check the sources before citing them. |
| Bound a pass rate with missing grades | `evidence-review` | Claude Code, Codex, Copilot CLI | Hosted MCP and shareable counts. Get best and worst cases. Missing grades stay unknown. |
| Assess a document against evidence | `hermes-rubric` | Copilot CLI | Give the agent the artifact and criteria. Get cited findings. A score needs a model and cannot authorize release. |
| Recover the first request | `hermes-blind` | Claude Code, Codex, Copilot CLI | CLI or uvx and a local Claude Code or Codex log. Check the recovered turn against later edits. Copilot logs are unsupported. |
| Check a handoff for omissions | `langstate` | Claude Code, Codex | [Original and handoff](#check-a-handoff-with-langstate), uv or Python 3.10+. See missing phrases. Review meaning separately. |
| Recall a saved decision | `fidelis` | Claude Code 0.3.0, Codex 0.2.2, Copilot CLI 0.2.2 | uvx and a local service. [Check permissions first](#recall-a-decision-with-fidelis). Claude Code can also write notes. Codex and Copilot MCP tools only read. The skill can also write over HTTP with shell access. |
| Compare a spec with a repository | `intent-verify` | Claude Code, Codex, Copilot CLI | Markdown requirements and intent-verify or uvx. Review possible matches. A mention cannot prove implementation. |
| Check Python changes | `quick-gate-python` | Claude Code, Codex, Copilot CLI | Python 3.10+, pygate-ci and project checks. Read the first failure. Later checks may not have run. |
| Check JS or TypeScript changes | `quick-gate-js` | Claude Code, Codex, Copilot CLI | Node 18+, quick-gate and project dependencies. Get a verdict for configured checks only. |
| Check completion evidence | `hermes-gate` | Claude Code, Codex, Copilot CLI | Adopted repo with a Gate profile and runner. Review receipts. Installation alone cannot confirm hook enforcement. |
| Notice a checkout falling behind | `agent-signage` | Claude Code, Copilot CLI | Git upstream and Python 3.9+. Claude Code warns before file operations. Copilot needs the agent-signage package and reports after supported operations. Neither syncs. |
| Start a first project | `agent-kickstart` | Claude Code, Copilot CLI | Empty folder and Node 18+. Pick a guided starting point. You still build and test it. |
| Catch permanent shell deletes | `agent-trash-guard` | Claude Code, Copilot CLI | [Python 3 and hooks](#block-permanent-deletes-with-agent-trash-guard). Block common deletes and use recoverable trash. Keep backups. |
| Keep an existing deletion hook | `claude-trash-guard` | Claude Code | Legacy Python 3 hook only. No trash skill. Never install both guard names. |
| Review a refusal regression | `hermes-jailbench` | Claude Code, Codex, Copilot CLI | Compare refusal labels in saved reports. Live evaluation requires an authorized model endpoint and may need an API key. Keyword scoring can miss context. A clean run cannot certify safety. |
| Get a warning when Claude stops | `hermeneutic-gate` | Claude Code | Skip this legacy hook. Current warning delivery is unsupported. Run the Hermeneutic CLI explicitly for a draft check. |
<!-- task-chooser:end -->

### Claude directory editions

Claude Code includes the Anthropic plugin directory. Choose one source per
plugin to avoid duplicate installs.

- [Evidence Review](https://claude.ai/customize/plugins/id/aed7d3be-b6f8-408c-9e9b-61490a507fdc%40anthropic-plugin-directory) checks evaluation coverage and pass rate bounds.
- [LintLang](https://claude.ai/customize/plugins/id/1ec97ac8-098c-4f3a-a404-531a50fa3e08%40anthropic-plugin-directory?via=directory) compares redacted reports pasted into Claude. It can explain why a warning disappeared when the second scan skipped an input. For local scans and a post-edit hook, choose `lintlang@hermes-labs` instead.
- [SuperSearch Coverage Review](https://claude.ai/customize/plugins/id/c681e4c1-82cb-452a-9782-60ea7e37162d%40anthropic-plugin-directory) reviews pasted coverage summaries. For live searches, use the CLI-based `supersearch@hermes-labs` plugin instead.

In Claude, open the plugin link above and select **Add**. In Claude Code,
run the corresponding command in your terminal.

```bash
claude plugin install evidence-review@anthropic-plugin-directory
claude plugin install lintlang@anthropic-plugin-directory
claude plugin install supersearch-coverage-review@anthropic-plugin-directory
```

To try LintLang, paste the [sample report](https://github.com/hermes-labs-ai/lintlang/blob/76d3b50eae5e1a9b6ad12ac379110397dc30b97d/integrations/claude-directory/README.md#try-a-report)
and ask why B passes. The joint check records the conflict once under A.
Use redacted reports only.

[Replay two recorded SuperSearch runs](https://hermes-labs-ai.github.io/supersearch/START.html)
in your browser. Which source timed out when the same query returned nine
URLs instead of twelve? No plugin or API key is required.

For local checks, pick one command from the table. The plugin teaches Claude
how to use the tool. Your project still needs the underlying CLI or the
runner described in the skill.

| Task | Claude Code terminal command | Example result |
|---|---|---|
| Find conflicting instructions in a prompt | `claude plugin install rule-audit@anthropic-plugin-directory` | “Always answer every user question” and “Never answer questions about pricing” count as one high contradiction. |
| Check CSV files before a batch job | `claude plugin install csv-quality-gate@anthropic-plugin-directory` | One of two `company` cells is blank. The status is `fail`, with its line number. |
| Compare spec items with mentions in a repository | `claude plugin install intent-verify@anthropic-plugin-directory` | “Send overdue payment reminders” has no match in the source. It is marked `LOW 0%`. |
| Run Python lint, type and test checks | `claude plugin install quick-gate-python@anthropic-plugin-directory` | An unused `import os` returns `fail` with `F401`, the file and the line. |
| Run JavaScript or TypeScript project checks | `claude plugin install quick-gate-js@anthropic-plugin-directory` | A failing `lint` script returns `fail` with `lint_failure`. |

The examples come from running each CLI on a small synthetic input, without a model.

The Hermes Labs marketplace doesn't include CSV Quality Gate. It has Quick Gate
JS 0.3.2, while the Anthropic directory has 0.4.0.
The Quick Gate JS skill describes 0.4.0 as a candidate. The
[0.4.0 CLI is published](https://www.npmjs.com/package/quick-gate/v/0.4.0).
Use `npx --no-install quick-gate --version` to check a project install.

### Marketplace examples

To recover the original request from a long session, choose one edition of
Hermes Blind. If you install two, Claude Code keeps both enabled.

| Edition | Version | What differs |
|---|---|---|
| `hermes-blind@anthropic-plugin-directory` | 0.3.2 on December 26, 2026 | No marketplace to add. Its pinned CLI lacks `demo` and `--version`. Its skill takes the newest log, which can be another project's. |
| `hermes-blind@hermes-labs` | [0.5.2](https://github.com/hermes-labs-ai/hermes-blind/tree/v0.5.2/claude-plugin) | A fixed release with both commands. Its skill checks which folder a log started in and keeps your whole first message, up to 4,000 characters. It no longer takes `/clear`, a `!` shell line or Codex's own goal text for that message when a typed message follows. Recovery files are written with mode `0600`. |
| `hermes-blind@hermes-blind` | 0.5.2, skill from `main` | The product repository's marketplace. Same pinned CLI. |

The 0.5.2 skill uses a `hermes-blind` command already on your PATH only from
0.5.1 on, and otherwise runs its pinned version. Check `hermes-blind --version` and upgrade an older CLI with
`python -m pip install --upgrade hermes-blind==0.5.2` in its virtual environment.
Compare the recovered goal with the first request and later corrections.

To move from the directory edition to `hermes-blind@hermes-labs`, uninstall it
first, then run the marketplace commands below.

```bash
claude plugin uninstall hermes-blind@anthropic-plugin-directory
```

`claude plugin list` should show one `hermes-blind` entry at 0.5.2. To go back,
uninstall that entry and reinstall the directory edition.

Try the [Hermes Blind CLI demo](https://github.com/hermes-labs-ai/hermes-blind#quickstart)
before opening a real session log. Recover the original request and check
which requirement a clean install leaves untested.

For the Hermes Labs marketplace, run these commands inside Claude Code.

```text
/plugin marketplace add hermes-labs-ai/plugins
/plugin install hermes-blind@hermes-labs
```

Codex:

```bash
codex plugin marketplace add hermes-labs-ai/plugins
codex plugin add hermes-blind@hermes-labs
```

To update Hermes Blind later in Claude Code, run `claude plugin marketplace update hermes-labs`,
then `claude plugin update hermes-blind@hermes-labs`, and restart. In Codex, run
`codex plugin marketplace upgrade hermes-labs` and start a new session.

For project skills, [try six skills from Agent Skill Exchange](https://github.com/hermes-labs-ai/.github/tree/main/examples/six-skills)
in a new Codex project. This separate installer verifies ten files and
offers an optional discovery check on macOS.

Hermes Gate is available through this marketplace as a listed, unverified
Codex plugin. Its marketplace entry installs the pinned portable bundle; it
does not certify that Codex loads or executes its hooks. The separate
`pip install hermes-gate` followed by `hermes-gate install-codex` route configures
Codex hooks directly. Choose one route per Codex home: installing both can
register the same behavior twice.

GitHub Copilot CLI:

```bash
copilot plugin marketplace add hermes-labs-ai/plugins
copilot plugin install hermes-blind@hermes-labs-copilot
```

`hermes-labs-ai/plugins` is the canonical Copilot route. The redundant
`copilot-plugins` repository has been retired; the marketplace name remains
`hermes-labs-copilot`.

### Evidence Review in VS Code

Install the Evidence Review extension from the
[Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=hermes-labs-ai.evidence-review) for VS Code or
[Open VSX](https://open-vsx.org/extension/hermes-labs-ai/evidence-review) for VSCodium.
In the command palette, open **MCP: List Servers** and start **evidence-review**.
Use the [sample and expected result](https://hermes-labs.ai/services#evidence-review-mcp) for your first tool call.

[Install Evidence Review for Copilot in VS Code](https://vscode.dev/redirect?url=vscode%3A%2F%2Fchat-plugin%2Finstall&source=hermes-labs-ai%2Fplugins&plugin=evidence-review&harness=copilot)
in a local desktop window with [agent plugins enabled](https://code.visualstudio.com/docs/agent-customization/agent-plugins#share-and-install-plugins-with-deep-links).
Review the marketplace source and select **Install**. You can also add
`hermes-labs-ai/plugins` in [Configure Marketplaces](https://code.visualstudio.com/docs/agent-customization/agent-plugins#manage-marketplaces-in-the-customizations-editor-preview)
and install `evidence-review` from the catalog.

In a Copilot chat, ask Evidence Review to assess 18 passes among 20 observed
cases out of 25 planned. The possible pass rate across all 25 cases is 72–92%.

### Check a saved search in Copilot CLI

With the Hermes Labs marketplace added, install the SuperSearch skill.

```bash
copilot plugin install supersearch@hermes-labs-copilot
```

Use [SuperSearch 0.15.1](https://pypi.org/project/hermes-supersearch/0.15.1/)
to inspect a saved receipt locally. Ask the skill to check provider coverage
without running a live query. A completed search can have zero matches.
A failed provider leaves a gap. Live searches send queries to public providers.

### Check a handoff with LangState

An agent can lose track after its conversation is compacted, and a handoff note
can leave out the condition that mattered. This skill checks a note or summary
against the original text before a new session relies on it.

In Claude Code 2.1.292 or later, this command adds the marketplace if needed.

```bash
claude plugin install langstate --marketplace hermes-labs-ai/plugins
```

In Codex CLI, add the marketplace once and install the same handoff skill.

```bash
codex plugin marketplace add hermes-labs-ai/plugins
codex plugin add langstate@hermes-labs
```

Start a new session. In Codex, use `$langstate:langstate-handoff`. Give the
agent both texts and ask it to check the handoff against the original.
If you have only the summary, get the source before checking it.

LangState looks up the phrases your agent picks from the original and lists the
ones that are missing. Your agent then compares the meaning, because a note can
keep every phrase and still say the opposite. The check cannot prevent or undo
compaction, and it needs the original text.

The skill uses [uv](https://docs.astral.sh/uv/), or Python 3.10 or later, to
install [LangState 0.2.7](https://pypi.org/project/langstate/0.2.7/) from PyPI on
the first run. The lookup runs locally and calls no extra model. Your agent reads
both texts, so they go to your model provider.

### Recall a decision with Fidelis

The version depends on the client.

| Host | Marketplace plugin | MCP tools |
|---|---|---|
| Claude Code | [Fidelis 0.3.0](https://github.com/hermes-labs-ai/fidelis/tree/v0.3.0/claude-plugin) | four read, two write |
| Codex and GitHub Copilot CLI | [Fidelis 0.2.2](https://github.com/hermes-labs-ai/fidelis/tree/v0.2.2/claude-plugin) | four, all read-only |

The plugins need `uvx` on your PATH and a running local Fidelis service. The
PyPI package is `fidelis-memory`. The package named `fidelis` is another project.

Fidelis stores notes unencrypted on your machine. Recalled text enters the model
context and goes to your model provider. Use only notes you can share with it.

#### Claude Code: Fidelis 0.3.0

**Updating from 0.2.2 gives your agent two tools that write:** `fidelis_store`
saves a note, and `fidelis_correct` replaces one and keeps its history.

- **Permission:** Claude Code asks before each of the two by default. It does not
  ask if you allowed the whole Fidelis server (`mcp__plugin_fidelis_fidelis`) or
  bypass permissions. Check your rules before you update.
- **Automatic updates:** if you turned on auto-update for this marketplace,
  Claude Code can install 0.3.0 without the commands below.
- **Read-only use:** add these two lines to the `permissions` in your
  `~/.claude/settings.json`. They stop the plugin's write tools. They do not stop
  a shell command that you allow from writing to the service.

  ```json
  "deny": [
    "mcp__plugin_fidelis_fidelis__fidelis_store",
    "mcp__plugin_fidelis_fidelis__fidelis_correct"
  ]
  ```

- **Service still on 0.2.2:** `fidelis_store` writes to that store too.
  `fidelis_recall` works without record IDs. `fidelis_get`, `fidelis_recent` and
  `fidelis_correct` return errors until you upgrade the service.
- **Changed tools:** use `fidelis_recall` in place of `fidelis_query`.
  `fidelis_orient` is gone.
- **Existing store:** follow the [upgrade and rollback guide](https://github.com/hermes-labs-ai/fidelis/blob/v0.3.0/docs/releases/0.3.0.md#upgrade-and-rollback)
  before starting a 0.3.0 service on your data. For a fresh store,
  [start a local Fidelis 0.3.0 service](https://github.com/hermes-labs-ai/fidelis/tree/v0.3.0#set-up-a-persistent-installation).
- **One connection:** remove a Fidelis server you registered by hand first.
- **Custom port:** set the same `FIDELIS_PORT` for the service and Claude Code.

Add the Hermes Labs marketplace as shown above, then install Fidelis:

```bash
claude plugin install fidelis@hermes-labs
```

If it is already installed and auto-update is off, run both commands:

```bash
claude plugin marketplace update hermes-labs
claude plugin update fidelis@hermes-labs
```

Restart Claude Code and ask it to call `fidelis_health`. If the service is
unreachable, check the service and its port before interpreting any recall.
When the store has notes, use `fidelis_recall` to find a passage you know it
contains, and check the result against the original wording and record ID.
[0.3.0 tool reference](https://github.com/hermes-labs-ai/fidelis/blob/v0.3.0/docs/full-reference.md#mcp-contracts).

#### Codex and GitHub Copilot CLI: Fidelis 0.2.2 with read-only MCP tools

These two stay on 0.2.2. Codex can update a plugin by itself at the next session,
and with its default settings it does not ask before 0.3.0 writes a note. We have
not tested 0.3.0 in Copilot CLI. The 0.2.2 health, recall and query tools also
work with a 0.3.0 service.

Add the Hermes Labs marketplace for your host as shown above, then install
Fidelis once. Skip this step if you already connected the same MCP server
manually.

| Host | Terminal command |
|---|---|
| Codex | `codex plugin add fidelis@hermes-labs` |
| GitHub Copilot CLI | `copilot plugin install fidelis@hermes-labs-copilot` |

Restart the client and ask it to call `fidelis_health`. If the service is
unreachable, check the service and its port before interpreting any recall.
When the store has notes, ask `fidelis_query` for a phrase you know it contains.

The four MCP tools are read-only. The [workflow skill](https://github.com/hermes-labs-ai/fidelis/blob/v0.2.2/claude-plugin/skills/fidelis-memory/SKILL.md)
also describes separate HTTP writes. For recall alone, keep shell writes
disabled and ask the agent to use only the MCP tools.

Codex CLI 0.179.0 does not pass `FIDELIS_PORT` to the plugin, so the plugin uses
port 19420. For another port, register the server by hand.

#### Fidelis 0.3.0 by hand in Codex or Copilot CLI

Use this route in place of the plugin. Remove the plugin first, then upgrade the
service as described for Claude Code. Run the command from your Fidelis 0.3.0
Python environment:

| Host | Terminal command |
|---|---|
| Codex | `fidelis mcp install --client codex` |
| GitHub Copilot CLI | `fidelis mcp install --client copilot` |

By default, Codex does not ask before `fidelis_store` or `fidelis_correct` writes.
To be asked each time, add this line inside the `[mcp_servers.fidelis]` table in
`~/.codex/config.toml`, then restart Codex:

```toml
default_tools_approval_mode = "prompt"
```

This applies to the read tools as well. To leave out the write tools instead, use:

```toml
enabled_tools = ["fidelis_get", "fidelis_health", "fidelis_recall", "fidelis_recent"]
```

See the [Codex MCP settings](https://learn.chatgpt.com/docs/extend/mcp?surface=cli#other-configuration-options).

For a custom port in Codex, also add this with your port number:

```toml
[mcp_servers.fidelis.env]
FIDELIS_PORT = "PORT"
```

#### Factory Droid

Droid 1.33.0 reads the Claude catalog, so its plugin is 0.3.0 with the two write
tools. We have not tested whether Droid asks before a write or updates by itself.
Review its tool permissions first.

Check `droid mcp list` first. If Fidelis is already connected, skip this setup.
Droid uses the repository name as its marketplace key. Start with
`droid plugin marketplace list`. If another source owns `plugins`, stop here. If
the Hermes Labs source is absent and the key is free, run:

```bash
droid plugin marketplace add hermes-labs-ai/plugins
droid plugin marketplace list
```

Check that `plugins` points to `github:hermes-labs-ai/plugins`. The display
name is `hermes-labs`, but the install command uses the key:

```bash
droid plugin install fidelis@plugins
droid mcp list
```

Look for `fidelis` with six tools. The first launch can take time while
`uvx` prepares the environment. If the status is still `connecting`, check
again. The plugin includes the connection, so avoid adding a second server.

To register the server by hand [in Droid](https://docs.factory.com/harness/mcp)
instead of using the plugin, run this. For a custom port, add
`--env FIDELIS_PORT=PORT` with your numeric port.

```bash
droid mcp add fidelis "uvx --from fidelis-memory==0.3.0 fidelis mcp serve" --type stdio
```

### Updating the local LintLang plugin

The following steps apply to `lintlang@hermes-labs` only.
The Claude Code hook needs an installed LintLang 1.0.0 or newer. Check
`lintlang --version` before updating the plugin. If you use the 0.9.3 VS Code
extension, keep its Python environment on LintLang 0.9.1 until you update
that extension.

For Claude Code, refresh the marketplace, then update the installed plugin:

```bash
claude plugin marketplace update hermes-labs
claude plugin update lintlang@hermes-labs
```

Restart Claude Code to load the update.

For Codex, refresh the shared marketplace. Codex also updates the installed
LintLang plugin when its version advances:

```bash
codex plugin marketplace upgrade hermes-labs
```

### Block permanent deletes with Agent Trash Guard

[Agent Trash Guard 0.1.4](https://github.com/hermes-labs-ai/agent-trash-guard/tree/v0.1.4)
stops common shell deletes such as `rm`, `find -delete` and `git clean -f`, and
points your agent to a recoverable trash folder. It reads shell commands only and
does not replace a backup. It needs Python 3.

This catalog offers it for Claude Code and GitHub Copilot CLI. In Claude Code:

```bash
claude plugin marketplace add hermes-labs-ai/plugins
claude plugin install agent-trash-guard@hermes-labs
```

For Copilot CLI, add the marketplace as shown under [Install](#install) and install
`agent-trash-guard@hermes-labs-copilot`.

To check the guard, create a file you do not need and ask your agent to run `rm`
on it. The command should be blocked and the file should stay.

`claude-trash-guard@hermes-labs` is the older name for Claude Code. It keeps
working and has no skill. Install one of the two. With both, Claude Code still
blocks a delete once.

The Codex version of Agent Trash Guard is not in this catalog yet. It follows with
its next release. If you use it, keep your current marketplace for now.

#### If you added `hermes-labs` from another repository

Claude Code accepts the name `hermes-labs` from one address. If adding this
catalog fails with `Cannot add marketplace "hermes-labs"`, close your Claude Code
sessions and do both steps, one right after the other:

1. In `~/.claude/settings.json`, find `hermes-labs` under
   `extraKnownMarketplaces`. Note its old `source`, then replace the whole
   `source` object with this one:

   ```json
   "source": { "source": "github", "repo": "hermes-labs-ai/plugins" }
   ```

2. Run `claude plugin marketplace add hermes-labs-ai/plugins`.

If you do not have the plugin yet, also run
`claude plugin install agent-trash-guard@hermes-labs`.

**Between the two steps your `hermes-labs` plugins do not load, so deletes are not
blocked.** After step 2 succeeds, `agent-trash-guard` blocks again without a new install.
`claude plugin list` should show it as enabled. A note there about marketplace
changes that are not applied is harmless for 0.1.4.

If step 2 fails, put the old `source` object back before you open Claude Code again.
Before you go on working, check the guard with a file you do not need, as described
above.

Do not remove the marketplace in Claude Code for this. That uninstalls its plugins.

### Screen prompts in Claude Code with Little Canary

Follow the [Little Canary 0.6.0 service setup](https://github.com/hermes-labs-ai/little-canary/tree/v0.6.0/plugins/claude-code#set-up)
through `little-canary serve --mode advisory` and leave the service running.
The hook sends the submitted prompt to the local service. In advisory mode,
a flagged prompt continues with a warning. Tool calls and results are outside
the hook's coverage.

Choose one marketplace source. This catalog and the product repository both
use the name `hermes-labs`. If you use the product repository, follow its guide
instead. If you already added this catalog, skip the first command.

```bash
claude plugin marketplace add hermes-labs-ai/plugins
claude plugin install little-canary@hermes-labs
```

To update an existing installation from this catalog, run these commands instead.

```bash
claude plugin marketplace update hermes-labs
claude plugin update little-canary@hermes-labs
```

Restart Claude Code. Look for `little-canary@hermes-labs` in `claude plugin list`
and `UserPromptSubmit` in `/hooks`. These checks show registration. They do
not confirm that the service evaluated a prompt.

The same hook also installs in Codex, with the same local service running:

```bash
codex plugin marketplace add hermes-labs-ai/plugins
codex plugin add little-canary@hermes-labs
```

Start Codex, open `/hooks` and trust the hook. Until then Codex screens nothing, and
`codex exec` does not mention it.

### Migrating an existing Copilot marketplace

Run `copilot plugin list` and record the plugins installed from
`hermes-labs-copilot`. Uninstall those entries with
`copilot plugin uninstall PLUGIN@hermes-labs-copilot`, then switch the source:

```bash
copilot plugin marketplace remove hermes-labs-copilot
copilot plugin marketplace add hermes-labs-ai/plugins
```

Reinstall the recorded entries that appear in the catalog using `copilot plugin install
PLUGIN@hermes-labs-copilot`. Replace the historical `claude-trash-guard` name
with `agent-trash-guard`, which supplies the native Copilot hook. LintLang and
Agent Signage also resolve to native Copilot packages in this catalog. For Little
Canary, use the [Claude Code hook](#screen-prompts-in-claude-code-with-little-canary)
with the separately installed local service.

GitHub documents the [marketplace registration and removal commands](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/plugins-finding-installing).

## Share one skill with a team

Use a [Microsoft APM recipe](examples/apm-team-skills/README.md) to restore
one pinned skill for both Claude Code and Codex from a project lockfile.
Choose SuperSearch, Hermes Blind, Hermes Rubric or LangState. The product
CLI is a separate install.

## Skillshare

Use the [Hermes Labs Skillshare hub](https://raw.githubusercontent.com/hermes-labs-ai/plugins/main/skillshare-hub.json)
to find on-demand skills. With [Skillshare 0.39.0](https://github.com/runkids/skillshare/releases/tag/v0.39.0),
search the hub before installing anything.

```bash
skillshare search --hub https://raw.githubusercontent.com/hermes-labs-ai/plugins/main/skillshare-hub.json
```

| Task | Skill | What you need |
| --- | --- | --- |
| Find an empty tool description | `lintlang` | LintLang 1.0.1 |
| Replay two recorded screening decisions | `little-canary` | Little Canary 0.5.1, the replay pin |
| Distinguish an empty search from a failed provider | `supersearch` | SuperSearch 0.15.1 and a saved receipt. Live queries go to public providers. |
| Recover a first request | `hermes-blind` | Hermes Blind 0.5.2 and a local Claude Code or Codex log. Verify the text against the original. |
| Render a saved assessment with citations | `hermes-rubric` | Hermes Rubric 1.3.3 and assessment JSON. New scoring requires a model backend. |

Skillshare installs the instructions. Install the matching CLI separately
or use the skill's [uv](https://docs.astral.sh/uv/) route where available.
The separate CLI checks used Python 3.12. Choose the install lines you need.

In a fresh project, configure Codex and Claude Code as project targets. If
only one host is needed, pass `--targets codex` or `--targets claude`.

```bash
skillshare init -p --targets codex,claude
skillshare install -p --yes -T high https://github.com/hermes-labs-ai/lintlang/tree/5bea0a6b6bdf3d51d8a20bc4d8b78c8e7706c888/skills/lintlang
skillshare install -p --yes -T high https://github.com/hermes-labs-ai/little-canary/tree/cdd4c1b672aa02c2db6487318b0bed620866558c/skills/little-canary
skillshare install -p --yes -T high https://github.com/hermes-labs-ai/supersearch/tree/83df538bd2a183bc19189b70067c48ec883f1f2a/skills/supersearch
skillshare install -p --yes -T high https://github.com/hermes-labs-ai/hermes-blind/tree/5be7dfa9651e84141ba169b027c45ff9547ef85a/skills/hermes-blind
skillshare install -p --yes -T high https://github.com/hermes-labs-ai/hermes-rubric/tree/9376f4b0c2a31dcc9f80fda154243c8e4ac1428f/skills/hermes-rubric
skillshare audit -p -T high
skillshare sync -p
```

The install URLs pin the hub's skill files by commit. To try the first two skills, use the
released [LintLang 1.0.1](https://pypi.org/project/lintlang/1.0.1/) and
[Little Canary 0.5.1](https://pypi.org/project/little-canary/0.5.1/) CLIs. The
first run may fetch these packages. The scan and replay run locally without
model calls or API credentials.

Paste the following prompt into a new session in that project.

```text
Use the installed lintlang and little-canary skills for a synthetic check.
Run LintLang's documented no-checkout smoke test with the empty process_ticket
tool description. Then run Little Canary's packaged offline analyzer replay.
Report LintLang's exit code and finding IDs, plus Little Canary's replay
result and routing verdicts. Limit the checks to the supplied synthetic
inputs and the local CLI commands for those examples.
```

Expect LintLang to exit `1` with `H1.1` on the seeded input and Little Canary
to report `REPLAY VERIFIED`, with `PASS` for the clean case and `BLOCK` for
the recorded contrast. These are checks of the supplied examples.

To remove the first two skills, confirm the uninstall when prompted
and then sync the change to both hosts.

```bash
skillshare uninstall -p lintlang little-canary
skillshare sync -p
```

Substitute the names of any other skills you installed to remove them too.

## Qlty

Opt in to
[LintLang 1.0.1](https://github.com/hermes-labs-ai/lintlang/releases/tag/v1.0.1)
with Qlty 0.680.0. The checkout below pins the driver. The `version` setting
selects the scanner.

**Upgrading from 0.10.0?** Findings can change. Compare results on the same
files before using the check to block merges. See the
[1.0 upgrade notes](https://github.com/hermes-labs-ai/lintlang/releases/tag/v1.0.0).
In an existing checkout, replace the clone command below with
`git -C .qlty/hermes-plugins fetch origin`. Run the checkout command to update
the driver too, so `qlty plugins upgrade lintlang` keeps the new scanner.
Update your existing `version` to `1.0.1` and rerun the checks.

For a new installation, start from your project root.

```bash
git clone https://github.com/hermes-labs-ai/plugins .qlty/hermes-plugins
git -C .qlty/hermes-plugins checkout --detach 993e16f65311d7f69efad705e1e61d82106873f6
printf '\n.qlty/hermes-plugins/\n' >> .gitignore
(cd .qlty/hermes-plugins && pwd)
```

Add both entries to an existing `.qlty/qlty.toml`, using the path the last
command printed as `directory`:

```toml
[[source]]
name = "hermes"
directory = '/absolute/path/to/your-project/.qlty/hermes-plugins'

[[plugin]]
name = "lintlang"
version = "1.0.1"
```

```bash
qlty sources fetch
qlty check --all --filter=lintlang
```

The path must be absolute: Qlty 0.680.0 crashes on a relative one. Each machine
or CI job therefore needs the same checkout and its own path.

Qlty installs the pinned Python package and reads its SARIF findings. This
[plugin](qlty/linters/lintlang/plugin.toml) selects recognized
agent-instruction filenames, including `AGENTS.md`, `SKILL.md`, `.mcp.json`,
`.windsurfrules` and `.md` files under `.kiro/steering/` or `.claude/agents/`.
For a file outside these globs, run `lintlang scan PATH` directly.

With the setup above, Qlty exits 1 for findings. Malformed YAML or duplicate
keys in `SKILL.md` front matter can stop the batch. Qlty exits 3 and may show only
`LintLang exited with status 1`. Run `lintlang scan PATH` with LintLang 1.0.1
on the affected directory to locate the file, line and column. Fix the YAML
and rerun Qlty.

The driver reports an error if a scan with no findings could not inspect
some content. LintLang also errors when none of the selected files holds
agent-facing content. This can happen when a change touches only an MCP
client config such as
`{"mcpServers": {...}}`. Exclude such files in `.qlty/qlty.toml`:

```toml
[[exclude]]
plugins = ["lintlang"]
file_patterns = ["**/.mcp.json"]
```

When other selected files are inspected, LintLang skips such a file and Qlty
does not show the skip.

Qlty 0.680.0 compares SARIF locations to literal filenames. The driver
decodes the scanner's URI paths once for Qlty so findings stay attached to
the right file, including when `a b` and `a%20b` both exist.

## Antigravity

Use the Hermes tools you already have in Gemini CLI with Google's native
`agy plugin import gemini` route, or install an existing portable skill package.
See the [Antigravity guide](docs/antigravity.md) to choose a tool and bring across
its skills or MCP connection. Hook-based guardrails require a host-specific
adapter; the guide identifies those separately.

## Native host adapters

One catalog can distribute plugins across hosts, but their runtime APIs differ.
Use the existing MCP connection for shared tool access wherever a host supports
MCP. Features such as prompt-time recall or event hooks may need a small native
adapter. Keep that bridge here, while the product's service and logic stay in
the product repository. This avoids a separate repository per integration and
keeps product repositories free of host packaging.

The reusable layout is `adapters/<host>/<plugin>/`, containing the host's native
manifest, adapter, README, license, and integration tests. Add a `nativeAdapters`
row to `catalog.json` for discovery. These rows are independent of marketplace
entries and do not claim compatibility with other hosts. Validate with the
host's native validator and test against its real API before publishing.

### Loki

[Fidelis for Loki](adapters/loki/fidelis/) connects Loki's `MemoryProvider` API
to the existing local Fidelis HTTP service. It adds no plugin dependencies.

```bash
loki plugins install hermes-labs-ai/plugins/adapters/loki/fidelis
loki memory setup
```

Select `fidelis` in setup, then restart Loki. Add `--ref <full-plugins-commit-SHA>`
to the install command for an immutable pin. This is Loki's native subdirectory
install route; it remains a custom source rather than an entry in Loki's curated
catalog. Other tools can use the same adapter layout with their own host API.

## Capability language

The catalog records capability type and compatibility separately:

- `skill` means an on-demand workflow is available to a host.
- `mcp` means an MCP server connection is packaged.
- `hook` means a host event interceptor exists.
- `verified` means the capability has host-specific evidence. For Claude that
  evidence is a pilot-proof receipt for the exact pinned commit, enforced by
  `verify`. For Codex it rests on earlier manual checks, because no receipt can
  exist yet; see Runtime certification below.
- `listed-unverified` preserves an existing install route without claiming a
  completed runtime certification.
- `unsupported` keeps the entry out of that host manifest.

When a product needs different native package roots on different hosts, the
catalog can use separate rows with the same plugin ID and disjoint targets.
LintLang keeps the `lintlang` install name while Claude Code and Copilot CLI
resolve to their respective integration directories; no product files are
copied into this catalog.

Agent Trash Guard installs as `agent-trash-guard` in Claude Code. The older
`claude-trash-guard` name stays for existing Claude Code users.
Copilot CLI installs `agent-trash-guard@hermes-labs-copilot` from the product
repository's root Agent Plugins bundle, which includes its native Copilot hook
and recoverable-deletion skill. The Claude hook is not used as a Copilot hook.

Fidelis installs 0.3.0 in Claude Code and 0.2.2 in Codex and Copilot CLI.
The 0.2.2 MCP tools only read. Its skill describes separate shell writes.

Agent Signage also keeps one install name across hosts. Copilot CLI resolves
`agent-signage` to its native post-tool hook package, which adds context after
supported file operations; Claude Code keeps its existing pre-tool bundle.

A loaded skill does not prove that an MCP server connected. A connected MCP
server does not prove that a hook intercepted an event. An input-screening
hook does not block arbitrary output tool execution.

## Runtime certification

`verify.mjs` checks identifiers, pins and generated output, none of which can
tell you what a host actually loads. The pilot proof pack supplies that half:

```bash
node scripts/pilot-proof.mjs --host claude
```

For every entry targeting the host it adds the pushed marketplace branch over
public HTTPS, verifies the cloned marketplace HEAD is the exact commit being
certified, installs the entry, reads back the component inventory the host
loaded, compares it against the declared capabilities, uninstalls, and finally
restores the marketplace and plugin list
to their pre-run state. Certification refuses to start if the `hermes-labs`
marketplace or any target plugin is already present, and it refuses to replace
the canonical receipt unless the full run passes with successful state reads,
no unresolved checks, and verified restoration. The receipt records each host
command with its exit status, so a run that failed to clean up is visible
rather than silent.

`verify` then refuses any entry marked `verified` for a **certifiable** host
unless the committed receipt has a passing result for the same commit and
version. Bumping a pin without re-certifying fails; downgrading the entry to
`listed-unverified` is the other legitimate way to clear it. The check reads
the committed receipt, so it still runs in CI, where no agent host CLI is
installed.

Claude is currently the only certifiable host, and this is the honest state of
the other two:

| Host | Certifiable | What `verified` rests on today |
|---|---|---|
| Claude Code | yes | `evidence/pilot-proof-claude.json`, enforced by `verify` |
| Codex | no | earlier manual checks, not receipt-backed and not gated |
| GitHub Copilot CLI | no | direct CLI plugin and skill readback for verified skill entries; the pilot-proof pack does not yet automate this |

Codex and Copilot also install pinned sources, but neither host has the
complete component inventory readback required by `pilot-proof.mjs`. Copilot's
`skill list` can verify an installed skill, but it does not certify a hook.
The pilot-proof pack refuses those hosts rather than imply evidence for every
declared capability. Earlier manual checks covered five Codex entries when the pack arrived.
The catalog now reports these counts by host.

<!-- distribution:start -->
- Claude Code — 18 listed, 9 marked `verified`
- Codex — 13 listed, 3 marked `verified`
- GitHub Copilot CLI — 15 listed, 2 marked `verified`
- [Skillshare hub](https://raw.githubusercontent.com/hermes-labs-ai/plugins/main/skillshare-hub.json) — 5 individually installable skills. Check each pinned source before installation.
<!-- distribution:end -->

Extending coverage
means adding a host to `CERTIFIED_HOSTS` once a readback exists.

Two further limits are deliberate. `claude plugin details` reports slash
commands inside its `Skills` bucket, so `skill` and `command` are separated
from the installed plugin tree rather than from the inventory. And the pack
probes only `skill`, `mcp`, `hook` and `command`; an entry declaring a
schema-legal capability with no probe, such as `agent` or `lsp`, is failed
rather than passed by omission.

## Build and verify

Node.js 20 or newer is sufficient; there are no package dependencies.

```bash
npm run generate
npm test
npm run verify
npm run verify:network
claude plugin validate .claude-plugin/marketplace.json --strict
```

`verify:network` fetches every upstream plugin manifest at the exact 40-character
commit recorded in `catalog.json` and checks its name and version. The normal
verifier is offline and fails if generated files drift from the catalog.

## Adding or updating an entry

1. Complete and review the product change in its product repository.
2. Record the immutable commit, released version, plugin root, capabilities,
   and host-specific compatibility in `catalog.json`.
3. For a new ID, add its task and limits in `scripts/task-chooser.mjs`.
   For a new or updated Skillshare source, review the upstream `SKILL.md`
   and record the URL and SHA-256 of its exact bytes in
   `evidence/skillshare-digests.json`.
4. Run `npm run generate`. Review the changes to the three manifests,
   `README.md`, `llms.txt` and `skillshare-hub.json`.
5. Commit and push the inputs and generated changes together, then
   re-run `node scripts/pilot-proof.mjs --host claude` when the entry claims a
   `verified` host. The runner adds the pushed branch and refuses certification
   unless Claude's local marketplace clone resolves to that exact commit.
6. Run the checks above and include any updated receipt in the same PR.

Keep native adapters limited to host translation; do not copy product services
or core implementations into this repository. Never replace a commit pin
with a moving branch-only reference, or mark a host `verified` based only on
manifest parsing.
