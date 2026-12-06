# claude-rules

Rules for Claude Code that every project shares, plus optional stack bundles. Each project copies the ones it uses into its own `.claude/rules/`, so cloud and CI sessions get them and the project's repo shows them.

## Layers
1. **Shared rules** (`rules/`): workflow and hygiene that apply everywhere: ship via PR, branch hygiene, public-repo hygiene, no hardcoded config, tests with every change, deferring work, delegating, subagent models, the GitHub CLI, shell simplicity, PR feedback.
2. **Bundles** (`bundles/<name>/`): rules for a stack, taken only by projects that use it (`postgres`, `hub-ui`).
3. **Project rules**: stay in the project's own `.claude/rules/`. The shared rules defer to these by name:
   - `project-checks.md`: what to run before a PR.
   - `repo-data.md`: what is private in this project and where its settings live.
   - `worktree-setup.md`: which env files to copy into a new worktree.
4. **Personal** (`~/.claude/rules/`): about you, not about a project. Not shared.

## Use
A project lists what it takes in `.claude/shared-rules.json`:

```json
{ "source": "~/git/codyaray/claude-rules", "rules": ["ship-via-pr", "branch-hygiene"], "bundles": ["postgres"] }
```

```
node ~/git/codyaray/claude-rules/scripts/sync.mjs <project>          # copy into <project>/.claude/rules/
node ~/git/codyaray/claude-rules/scripts/sync.mjs <project> --check  # report drift, change nothing
```

Edit a shared rule here, then sync. Don't edit the copies in a project: the check flags them. A rule a project needs to change becomes a project rule under a different name.

## Adding a rule
Write it with no project names in it. If it needs project facts (a command, a path), refer to the project rule that holds them. Copy first: a rule moves here once a second project uses it.
