#!/usr/bin/env node
// Build or verify dist/maus/: the pstack OpenMausBot bundle.
//
//   maus-package.mjs [--out dist/maus] [--check]
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { isDropped, loadRules } from "./maus-scan.mjs";
import { parseSubstitutions } from "./sync.mjs";

export const MAX_REFERENCES = 8;
export const MAX_BYTES = 32768;
const VERIFIED_MAUS_VERSION = "0.1.198";
const MANIFEST_NAME = "manifest.json";
const SKILL_FILE = /^skills\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(.+)$/;
const SETUP_NOTE = "skills/setup-pstack/references/maus.md";
const COMMIT = /^[a-f0-9]{40}$/;

export class PackageError extends Error {
  constructor(problems) {
    super(`${problems.length} problem(s):\n${problems.map((p) => "  - " + p).join("\n")}`);
    this.problems = problems;
  }
}

export function loadLayout() {
  return JSON.parse(readFileSync(new URL("./maus/layout.json", import.meta.url), "utf8"));
}

// One substitution file, in tools/substitutions.json's shape, parsed with its name.
export function parseSubstFile(name, doc) {
  try {
    return { name, rules: parseSubstitutions(doc).substitutions };
  } catch (e) {
    throw new PackageError([`${name}: ${e.message}`]);
  }
}

export function loadSubst(dir = fileURLToPath(new URL("./maus/subst/", import.meta.url))) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => parseSubstFile(`subst/${f}`, JSON.parse(readFileSync(join(dir, f), "utf8"))));
}

const SUBST_TARGET = /^skills\/.+\.md$/;

// Rules run in order, each over every packaged skill .md; script code is not rewritten.
function applySubst(files, subst, problems) {
  for (const { name, rules } of subst) {
    rules.forEach((rule, i) => {
      let n = 0;
      for (const [d, content] of files) {
        if (!SUBST_TARGET.test(d) || (rule.files && !rule.files.test(d))) continue;
        const text = content.toString();
        const out = text.replaceAll(rule.match, () => {
          n++;
          return rule.replacement;
        });
        if (out !== text) files.set(d, out);
      }
      if (!n) problems.push(`${name} rule ${i} ${JSON.stringify(rule.key)} matched nothing (the source drifted, or the rule is stale)`);
    });
  }
}

// Script code whose relative imports follow their targets into dist/maus/scripts/.
const SCRIPT_CODE = /^scripts\/[^/]+\/(?:.+\.(?:mjs|cjs|js|ts)|(?:[^/]+\/)*[^/.]+)$/;
const IMPORT = /(\bfrom\s*|\bimport\s*\(\s*)(["'])(\.\.?\/[^"']+)\2/g;

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const LINK = /\]\(([^)\s#]+)(#[^)]*)?\)/g;
const PRINCIPLE = /\*\*(principle-[a-z0-9-]+)\*\*/g;

function walk(root, dir = root, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
    if (e.name === ".git" || e.name === "node_modules") continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(root, p, out);
    else out.push(relative(root, p).replaceAll("\\", "/"));
  }
  return out;
}

const kebab = (name) => name.toLowerCase().replaceAll(" ", "-");

export function descriptionOf(text) {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const d = fm && /^description:[ \t]*(.*)$/m.exec(fm[1]);
  return d ? d[1].trim().replace(/^(["'])(.*)\1$/, "$2") : "";
}

// Where the default rule sends a source file, or {error}.
function defaultDest(rel) {
  const m = /^skills\/([^/]+)\/(.+)$/.exec(rel);
  if (!m) return { error: `${rel}: not under skills/ and has no move, drop, or layout entry (unmapped file)` };
  const [, skill, rest] = m;
  if (rest === "SKILL.md") return { dest: rel };
  if (rest.startsWith("references/")) {
    const inner = rest.slice("references/".length);
    if (inner.includes("/")) return { error: `skill ${skill}: ${rel} is in a subfolder of references/. Move or drop it in layout.json` };
    if (inner.endsWith(".md")) return { dest: rel };
  }
  if (rest.startsWith("scripts/")) return { dest: `scripts/${skill}/${rest.slice("scripts/".length)}` };
  return { error: `skill ${skill}: ${rel} is not SKILL.md or references/*.md (unmapped file)` };
}

function fenced(text) {
  let fence = "```";
  while (text.includes(fence)) fence += "`";
  return fence;
}

/**
 * Pure planning plus transforming: returns {files: Map<dest, string|Buffer>, ...}
 * or throws PackageError. Writes nothing.
 */
export function plan({ srcRoot, layout = loadLayout(), rules = loadRules(), subst = loadSubst() }) {
  srcRoot = resolve(srcRoot);
  const problems = [];
  const sources = walk(srcRoot);
  const sourceSet = new Set(sources);

  // Playbook groups become moves.
  const playbookDest = new Map();
  const playbookByName = new Map();
  for (const group of layout.playbookSkills ?? []) {
    for (const name of group.playbooks) {
      const src = `${layout.playbookSource}/${name}.md`;
      if (!sourceSet.has(src)) problems.push(`playbook ${name} of ${group.name}: ${src} does not exist`);
      if (playbookByName.has(name)) problems.push(`playbook ${name} is in two groups`);
      playbookDest.set(src, `skills/${group.name}/references/${name}.md`);
      playbookByName.set(name, `skills/${group.name}/references/${name}.md`);
    }
  }

  const bundled = new Set((layout.bundles ?? []).flatMap((b) => b.sources));
  const wraps = layout.wraps ?? {};
  const dest = new Map(); // source -> dest (null when dropped or only bundled)
  const dropReasons = layout.drop ?? {};
  for (const rel of sources) {
    const claims = [];
    if (rel in dropReasons || isDropped(rel, rules.dropped)) claims.push("drop");
    if (rel in (layout.moves ?? {})) claims.push("move");
    if (rel in wraps) claims.push("wrap");
    if (playbookDest.has(rel)) claims.push("playbook");
    if (claims.length > 1) {
      problems.push(`${rel}: ambiguous, claimed by ${claims.join(" and ")}`);
      continue;
    }
    const claim = claims[0];
    if (claim === "drop") dest.set(rel, null);
    else if (claim === "move") dest.set(rel, layout.moves[rel]);
    else if (claim === "wrap") dest.set(rel, wraps[rel].dest);
    else if (claim === "playbook") dest.set(rel, playbookDest.get(rel));
    else {
      const d = defaultDest(rel);
      if (!d.error) dest.set(rel, d.dest);
      else if (bundled.has(rel)) dest.set(rel, null);
      else problems.push(d.error);
    }
  }
  for (const [src, reason] of Object.entries(dropReasons)) {
    if (!sourceSet.has(src)) problems.push(`layout drop ${src} (${reason}): file does not exist`);
  }
  for (const src of [...Object.keys(layout.moves ?? {}), ...Object.keys(wraps), ...bundled]) {
    if (!sourceSet.has(src)) problems.push(`layout names ${src}, which does not exist`);
  }

  // Link rewriting.
  const gh = layout.github ?? {};
  const github = (repoRel) => `${gh.repo}/blob/${gh.branch}/${repoRel}`;
  const rewriteLinks = (text, src, forceGithub = false) => {
    const from = dest.get(src);
    return text.replace(LINK, (whole, target, anchor = "") => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return whole;
      const abs = normalize(join(srcRoot, dirname(src), target));
      const tRel = relative(srcRoot, abs).replaceAll("\\", "/");
      if (!existsSync(abs)) {
        problems.push(`${src}: link ](${target}) points at ${tRel}, which does not exist in the source`);
        return whole;
      }
      const d = dest.get(tRel);
      if (d && !forceGithub && statSync(abs).isFile()) {
        const r = posix.relative(posix.dirname(from), d);
        return `](${r}${anchor})`;
      }
      const repoRel = posix.normalize(posix.join(gh.repoPath ?? "", tRel));
      if (repoRel.startsWith("../")) {
        problems.push(`${src}: link ](${target}) leaves the repository`);
        return whole;
      }
      return `](${github(repoRel)}${anchor})`;
    });
  };

  // A script moves from skills/<skill>/scripts/ to scripts/<skill>/, so an import
  // that reaches into another skill's scripts must be re-aimed at its new place.
  const rewriteImports = (text, src) => {
    const from = dest.get(src);
    return text.replace(IMPORT, (whole, head, q, spec) => {
      const tRel = posix.normalize(posix.join(posix.dirname(src), spec));
      const d = dest.get(tRel);
      if (!d) {
        problems.push(`${src}: imports ${spec}, which is ${sourceSet.has(tRel) ? "not packaged" : "not in the source"}`);
        return whole;
      }
      const r = posix.relative(posix.dirname(from), d);
      return `${head}${q}${r.startsWith(".") ? r : "./" + r}${q}`;
    });
  };

  const files = new Map();
  const put = (d, content, origin) => {
    if (files.has(d)) problems.push(`${d}: two sources land here (${origin})`);
    files.set(d, content);
  };

  const rewritesByFile = new Map();
  for (const rw of layout.rewrites ?? []) {
    if (!sourceSet.has(rw.file) || dest.get(rw.file) == null) problems.push(`rewrite in ${rw.file}: file is not packaged`);
    rewritesByFile.set(rw.file, [...(rewritesByFile.get(rw.file) ?? []), rw]);
  }

  for (const [src, d] of dest) {
    if (d === null) continue;
    const abs = join(srcRoot, src);
    if (src in wraps) {
      const w = wraps[src];
      const body = readFileSync(abs, "utf8");
      const f = fenced(body);
      put(d, `${w.note}\n\n${f}${w.fence}\n${body.replace(/\n$/, "")}\n${f}\n`, src);
    } else if (d.startsWith("skills/") && d.endsWith(".md")) {
      let text = rewriteLinks(readFileSync(abs, "utf8"), src);
      for (const rw of rewritesByFile.get(src) ?? []) {
        if (!text.includes(rw.from)) problems.push(`${src}: rewrite text not found (the source drifted): ${JSON.stringify(rw.from)}`);
        else text = text.replace(rw.from, () => rw.to);
      }
      const idx = layout.playbookIndex;
      if (idx && idx.file === src) text = indexPlaybooks(text, idx.line, d, playbookByName, problems, src);
      put(d, text, src);
    } else if (SCRIPT_CODE.test(d)) put(d, rewriteImports(readFileSync(abs, "utf8"), src), src);
    else put(d, readFileSync(abs), src);
  }
  if (layout.playbookIndex && dest.get(layout.playbookIndex.file) == null) problems.push(`playbookIndex file ${layout.playbookIndex.file} is not packaged`);

  for (const b of layout.bundles ?? []) {
    let out = `# ${b.title}\n`;
    for (const src of b.sources) {
      if (!sourceSet.has(src)) continue;
      // Links inside license text cannot stay relative: the files they name are not siblings here.
      const text = rewriteLinks(readFileSync(join(srcRoot, src), "utf8"), src, true).replace(/\s+$/, "");
      const f = fenced(text);
      out += `\n## ${src}\n\n${f}\n${text}\n${f}\n`;
    }
    put(b.dest, out, `bundle ${b.dest}`);
  }

  for (const group of layout.playbookSkills ?? []) {
    const links = group.playbooks.map((n) => `- [${n}](references/${n}.md)`).join("\n");
    put(
      `skills/${group.name}/SKILL.md`,
      `---\nname: ${group.name}\ndescription: ${group.description}\n---\n\n# ${group.name}\n\nPlaybook steps that poteto-mode routes to. Open one only when poteto-mode names it.\n\n${links}\n`,
      `playbook skill ${group.name}`,
    );
  }

  applySubst(files, subst, problems);
  copyScriptPlaybooks(files, layout, playbookByName, problems);
  validateShape(files, problems);
  const dependencies = validateLinks(files, problems, layout.requires);
  if (problems.length) throw new PackageError(problems);
  return { files, sources, dependencies };
}

// check-playbooks.mjs reads the bundled playbooks from ../playbooks beside its
// own folder. Give it the packaged text, the same words the bot follows, with
// each relative link re-aimed from the copy's folder so it still resolves.
function copyScriptPlaybooks(files, layout, byName, problems) {
  const sp = layout.scriptPlaybooks;
  if (!sp) return;
  if (!files.has(sp.reader)) problems.push(`scriptPlaybooks: reader ${sp.reader} is not packaged`);
  for (const [name, d] of byName) {
    if (!files.has(d)) continue;
    const text = files.get(d).toString().replace(LINK, (whole, target, anchor = "") => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) return whole;
      return `](${posix.relative(sp.dest, posix.join(posix.dirname(d), target))}${anchor})`;
    });
    files.set(`${sp.dest}/${name}.md`, text);
  }
}

function indexPlaybooks(text, line, fileDest, byName, problems, src) {
  if (!text.includes(line)) {
    problems.push(`${src}: playbook index line not found (the source drifted)`);
    return text;
  }
  const seen = new Set();
  const links = line.replace(/\.$/, "").split(", ").map((title) => {
    const name = kebab(title);
    const d = byName.get(name);
    if (!d) {
      problems.push(`${src}: playbook index names ${JSON.stringify(title)}, which is in no playbook group`);
      return title;
    }
    seen.add(name);
    return `[${title}](${posix.relative(posix.dirname(fileDest), d)})`;
  });
  for (const name of byName.keys()) if (!seen.has(name)) problems.push(`${src}: playbook ${name} is missing from the playbook index line`);
  return text.replace(line, () => links.join(", ") + ".");
}

// Preserve pstack's compatibility layout, even when the app accepts more.
function validateShape(files, problems) {
  const refs = new Map();
  const skillsSeen = new Set();
  for (const [d, content] of files) {
    if (d === "LICENSE" || (d.startsWith("scripts/") && posix.normalize(d) === d)) continue;
    const m = SKILL_FILE.exec(d);
    if (!m) {
      problems.push(`${d}: not a supported bundle path`);
      continue;
    }
    const [, skill, rest] = m;
    skillsSeen.add(skill);
    const isRef = /^references\/[^/]+\.md$/.test(rest);
    if (rest !== "SKILL.md" && !isRef) {
      problems.push(`skill ${skill}: ${d} is not SKILL.md or a flat references/*.md`);
      continue;
    }
    if (isRef) refs.set(skill, (refs.get(skill) ?? 0) + 1);
    if (isRef && /readme/i.test(rest)) problems.push(`skill ${skill}: ${d} has README in its name. Rename it in layout.json`);
    const bytes = Buffer.byteLength(content);
    if (bytes > MAX_BYTES) problems.push(`skill ${skill}: ${d} is ${bytes} bytes, over the ${MAX_BYTES}-byte package limit`);
  }
  for (const [skill, n] of refs) if (n > MAX_REFERENCES) problems.push(`skill ${skill}: ${n} references, the package allows ${MAX_REFERENCES}`);
  for (const skill of skillsSeen) if (!files.has(`skills/${skill}/SKILL.md`)) problems.push(`skill ${skill}: no SKILL.md`);
}

// Collect direct cross-skill references after substitutions have run.
function validateLinks(files, problems, declaredRequirements = {}) {
  const dependencies = new Map();
  const declarations = new Map(Object.entries(declaredRequirements));
  for (const name of declarations.keys()) {
    if (!files.has(`skills/${name}/SKILL.md`)) problems.push(`declared dependencies for unpackaged skill ${name}`);
  }
  for (const [d, content] of files) {
    const from = SKILL_FILE.exec(d)?.[1];
    if (!from || !SUBST_TARGET.test(d)) continue;
    const text = content.toString();
    const requireSkill = (to) => {
      if (!to || to === from) return;
      if (!dependencies.has(from)) dependencies.set(from, new Set());
      dependencies.get(from).add(to);
    };
    for (const [, target] of text.matchAll(LINK)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) continue;
      const t = posix.normalize(posix.join(posix.dirname(d), target));
      if (!files.has(t)) problems.push(`${d}: link ](${target}) points at ${t}, which is not in the package`);
      requireSkill(SKILL_FILE.exec(t)?.[1]);
    }
    const namedSkills = new Set([...text.matchAll(PRINCIPLE)].map(([, name]) => name));
    if (d === `skills/${from}/SKILL.md`) {
      for (const name of declarations.get(from) ?? []) namedSkills.add(name);
    }
    if (d === "skills/poteto-mode/SKILL.md") {
      const index = markdownSection(text, "Principles") ?? "";
      for (const [, title, slug] of index.matchAll(/^- \*\*([^\n*]+)\*\*(?: \(\*\*(principle-[a-z0-9-]+)\*\*\))?[. ]/gm)) {
        namedSkills.add(slug ?? `principle-${kebab(title.replace(/[^a-z0-9 -]/gi, ""))}`);
      }
    }
    for (const to of namedSkills) {
      if (!files.has(`skills/${to}/SKILL.md`)) problems.push(`${d}: required skill ${to} is not in the package`);
      requireSkill(to);
    }
  }
  return dependencies;
}

function markdownSection(text, heading) {
  const body = text.replaceAll("\r\n", "\n").split(`\n## ${heading}\n`)[1];
  return body?.split(/^## /m, 1)[0];
}

export function skillsToTurnOff(note) {
  const section = markdownSection(note, "Skills to turn off");
  if (!section) throw new PackageError([`${SETUP_NOTE} has no '## Skills to turn off' section`]);
  return new Set([...section.matchAll(/^- `([a-z0-9-]+)`$/gm)].map((m) => m[1]));
}

function releaseManifest(files, dependencies, pstackCommit) {
  if (pstackCommit !== null && (typeof pstackCommit !== "string" || !COMMIT.test(pstackCommit))) {
    throw new PackageError(["expected pstackCommit to be a full Git commit or null"]);
  }
  const off = files.has(SETUP_NOTE) ? skillsToTurnOff(files.get(SETUP_NOTE).toString()) : new Set();
  const skills = new Map();
  const scripts = [];
  const assets = [];
  for (const [path, content] of [...files].sort(([a], [b]) => cmp(a, b))) {
    const sha256 = createHash("sha256").update(content).digest("hex");
    const match = SKILL_FILE.exec(path);
    if (!match) {
      (path.startsWith("scripts/") ? scripts : assets).push({ path, sha256 });
      continue;
    }
    const [, skill, localPath] = match;
    if (!skills.has(skill)) skills.set(skill, { enabled: !off.has(skill), files: [], requires: [...(dependencies.get(skill) ?? [])].sort(cmp) });
    skills.get(skill).files.push({ path: localPath, sha256 });
  }
  for (const name of off) {
    if (!skills.has(name)) throw new PackageError([`turn-off list names ${name}, which is not packaged`]);
  }
  return { format: 1, pstackCommit, verifiedMausVersion: VERIFIED_MAUS_VERSION, skills: Object.fromEntries(skills), scripts, assets };
}

export function verifyBundle(outDir, { layout = loadLayout() } = {}) {
  const files = new Map();
  const problems = [];
  function collect(dir, prefix = "") {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = prefix + entry.name;
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) collect(abs, path + "/");
      else if (entry.isFile()) files.set(path, readFileSync(abs));
      else problems.push(`${path}: not a regular bundle file`);
    }
  }
  collect(outDir);
  const payload = files.get(MANIFEST_NAME);
  if (!payload) throw new PackageError([`${MANIFEST_NAME}: missing from the bundle`]);
  let actual;
  try {
    actual = JSON.parse(payload.toString());
  } catch {
    throw new PackageError([`${MANIFEST_NAME}: invalid JSON`]);
  }
  if (actual?.format !== 1 || actual.verifiedMausVersion !== VERIFIED_MAUS_VERSION ||
      !actual.skills || typeof actual.skills !== "object" || Array.isArray(actual.skills)) {
    throw new PackageError([`${MANIFEST_NAME}: unsupported release contract`]);
  }
  files.delete(MANIFEST_NAME);
  validateShape(files, problems);
  const dependencies = validateLinks(files, problems, layout.requires);
  if (problems.length) throw new PackageError(problems);
  const expected = releaseManifest(files, dependencies, actual.pstackCommit);
  for (const name of new Set([...Object.keys(expected.skills), ...Object.keys(actual.skills)])) {
    if (!isDeepStrictEqual(actual.skills[name], expected.skills[name])) {
      problems.push(`skill ${name}: manifest inventory, checksum, enabled state or dependencies do not match`);
    }
  }
  if (!isDeepStrictEqual(actual.scripts, expected.scripts)) problems.push("scripts: manifest inventory or checksum does not match");
  if (!isDeepStrictEqual(actual.assets, expected.assets)) problems.push("assets: manifest inventory or checksum does not match");
  if (!problems.length && !isDeepStrictEqual(actual, expected)) problems.push(`${MANIFEST_NAME}: unexpected release metadata`);
  if (problems.length) throw new PackageError(problems);
  return expected;
}

export function build({ srcRoot, outDir, layout = loadLayout(), rules = loadRules(), subst = loadSubst(), pstackCommit = null }) {
  srcRoot = resolve(srcRoot);
  outDir = resolve(outDir);
  if (srcRoot === outDir || srcRoot.startsWith(outDir + "/") || srcRoot.startsWith(outDir + "\\")) {
    throw new PackageError([`output ${outDir} would erase the source ${srcRoot}`]);
  }
  const { files, sources, dependencies } = plan({ srcRoot, layout, rules, subst });
  const manifest = releaseManifest(files, dependencies, pstackCommit);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const [d, content] of [...files].sort((a, b) => cmp(a[0], b[0]))) {
    const p = join(outDir, d);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  writeFileSync(join(outDir, MANIFEST_NAME), JSON.stringify(manifest, null, 2) + "\n");
  const names = [...files.keys()];
  const skillDirs = new Set(names.filter((n) => n.startsWith("skills/")).map((n) => n.split("/")[1]));
  const sumDesc = (texts) => texts.reduce((n, t) => n + [...descriptionOf(t)].length, 0);
  const sourceSkills = sources.filter((s) => /^skills\/[^/]+\/SKILL\.md$/.test(s));
  return {
    skills: skillDirs.size,
    sourceSkills: sourceSkills.length,
    references: names.filter((n) => /^skills\/[^/]+\/references\//.test(n)).length,
    scripts: names.filter((n) => n.startsWith("scripts/")).length,
    descriptionChars: {
      source: sumDesc(sourceSkills.map((s) => readFileSync(join(srcRoot, s), "utf8"))),
      dist: sumDesc(names.filter((n) => /^skills\/[^/]+\/SKILL\.md$/.test(n)).map((n) => files.get(n).toString())),
    },
  };
}

function main(argv) {
  let out = "dist/maus";
  let check = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out" && argv[i + 1]) out = argv[++i];
    else if (argv[i] === "--check") check = true;
    else {
      process.stderr.write("usage: tools/maus-package.mjs [--out dist/maus] [--check]\n");
      return 2;
    }
  }
  const srcRoot = fileURLToPath(new URL("../plugins/pstack", import.meta.url));
  try {
    if (check) {
      const manifest = verifyBundle(resolve(out));
      process.stdout.write(`maus-package: verified ${Object.keys(manifest.skills).length} skills and ${manifest.scripts.length} script payload files in ${out}\n`);
      return 0;
    }
    const repoRoot = resolve(srcRoot, "../..");
    const revision = existsSync(join(repoRoot, ".git"))
      ? spawnSync("git", ["rev-parse", "HEAD"], { cwd: repoRoot, encoding: "utf8" }).stdout?.trim()
      : null;
    const s = build({ srcRoot, outDir: resolve(out), pstackCommit: revision || null });
    process.stdout.write(
      `maus-package: ${s.skills} skills (source ${s.sourceSkills}), ${s.references} references, ${s.scripts} scripts, description chars source ${s.descriptionChars.source} -> dist ${s.descriptionChars.dist}, wrote ${out}\n`,
    );
    return 0;
  } catch (e) {
    if (!(e instanceof PackageError) && e.code !== "ENOENT") throw e;
    process.stderr.write(`maus-package: ${e.message}\n`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
