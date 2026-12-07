import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { options, roll } from "../maus-architect/skills/principle-of-the-day/scripts/roll-daily-pick.ts";

let root: string;
beforeEach(() => { root = realpathSync(mkdtempSync(join(tmpdir(), "maus-daily-picks-"))); });
afterEach(() => { rmSync(root, { recursive: true, force: true }); });

const first = () => 0;
const last = (length: number) => length - 1;
const parse = (...args: string[]) => options(["--kind", "principle", ...args], first);
const architect = fileURLToPath(new URL("../maus-architect", import.meta.url));
function fixture(path: string) {
  const name = join(root, path);
  mkdirSync(dirname(name), { recursive: true });
  writeFileSync(name, "This content must never enter the roll.");
  return process.platform === "win32" ? name.replace(/\\/g, "/") : name;
}

test("defaults and explicit settings are distinct from surprise", () => {
  expect(parse()).toMatchObject({ kind: "principle", count: 1, mode: "mixed", spice: "random", surprise: false });
  expect(options(["--kind", "skill", "--surprise"], last)).toMatchObject({ count: 5, mode: "tweak", spice: 3 });
  expect(options(["--kind", "prompt", "--surprise", "--count", "2", "--mode", "new", "--target", "Demo Bot", "--spice", "1"], last))
    .toMatchObject({ count: 2, mode: "new", target: "Demo Bot", spice: 1, surprise: true });
  const result = roll(options(["--kind", "skill", "--surprise"], last), last, () => ({}));
  expect(result.items).toHaveLength(5);
  expect(result.items.every((item) => item.mode === "new")).toBe(true);
  expect(result.warnings).toHaveLength(5);
});

test("rejects invalid and ambiguous CLI arguments", () => {
  for (const count of ["0", "6", "-1", "1.5", "1e0"]) expect(() => parse("--count", count)).toThrow("--count");
  expect(() => options([])).toThrow("--kind");
  expect(() => parse("--mode", "edit")).toThrow("--mode");
  expect(() => parse("--mode", "--surprise")).toThrow("--mode");
  expect(() => parse("--spice", "4")).toThrow("--spice");
  expect(() => parse("--wat")).toThrow("Unknown");
  expect(() => parse("--count", "1", "--count", "2")).toThrow("Duplicate");
  expect(() => parse("--target", "../other-bot")).toThrow("--target");
});

test("new mode never checks default locations or a shelf and returns no file fields", () => {
  const lookup = () => { throw new Error("Candidate discovery leaked into new mode."); };
  expect(roll(parse("--mode", "new"), first, lookup).items).toHaveLength(1);
  const result = roll(parse("--mode", "new", "--root", join(root, "does-not-exist"), "--spice", "3", "--count", "5"), first, lookup);
  expect(result.items).toHaveLength(5);
  expect(new Set(result.items.slice(0, 3).map((item) => item.target)).size).toBe(3);
  for (const key of ["taboo", "stress_trigger", "creative_operator"] as const) {
    expect(new Set(result.items.map((item) => item[key])).size).toBe(5);
  }
  for (const item of result.items) {
    expect(item).toMatchObject({ mode: "new", spice: 3 });
    expect(item).not.toHaveProperty("primary_file");
    expect(item).not.toHaveProperty("donor_file");
    expect(Object.hasOwn(item, "industry")).toBe(item.creative_operator.startsWith("Borrow a mechanism"));
  }
});

test("mixed uses independent branches and produces no paths on its new item", () => {
  const path = fixture("pstack/principles/one.md");
  const bits = [0, 1];
  const result = roll(parse("--mode", "mixed", "--count", "2", "--root", root), () => bits.shift() ?? 0);
  expect(result.warnings).toEqual([]);
  expect(result.items.map((item) => item.mode)).toEqual(["new", "tweak"]);
  expect(result.items[0]).not.toHaveProperty("primary_file");
  expect(result.items[1]).toMatchObject({ primary_file: path, target: "pstack" });
  expect(JSON.stringify(result)).not.toContain("This content");
});

test("a pinned tweak draws only its kind and can borrow from a different target", () => {
  fixture("demo-bot/SOUL.md");
  const one = fixture("demo-bot/skills/principle-one/SKILL.md");
  const two = fixture("demo-bot/principles/two.md");
  const donor = fixture("pstack/principles/donor.md");
  const config = parse("--mode", "tweak", "--target", "Demo Bot", "--count", "2", "--root", root, "--spice", "2");
  const result = roll(config, last);
  expect(new Set(result.items.map((item) => item.primary_file))).toEqual(new Set([one, two]));
  expect(result.items.map((item) => item.donor_file).filter(Boolean)).toEqual([donor]);
  expect(result.items.every((item) => item.target === "Demo Bot" && item.spice === 2 && item.mode === "tweak")).toBe(true);
  expect(roll(parse("--mode", "tweak", "--target", "Demo Bot", "--root", root), first).items[0]).not.toHaveProperty("donor_file");
  expect(() => roll({ ...config, count: 3 }, first)).toThrow("Only 2 eligible");
});

test.skipIf(process.platform === "win32")("candidate shelves do not follow symlink files or directories", () => {
  const safe = fixture("pstack/prompts/reviewed.md");
  const other = fixture(".private/prompt.md");
  symlinkSync(other, join(root, "pstack/prompts/alias.md"));
  symlinkSync(dirname(other), join(root, "pstack/handoffs"));
  const args = ["--kind", "prompt", "--mode", "tweak", "--root", root, "--target", "pstack"];
  expect(roll(options(args), last).items[0]).toMatchObject({ primary_file: safe });
  expect(() => roll(options([...args, "--count", "2"]))).toThrow("Only 1 eligible");
});

test("an unpinned custom shelf with its own candidates is a target", () => {
  const own = fixture("custom-project/principles/existing.md");
  const config = parse("--mode", "tweak", "--root", join(root, "custom-project"));
  expect(roll(config, first).items[0]).toMatchObject({ target: "custom-project", primary_file: own });
});

test("prompt tweaks in Maus Architect select the runnable manifest, not routine guides", () => {
  const config = options(["--kind", "prompt", "--mode", "tweak", "--root", architect]);
  expect(roll(config, last).items[0]!.primary_file?.endsWith("/maus-architect/bot.md")).toBe(true);
});

test("principle tweaks draw operating principles rather than the principle proposal generator", () => {
  expect(() => roll(parse("--mode", "tweak", "--root", architect), first)).toThrow("Only 0 eligible");
  const config = parse("--mode", "tweak", "--target", "pstack-department", "--root", dirname(architect));
  const [item] = roll(config, first).items;
  expect(item?.primary_file?.endsWith("/skills/principle-guard-the-context-window/SKILL.md")).toBe(true);
});

test("history prefers fresh cards, keeps 14 runs and never stores source paths", () => {
  const history = join(root, "daily-history.json");
  const config = parse("--mode", "new", "--history", history);
  const sample = roll(config, first).items[0]!;
  expect(roll(config, first).items[0]!.stress_trigger).not.toBe(sample.stress_trigger);
  fixture("pstack/principles/private-name.md");
  roll(parse("--mode", "tweak", "--target", "pstack", "--root", root, "--history", history), first);
  expect(readFileSync(history, "utf8")).not.toContain("private-name");
  for (let i = 0; i < 15; i++) roll(config, first);
  const data = JSON.parse(readFileSync(history, "utf8"));
  expect(data.runs).toHaveLength(14);
  expect(data.runs.flat().every((hash: string) => /^[a-f0-9]{64}$/.test(hash))).toBe(true);
  writeFileSync(history, '{"other":"state"}');
  expect(() => roll(config, first)).toThrow("Invalid daily pick history");
  expect(readFileSync(history, "utf8")).toBe('{"other":"state"}');
});

test("tweak discovers installed siblings, the current project, Devin cache and user skill folders", () => {
  const locations = () => ({
    cwd: join(root, "project"), moduleRoot: join(root, "installed-bot"),
    home: join(root, "home"), cache: join(root, "cache"),
  });
  const sources = [
    ["maus-architect", "installed-bot/skills/principle-sibling/SKILL.md"],
    ["project", "project/principles/proposal.md"],
    ["pstack", "cache/github.com_owner_pstack-ab12cd34/" + "a".repeat(40) + "/skills/principle-cache/SKILL.md"],
    ["cursor", "home/.cursor/skills/principle-cursor/SKILL.md"],
    ["claude", "home/.claude/skills/principle-claude/SKILL.md"],
    ["codex", "home/.agents/skills/principle-codex/SKILL.md"],
  ];
  for (const [target, relative] of sources) {
    const path = fixture(relative!);
    const config = parse("--mode", "tweak", "--target", target!);
    expect(roll(config, first, locations).items[0]).toMatchObject({ target, primary_file: path });
  }
  fixture("cache/github.com_owner_pstack-ab12cd34/" + "b".repeat(40) + "/skills/principle-cache/SKILL.md");
  fixture("cache/github.com_owner_pstack-ab12cd34/not-a-revision/skills/principle-ignore/SKILL.md");
  expect(() => roll(parse("--mode", "tweak", "--target", "pstack", "--count", "2"), first, locations)).toThrow("Only 1 eligible");
  const manifest = fixture("installed-bot/bot.md");
  const team = fixture("installed-bot/team.md");
  const prompt = options(["--kind", "prompt", "--mode", "tweak", "--target", "maus-architect"]);
  expect(roll(prompt, first, locations).items[0]).toMatchObject({ primary_file: manifest });
  expect(roll(prompt, last, locations).items[0]).toMatchObject({ primary_file: team });
});

test("a root override never consults automatic locations", () => {
  const override = fixture("manual/principles/override.md");
  const config = parse("--mode", "tweak", "--root", join(root, "manual"));
  expect(roll(config, first, () => { throw new Error("Override escaped its root."); }).items[0])
    .toMatchObject({ target: "manual", primary_file: override });
});

test.skipIf(process.platform === "win32")("automatic discovery skips symlinked ancestors and unrelated home folders", () => {
  fixture("outside/skills/principle-not-allowed/SKILL.md");
  fixture("home/unrelated-project/principles/hidden.md");
  symlinkSync(join(root, "outside"), join(root, "home/.cursor"));
  const locate = () => ({ home: join(root, "home"), cwd: join(root, "home") });
  expect(() => roll(parse("--mode", "tweak"), first, locate)).toThrow("Only 0 eligible");
  expect(() => roll(parse("--mode", "tweak", "--root", join(root, "home/.cursor/skills")), first)).toThrow("non-symlink");
});

test("playbook tweaks select standalone and skill-side playbooks without reading their contents", () => {
  const one = fixture("project/playbooks/triage.md");
  const two = fixture("project/skills/triage/playbooks/escalate.md");
  fixture("project/skills/triage/references/notes.md");
  fixture("project/prompts/question.md");
  const config = options(["--kind", "playbook", "--mode", "tweak", "--count", "2"]);
  const result = roll(config, first, () => ({ cwd: join(root, "project") }));
  expect(new Set(result.items.map((item) => item.primary_file))).toEqual(new Set([one, two]));
  expect(JSON.stringify(result)).not.toContain("This content");
});

test("standalone CLI discovers its package manifest when run outside the package without a root", () => {
  const script = join(architect, "skills/prompt-of-the-day/scripts/roll-daily-pick.ts");
  const result = Bun.spawnSync([process.execPath, "run", script, "--kind", "prompt",
    "--mode", "tweak", "--target", "maus-architect"], { cwd: root });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
  expect(JSON.parse(result.stdout.toString()).items[0]).toMatchObject({
    target: "maus-architect",
    primary_file: join(architect, "bot.md").replaceAll(process.platform === "win32" ? "\\" : "/", "/"),
  });
});

test("an absolute script path preserves discovery in the current project", () => {
  const playbook = fixture("my-project/playbooks/handoff.md");
  const script = join(architect, "skills/playbook-of-the-day/scripts/roll-daily-pick.ts");
  const result = Bun.spawnSync([process.execPath, "run", script, "--kind", "playbook",
    "--mode", "tweak", "--target", "my-project"], { cwd: join(root, "my-project") });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
  expect(JSON.parse(result.stdout.toString()).items[0]).toMatchObject({ primary_file: playbook });
});

test("all four standalone imports have identical side files and runnable CLI entry points", () => {
  const read = (kind: string, file: string) =>
    readFileSync(new URL("../maus-architect/skills/" + kind + "-of-the-day/" + file, import.meta.url), "utf8");
  const names = ["principle", "prompt", "skill", "playbook"];
  const script = "scripts/roll-daily-pick.ts";
  for (const kind of names) {
    expect(read(kind, script)).toBe(read("principle", script));
    const decks = "references/creative-decks.md";
    expect(read(kind, decks)).toBe(read("principle", decks));
    const url = new URL("../maus-architect/skills/" + kind + "-of-the-day/" + script, import.meta.url);
    const result = Bun.spawnSync([process.execPath, "run", fileURLToPath(url), "--kind", kind,
      "--mode", "new", "--count", "5", "--non-interactive"], { cwd: root });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    expect(JSON.parse(result.stdout.toString())).toMatchObject({ kind, count: 5 });
  }
});
