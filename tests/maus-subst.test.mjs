import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, loadSubst, parseSubstFile } from "../tools/maus-package.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const pluginRoot = join(repoRoot, "plugins", "pstack");
const scanTool = join(repoRoot, "tools", "maus-scan.mjs");
const tmp = mkdtempSync(join(tmpdir(), "maus-subst-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const layout = () => ({ moves: {}, drop: {}, rewrites: [], github: { repo: "https://example.test/r", branch: "main", repoPath: "plugins/pstack" } });
const rules = { dropped: [] };
const skill = "---\nname: a\ndescription: d\n---\n";
let n = 0;

function attempt(sourceFiles, substDoc) {
  const src = join(tmp, `src${n++}`);
  for (const [p, content] of Object.entries(sourceFiles)) {
    mkdirSync(dirname(join(src, p)), { recursive: true });
    writeFileSync(join(src, p), content);
  }
  const out = join(tmp, `out${n}`);
  try {
    build({ srcRoot: src, outDir: out, layout: layout(), rules, subst: [parseSubstFile("subst/t.json", substDoc)] });
  } catch (e) {
    return { message: e.message, wrote: existsSync(out), out };
  }
  return { message: null, wrote: true, out };
}

describe("substitution rules on a small tree", () => {
  test("a rule applies to every matching skill .md, and only where files says", () => {
    const r = attempt(
      {
        "skills/a/SKILL.md": skill + "use run_in_background: true here\n",
        "skills/a/references/x.md": "run_in_background: true too\n",
        "skills/b/SKILL.md": skill.replace("a", "b") + "run_in_background: true\n",
      },
      {
        substitutions: [
          { pattern: "run_in_background: true", replacement: "one message", rationale: "r" },
          { regex: "use (?=one)", files: "^skills/a/SKILL\\.md$", replacement: "Use ", rationale: "r" },
        ],
      },
    );
    expect(r.message).toBeNull();
    expect(readFileSync(join(r.out, "skills/a/SKILL.md"), "utf8")).toEndWith("Use one message here\n");
    expect(readFileSync(join(r.out, "skills/a/references/x.md"), "utf8")).toBe("one message too\n");
    expect(readFileSync(join(r.out, "skills/b/SKILL.md"), "utf8")).toEndWith("\none message\n");
  });

  test("a rule that matches nothing fails the package, naming the file, index, and rule", () => {
    const r = attempt(
      { "skills/a/SKILL.md": skill + "body\n" },
      {
        substitutions: [
          { pattern: "body", replacement: "Body", rationale: "r" },
          { pattern: "text that drifted away", replacement: "y", rationale: "r" },
        ],
      },
    );
    expect(r.message).toMatch(/subst\/t\.json rule 1 "text that drifted away" matched nothing/);
    expect(r.message).not.toMatch(/rule 0/);
    expect(r.wrote).toBe(false);
  });

  test("a rule scoped to files that match nothing there fails too", () => {
    const r = attempt(
      { "skills/a/SKILL.md": skill + "body\n", "skills/b/SKILL.md": skill.replace("a", "b") + "other\n" },
      { substitutions: [{ pattern: "body", files: "^skills/b/", replacement: "x", rationale: "r" }] },
    );
    expect(r.message).toMatch(/subst\/t\.json rule 0 "body" matched nothing/);
  });

  test("a rule whose replacement links to a missing file fails the package", () => {
    const r = attempt(
      { "skills/a/SKILL.md": skill + "see the mapping\n" },
      { substitutions: [{ pattern: "the mapping", replacement: "[the mapping](references/nope.md)", rationale: "r" }] },
    );
    expect(r.message).toMatch(/skills\/a\/SKILL\.md: link \]\(references\/nope\.md\) points at skills\/a\/references\/nope\.md, which is not in the package/);
    expect(r.wrote).toBe(false);
  });

  test("a malformed substitution file is rejected with its name", () => {
    expect(() => parseSubstFile("subst/bad.json", { substitutions: [{ pattern: "x" }] })).toThrow(/subst\/bad\.json: /);
  });
});

describe("tools.json on the real plugin", () => {
  const out = join(tmp, "real");
  const md = {};
  beforeAll(() => {
    build({ srcRoot: pluginRoot, outDir: out });
    const walk = (dir) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith(".md")) md[relative(out, p).replaceAll("\\", "/")] = readFileSync(p, "utf8");
      }
    };
    walk(join(out, "skills"));
  }, 120_000);

  test("tools.json loads, and every rule has a rationale", () => {
    const [tools] = loadSubst().filter((s) => s.name === "subst/tools.json");
    expect(tools.rules.length).toBeGreaterThan(0);
    const doc = JSON.parse(readFileSync(join(repoRoot, "tools/maus/subst/tools.json"), "utf8"));
    for (const r of doc.substitutions) expect(r.rationale?.length, JSON.stringify(r)).toBeGreaterThan(20);
  });

  test("the PLAN --kinds scan has no row left to map or rewrite, except setup-pstack's PR5c/PR7 lines", () => {
    const kinds = "run-in-background,plugin-agent,todo-tools,schedule,hooks,plugin-root,claude-md,models-sheet,other-runtime";
    const r = spawnSync("bun", [scanTool, "--dist", out, "--kinds", kinds], { encoding: "utf8" });
    const rows = r.stdout.split("\n").filter(Boolean).slice(1).map((l) => l.split("\t"));
    const open = rows.filter((row) => row.at(-1) === "map" || row.at(-1) === "viết lại");
    expect(open.filter((row) => row[1] !== "skills/setup-pstack/SKILL.md")).toEqual([]);
    expect(new Set(open.map((row) => row[0]))).toEqual(new Set(["cc:claude-md", "cc:models-sheet"]));
    expect(rows.filter((row) => row[0] === "cc:other-runtime")).toEqual([]);
  }, 120_000);

  test("the --dist scan reports no broken, uninstalled, or outside links", () => {
    const r = spawnSync("bun", [scanTool, "--dist", out], { encoding: "utf8" });
    expect(r.stdout.split("\n").filter((l) => l.startsWith("link-"))).toEqual([]);
  }, 120_000);

  const maps = (f) => f === "skills/poteto-mode/references/maus-tools.md";

  test("each SKILL.md names OpenMausBot at most once, and that line links the mapping", () => {
    let pointers = 0;
    for (const [f, text] of Object.entries(md)) {
      if (maps(f)) continue;
      const lines = text.split("\n").filter((l) => l.includes("OpenMausBot"));
      expect(lines.length, f).toBeLessThanOrEqual(1);
      for (const l of lines) {
        const link = /\]\(([^)]*maus-tools\.md)\)/.exec(l);
        expect(link, `${f}: ${l}`).not.toBeNull();
        expect(existsSync(join(out, dirname(f), link[1])), `${f} -> ${link[1]}`).toBe(true);
        pointers++;
      }
    }
    const runtimeLine = /^On (Codex|GitHub Copilot|Muse|Antigravity|Vibe)\b/m;
    const sources = readdirSync(join(pluginRoot, "skills")).filter((s) => runtimeLine.test(readFileSync(join(pluginRoot, "skills", s, "SKILL.md"), "utf8")));
    expect(sources.length).toBeGreaterThan(0);
    for (const s of sources) expect(md[`skills/${s}/SKILL.md`], s).toMatch(/^On OpenMausBot, read the \[platform mapping\]\(\.\.\/poteto-mode\/references\/maus-tools\.md\)/m);
    expect(pointers).toBeGreaterThanOrEqual(sources.length);
  });

  test("no Claude Code-only tool or runtime list survives in skill text", () => {
    const gone = [
      /run_in_background/,
      /subagent_type: ["`]?pstack:/,
      /`\/loop`/,
      /ScheduleWakeup/,
      /TodoWrite|TaskCreate/,
      /<plugin>\//,
      /disable-model-invocation/,
      /\bOn (Codex|Pi|GitHub Copilot|Muse|Antigravity|Vibe)\b/,
      /codex-tools\.md|pi-tools\.md|#runtime-support/,
      /references\/runtimes\.md/,
    ];
    const hits = [];
    for (const [f, text] of Object.entries(md)) {
      if (maps(f)) continue;
      for (const re of gone) if (re.test(text)) hits.push(`${f}: ${re}`);
    }
    expect(hits).toEqual([]);
  });

  test("the plugin agents are reached through general-purpose and a references file", () => {
    expect(md["skills/poteto-mode/SKILL.md"]).toContain("references/poteto-agent.md");
    expect(md["skills/no-comments/SKILL.md"]).toContain("../poteto-mode/references/comment-sicko.md");
    expect(md["skills/thermos/SKILL.md"]).toContain("../thermo-nuclear-review/references/");
  });

  test("the model sheet keeps its name and lives in the bot's folder", () => {
    const text = Object.values(md).join("\n");
    expect(text).toContain("pstack-models.md");
    expect(text).toContain("`/setup-pstack` writes it in the bot's folder.");
    expect(text).not.toContain("lists its path per runtime");
  });

  test("memory.json: every rule has a rationale, and only setup-pstack keeps an open claude-config row", () => {
    const doc = JSON.parse(readFileSync(join(repoRoot, "tools/maus/subst/memory.json"), "utf8"));
    for (const r of doc.substitutions) expect(r.rationale?.length, JSON.stringify(r)).toBeGreaterThan(20);
    const r = spawnSync("bun", [scanTool, "--dist", out, "--kinds", "claude-config"], { encoding: "utf8" });
    const open = r.stdout.split("\n").filter(Boolean).slice(1).map((l) => l.split("\t")).filter((row) => row.at(-1) === "map" || row.at(-1) === "viết lại");
    expect(open.filter((row) => !row[1].startsWith("skills/setup-pstack/"))).toEqual([]);
  }, 120_000);

  test("memory.json: history comes from session_search and skills change through skill_manage", () => {
    for (const f of ["skills/recall/SKILL.md", "skills/automate-me/SKILL.md", "skills/poteto-playbooks-pr/references/session-pickup.md"]) {
      expect(md[f], f).toContain("`session_search`");
      expect(md[f], f).not.toMatch(/\.claude\/projects|claude-project-dir/);
    }
    for (const f of ["skills/reflect/SKILL.md", "skills/automate-me/SKILL.md", "skills/correct/SKILL.md"]) expect(md[f], f).toContain("`skill_manage`");
    expect(md["skills/reflect/SKILL.md"]).not.toMatch(/plugins\/cache|copy the skill folder/);
    const all = Object.values(md).join("\n");
    expect(all).not.toMatch(/\.claude\/projects\/` transcripts|rm [^\n]*\.claude\/projects/);
  });
});
