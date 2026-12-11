import { expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../dr-eggbot");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const manifest = Bun.YAML.parse(read("bot.md").split("---")[1]!);
const names = ["prompt-audit", "harness-audit", "loop-audit"];

test("audit bundle keeps one architect and two paused healthchecks", () => {
  expect(manifest.agents).toHaveLength(1);
  expect(new Set(manifest.agents[0].skills).size).toBe(12);
  expect(manifest.routines.map((r: any) => r.enabledAfterInstall)).toEqual([false, false]);
  expect(manifest.requirements).toEqual({apps: [], capabilities: []});
  for (const name of names) {
    expect(manifest.agents[0].skills).toContain(name);
    expect(manifest.agents[0].soul).toContain(name);
    expect(read("README.md")).toContain("skills/" + name + "/SKILL.md");
    expect(manifest.routines.every((r: any) => !r.prompt.includes(name))).toBe(true);
  }
});

for (const name of names) test(name + " imports all local references and the same contract", () => {
  const dir = "skills/" + name + "/";
  const body = read(dir + "SKILL.md");
  const files = readdirSync(join(root, dir), {recursive:true}).filter(x => typeof x === "string" && x.endsWith(".md") && x !== "SKILL.md");
  expect(manifest.skillFiles[name].slice().sort()).toEqual(files.sort());
  for (const file of manifest.skillFiles[name]) {
    expect(body).toContain("(" + file + ")");
    expect(read(dir + file).length).toBeGreaterThan(500);
  }
  expect(read(dir + "references/contract.md")).toEqual(read("skills/prompt-audit/references/contract.md"));
});

test("each loop rule has a blind input and a grading key", () => {
  const cases = readFileSync(join(import.meta.dir,"fixtures/eggbot-audits.tsv"),"utf8").trim().split("\n").slice(1).map(row=>row.split("\t"));
  for (const name of [...names,"full"]) expect(cases.some(([s])=>s===name)).toBe(true);
  for (let n=1;n<=8;n++) {
    expect(read("skills/loop-audit/SKILL.md")).toContain("L"+n+" ");
    expect(cases.some(([s,q,a])=>s==="loop-audit" && q?.startsWith("L"+n+":") && a)).toBe(true);
  }
});

test("the audit skills work from the manifest alone, without sibling paths", () => {
  const files = new Set<string>();
  for (const name of names) {
    const skillRoot = "skills/" + name + "/";
    const body = read(skillRoot + "SKILL.md");
    for (const [,target] of body.matchAll(/\]\(([^)]+)\)/g)) {
      expect(target).toMatch(/^references\/[a-z-]+\.md$/);
      expect(manifest.skillFiles[name]).toContain(target);
      files.add(skillRoot + target);
    }
  }
  expect(files.size).toBe(3);
  expect(manifest.agents[0].skills.length).toBe(12);
  expect(new Set(manifest.routines.map((r:any)=>r.key))).toEqual(new Set(["transcript-healthcheck","routine-healthcheck"]));
});

const routes: Record<string, string[]> = {
  "eggbot-getting-started": names,
  "automate-anything": ["loop-audit", "harness-audit"],
  "design-a-maus-bot": names,
  "design-a-maus-department": names,
  "bot-pre-mortem": names,
  "bot-skill-assignment": ["prompt-audit", "harness-audit"],
  "memory-curation": names,
  "routine-healthcheck": ["loop-audit", "harness-audit"],
  "transcript-healthcheck": names,
};

test("each original workflow routes only to bundled audit names", () => {
  expect(Object.keys(routes).sort()).toEqual(manifest.agents[0].skills.filter((n:string)=>!names.includes(n)).sort());
  for (const [skill, expected] of Object.entries(routes)) {
    const body = read("skills/" + skill + "/SKILL.md");
    const targets = new Set(Array.from(body.matchAll(/`([a-z-]+-audit)`/g), m => m[1]));
    expect(targets).toEqual(new Set(expected));
    expect(body).not.toContain("../");
  }
});

test("embedded checks have a bounded return path and a disabled fallback", () => {
  const soul = manifest.agents[0].soul;
  expect(soul).toContain("skills_list");
  expect(soul).toContain("unknown");
  expect(soul).toContain("once per");
  const contract = read("skills/harness-audit/references/contract.md");
  expect(contract).toContain("## Embedded checks");
  expect(contract).toContain("never call back");
  expect(contract).toContain("one finding");
  expect(contract).toContain("no separate report");
});

test("scheduled healthchecks keep quiet runs and leave deeper checks to the operator", () => {
  for (const {key,prompt} of manifest.routines) {
    const body = read("skills/" + key + "/SKILL.md");
    expect(prompt).toContain("Only run the " + key);
    expect(body).toContain("referral only");
    expect(body).toContain("NOTHING NEW");
    expect(body).toContain("no attachment");
    expect(body).toContain("no extra reads");
  }
});
