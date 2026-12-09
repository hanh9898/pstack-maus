import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { options, roll } from "../pstack-openmaus/skills/principle-of-the-day/scripts/roll-daily-pick.ts";

let root: string;
beforeEach(() => { root = realpathSync(mkdtempSync(join(tmpdir(), "maus-daily-picks-"))); });
afterEach(() => { rmSync(root, { recursive: true, force: true }); });

const first = () => 0;
const last = (length: number) => length - 1;
const parse = (...args: string[]) => options(["--kind", "principle", ...args], first);
const eggbot = fileURLToPath(new URL("../dr-eggbot", import.meta.url));
const addon = fileURLToPath(new URL("../pstack-openmaus", import.meta.url));
const kinds = ["principle", "prompt", "skill", "playbook"] as const;
const cardFields = ["stress_trigger", "creative_operator", "taboo", "kind_twist", "industry"] as const;
function fixture(path: string) {
  const name = join(root, path);
  mkdirSync(dirname(name), { recursive: true });
  writeFileSync(name, "This content must never enter the roll.");
  return process.platform === "win32" ? name.replace(/\\/g, "/") : name;
}

test("defaults and explicit settings are distinct from surprise", () => {
  expect(parse()).toMatchObject({ kind: "principle", count: 1, mode: "mixed", spice: "random", surprise: false });
  expect(parse("--surprise").count).toBe(1);
  expect(options(["--kind", "skill", "--surprise"], last)).toMatchObject({ count: 3, mode: "tweak", spice: 3 });
  expect(options(["--kind", "prompt", "--surprise", "--count", "5", "--mode", "new", "--target", "Demo Bot", "--spice", "1",
    "--root", root, "--history", join(root, "history.json")], last))
    .toMatchObject({ count: 5, mode: "new", target: "Demo Bot", spice: 1, surprise: true, root, history: join(root, "history.json") });
  const result = roll(options(["--kind", "skill", "--surprise"], last), last, () => ({}));
  expect(result.items).toHaveLength(3);
  expect(result.items.every((item) => item.mode === "new")).toBe(true);
  expect(result.warnings).toHaveLength(3);
});

test("rejects invalid and ambiguous CLI arguments", () => {
  for (const count of ["0", "6", "-1", "1.5", "1e0"]) expect(() => parse("--count", count)).toThrow("--count");
  expect(() => options([])).toThrow("--kind");
  expect(() => parse("--mode", "edit")).toThrow("--mode");
  expect(() => parse("--mode", "--surprise")).toThrow("--mode");
  expect(() => parse("--spice", "4")).toThrow("--spice");
  expect(() => parse("--wat")).toThrow("Unknown");
  expect(() => parse("--count", "1", "--count", "2")).toThrow("Duplicate");
  for (const path of ["../other-bot", "project/other", "..\\other-bot", "."]) {
    expect(() => parse("--target", path)).toThrow("--target");
    expect(() => parse("--workspace-target", path)).toThrow("--workspace-target");
  }
  expect(() => parse("--root", root, "--workspace-target", "dr-eggbot")).toThrow("cannot be used with --root");
});

test("new mode with a pinned target does not consult discovery locations and returns no file fields", () => {
  const lookup = () => { throw new Error("Candidate discovery leaked into new mode."); };
  const result = roll(parse("--mode", "new", "--target", "demo", "--spice", "3", "--count", "5"), first, lookup);
  expect(result.items).toHaveLength(5);
  for (const key of cardFields) {
    expect(new Set(result.items.map((item) => item[key])).size).toBe(5);
  }
  for (const item of result.items) {
    expect(item).toMatchObject({ mode: "new", target: "demo", spice: 3 });
    expect(item).not.toHaveProperty("primary_file");
    expect(item).not.toHaveProperty("donor_file");
    expect(item.industry).toBeDefined();
  }
});

test("all eight decks contain the requested number of unique cards and each kind draws its own twist", () => {
  const markdown = readFileSync(join(addon, "skills/principle-of-the-day/references/creative-decks.md"), "utf8");
  const cardsUnder = (heading: string, level: number) =>
    markdown.split(`${"#".repeat(level)} ${heading}\n`)[1]?.split(new RegExp(`^#{1,${level}} `, "m"))[0]
      ?.split("\n").filter((line) => line.startsWith("- ")).map((line) => line.slice(2));
  for (const [heading, size] of [["Stress triggers", 24], ["Creative operators", 24],
    ["Cross-industry lenses", 24], ["Taboos", 16]] as const) {
    const cards = cardsUnder(heading, 2);
    expect(cards).toHaveLength(size);
    expect(new Set(cards).size).toBe(size);
  }
  for (const kind of kinds) {
    const twists = cardsUnder(kind[0]!.toUpperCase() + kind.slice(1) + " twists", 3);
    expect(twists).toHaveLength(6);
    expect(new Set(twists).size).toBe(6);
    const { items } = roll(options(["--kind", kind, "--mode", "new", "--target", "demo", "--count", "5"]), first);
    expect(items.map((item) => item.kind_twist)).toEqual(twists?.slice(0, 5));
  }
});

test("spice 1 flips an independent two-way lens draw per item; spice 2 and 3 always draw", () => {
  const config = parse("--mode", "new", "--target", "demo", "--count", "4", "--spice", "1");
  const coins = [0, 1, 0, 1];
  const { items } = roll(config, (size) => size === 2 ? coins.shift()! : first());
  expect(coins).toEqual([]);
  expect(items.map(({ industry }) => Boolean(industry))).toEqual([false, true, false, true]);
  for (const spice of [2, 3]) {
    const { items } = roll({ ...config, spice }, (size) => {
      expect(size).not.toBe(2);
      return first();
    });
    expect(items.every(({ industry }) => Boolean(industry))).toBe(true);
  }
});

test("random spice sets lens eligibility from the item's drawn spice", () => {
  const config = parse("--mode", "new", "--target", "demo", "--spice", "random");
  expect(roll(config, first).items[0]).toMatchObject({ spice: 1 });
  expect(roll(config, first).items[0]).not.toHaveProperty("industry");
  const { items } = roll(config, (size) => size === 3 ? 1 : first());
  expect(items[0]).toMatchObject({ spice: 2, industry: expect.any(String) });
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

test("prompt tweaks in Dr. Eggbot select the runnable manifest, not routine guides", () => {
  const config = options(["--kind", "prompt", "--mode", "tweak", "--root", eggbot]);
  expect(roll(config, last).items[0]!.primary_file?.endsWith("/dr-eggbot/bot.md")).toBe(true);
});

test("principle tweaks draw operating principles rather than the principle proposal generator", () => {
  expect(() => roll(parse("--mode", "tweak", "--root", eggbot), first)).toThrow("Only 0 eligible");
  const config = parse("--mode", "tweak", "--target", "pstack-openmaus", "--root", dirname(eggbot));
  const [item] = roll(config, first).items;
  expect(item?.primary_file?.endsWith("/skills/principle-guard-the-context-window/SKILL.md")).toBe(true);
});

test("history prefers fresh cards, keeps 14 runs and never stores source paths", () => {
  const history = join(root, "daily-history.json");
  const config = parse("--mode", "new", "--spice", "2", "--history", history);
  const sample = roll(config, first).items[0]!;
  const fresh = roll(config, first).items[0]!;
  for (const field of cardFields) expect(fresh[field]).not.toBe(sample[field]);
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
    cwd: join(root, "project"), moduleRoot: join(root, "dr-eggbot"),
    home: join(root, "home"), cache: join(root, "cache"),
  });
  const manifest = fixture("dr-eggbot/bot.md");
  const team = fixture("dr-eggbot/team.md");
  const sources = [
    ["dr-eggbot", "dr-eggbot/skills/principle-sibling/SKILL.md"],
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
  const prompt = options(["--kind", "prompt", "--mode", "tweak", "--target", "dr-eggbot"]);
  expect(roll(prompt, first, locations).items[0]).toMatchObject({ primary_file: manifest });
  expect(roll(prompt, last, locations).items[0]).toMatchObject({ primary_file: team });
});

test("new targets come from the current project or a generic fallback, not an unrelated module", () => {
  fixture("my-project/README.md");
  fixture("standalone/skills/principle-unrelated/SKILL.md");
  const config = parse("--mode", "new", "--count", "5");
  expect(roll(config, first, () => ({ cwd: join(root, "my-project") })).items.map(({ target }) => target)).toEqual(Array(5).fill("my-project"));
  expect(roll(config, first, () => ({ moduleRoot: join(root, "standalone") })).items[0]).toMatchObject({ target: "current-project" });
  expect(() => roll(parse("--mode", "tweak", "--target", "dr-eggbot"), first,
    () => ({ moduleRoot: join(root, "standalone") }))).toThrow("Only 0 eligible");
});

test("discovered project targets are valid CLI names for later tweaks", () => {
  for (const [project, expected] of [["docs.example", "docs.example"], ["My (New) Project", "my--new--project"], ["a".repeat(81), "a".repeat(80)]] as const) {
    const primary = fixture(project + "/principles/existing.md");
    const locate = () => ({ cwd: join(root, project) });
    const [{ target }] = roll(parse("--mode", "new"), first, locate).items;
    expect(target).toBe(expected);
    const tweak = parse("--mode", "tweak", "--target", target);
    expect(roll(tweak, first, locate).items[0]).toMatchObject({ target, primary_file: primary });
    expect(roll({ ...tweak, root: join(root, project) }, first).items[0]).toMatchObject({ target, primary_file: primary });
  }
});

test("Maus checkouts, bot packages and native installations preserve the default targets", () => {
  fixture("checkout/dr-eggbot/bot.md");
  fixture("checkout/pstack-openmaus/playbooks/example.md");
  fixture("custom-bot/bot.md");
  fixture("native/data/workspaces/bot-123/skills/principle-local/SKILL.md");
  const config = parse("--mode", "new", "--count", "4");
  for (const cwd of ["checkout", "custom-bot", "native/data/workspaces/bot-123"]) {
    const dir = join(root, cwd);
    const { items } = roll(config, first, () => ({
      cwd: dir, moduleRoot: dir, mausData: join(root, "native/data"),
    }));
    const expected = ["dr-eggbot", "pstack-openmaus", "pstack"];
    expected.push(cwd.startsWith("native/") ? "bot-123" : cwd);
    expect(new Set(items.map(({ target }) => target))).toEqual(new Set(expected));
  }
  expect(roll({ ...config, root: join(root, "custom-bot") }, first, () => ({})).items.map(({ target }) => target))
    .toContain("pstack-openmaus");
});

test("a native import without a manifest uses the actual workspace target", () => {
  const primary = fixture("native/data/workspaces/bot-123/skills/memory-curation/SKILL.md");
  mkdirSync(join(root, "work"), { recursive: true });
  const moduleRoot = join(root, "native/data/workspaces/bot-123");
  const mausData = join(root, "native/data");
  const config = options(["--kind", "skill", "--mode", "tweak", "--target", "bot-123"]);
  for (const cwd of [moduleRoot, join(root, "work")]) {
    expect(roll(config, first, () => ({ cwd, moduleRoot, mausData })).items[0])
      .toMatchObject({ target: "bot-123", primary_file: primary });
  }
});

test("an explicit native workspace label scopes a named tweak to the running bot", () => {
  const moduleRoot = join(root, "native/data/workspaces/bot-123");
  const mausData = join(root, "native/data");
  const primary = fixture("native/data/workspaces/bot-123/skills/memory-curation/SKILL.md");
  fixture("native/data/workspaces/bot-456/skills/other-skill/SKILL.md");
  const config = options(["--kind", "skill", "--mode", "tweak", "--target", "dr-eggbot"]);
  const locate = () => ({ cwd: moduleRoot, moduleRoot, mausData });
  expect(() => roll(config, first, locate)).toThrow("Only 0 eligible");
  const named = { ...config, workspaceTarget: "dr-eggbot" };
  expect(roll(named, first, locate).items[0]).toMatchObject({ target: "dr-eggbot", primary_file: primary });
  expect(() => roll({ ...named, target: "bot-456" }, first, locate)).toThrow("Only 0 eligible");
  expect(() => roll(named, first, () => ({ cwd: moduleRoot, moduleRoot }))).toThrow("Only 0 eligible");
});

test("home discovers Git checkout labels but never searches those repos for files", () => {
  fixture("home/repos/issue-tracker/.git");
  fixture("home/repos/issue-tracker/principles/unopened.md");
  mkdirSync(join(root, "home/repos/latest-app/.git"), { recursive: true });
  fixture("home/repos/not-a-repo/principles/ignore.md");
  const home = join(root, "home");
  const locate = () => ({ home, cwd: home });
  const { items } = roll(parse("--mode", "new", "--count", "2"), first, locate);
  expect(new Set(items.map(({ target }) => target))).toEqual(new Set(["issue-tracker", "latest-app"]));
  expect(items.every((item) => !item.primary_file && !item.donor_file)).toBe(true);
  expect(() => roll(parse("--mode", "tweak", "--target", "issue-tracker"), first, locate)).toThrow("Only 0 eligible");
});

test("home without repos can use an installed skill name as a target", () => {
  fixture("home/.agents/skills/release-coach/SKILL.md");
  const home = join(root, "home");
  const { items } = roll(parse("--mode", "new"), first, () => ({ home, cwd: home }));
  expect(items[0]).toMatchObject({ target: "release-coach" });
  expect(items[0]).not.toHaveProperty("primary_file");
});

test("an open project prefers its own candidates and never falls through to unrelated checkouts", () => {
  const local = fixture("project/principles/local.md");
  fixture("project/nested-repo/principles/ignore.md");
  fixture("home/repos/unrelated/principles/ignore.md");
  fixture("home/.claude/skills/principle-global/SKILL.md");
  const locate = () => ({ cwd: join(root, "project"), home: join(root, "home") });
  expect(roll(parse("--mode", "tweak"), last, locate).items[0]).toMatchObject({ target: "project", primary_file: local });
  expect(() => roll(parse("--mode", "tweak", "--target", "nested-repo"), first, locate)).toThrow("Only 0 eligible");
  expect(() => roll(parse("--mode", "tweak", "--target", "unrelated"), first, locate)).toThrow("Only 0 eligible");
});

test("cache scopes a plugin by its name and uses only its newest valid revision by mtime", () => {
  const plugin = "cache/account-upload_account-creativity_pack-ab12cd34/";
  const newest = plugin + "a".repeat(64);
  const stale = plugin + "f".repeat(64);
  const approved = fixture(newest + "/principles/approved.md");
  fixture(stale + "/principles/stale.md");
  fixture(stale + "/bot.md");
  fixture(plugin + "not-a-revision/principles/ignore.md");
  utimesSync(join(root, stale), 1000, 1000);
  utimesSync(join(root, newest), 2000, 2000);
  const locate = () => ({ cwd: join(root, stale), moduleRoot: join(root, stale), cache: join(root, "cache") });
  expect(roll(parse("--mode", "new"), first, locate).items[0]).toMatchObject({ target: "creativity_pack" });
  expect(roll(parse("--mode", "tweak"), last, locate).items[0]).toMatchObject({ target: "creativity_pack", primary_file: approved });
  expect(() => roll(parse("--mode", "tweak", "--count", "2"), first, locate)).toThrow("Only 1 eligible");
});

test.skipIf(process.platform === "win32")("cache ignores symlinked plugin directories and revision directories", () => {
  const outside = fixture("other/principles/secret.md");
  const plugin = join(root, "cache/github.com_owner_plugin-ab12cd34");
  mkdirSync(plugin, { recursive: true });
  symlinkSync(join(root, "other"), join(plugin, "c".repeat(40)));
  symlinkSync(dirname(plugin), join(root, "cache/github.com_owner_link-ab12cd34"));
  const config = parse("--mode", "tweak");
  expect(() => roll(config, first, () => ({ cache: dirname(plugin) }))).toThrow("Only 0 eligible");
  expect(readFileSync(outside, "utf8")).toContain("This content");
});

test("a root override never consults automatic locations", () => {
  const override = fixture("manual/principles/override.md");
  const config = parse("--mode", "tweak", "--root", join(root, "manual"));
  expect(roll(config, first, () => { throw new Error("Override escaped its root."); }).items[0])
    .toMatchObject({ target: "manual", primary_file: override });
  expect(roll({ ...config, mode: "new" }, first, () => { throw new Error("Override escaped its root."); }).items[0])
    .toMatchObject({ target: "manual" });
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

test("standalone CLI discovers the manifest-free add-on when run outside its directory", () => {
  const script = join(addon, "skills/playbook-of-the-day/scripts/roll-daily-pick.ts");
  const result = Bun.spawnSync([process.execPath, "run", script, "--kind", "playbook",
    "--mode", "tweak", "--target", "pstack-openmaus"], { cwd: root });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
  expect(JSON.parse(result.stdout.toString()).items[0]).toMatchObject({
    target: "pstack-openmaus",
    primary_file: expect.stringMatching(/\/pstack-openmaus\/(?:playbooks|skills\/[^/]+\/playbooks)\/[^/]+\.md$/),
  });
});

test("an absolute script path preserves discovery in the current project", () => {
  const playbook = fixture("my-project/playbooks/handoff.md");
  const script = join(addon, "skills/playbook-of-the-day/scripts/roll-daily-pick.ts");
  const result = Bun.spawnSync([process.execPath, "run", script, "--kind", "playbook",
    "--mode", "tweak", "--target", "my-project"], { cwd: join(root, "my-project") });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
  expect(JSON.parse(result.stdout.toString()).items[0]).toMatchObject({ primary_file: playbook });
});

test("all four standalone imports have identical side files and runnable CLI entry points", () => {
  const read = (kind: string, file: string) =>
    readFileSync(new URL("../pstack-openmaus/skills/" + kind + "-of-the-day/" + file, import.meta.url), "utf8");
  const script = "scripts/roll-daily-pick.ts";
  for (const kind of kinds) {
    expect(read(kind, script)).toBe(read("principle", script));
    const decks = "references/creative-decks.md";
    expect(read(kind, decks)).toBe(read("principle", decks));
    const url = new URL("../pstack-openmaus/skills/" + kind + "-of-the-day/" + script, import.meta.url);
    const result = Bun.spawnSync([process.execPath, "run", fileURLToPath(url), "--kind", kind,
      "--mode", "new", "--count", "5", "--spice", "2", "--non-interactive"], { cwd: root });
    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const output = JSON.parse(result.stdout.toString());
    expect(output).toMatchObject({ kind, count: 5 });
    expect(output.items).toHaveLength(5);
    for (const item of output.items) expect(item).toMatchObject({ kind_twist: expect.any(String), industry: expect.any(String) });
  }
});
