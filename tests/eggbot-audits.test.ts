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
