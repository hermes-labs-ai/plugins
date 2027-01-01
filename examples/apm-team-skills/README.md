# Share one skill with a Claude Code and Codex team

Pick the task your project needs. Each pair of files pins one upstream skill
for both tools using [Microsoft Agent Package Manager](https://microsoft.github.io/apm/reference/cli/install/)
(APM CLI 1.0.2).

| Task | Manifest | Lockfile | Separate Python package used in the example |
| --- | --- | --- | --- |
| Check which search providers responded | [SuperSearch](supersearch/apm.yml) | [Lock](supersearch/apm.lock.yaml) | `hermes-supersearch==0.15.1` |
| Recover the first request from a session | [Hermes Blind](hermes-blind/apm.yml) | [Lock](hermes-blind/apm.lock.yaml) | `hermes-blind==0.5.2` |
| Read the evidence behind a saved score | [Hermes Rubric](hermes-rubric/apm.yml) | [Lock](hermes-rubric/apm.lock.yaml) | `hermes-rubric==1.3.3` |
| Check what a handoff left out | [LangState](langstate-handoff/apm.yml) | [Lock](langstate-handoff/apm.lock.yaml) | `langstate==0.2.7` |

## Restore a clean project

Copy **one row's** `apm.yml` and `apm.lock.yaml` into an empty project root.
Review the commit and source path in the manifest. From that root, with
network access to GitHub, run

```sh
apm install --frozen
apm audit --ci
```

Check for `SKILL.md` and `LICENSE` under both `.claude/skills/<name>/` and
`.agents/skills/<name>/`. Use the recipe directory name for `<name>`,
including `langstate-handoff`. Commit the pair so teammates can repeat the
restore. Skip the local `apm_modules/` cache.

Already have a manifest? Keep it. Add just the chosen dependency from
the recipe to your existing `dependencies.apm` list. Review your targets,
run `apm install` and inspect the lockfile diff before committing. Each
recipe adds one skill with its license. No hooks, service connections or
global installs are required. APM does not install the product CLI or
guarantee an agent will choose a skill.

## Try the installed instructions

Read the installed skill first. Install only the matching Python package
from the table in a separate environment. The following checks use local
inputs and need no model or API key.

- **SuperSearch.** For a saved search receipt, use the skill's help check
  before running `supersearch receipt-coverage receipt.json`. A completed
  provider with zero results differs from a failed provider. If the check
  fails, stop. A live search would send the query to public providers.
- **Hermes Blind.** In a disposable directory, try this synthetic Claude
  Code log. Check that `recovery.md` retains “Keep it local.” Use an
  explicit path and verify the first message against the original before
  reusing it.

  ```sh
  printf '%s\n' '{"type":"user","message":{"role":"user","content":"Test the invoice export. Keep it local."}}' > synthetic.jsonl
  hermes-blind apply --session synthetic.jsonl --format auto --anchor-mode full --turn 2 --out recovery.md
  ```

- **Hermes Rubric.** Save the [scripted pickup assessment](https://raw.githubusercontent.com/hermes-labs-ai/hermes-rubric/9376f4b0c2a31dcc9f80fda154243c8e4ac1428f/examples/junit/fixtures/complete.json)
  as `result.json`. Run `hermes-rubric render result.json`. Look for
  77 of 77 bytes inspected and the pickup confirmation behind the score.
  Rendering reads an existing assessment. New scoring needs a backend.
- **LangState.** Follow the installed skill's check with “Ship 5 kits
  with tracking.” as the original and “Ship 5 kits.” as the handoff.
  Check the phrases `5 kits` and `with tracking`. The latter should
  appear in `dropped`. Compare meaning separately. Literal matches can
  survive a reversed condition.

## Check a teammate's checkout

For a fresh clone with just the manifest and lockfile, follow
[Restore a clean project](#restore-a-clean-project) first.

If the skills are already installed, run `apm audit --ci` **before** reinstalling. A changed managed file
should fail the audit and leave the lockfile intact. Review the change
and preserve the edited file outside the managed directory before
restoring. Run `apm install --frozen` and then `apm audit --ci` again.
If the manifest or lockfile itself changed unexpectedly, stop and
reconcile the pair with the reviewed project revision first.
