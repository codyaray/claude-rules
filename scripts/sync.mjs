// Copy the shared rules and bundles a project uses into its .claude/rules/, or check them for drift.
//   node sync.mjs <project dir> [--check]
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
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
const source = manifest.source ? resolve(manifest.source.replace(/^~/, homedir())) : root;

const files = [];
for (const name of manifest.rules ?? []) {
  const hit = readdirSync(join(source, "rules")).find((f) => f.replace(/\.(md|mdc)$/, "") === name);
  if (!hit) {
    console.error(`Unknown rule: ${name}`);
    process.exit(2);
  }
  files.push(join("rules", hit));
}
for (const bundle of manifest.bundles ?? []) {
  const dir = join(source, "bundles", bundle);
  if (!existsSync(dir)) {
    console.error(`Unknown bundle: ${bundle}`);
    process.exit(2);
  }
  for (const f of readdirSync(dir)) files.push(join("bundles", bundle, f));
}

const out = join(project, ".claude", "rules");
let drift = 0;
for (const rel of files) {
  const from = join(source, rel);
  const name = rel.split("/").pop();
  const to = join(out, name);
  const same = existsSync(to) && readFileSync(from).equals(readFileSync(to));
  if (same) continue;
  drift++;
  console.log(`${check ? "DIFFERS" : "copied "} ${name}`);
  if (!check) {
    mkdirSync(out, { recursive: true });
    copyFileSync(from, to);
  }
}
console.log(drift ? `${drift} file(s) ${check ? "differ" : "updated"}` : `${files.length} shared file(s) in sync`);
process.exit(check && drift ? 1 : 0);
