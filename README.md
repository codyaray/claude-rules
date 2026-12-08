# dev-kit

What every project shares: a standard setup, rules for Claude Code, and optional stack bundles. Each project holds its own copy, so cloud and CI sessions get it and the project's repo shows it.

## Layers
0. **Standard setup** (`base/`): copied into every project that has a manifest. Archiving a Paseo worktree prunes its finished branches and agent worktrees: two scripts in `scripts/` (run by `node`, 24 or later) and the `teardown` in `paseo.json`. The `setup` in `paseo.json` stays the project's own.
   It also carries branch protection and auto-merge: `scripts/github-config.ts` applies them (`diff`, then `push`, as a repo admin), with the project's `config/github.json` holding the switch (`protect`: `"auto"` protects public repos only, or `true`/`false`) and the required checks. `.github/workflows/auto-merge.yml` merges a PR once those pass; it needs a `GH_TOKEN_AUTO_MERGE` secret and does nothing on a branch with no required checks.
   And env values: `node scripts/env-sync.ts github|vercel|vault` sends them from `.env.shared`, `.env.preview` and `.env.prod` to the destinations declared in `config/env-vars.ts` (`GH_TOKEN_AUTO_MERGE` is already declared). `--dry-run` shows what it would write.
1. **Shared rules** (`rules/`): workflow and hygiene that apply everywhere: ship via PR, branch hygiene, public-repo hygiene, no hardcoded config, tests with every change, deferring work, delegating, subagent models, the GitHub CLI, shell simplicity, PR feedback.
2. **Bundles** (`bundles/<name>/`): rules for a stack, taken only by projects that use it (`postgres`, `nextjs`, `ui-conventions`). `ui-conventions` (tooltips, keyboard shortcuts) assumes the components, registry and guard tests its rules name, so take it only in a project that has them or is copying them in.
   **Kits** (`kits/<name>/`): files a project opts into, laid out as they sit in the project. `coverage` is the test gate: a CI workflow and a report script, with the numbers in the project's `config/coverage.json`. It needs pnpm, `typecheck` and `test:coverage` scripts, and a v8 or istanbul `coverage/unit/coverage-final.json`.
3. **Project rules**: stay in the project's own `.claude/rules/`. The shared rules defer to these by name:
   - `project-checks.md`: what to run before a PR.
   - `project-testing.md`: what this app must test, and its helpers. It adds to the shared and bundle testing rules.
   - `repo-data.md`: what is private in this project and where its settings live.
   - `worktree-setup.md`: which env files to copy into a new worktree.
4. **Personal** (`~/.claude/rules/`): about you, not about a project. Not shared.

## Use
A project lists what it takes in `.claude/shared-rules.json`:

```json
{ "source": "~/git/codyaray/dev-kit", "rules": ["ship-via-pr", "branch-hygiene"], "bundles": ["postgres"], "kits": ["coverage"] }
```

```
node ~/git/codyaray/dev-kit/scripts/sync.mjs <project>          # copy into <project>
node ~/git/codyaray/dev-kit/scripts/sync.mjs <project> --check  # report drift, change nothing
```

Edit a shared file here. Each project's `Sync dev-kit` workflow picks it up daily (or on demand: `gh workflow run dev-kit-sync.yml`) and opens a PR: rule-only updates merge by themselves, anything else waits as a draft for review. A project needs the manifest, one manual sync to install the workflow, and the `GH_TOKEN_AUTO_MERGE` secret. Don't edit the copies in a project: the check flags them. A rule a project needs to change becomes a project rule under a different name.

## Adding a rule
Write it with no project names in it. If it needs project facts (a command, a path), refer to the project rule that holds them. Copy first: a rule moves here once a second project uses it.

## Test
```
node --test tests/*.test.mjs
```

## This repo
dev-kit takes its own standard setup (`.claude/shared-rules.json`), so the root `scripts/`, `.github/workflows/auto-merge.yml`, `paseo.json` and `.claude/rules/` hold copies of what is under `base/` and `rules/`. Edit the source, then run `node scripts/sync.mjs .`.
