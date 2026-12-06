import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { PATTERNS, actionFor, loadRules, parseRules } from "../tools/maus-scan.mjs";

const tool = fileURLToPath(new URL("../tools/maus-scan.mjs", import.meta.url));
const fx = (p) => fileURLToPath(new URL(`./fixtures/maus-scan/${p}`, import.meta.url));

function run(...args) {
  const r = spawnSync("bun", [tool, ...args], { encoding: "utf8" });
  expect(r.error).toBeUndefined();
  const [header, ...rows] = r.stdout.split("\n").filter(Boolean).map((l) => l.split("\t"));
  return { status: r.status, header, rows, stderr: r.stderr };
}

test.each(PATTERNS.map(([kind]) => kind))("cc:%s is caught by its fixture", (kind) => {
  const { rows } = run("--dist", fx("kinds"), "--kinds", kind);
  expect(rows.map((r) => [r[0], r[1], r[2]])).toEqual([[`cc:${kind}`, `${kind}.md`, "1"]]);
});

test("every kind has a rule, and every rule kind is one the scanner can emit", () => {
  const emitted = [...PATTERNS.map(([k]) => `cc:${k}`), "link-broken", "link-uninstalled", "link-outside"];
  expect(Object.keys(loadRules().kinds).sort()).toEqual(emitted.sort());
});

test("a clean tree yields no rows", () => {
  const { rows, status } = run("--dist", fx("clean"));
  expect({ rows, status }).toEqual({ rows: [], status: 0 });
});

test("plugin mode reports the install and link kinds, sorted", () => {
  const { header, rows } = run(fx("plugin"), fx("installed"));
  expect(header).toEqual(["kind", "file", "line", "match", "excerpt"]);
  expect(rows).toEqual([
    ["link-broken", "skills/a/SKILL.md", "4", "nope.md", "-> skills/a/nope.md"],
    ["link-outside", "skills/a/SKILL.md", "3", "../../agents/x.md", "-> agents/x.md"],
    ["link-uninstalled", "skills/a/SKILL.md", "2", "uninstalled.md", "-> skills/a/uninstalled.md"],
    ["missing-install", "skills/a/uninstalled.md", "0", "", "not in the bot's skills folder"],
    ["outside-skills", "agents/x.md", "0", "", "skill import never brings this file"],
  ]);
});

test("--kinds filters plugin mode", () => {
  const { rows } = run(fx("plugin"), fx("installed"), "--kinds", "link-outside,missing-install");
  expect(rows.map((r) => r[0])).toEqual(["link-outside", "missing-install"]);
});

test("--dist adds the action column and exits 0 when only kept actions remain", () => {
  const { header, rows, status } = run("--dist", fx("dist-ok"));
  expect(header.at(-1)).toBe("action");
  expect(rows.map((r) => [r[0], r.at(-1)])).toEqual([["cc:gh-cli", "giữ"], ["cc:node-script", "giữ"]]);
  expect(status).toBe(0);
});

test("--dist exits 1 when a row still needs rewriting", () => {
  const { rows, status } = run("--dist", fx("dist-bad"));
  expect(rows.map((r) => [r[0], r.at(-1)])).toEqual([["cc:gh-cli", "giữ"], ["cc:run-in-background", "viết lại"]]);
  expect(status).toBe(1);
});

test("--kinds narrows the --dist exit code to the kinds asked for", () => {
  expect(run("--dist", fx("dist-bad"), "--kinds", "gh-cli").status).toBe(0);
  expect(run("--dist", fx("dist-bad"), "--kinds", "run-in-background").status).toBe(1);
});

test("a call with the wrong arguments prints usage and exits 2", () => {
  const r = run(fx("plugin"));
  expect(r.status).toBe(2);
  expect(r.stderr).toContain("usage:");
});

const kinds = { "cc:hooks": { action: "map" }, "cc:java-tla": { action: "map" } };
const over = (o) => parseRules({ kinds, dropped: [], overrides: [{ kinds: ["cc:hooks"], files: "^scripts/", action: "giữ", reason: "r", ...o }] });

test("an override sets the action only for its kinds and files; other rows keep the kind's action", () => {
  const rules = over();
  expect(actionFor(["cc:hooks", "scripts/a/x.sh"], rules)).toBe("giữ");
  expect(actionFor(["cc:hooks", "skills/a/SKILL.md"], rules)).toBe("map");
  expect(actionFor(["cc:java-tla", "scripts/a/x.sh"], rules)).toBe("map");
});

test("a dropped file wins over an override", () => {
  const rules = { ...over(), dropped: ["scripts/a/**"] };
  expect(actionFor(["cc:hooks", "scripts/a/x.sh"], rules)).toBe("bỏ");
});

test.each([
  [{ kinds: [] }, /overrides\[0\]: needs a non-empty kinds list/],
  [{ kinds: ["cc:nope"] }, /overrides\[0\]: unknown kind cc:nope/],
  [{ files: "" }, /overrides\[0\]: needs a files regex/],
  [{ files: "(" }, /overrides\[0\]: files "\(" is not a valid regex/],
  [{ action: "keep" }, /overrides\[0\]: action must be one of/],
  [{ reason: "" }, /overrides\[0\]: needs a reason/],
])("a malformed override is rejected: %j", (o, message) => {
  expect(() => over(o)).toThrow(message);
});

test("the real overrides keep maus-tools.md and scripts, and leave skills text to the kind's action", () => {
  const rules = loadRules();
  expect(actionFor(["cc:hooks", "skills/poteto-mode/references/maus-tools.md"], rules)).toBe("giữ");
  expect(actionFor(["cc:hooks", "skills/poteto-mode/SKILL.md"], rules)).toBe(rules.kinds["cc:hooks"].action);
  expect(actionFor(["cc:claude-config", "scripts/reflect/x.mjs"], rules)).toBe("giữ");
  expect(actionFor(["cc:claude-config", "skills/reflect/SKILL.md"], rules)).toBe("map");
  expect(actionFor(["cc:java-tla", "skills/statechart/SKILL.md"], rules)).toBe("giữ");
  expect(actionFor(["cc:java-tla", "skills/other/SKILL.md"], rules)).toBe(rules.kinds["cc:java-tla"].action);
  expect(actionFor(["cc:models-sheet", "skills/setup-pstack/SKILL.md"], rules)).toBe("giữ");
  expect(actionFor(["cc:models-sheet", "skills/setup-pstack/references/maus.md"], rules)).toBe("giữ");
  expect(actionFor(["cc:models-sheet", "skills/poteto-mode/SKILL.md"], rules)).toBe("giữ");
});

test("a new pstack-models.md mention outside the listed files needs work", () => {
  const rules = loadRules();
  for (const file of ["skills/reflect/SKILL.md", "skills/setup-pstack/references/other.md", "skills/swarm/references/x.md"]) {
    expect(actionFor(["cc:models-sheet", file], rules)).toBe(rules.kinds["cc:models-sheet"].action);
  }
});
