import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build, verifyBundle } from "../tools/maus-package.mjs";
import { readChosenSkillFolder } from "./fixtures/openmausbot-v0.1.198/skill-folder-import.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const pluginRoot = join(repoRoot, "plugins", "pstack");
const tmp = mkdtempSync(join(tmpdir(), "maus-package-"));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function tree(root) {
  const out = {};
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else out[relative(root, p).replaceAll("\\", "/")] = readFileSync(p).toString("base64");
    }
  };
  walk(root);
  return out;
}

const files = (root) => Object.keys(tree(root));
const tool = join(repoRoot, "tools/maus-package.mjs");
const command = (...args) => spawnSync(process.execPath, [tool, ...args], { encoding: "utf8" });

describe("the real plugin", () => {
  const a = join(tmp, "a");
  const b = join(tmp, "b");
  let summary;
  beforeAll(() => {
    summary = build({ srcRoot: pluginRoot, outDir: a });
    build({ srcRoot: pluginRoot, outDir: b });
  }, 120_000);

  test("keeps every skill and adds the three playbook skills", () => {
    const sourceSkills = readdirSync(join(pluginRoot, "skills")).length;
    expect(sourceSkills).toBe(68);
    expect(readdirSync(join(a, "skills")).length).toBe(sourceSkills + 3);
    expect(summary.skills).toBe(sourceSkills + 3);
  });

  test("every skill holds only SKILL.md and at most 8 flat references of at most 32 KB", () => {
    for (const skill of readdirSync(join(a, "skills"))) {
      const dir = join(a, "skills", skill);
      const entries = readdirSync(dir).sort();
      expect(entries.every((e) => e === "SKILL.md" || e === "references"), skill).toBe(true);
      expect(entries).toContain("SKILL.md");
      expect(statSync(join(dir, "SKILL.md")).size, skill).toBeLessThanOrEqual(32768);
      if (!entries.includes("references")) continue;
      const refs = readdirSync(join(dir, "references"), { withFileTypes: true });
      expect(refs.length, skill).toBeLessThanOrEqual(8);
      for (const r of refs) {
        expect(r.isFile() && r.name.endsWith(".md"), `${skill}/${r.name}`).toBe(true);
        expect(statSync(join(dir, "references", r.name)).size, `${skill}/${r.name}`).toBeLessThanOrEqual(32768);
      }
    }
  });

  test("every relative markdown link resolves to a file inside dist", () => {
    const broken = [];
    for (const f of files(a).filter((f) => f.endsWith(".md") && f.startsWith("skills/"))) {
      const text = readFileSync(join(a, f), "utf8");
      for (const m of text.matchAll(/\]\(([^)\s#]+)(?:#[^)]*)?\)/g)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(m[1]) || m[1].startsWith("/")) continue;
        const target = normalize(join(dirname(join(a, f)), m[1]));
        if (relative(a, target).startsWith("..") || !existsSync(target) || !statSync(target).isFile()) broken.push(`${f} -> ${m[1]}`);
      }
    }
    expect(broken).toEqual([]);
  });

  test("poteto-mode links all 22 playbooks", () => {
    const text = readFileSync(join(a, "skills/poteto-mode/SKILL.md"), "utf8");
    const linked = new Set();
    for (const m of text.matchAll(/\]\((\.\.\/poteto-playbooks-[a-z]+\/references\/([a-z-]+\.md))(?:#[^)]*)?\)/g)) {
      expect(existsSync(join(a, "skills/poteto-mode", m[1]))).toBe(true);
      linked.add(m[2]);
    }
    const source = readdirSync(join(pluginRoot, "skills/poteto-mode/playbooks")).sort();
    expect(source.length).toBe(22);
    expect([...linked].sort()).toEqual(source);
  });

  test("building twice gives identical trees", () => {
    expect(tree(b)).toEqual(tree(a));
    build({ srcRoot: pluginRoot, outDir: a });
    expect(tree(a)).toEqual(tree(b));
  }, 120_000);

  test("records direct skill calls written as names instead of links", () => {
    const { skills } = verifyBundle(a);
    expect(skills.architect.requires).toContain("arena");
    expect(skills["figure-it-out"].requires).toContain("principle-sequence-verifiable-units");
  });

  test("does not require standalone babysit when the workflow calls its playbook instead", () => {
    const { skills } = verifyBundle(a);
    expect(skills["poteto-mode"].requires).toContain("poteto-playbooks-pr");
    expect(skills["poteto-mode"].requires).not.toContain("babysit");
    expect(skills["poteto-playbooks-pr"].requires).not.toContain("babysit");
  });

  test("the pinned desktop reader admits exactly the manifest's skill files and bytes", async () => {
    const manifest = verifyBundle(a);
    expect(manifest.verifiedMausVersion).toBe("0.1.198");
    expect(Object.keys(manifest.skills).sort()).toEqual(readdirSync(join(a, "skills")).sort());
    expect(manifest.skills["principle-foundational-thinking"].enabled).toBe(false);
    expect(manifest.skills["principle-prove-it-works"].enabled).toBe(true);
    expect(manifest.skills["poteto-mode"].requires.filter((name) => name.startsWith("principle-"))).toEqual(
      Object.keys(manifest.skills).filter((name) => name.startsWith("principle-")).sort(),
    );
    expect(manifest.skills["principle-sequence-verifiable-units"].enabled).toBe(false);
    expect(manifest.skills["poteto-mode"].requires).toContain("poteto-playbooks-code");
    for (const [skill, { files }] of Object.entries(manifest.skills)) {
      const result = await readChosenSkillFolder(join(a, "skills", skill));
      expect(result.error, skill).toBeUndefined();
      expect(result.skippedCount, skill).toBe(0);
      const imported = new Map(result.files.map(({ path, base64 }) =>
        [path, createHash("sha256").update(Buffer.from(base64, "base64")).digest("hex")]));
      expect(imported, skill).toEqual(new Map(files.map(({ path, sha256 }) => [path, sha256])));
    }
  });

  test("the pinned reader accepts nested files and reports an oversized file skipped", async () => {
    const folder = join(tmp, "folder-reader");
    mkdirSync(join(folder, "references", "nested"), { recursive: true });
    mkdirSync(join(folder, "scripts"));
    writeFileSync(join(folder, "SKILL.md"), "---\nname: example\ndescription: A fixture.\n---\n");
    writeFileSync(join(folder, "references", "nested", "notes.md"), "notes\n");
    writeFileSync(join(folder, "scripts", "example.mjs"), "export default 1;\n");
    writeFileSync(join(folder, "oversized.dat"), Buffer.alloc(2 * 1024 * 1024 + 1));
    const result = await readChosenSkillFolder(folder);
    expect(result.files.map(({ path }) => path)).toEqual(["SKILL.md", "scripts/example.mjs", "references/nested/notes.md"]);
    expect(result.skipped).toEqual([{ path: "oversized.dat", reason: "large" }]);
  });

  test("the CLI builds and prints a summary", () => {
    const out = join(tmp, "cli");
    const r = command("--out", out);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toMatch(/71 skills .*references.*scripts.*description chars/);
    const { pstackCommit, ...metadata } = verifyBundle(out);
    const revision = existsSync(join(repoRoot, ".git"))
      ? spawnSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout?.trim()
      : null;
    expect(pstackCommit).toBe(revision || null);
    expect({ pstackCommit: null, ...metadata }).toEqual(verifyBundle(a));
    const verified = command("--check", "--out", out);
    expect(verified.status, verified.stderr).toBe(0);
    expect(verified.stdout).toContain("verified 71 skills");
    const scan = spawnSync(process.execPath, [join(repoRoot, "tools/maus-scan.mjs"), "--dist", out], { encoding: "utf8" });
    expect(scan.status, scan.stderr || scan.stdout).toBe(0);
  });

  test.each([
    ["skill checksum", (out) => writeFileSync(join(out, "skills/poteto-mode/SKILL.md"), readFileSync(join(a, "skills/poteto-mode/SKILL.md"), "utf8") + "\nchanged\n"),
      /skill poteto-mode: manifest .*checksum/],
    ["script checksum", (out) => writeFileSync(join(out, "scripts/poteto-mode/check-playbooks.mjs"), "// changed\n"),
      /scripts: manifest .*checksum/],
    ["missing payload", (out) => rmSync(join(out, "LICENSE")), /assets: manifest inventory/],
    ["missing dependency", (out) => rmSync(join(out, "skills/principle-sequence-verifiable-units"), { recursive: true }),
      /required skill principle-sequence-verifiable-units is not in the package/],
    ["missing named skill", (out) => rmSync(join(out, "skills/arena"), { recursive: true }),
      /skills\/architect\/SKILL.md: required skill arena is not in the package/],
    ["omitted declared dependency", (out) => {
      const file = join(out, "manifest.json");
      const manifest = JSON.parse(readFileSync(file, "utf8"));
      manifest.skills.architect.requires = manifest.skills.architect.requires.filter((name) => name !== "arena");
      writeFileSync(file, JSON.stringify(manifest));
    }, /skill architect: manifest .*dependencies do not match/],
    ["file over the pstack budget", (out) => writeFileSync(join(out, "skills/poteto-mode/SKILL.md"), "x".repeat(32769)),
      /32769 bytes, over the 32768-byte package limit/],
  ])("--check rejects %s without rebuilding", (name, change, message) => {
    const out = join(tmp, name);
    cpSync(a, out, { recursive: true });
    change(out);
    const before = tree(out);
    const r = command("--check", "--out", out);
    expect(r.status, r.stderr).toBe(1);
    expect(r.stderr).toMatch(message);
    expect(tree(out)).toEqual(before);
  });
});

describe("failures", () => {
  const layout = () => ({ moves: {}, drop: {}, rewrites: [], github: { repo: "https://example.test/r", branch: "main", repoPath: "plugins/pstack" } });
  const rules = { dropped: [] };
  let n = 0;

  function attempt(sourceFiles, over = {}) {
    const src = join(tmp, `src${n++}`);
    for (const [p, content] of Object.entries(sourceFiles)) {
      mkdirSync(dirname(join(src, p)), { recursive: true });
      writeFileSync(join(src, p), content);
    }
    const out = join(tmp, `out${n}`);
    try {
      build({ srcRoot: src, outDir: out, layout: { ...layout(), ...over }, rules, subst: [] });
    } catch (e) {
      return { message: e.message, wrote: existsSync(out) };
    }
    return { message: null, wrote: existsSync(out) };
  }
  const skill = "---\nname: a\ndescription: d\n---\nbody\n";

  test("a small valid tree builds", () => {
    expect(attempt({ "skills/a/SKILL.md": skill, "skills/a/references/x.md": "x\n" }).message).toBeNull();
  });

  test("nine references", () => {
    const f = { "skills/a/SKILL.md": skill };
    for (let i = 0; i < 9; i++) f[`skills/a/references/r${i}.md`] = "x\n";
    const r = attempt(f);
    expect(r.message).toMatch(/skill a: 9 references/);
    expect(r.wrote).toBe(false);
  });

  test("a 40 KB reference", () => {
    const r = attempt({ "skills/a/SKILL.md": skill, "skills/a/references/big.md": "x".repeat(40_000) });
    expect(r.message).toMatch(/skill a: skills\/a\/references\/big\.md is 40000 bytes/);
  });

  test("a subfolder under references", () => {
    const r = attempt({ "skills/a/SKILL.md": skill, "skills/a/references/sub/x.md": "x\n" });
    expect(r.message).toMatch(/skill a: skills\/a\/references\/sub\/x\.md is in a subfolder of references/);
  });

  test("a reference named README is outside pstack's compatibility layout", () => {
    const r = attempt({ "skills/a/SKILL.md": skill, "skills/a/references/x-README.md": "x\n" });
    expect(r.message).toMatch(/skill a: skills\/a\/references\/x-README\.md has README in its name/);
    expect(r.wrote).toBe(false);
  });

  test("an unmapped file", () => {
    const r = attempt({ "skills/a/SKILL.md": skill, "skills/a/notes.txt": "x\n", "models.json": "{}" });
    expect(r.message).toMatch(/skill a: skills\/a\/notes\.txt .*unmapped/);
    expect(r.message).toMatch(/models\.json: .*unmapped/);
  });

  test("a stale rewrite", () => {
    const r = attempt({ "skills/a/SKILL.md": skill }, { rewrites: [{ file: "skills/a/SKILL.md", from: "text that is gone", to: "y" }] });
    expect(r.message).toMatch(/skills\/a\/SKILL\.md: rewrite text not found/);
  });

  test("a link to a file that does not exist", () => {
    const r = attempt({ "skills/a/SKILL.md": skill + "[x](references/missing.md)\n" });
    expect(r.message).toMatch(/skills\/a\/SKILL\.md: link \]\(references\/missing\.md\).*does not exist/);
  });

  test("links follow moves, and dropped or outside targets become GitHub links", () => {
    const src = join(tmp, "links-src");
    mkdirSync(join(src, "skills/a/references"), { recursive: true });
    writeFileSync(join(src, "skills/a/SKILL.md"), skill + "[m](../../agents/m.md#top) [d](references/d.md) [o](../../README.md)\n");
    writeFileSync(join(src, "skills/a/references/d.md"), "d\n");
    mkdirSync(join(src, "agents"), { recursive: true });
    writeFileSync(join(src, "agents/m.md"), "m\n");
    writeFileSync(join(src, "README.md"), "r\n");
    const out = join(tmp, "links-out");
    build({
      srcRoot: src,
      outDir: out,
      rules: { dropped: [] },
      subst: [],
      layout: { ...layout(), moves: { "agents/m.md": "skills/a/references/m.md" }, drop: { "README.md": "not a skill", "skills/a/references/d.md": "dropped here" } },
    });
    const text = readFileSync(join(out, "skills/a/SKILL.md"), "utf8");
    expect(text).toContain("[m](references/m.md#top)");
    expect(text).toContain("[d](https://example.test/r/blob/main/plugins/pstack/skills/a/references/d.md)");
    expect(text).toContain("[o](https://example.test/r/blob/main/plugins/pstack/README.md)");
  });
});
