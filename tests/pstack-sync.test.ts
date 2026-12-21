import { describe, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  HARNESS_BANNER,
  syncPstack,
  transformUpstreamMarkdown,
  type UpstreamLock,
} from "../scripts/sync-pstack.ts";
import { installLocal } from "../scripts/install-local.ts";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const addonDir = join(repoRoot, "pstack-openmaus");
const eggbotDir = join(repoRoot, "dr-eggbot");
const idempotencySkill = "principle-make-operations-idempotent";
const testBehaviorSkill = "principle-test-behavior-not-implementation";
const adaptedSkills = [idempotencySkill, testBehaviorSkill];

function copyAdaptedSkills(sourceDir: string, skip: string[] = []): void {
  for (const skill of adaptedSkills) {
    if (skip.includes(skill)) continue;
    mkdirSync(join(sourceDir, "skills", skill), { recursive: true });
    writeFileSync(join(sourceDir, "skills", skill, "SKILL.md"), readFileSync(join(addonDir, "skills", skill, "SKILL.md")));
  }
}

function parseFrontmatter(text: string): Record<string, string> | null {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out: Record<string, string> = {};
  let curKey: string | null = null;
  let curVal: string[] = [];
  for (const line of m[1]!.split(/\r?\n/)) {
    const km = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (km && !line.startsWith(" ")) {
      if (curKey) out[curKey] = curVal.join(" ").trim();
      curKey = km[1]!;
      const raw = km[2]!.trim();
      curVal = [">", ">-", "|", "|-"].includes(raw) ? [] : [raw.replace(/^['"]|['"]$/g, "")];
    } else if (curKey && /^\s+/.test(line)) {
      curVal.push(line.trim());
    }
  }
  if (curKey) out[curKey] = curVal.join(" ").trim();
  return out;
}

describe("pstack-openmaus 3-layer integrity", () => {
  test("upstream-lock.json is valid and all override skills exist", () => {
    const lock: UpstreamLock = JSON.parse(readFileSync(join(addonDir, "upstream-lock.json"), "utf8"));
    expect(lock.repo).toContain("backnotprop/pstack");
    expect(lock.commit).toMatch(/^[a-f0-9]{40}$/);
    expect(lock.overrides.length).toBeGreaterThanOrEqual(8);
    for (const skill of lock.overrides) {
      expect(existsSync(join(addonDir, "overrides", skill))).toBe(true);
      expect(existsSync(join(addonDir, "skills", skill, "SKILL.md"))).toBe(true);
    }
  });

  test("every skill in pstack-openmaus and dr-eggbot has valid frontmatter and no disable-model-invocation", () => {
    for (const dir of [join(addonDir, "skills"), join(eggbotDir, "skills")]) {
      const skills = readdirSync(dir).filter((d) => lstatSync(join(dir, d)).isDirectory());
      expect(skills.length).toBeGreaterThan(0);
      for (const skill of skills) {
        const mdPath = join(dir, skill, "SKILL.md");
        expect(existsSync(mdPath)).toBe(true);
        const text = readFileSync(mdPath, "utf8");
        const fm = parseFrontmatter(text);
        expect(fm?.name).toBe(skill);
        expect(Boolean(fm?.description)).toBe(true);
        expect(fm?.["disable-model-invocation"]).toBeUndefined();
      }
    }
  });

  test("all department-* skills and Department playbooks are wired into README, openmausbot-harness, and poteto-help", () => {
    const deptSkills = readdirSync(join(addonDir, "skills"))
      .filter((s) => s.startsWith("department-"))
      .sort();
    const playbooks = readdirSync(join(addonDir, "playbooks"))
      .filter((f) => f.endsWith(".md"))
      .sort();

    expect(deptSkills.length).toBeGreaterThanOrEqual(14);
    expect(playbooks.length).toBeGreaterThanOrEqual(13);

    const readme = readFileSync(join(addonDir, "README.md"), "utf8");
    const harness = readFileSync(join(addonDir, "skills", "openmausbot-harness", "SKILL.md"), "utf8");
    const help = readFileSync(join(addonDir, "skills", "poteto-help", "SKILL.md"), "utf8");

    for (const s of deptSkills) {
      expect(readme).toContain(s);
      expect(harness).toContain(s);
      expect(help).toContain(s);
    }
    for (const pb of playbooks) {
      expect(readme).toContain(pb);
      expect(harness).toContain(pb);
      expect(help).toContain(pb);
    }
  });

  test("department-handoff requires same-turn work for small authorized reads or edits under 2 minutes", () => {
    const handoffDir = join(addonDir, "skills", "department-handoff");
    const handoff = readFileSync(join(handoffDir, "SKILL.md"), "utf8");
    const fastPath = handoff.split(/^## /m).find((section) => section.startsWith("Single-Hop Fast Path\n"));
    expect(fastPath).toContain("the current bot can finish a small read or edit task in under 2 minutes with its existing permissions");
    expect(fastPath).toContain("do not open a `coordinate_bots` handoff");
    expect(fastPath).toContain("Complete the task and return the result in the same turn");
    expect(fastPath).toContain("This fast path does not apply when an active playbook or skill requires a different bot");
    expect(fastPath).toContain("a specialist required by the `department-gated-delivery` playbook");
    expect(fastPath).not.toContain("](../../playbooks/");
    const reviewerSkill = "../department-independent-review/SKILL.md";
    expect(fastPath).toContain(`](${reviewerSkill})`);
    expect(existsSync(resolve(handoffDir, reviewerSkill))).toBe(true);
    expect(fastPath).toContain("replies with the version and file path in the same turn, without calling `coordinate_bots`");
  });

  test("department-reflect wraps the canonical reflect without shipping a transcript collector", () => {
    const wrapperDir = join(addonDir, "skills", "department-reflect");
    const wrapper = readFileSync(join(wrapperDir, "SKILL.md"), "utf8");
    expect(readdirSync(wrapperDir)).toEqual(["SKILL.md"]);
    expect(wrapper).toContain("Read-only wrapper over **reflect**");
    expect(wrapper).toContain("Run reflect per conversation");
    expect(wrapper).toContain("own permitted scope");
    expect(wrapper).toContain("evidence/coverage receipt");
    expect(wrapper).toContain("recorded as a gap");
    expect(wrapper).toContain("avoid calling this wrapper recursively");
    expect(wrapper).toContain("Wait for approval");
    const reflect = readFileSync(join(addonDir, "skills", "reflect", "SKILL.md"), "utf8");
    expect(reflect).toEqual(readFileSync(join(addonDir, "overrides", "reflect", "SKILL.md"), "utf8"));
    const playbook = readFileSync(join(addonDir, "playbooks", "department-reflect-to-creative-upgrade.md"), "utf8");
    expect(playbook).toContain("wrapper over `reflect`");
    expect(playbook).not.toContain("collector");
  });

  test("no broken relative Markdown links in README files and dr-eggbot/bot.md matches disk", () => {
    for (const base of [addonDir, eggbotDir]) {
      const readme = readFileSync(join(base, "README.md"), "utf8");
      for (const m of readme.matchAll(/\]\(([^)#]+)\)/g)) {
        const target = m[1]!;
        if (target.startsWith("http")) continue;
        expect(existsSync(resolve(base, target))).toBe(true);
      }
    }
    const botMd = readFileSync(join(eggbotDir, "bot.md"), "utf8");
    const listed = botMd
      .match(/^\s*skills:\s*\[([^\]]+)\]/m)![1]!
      .split(",")
      .map((s) => s.trim())
      .sort();
    const onDisk = readdirSync(join(eggbotDir, "skills")).sort();
    expect(listed).toEqual(onDisk);
  });

  test("zero personal paths, single-project leaks, or secret patterns", () => {
    const leakRe = /hanhnt2|HBU-1976|hblab|conglb1|thuypt|DungTTT|kiennt3|\/Users\/|ghp_[A-Za-z0-9]{20,}|glpat-[A-Za-z0-9_-]{10,}/i;
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const e of readdirSync(dir)) {
        if (e === ".git" || e === "node_modules") continue;
        const p = join(dir, e);
        const st = lstatSync(p);
        if (st.isDirectory()) out.push(...walk(p));
        else if (st.isFile() && /\.(md|ts|sh|json|tsv)$/.test(e)) out.push(p);
      }
      return out;
    };
    for (const base of [addonDir, eggbotDir]) {
      for (const file of walk(base)) {
        const content = readFileSync(file, "utf8");
        expect(leakRe.test(content)).toBe(false);
      }
    }
  });
});

describe("sync-pstack deterministic transforms and overlay", () => {
  test("strips disable-model-invocation, rewrites sibling links, and injects harness banner idempotently", () => {
    const sample = `---
name: demo
description: "Demo skill"
disable-model-invocation: true
---

# Demo

Read [bro](../bro/SKILL.md) and spawn a Cursor generalPurpose subagent.
`;
    const once = transformUpstreamMarkdown(sample, true);
    expect(once).not.toContain("disable-model-invocation");
    expect(once).toContain("**bro**");
    expect(once).toContain(HARNESS_BANNER);

    const twice = transformUpstreamMarkdown(once, true);
    expect(twice).toBe(once);
  });

  test("syncPstack applies file-level overrides, excludes unwanted subpaths, and passes --check", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pstack-sync-test-"));
    try {
      const fakeUpstream = join(tmp, "upstream");
      const fakeAddon = join(tmp, "addon");
      mkdirSync(join(fakeUpstream, "skills", "alpha", "agents"), { recursive: true });
      mkdirSync(join(fakeUpstream, "skills", "alpha", "references"), { recursive: true });
      mkdirSync(join(fakeUpstream, "skills", "beta"), { recursive: true });
      mkdirSync(join(fakeAddon, "overrides", "alpha"), { recursive: true });
      mkdirSync(join(fakeAddon, "skills", "department-scope"), { recursive: true });

      writeFileSync(
        join(fakeUpstream, "skills", "alpha", "SKILL.md"),
        "---\nname: alpha\ndescription: Upstream alpha\ndisable-model-invocation: true\n---\n# Alpha\n",
      );
      writeFileSync(join(fakeUpstream, "skills", "alpha", "agents", "openai.yaml"), "policy: {}\n");
      writeFileSync(join(fakeUpstream, "skills", "alpha", "references", "keep.md"), "# Keep\n");
      writeFileSync(
        join(fakeUpstream, "skills", "beta", "SKILL.md"),
        "---\nname: beta\ndescription: Beta\ndisable-model-invocation: true\n---\n# Beta\nUses Cursor subagent.\n",
      );
      copyAdaptedSkills(fakeUpstream);
      writeFileSync(
        join(fakeAddon, "overrides", "alpha", "SKILL.md"),
        "---\nname: alpha\ndescription: OpenMausBot alpha override\n---\n# Alpha (OpenMausBot)\n",
      );
      writeFileSync(
        join(fakeAddon, "skills", "department-scope", "SKILL.md"),
        "---\nname: department-scope\ndescription: Dept\n---\n# Scope\n",
      );
      writeFileSync(
        join(fakeAddon, "upstream-lock.json"),
        JSON.stringify(
          {
            repo: "https://github.com/backnotprop/pstack.git",
            commit: "0000000000000000000000000000000000000000",
            syncedAt: "2026-12-09T00:00:00.000Z",
            overrides: ["alpha"],
            excludedSubpaths: ["*/agents"],
          },
          null,
          2,
        ),
      );

      const res = syncPstack({ addonDir: fakeAddon, sourceDir: fakeUpstream });
      expect(res.upstreamSkills).toBe(4);
      expect(res.overriddenFiles).toBe(1);
      expect(readFileSync(join(fakeAddon, "skills", "alpha", "SKILL.md"), "utf8")).toContain("OpenMausBot alpha override");
      expect(existsSync(join(fakeAddon, "skills", "alpha", "references", "keep.md"))).toBe(true);
      expect(existsSync(join(fakeAddon, "skills", "alpha", "agents"))).toBe(false);
      expect(readFileSync(join(fakeAddon, "skills", "beta", "SKILL.md"), "utf8")).toContain(HARNESS_BANNER);
      expect(existsSync(join(fakeAddon, "skills", "department-scope", "SKILL.md"))).toBe(true);

      const checkRes = syncPstack({ addonDir: fakeAddon, sourceDir: fakeUpstream, check: true });
      expect(checkRes.checkDiffs).toEqual([]);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("syncPstack reapplies Scout, then finish without replacing the rest of the upstream skill", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pstack-idempotency-test-"));
    try {
      const sourceDir = join(tmp, "upstream");
      const fakeAddon = join(tmp, "addon");
      const skill = "principle-make-operations-idempotent";
      const sourceSkill = join(sourceDir, "skills", skill);
      const installed = join(fakeAddon, "skills", skill, "SKILL.md");
      const upstream = "Derive each step from the state that exists, not from what the previous run meant to do. Read the current state, compare it to the goal, and apply only the difference.";
      const approved = "Scout: read the target. Already correct? Stop. Unknown? Don't write. Finisher: apply only the difference, conditional on the state you saw; if it changed, scout again.";
      const doc = (paragraph: string) => `# Make Operations Idempotent\n\nBefore.\n\n${paragraph}\n\nAfter.\n`;
      const opts = { addonDir: fakeAddon, sourceDir };
      mkdirSync(sourceSkill, { recursive: true });
      mkdirSync(fakeAddon);
      writeFileSync(join(fakeAddon, "upstream-lock.json"), readFileSync(join(addonDir, "upstream-lock.json")));
      writeFileSync(join(sourceSkill, "SKILL.md"), doc(upstream));
      writeFileSync(join(sourceSkill, "notes.md"), doc(upstream));
      copyAdaptedSkills(sourceDir, [skill]);

      syncPstack(opts);
      expect(readFileSync(installed, "utf8")).toBe(doc(approved));
      expect(readFileSync(join(fakeAddon, "skills", skill, "notes.md"), "utf8")).toBe(doc(upstream));
      expect(syncPstack({ ...opts, check: true }).checkDiffs).toEqual([]);

      writeFileSync(join(sourceSkill, "SKILL.md"), doc(approved));
      syncPstack(opts);
      expect(readFileSync(installed, "utf8")).toBe(doc(approved));

      for (const input of ["", doc("Different upstream wording."), doc(`${upstream}\n\n${upstream}`)]) {
        writeFileSync(join(sourceSkill, "SKILL.md"), input);
        expect(() => syncPstack(opts)).toThrow("expected one idempotency guidance paragraph");
        expect(readFileSync(installed, "utf8")).toBe(doc(approved));
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("syncPstack reapplies Silence is not proof to the upstream test principle", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pstack-test-behavior-test-"));
    try {
      const sourceDir = join(tmp, "upstream");
      const fakeAddon = join(tmp, "addon");
      const sourceSkill = join(sourceDir, "skills", testBehaviorSkill);
      const installed = join(fakeAddon, "skills", testBehaviorSkill, "SKILL.md");
      const approved = readFileSync(join(addonDir, "skills", testBehaviorSkill, "SKILL.md"), "utf8");
      const upstreamPrefix = "Keep a test that catches the first edit and survives the second.";
      const approvedPrefix =
        "Silence is not proof: break the behavior once and watch the test go red; a test never seen failing counts as missing. Name it for the observable behavior, so a newcomer reading only the failure knows what broke.";
      expect(approved).toContain(approvedPrefix);
      const upstream = approved.replace(approvedPrefix, upstreamPrefix);
      const opts = { addonDir: fakeAddon, sourceDir };
      mkdirSync(fakeAddon);
      writeFileSync(join(fakeAddon, "upstream-lock.json"), readFileSync(join(addonDir, "upstream-lock.json")));
      copyAdaptedSkills(sourceDir, [testBehaviorSkill]);
      mkdirSync(sourceSkill, { recursive: true });
      writeFileSync(join(sourceSkill, "SKILL.md"), upstream);

      syncPstack(opts);
      expect(readFileSync(installed, "utf8")).toBe(approved);
      expect(syncPstack({ ...opts, check: true }).checkDiffs).toEqual([]);

      for (const input of ["", upstream.replace(upstreamPrefix, "Keep every test.")]) {
        writeFileSync(join(sourceSkill, "SKILL.md"), input);
        expect(() => syncPstack(opts)).toThrow("expected one test-keeping paragraph");
        expect(readFileSync(installed, "utf8")).toBe(approved);
      }

      rmSync(sourceSkill, { recursive: true, force: true });
      expect(() => syncPstack(opts)).toThrow(`Missing upstream ${testBehaviorSkill}/SKILL.md`);
      expect(readFileSync(installed, "utf8")).toBe(approved);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("syncPstack stops without overwriting skills or the lock if the upstream principle is missing", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pstack-missing-idempotency-test-"));
    try {
      const sourceDir = join(tmp, "upstream");
      const fakeAddon = join(tmp, "addon");
      const sourceSkill = join(sourceDir, "skills", idempotencySkill);
      const generatedSkill = join(fakeAddon, "skills", idempotencySkill);
      const lockPath = join(fakeAddon, "upstream-lock.json");
      const lock = readFileSync(join(addonDir, "upstream-lock.json"), "utf8");
      const existing = readFileSync(join(addonDir, "skills", idempotencySkill, "SKILL.md"), "utf8");
      mkdirSync(sourceSkill, { recursive: true });
      mkdirSync(generatedSkill, { recursive: true });
      writeFileSync(lockPath, lock);
      writeFileSync(join(generatedSkill, "SKILL.md"), existing);

      for (const check of [false, true]) {
        expect(() => syncPstack({ addonDir: fakeAddon, sourceDir, check })).toThrow(
          `Missing upstream ${idempotencySkill}/SKILL.md`,
        );
        expect(readFileSync(join(generatedSkill, "SKILL.md"), "utf8")).toBe(existing);
        expect(readFileSync(lockPath, "utf8")).toBe(lock);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("installLocal --check catches drift RED and passes GREEN after install", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pstack-install-test-"));
    try {
      const fakeRepo = join(tmp, "repo");
      const fakeLib = join(tmp, "lib");
      const fakeArchive = join(tmp, "archive");
      mkdirSync(join(fakeRepo, "pstack-openmaus", "skills", "ketchup"), { recursive: true });
      mkdirSync(join(fakeRepo, "dr-eggbot", "skills", "bot-skill-assignment"), { recursive: true });
      mkdirSync(join(fakeLib, "skills"), { recursive: true });

      writeFileSync(
        join(fakeRepo, "pstack-openmaus", "skills", "ketchup", "SKILL.md"),
        "---\nname: ketchup\ndescription: Single-chat catch-up.\n---\n# Ketchup\n",
      );
      writeFileSync(
        join(fakeRepo, "dr-eggbot", "skills", "bot-skill-assignment", "SKILL.md"),
        "---\nname: bot-skill-assignment\ndescription: Trim bot skills.\n---\n# Assign\n",
      );
      writeFileSync(join(fakeLib, "index.json"), "{}\n");

      const red = installLocal({ repoRoot: fakeRepo, libRoot: fakeLib, check: true });
      expect(red.drifted).toEqual(["pstack-openmaus:ketchup", "dr-eggbot:bot-skill-assignment"]);

      const applied = installLocal({ repoRoot: fakeRepo, libRoot: fakeLib, backupArchiveDir: fakeArchive });
      expect(applied.updated).toBe(2);

      const green = installLocal({ repoRoot: fakeRepo, libRoot: fakeLib, check: true });
      expect(green.drifted).toEqual([]);
      expect(green.unchanged).toBe(2);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test("ketchup redirects Department catch-ups and bot-skill-assignment forbids direct bots.json writes", () => {
    const ketchupOv = readFileSync(join(addonDir, "overrides", "ketchup", "SKILL.md"), "utf8");
    expect(ketchupOv).toContain("department-ketchup");

    const assignMd = readFileSync(join(eggbotDir, "skills", "bot-skill-assignment", "SKILL.md"), "utf8");
    expect(assignMd).toContain("Never edit `~/.openmausbot/bots.json` directly on disk");
    expect(assignMd).toContain("skill_manage");
  });
});
