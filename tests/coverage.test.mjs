import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAddedLines } from "../kits/coverage/scripts/added-lines.ts";
import { checkFloors, parseConfig, patchCoverage, suiteHits } from "../kits/coverage/scripts/coverage-report.ts";

const line = (n) => ({ start: { line: n, column: 0 }, end: { line: n, column: 9 } });
const files = suiteHits(
  { "/p/src/lib/a.ts": { statementMap: { 0: line(1), 1: line(2) }, s: { 0: 1, 1: 0 }, f: {}, b: {} } },
  "/p",
);

test("reads added lines from a diff", () => {
  const added = parseAddedLines("+++ b/src/lib/a.ts\n@@ -0,0 +1,2 @@\n+x\n+y\n");
  assert.deepEqual([...added.get("src/lib/a.ts")], [1, 2]);
});

test("scores only added source lines, and counts a file no test imported as uncovered", () => {
  const { metrics, uncovered } = patchCoverage(
    new Map([["src/lib/a.ts", new Set([2])], ["src/lib/new.ts", new Set([1])], ["docs/x.md", new Set([1])]]),
    files,
  );
  assert.deepEqual(metrics.statements, { covered: 0, total: 2 });
  assert.deepEqual([...uncovered.keys()], ["src/lib/a.ts", "src/lib/new.ts"]);
});

test("checks each floor on its folder, and fails an area with no files", () => {
  const checks = checkFloors(files, { all: { lines: 50 }, lib: { statements: 60 }, app: { lines: 1 } });
  assert.deepEqual(checks.map((c) => [c.area, c.ok]), [["all", true], ["lib", false], ["app", false]]);
});

test("rejects a config with nothing to gate", () => {
  assert.throws(() => parseConfig("{}"));
});
