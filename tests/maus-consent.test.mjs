import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { loadSubst, plan } from "../tools/maus-package.mjs";
import { PATTERNS } from "../tools/maus-scan.mjs";

// PLAN PR5b: in dist/maus, every git or PR write says it waits for the user.
// Script code is not prose the bot follows, so only .md files are checked.
const srcRoot = fileURLToPath(new URL("../plugins/pstack", import.meta.url));

const WRITE =
  /\bgit push\b|\bgh pr (create|merge|ready|comment|review|edit|close)\b|\bgh api\b[^`]*--method (POST|PATCH|PUT|DELETE)\b|\borigin pr (create|merge|comment|thread reply)\b/;
const READ = /\bgh (pr (view|checks|diff|list)|run (view|list|watch)|api)\b/;
const GH = new Map(PATTERNS).get("gh-cli");
const CONSENT = /\bthe user (asks|asked)\b/i;
const NEAR = 3;

function markdown(subst) {
  const { files } = plan({ srcRoot, subst });
  return [...files].filter(([d]) => d.endsWith(".md")).map(([d, c]) => [d, c.toString().split("\n")]);
}

function bareWrites(docs) {
  const bare = [];
  for (const [d, lines] of docs) {
    lines.forEach((line, i) => {
      if (!WRITE.test(line)) return;
      if (!lines.slice(Math.max(0, i - NEAR), i + NEAR + 1).some((l) => CONSENT.test(l))) bare.push(`${d}:${i + 1}: ${line.slice(0, 120)}`);
    });
  }
  return bare;
}

const docs = markdown(loadSubst());

test("every git push and PR write in dist/maus has the consent condition within 3 lines", () => {
  expect(bareWrites(docs)).toEqual([]);
});

test("the check covers the PR playbooks and their script copies", () => {
  const withWrites = new Set(docs.filter(([, lines]) => lines.some((l) => WRITE.test(l))).map(([d]) => d));
  for (const d of [
    "skills/babysit/SKILL.md",
    "skills/poteto-mode/references/merge-safety.md",
    "skills/poteto-playbooks-pr/references/opening-a-pr.md",
    "skills/poteto-playbooks-pr/references/shipping.md",
    "skills/poteto-playbooks-pr/references/babysit.md",
    "scripts/playbooks/shipping.md",
  ]) {
    expect(withWrites).toContain(d);
  }
});

test("without subst/consent.json the same check finds bare writes", () => {
  expect(bareWrites(markdown(loadSubst().filter((s) => s.name !== "subst/consent.json"))).length).toBeGreaterThan(0);
});

test("every gh command in dist/maus prose is classified as a write or a read", () => {
  const unknown = [];
  for (const [d, lines] of docs) {
    lines.forEach((line, i) => {
      if (GH.test(line) && !WRITE.test(line) && !READ.test(line)) unknown.push(`${d}:${i + 1}: ${line.slice(0, 120)}`);
    });
  }
  expect(unknown).toEqual([]);
});

test("pause-safely makes no wip commit on its own", () => {
  const [, lines] = docs.find(([d]) => d === "skills/poteto-playbooks-pr/references/pause-safely.md");
  const text = lines.join("\n");
  expect(text).not.toContain("Commit uncommitted edits");
  expect(text).toContain("Make a `wip:` commit only when the user asks.");
});
