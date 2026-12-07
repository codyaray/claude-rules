// Copy the standard setup (base/) and the shared rules, bundles and kits a project uses into it, or check them for drift.
//   node sync.mjs <project dir> [--check]
// CLAUDE_RULES_SOURCE overrides the manifest's source, to try a branch of this repo before it merges.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const project = resolve(process.argv[2] ?? ".");
const check = process.argv.includes("--check");
const manifestPath = join(project, ".claude", "shared-rules.json");
if (!existsSync(manifestPath)) {
  console.error(`No ${manifestPath}`);
  process.exit(2);
}
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const configured = process.env.CLAUDE_RULES_SOURCE ?? manifest.source;
const source = configured ? resolve(configured.replace(/^~/, homedir())) : root;
const rulesDir = join(".claude", "rules");

/** [path in the project, wanted content] */
const wanted = [];
const take = (from, to) => wanted.push([to, readFileSync(from, "utf8")]);

for (const name of manifest.rules ?? []) {
  const hit = readdirSync(join(source, "rules")).find((f) => f.replace(/\.(md|mdc)$/, "") === name);
  if (!hit) {
    console.error(`Unknown rule: ${name}`);
    process.exit(2);
  }
  take(join(source, "rules", hit), join(rulesDir, hit));
}
for (const bundle of manifest.bundles ?? []) {
  const dir = join(source, "bundles", bundle);
  if (!existsSync(dir)) {
    console.error(`Unknown bundle: ${bundle}`);
    process.exit(2);
  }
  for (const f of readdirSync(dir)) take(join(dir, f), join(rulesDir, f));
}

// Every project gets these, listed or not: worktree and branch cleanup on archive.
for (const f of readdirSync(join(source, "base", "scripts"))) take(join(source, "base", "scripts", f), join("scripts", f));

// A kit is a set of files, laid out as they sit in the project.
for (const kit of manifest.kits ?? []) {
  const dir = join(source, "kits", kit);
  if (!existsSync(dir)) {
    console.error(`Unknown kit: ${kit}`);
    process.exit(2);
  }
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const from = join(entry.parentPath, entry.name);
    take(from, relative(dir, from));
  }
}

// paseo.json is shared in part: the teardown is standard, the setup (env files, install) is the project's.
const paseoPath = join(project, "paseo.json");
const paseo = existsSync(paseoPath) ? JSON.parse(readFileSync(paseoPath, "utf8")) : {};
const { teardown } = JSON.parse(readFileSync(join(source, "base", "paseo.json"), "utf8")).worktree;
if (JSON.stringify(paseo.worktree?.teardown) !== JSON.stringify(teardown)) {
  const merged = { ...paseo, worktree: { ...paseo.worktree, teardown } };
  wanted.push(["paseo.json", JSON.stringify(merged, null, 2) + "\n"]);
}

let drift = 0;
for (const [name, content] of wanted) {
  const to = join(project, name);
  if (existsSync(to) && readFileSync(to, "utf8") === content) continue;
  drift++;
  console.log(`${check ? "DIFFERS" : "copied "} ${name}`);
  if (!check) {
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, content);
  }
}
console.log(drift ? `${drift} file(s) ${check ? "differ" : "updated"}` : "shared files in sync");
process.exit(check && drift ? 1 : 0);
