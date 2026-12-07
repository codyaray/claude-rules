import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");

function project(paseo, manifest = {}) {
  const dir = mkdtempSync(join(tmpdir(), "sync-"));
  mkdirSync(join(dir, ".claude"));
  writeFileSync(join(dir, ".claude", "shared-rules.json"), JSON.stringify(manifest));
  if (paseo) writeFileSync(join(dir, "paseo.json"), JSON.stringify(paseo));
  return dir;
}
const sync = (dir, ...args) =>
  spawnSync("node", [join(root, "scripts", "sync.mjs"), dir, ...args], { encoding: "utf8", env: { ...process.env, DEV_KIT_SOURCE: root } });
const read = (dir) => JSON.parse(readFileSync(join(dir, "paseo.json"), "utf8"));

test("a project with an empty manifest gets the cleanup scripts and teardown", () => {
  const dir = project();
  assert.equal(sync(dir).status, 0);
  assert.ok(existsSync(join(dir, "scripts", "prune-branches.ts")));
  assert.ok(existsSync(join(dir, "scripts", "worktree-teardown.ts")));
  assert.ok(existsSync(join(dir, "scripts", "github-config.ts")));
  assert.ok(existsSync(join(dir, "scripts", "env-sync.ts")));
  assert.ok(existsSync(join(dir, ".github", "workflows", "auto-merge.yml")));
  assert.ok(read(dir).worktree.teardown.length > 0);
  assert.equal(sync(dir, "--check").status, 0);
});

test("the project's own setup is kept and its teardown replaced", () => {
  const dir = project({ worktree: { setup: ["make deps"], teardown: ["old"] } });
  sync(dir);
  assert.deepEqual(read(dir).worktree.setup, ["make deps"]);
  assert.ok(!read(dir).worktree.teardown.includes("old"));
});

test("--check reports drift and writes nothing", () => {
  const dir = project();
  assert.equal(sync(dir, "--check").status, 1);
  assert.ok(!existsSync(join(dir, "paseo.json")));
});

test("a kit's files land at the same paths in the project", () => {
  const dir = project(undefined, { kits: ["coverage"] });
  assert.equal(sync(dir).status, 0);
  assert.ok(existsSync(join(dir, "scripts", "coverage-report.ts")));
  assert.ok(existsSync(join(dir, ".github", "workflows", "test.yml")));
  assert.equal(sync(dir, "--check").status, 0);
});
