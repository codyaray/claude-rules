import assert from "node:assert/strict";
import { test } from "node:test";
import { desired, parseConfig } from "../base/scripts/github-config.ts";

const checks = { requiredChecks: ["Test"] };
const config = (extra = {}) => parseConfig(JSON.stringify({ ...checks, ...extra }));
const rules = (state) => state.rulesets.flatMap((r) => r.rules.map((rule) => rule.type));

test("auto protects a public repo and leaves a private one alone", () => {
  assert.ok(rules(desired(config(), "public")).includes("required_status_checks"));
  const priv = desired(config(), "private");
  assert.deepEqual(priv.rulesets, []);
  assert.equal("allow_auto_merge" in priv.settings, false);
});

test("the switch overrides visibility", () => {
  assert.equal(desired(config({ protect: true }), "private").protect, true);
  assert.equal(desired(config({ protect: false }), "public").protect, false);
});

test("with no required checks nothing is required and auto-merge is off", () => {
  const state = desired(parseConfig("{}"), "public");
  assert.equal(state.settings.allow_auto_merge, false);
  assert.ok(!rules(state).includes("required_status_checks"));
  assert.ok(rules(state).includes("pull_request"));
});

test("rejects a switch that is not auto, true or false", () => {
  assert.throws(() => parseConfig('{ "protect": "yes" }'));
});
