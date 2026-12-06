#!/usr/bin/env node
// Build dist/maus/: pstack's skills shaped for the OpenMausBot skill importer.
//
//   maus-package.mjs [--out dist/maus]
//
// The importer keeps only SKILL.md and at most 8 flat references/*.md of at most
// 32 KB per skill, none named README, and drops everything else without a word. This tool fails
// loudly instead. tools/maus/layout.json maps every source file under
// plugins/pstack/ to its place (or a reason it is dropped); a file with no
// place is an error. Then every tools/maus/subst/*.json rewrites the packaged
// skill text for OpenMausBot; a rule that matches nothing is an error, so
// upstream wording drift cannot pass silently. Nothing is written unless every
// check passes.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDropped, loadRules } from "./maus-scan.mjs";
import { parseSubstitutions } from "./sync.mjs";

export const MAX_REFERENCES = 8;
export const MAX_BYTES = 32768;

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
    if (inner.includes("/")) return { error: `skill ${skill}: ${rel} is in a subfolder of references/; the importer drops it. Move or drop it in layout.json` };
    if (inner.endsWith(".md")) return { dest: rel };
  }
  if (rest.startsWith("scripts/")) return { dest: `scripts/${skill}/${rest.slice("scripts/".length)}` };
  return { error: `skill ${skill}: ${rel} is not SKILL.md or references/*.md (unmapped file; the importer drops it)` };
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
  validateLinks(files, problems);
  if (problems.length) throw new PackageError(problems);
  return { files, sources };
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

// What the importer would drop silently, as errors.
function validateShape(files, problems) {
  const refs = new Map();
  const skillsSeen = new Set();
  for (const [d, content] of files) {
    const m = /^skills\/([^/]+)\/(.+)$/.exec(d);
    if (!m) continue;
    const [, skill, rest] = m;
    skillsSeen.add(skill);
    const isRef = /^references\/[^/]+\.md$/.test(rest);
    if (rest !== "SKILL.md" && !isRef) {
      problems.push(`skill ${skill}: ${d} is not SKILL.md or a flat references/*.md; the importer drops it`);
      continue;
    }
    if (isRef) refs.set(skill, (refs.get(skill) ?? 0) + 1);
    if (isRef && /readme/i.test(rest)) problems.push(`skill ${skill}: ${d} has README in its name; the importer drops it. Rename it in layout.json`);
    const bytes = Buffer.byteLength(content);
    if (bytes > MAX_BYTES) problems.push(`skill ${skill}: ${d} is ${bytes} bytes, over the ${MAX_BYTES} byte importer limit`);
  }
  for (const [skill, n] of refs) if (n > MAX_REFERENCES) problems.push(`skill ${skill}: ${n} references, the importer keeps ${MAX_REFERENCES}`);
  for (const skill of skillsSeen) if (!files.has(`skills/${skill}/SKILL.md`)) problems.push(`skill ${skill}: no SKILL.md`);
}

// A relative link in packaged skill text must name a packaged file; substitutions add links.
function validateLinks(files, problems) {
  for (const [d, content] of files) {
    if (!SUBST_TARGET.test(d)) continue;
    for (const [, target] of content.toString().matchAll(LINK)) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) continue;
      const t = posix.normalize(posix.join(posix.dirname(d), target));
      if (!files.has(t)) problems.push(`${d}: link ](${target}) points at ${t}, which is not in the package`);
    }
  }
}

export function build({ srcRoot, outDir, layout = loadLayout(), rules = loadRules(), subst = loadSubst() }) {
  srcRoot = resolve(srcRoot);
  outDir = resolve(outDir);
  if (srcRoot === outDir || srcRoot.startsWith(outDir + "/") || srcRoot.startsWith(outDir + "\\")) {
    throw new PackageError([`output ${outDir} would erase the source ${srcRoot}`]);
  }
  const { files, sources } = plan({ srcRoot, layout, rules, subst });
  rmSync(outDir, { recursive: true, force: true });
  for (const [d, content] of [...files].sort((a, b) => cmp(a[0], b[0]))) {
    const p = join(outDir, d);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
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
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--out" && argv[i + 1]) out = argv[++i];
    else {
      process.stderr.write("usage: tools/maus-package.mjs [--out dist/maus]\n");
      return 2;
    }
  }
  const srcRoot = fileURLToPath(new URL("../plugins/pstack", import.meta.url));
  try {
    const s = build({ srcRoot, outDir: resolve(out) });
    process.stdout.write(
      `maus-package: ${s.skills} skills (source ${s.sourceSkills}), ${s.references} references, ${s.scripts} scripts, description chars source ${s.descriptionChars.source} -> dist ${s.descriptionChars.dist}, wrote ${out}\n`,
    );
    return 0;
  } catch (e) {
    if (!(e instanceof PackageError)) throw e;
    process.stderr.write(`maus-package: ${e.message}\n`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
