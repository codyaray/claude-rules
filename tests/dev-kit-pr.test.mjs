import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { needsReview } from "../base/scripts/dev-kit-pr.ts";

const script = resolve(import.meta.dirname, "..", "base", "scripts", "dev-kit-pr.ts");

function git(cwd, ...args) {
  const res = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], { cwd, encoding: "utf8" });
  assert.equal(res.status, 0, res.stderr);
  return res.stdout;
}

/** A clone with a real remote, a patch that changes `file`, and a fake `gh` that reports `pulls` and logs its calls. */
function scenario(file, pulls = []) {
  const root = mkdtempSync(join(tmpdir(), "kit-"));
  const origin = join(root, "origin.git");
  const work = join(root, "work");
  git(root, "init", "--quiet", "--bare", "-b", "main", origin);
  git(root, "clone", "--quiet", origin, work);
  git(work, "commit", "--quiet", "--allow-empty", "-m", "start");
  git(work, "push", "--quiet", "origin", "HEAD:main");
  mkdirSync(dirname(join(work, file)), { recursive: true });
  writeFileSync(join(work, file), "new\n");
  git(work, "add", "--all");
  const patch = join(root, "sync.patch");
  writeFileSync(patch, git(work, "diff", "--cached", "--binary"));
  git(work, "reset", "--quiet", "--hard");

  const log = join(root, "gh.log");
  writeFileSync(join(root, "gh"), `#!/bin/sh\necho "$1 $2 $*" >> "${log}"\nif [ "$2" = "list" ]; then echo '${JSON.stringify(pulls)}'; fi\n`);
  chmodSync(join(root, "gh"), 0o755);
  const env = { ...process.env, PATH: `${root}${delimiter}${process.env.PATH}`, GIT_AUTHOR_NAME: "t", GIT_COMMITTER_NAME: "t" };
  const run = () => spawnSync("node", [script, patch], { cwd: work, env, encoding: "utf8" });
  return { work, origin, run, calls: () => (existsSync(log) ? readFileSync(log, "utf8") : "") };
}

test("only a change made entirely of rules skips review", () => {
  assert.equal(needsReview([".claude/rules/a.md"]), false);
  assert.equal(needsReview([".claude/rules/a.md", "scripts/a.ts"]), true);
  assert.equal(needsReview([".github/workflows/a.yml"]), true);
});

test("opens a ready pull request for rules and a draft for scripts", () => {
  for (const [file, draft] of [[".claude/rules/a.md", false], ["scripts/a.ts", true]]) {
    const s = scenario(file);
    const res = s.run();
    assert.equal(res.status, 0, res.stderr);
    assert.match(git(s.origin, "show", `dev-kit-sync:${file}`), /new/);
    const create = s.calls().split("\n").find((line) => line.startsWith("pr create"));
    assert.ok(create);
    assert.equal(/ --draft$/m.test(s.calls()), draft);
  }
});

test("holds an open pull request before pushing code to it", () => {
  const s = scenario("scripts/a.ts", [{ number: 7, state: "OPEN", isDraft: false }]);
  assert.equal(s.run().status, 0);
  assert.match(s.calls(), /^pr merge .*--disable-auto$/m);
  assert.match(s.calls(), /^pr ready .*--undo$/m);
  assert.ok(!/^pr create/m.test(s.calls()));
});

test("does not reopen a closed pull request for the same content", () => {
  const s = scenario(".claude/rules/a.md", [{ number: 7, state: "CLOSED", isDraft: false }]);
  git(s.work, "switch", "--quiet", "-c", "dev-kit-sync");
  mkdirSync(join(s.work, ".claude/rules"), { recursive: true });
  writeFileSync(join(s.work, ".claude/rules/a.md"), "new\n");
  git(s.work, "add", "--all");
  git(s.work, "commit", "--quiet", "-m", "x");
  git(s.work, "push", "--quiet", "origin", "dev-kit-sync");
  git(s.work, "switch", "--quiet", "--detach", "origin/main");
  const res = s.run();
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stdout, /already has this update/);
  assert.ok(!/^pr create/m.test(s.calls()));
});
