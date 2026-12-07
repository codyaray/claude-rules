import assert from "node:assert/strict";
import { test } from "node:test";
import { branchesFromReflog, planPrune } from "../base/scripts/prune-branches.ts";
import { IDLE_HOURS, decideSweep, isAgentWorktree, isOwnStack, parseProjectId } from "../base/scripts/worktree-teardown.ts";

const pull = (headRefName, headRefOid, state) => ({ headRefName, headRefOid, state });

test("prunes merged and contained branches, keeps anything with work of its own", () => {
  const branches = ["merged", "contained", "followed-up", "open", "unmerged", "main"].map((name) => ({ name, sha: "new" }));
  const pulls = [pull("merged", "new", "MERGED"), pull("followed-up", "old", "MERGED"), pull("open", "new", "OPEN")];
  const plan = planPrune(branches, pulls, new Set(["main"]), new Set(["contained", "main"]));
  assert.deepEqual(plan.remove.map((b) => b.name), ["merged", "contained"]);
});

test("finds the branches a worktree has been on, including renames", () => {
  const names = branchesFromReflog(["checkout: moving from one to two", "Branch: renamed refs/heads/two to refs/heads/three", "commit: x"]);
  assert.deepEqual([...names], ["one", "two", "three"]);
});

test("sweeps only finished agent worktrees", () => {
  const done = { path: "/repo/.claude/worktrees/agent-a1", lock: null, dirty: false, idleMs: (IDLE_HOURS + 1) * 3_600_000 };
  const dead = () => false;
  assert.equal(decideSweep(done, dead).remove, true);
  assert.equal(decideSweep({ ...done, dirty: true }, dead).remove, false);
  assert.equal(decideSweep({ ...done, idleMs: 0 }, dead).remove, false);
  assert.equal(decideSweep({ ...done, lock: "claude agent a1 (pid 1 start x)" }, () => true).remove, false);
  assert.equal(isAgentWorktree("/home/.paseo/worktrees/x/agent-like"), false);
});

test("never stops the shared Supabase stack", () => {
  const id = parseProjectId('# project_id = "no"\nproject_id = "app"\n');
  assert.equal(id, "app");
  assert.equal(isOwnStack(id, "app"), false);
  assert.equal(isOwnStack("app-side", "app"), true);
});
