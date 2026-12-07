import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join, resolve } from "node:path";
import { test } from "node:test";
import { declarations, loadEnv, parseArgs, plan, vaultSql } from "../base/scripts/env-sync.ts";

const script = resolve(import.meta.dirname, "..", "base", "scripts", "env-sync.ts");
const temp = () => mkdtempSync(join(tmpdir(), "env-"));

test("refuses anything it doesn't understand instead of syncing everything", () => {
  for (const argv of [[], ["github", "--olny=A"], ["github", "--only"], ["github", "--target=preview"], ["vercel", "--target=dev"]]) {
    assert.throws(() => parseArgs(argv), argv.join(" "));
  }
  assert.throws(() => plan(declarations([]), parseArgs(["github", "--only=NOPE"])));
});

test("the auto-merge token goes to Actions and Dependabot without any project config", () => {
  const steps = plan(declarations([]), parseArgs(["github"]));
  assert.deepEqual(steps.map((s) => [s.variable.name, s.destination.kind]), [
    ["GH_TOKEN_AUTO_MERGE", "github"],
    ["GH_TOKEN_AUTO_MERGE", "github-dependabot"],
  ]);
});

test("rejects a public variable marked secret and a name declared twice", () => {
  const spec = { name: "NEXT_PUBLIC_X", type: "secret", destinations: [] };
  assert.throws(() => declarations([spec]));
  assert.throws(() => declarations([{ ...spec, name: "A" }, { ...spec, name: "A" }]));
});

test("the target file overrides shared values, and an empty override does not", () => {
  const dir = temp();
  writeFileSync(join(dir, ".env.shared"), "A=shared\nB=shared\n");
  writeFileSync(join(dir, ".env.prod"), "A=prod\nB=\n");
  assert.deepEqual(loadEnv("production", [dir]), { A: "prod", B: "shared" });
  assert.deepEqual(loadEnv("preview", [temp(), dir]), { A: "shared", B: "shared" });
});

test("quotes values in Vault SQL", () => {
  assert.match(vaultSql("n", "it's", "d"), /'it''s'/);
});

test("passes a value on stdin, never as an argument or in the output", () => {
  const dir = temp();
  const log = join(dir, "gh.log");
  writeFileSync(join(dir, "gh"), `#!/bin/sh\necho "args: $*" >> "${log}"\necho "stdin: $(cat)" >> "${log}"\n`);
  chmodSync(join(dir, "gh"), 0o755);
  writeFileSync(join(dir, ".env.shared"), "GH_TOKEN_AUTO_MERGE=fake-value\n");
  const env = { ...process.env, PATH: `${dir}${delimiter}${process.env.PATH}` };
  const dry = spawnSync("node", [script, "github", "--dry-run"], { cwd: dir, env, encoding: "utf8" });
  assert.equal(dry.status, 0);
  const res = spawnSync("node", [script, "github"], { cwd: dir, env, encoding: "utf8" });
  assert.equal(res.status, 0);
  assert.ok(!(dry.stdout + res.stdout + res.stderr).includes("fake-value"));
  const calls = readFileSync(log, "utf8");
  assert.equal(calls.match(/^args:/gm).length, 2);
  assert.ok(!/^args:.*fake-value/m.test(calls));
  assert.match(calls, /^stdin: fake-value$/m);
});
