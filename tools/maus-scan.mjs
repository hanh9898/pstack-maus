#!/usr/bin/env node
// Scan pstack for what will not run as-is on OpenMausBot. Port of the audit's scan.py.
//
//   maus-scan.mjs <plugin root> <installed skills dir> [--kinds a,b]
//       Same TSV as scan.py: kind, file, line, match, excerpt.
//   maus-scan.mjs --dist <dir> [--kinds a,b]
//       Scan one packaged tree. Adds an `action` column from tools/maus/rules.json
//       and exits 1 if any row still needs "map" or "viết lại".
//
// Kinds: cc:<name> (a Claude Code tool name or convention), missing-install,
// outside-skills, link-broken, link-uninstalled, link-outside.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const PATTERNS = [
  ["agent-tool", /`Agent`|\bAgent tool\b|\bAgent call/],
  ["subagent-type", /subagent_type/],
  ["run-in-background", /run_in_background/],
  ["plugin-agent", /\bpstack:[a-z][a-z-]+/],
  ["ask-user-question", /AskUserQuestion/],
  ["todo-tools", /TodoWrite|TaskCreate|TaskUpdate|CLAUDE_CODE_ENABLE_TODO_TOOLS/],
  ["skill-tool", /`Skill` tool/],
  ["schedule", /(?<![\w/])\/loop\b|ScheduleWakeup|CronCreate|CronList/],
  ["hooks", /SessionStart|PreToolUse|PostToolUse|hooks\.json|PSTACK_SESSION_HOOK/],
  ["plugin-root", /CLAUDE_PLUGIN_ROOT|<plugin>|\.claude-plugin|plugin\.json/],
  ["claude-config", /CLAUDE_CONFIG_DIR|~\/\.claude\b|\$HOME\/\.claude|\.claude\//],
  ["claude-md", /CLAUDE\.md/],
  ["models-sheet", /pstack-models\.md/],
  ["disable-invocation", /disable-model-invocation/],
  ["plan-mode", /\bplan mode\b|ExitPlanMode|EnterPlanMode/],
  ["worktree-tool", /EnterWorktree|ExitWorktree|isolation:\s*"?worktree/],
  ["desktop-app", /mcp__ccd_\w+|Claude desktop app/],
  ["cursor", /\bCursor\b|cursor-team-kit|\bBugbot\b/],
  ["other-runtime", /\bOn (Codex|Pi|GitHub Copilot|Muse|Antigravity|Vibe|MiniMax Code|OMP|Kimi Code CLI|Grok Build|DeepSeek Harness|OpenCode 2)\b/],
  ["gh-cli", /\bgh (pr|api|run|issue|repo|auth)\b/],
  ["unix-only", /\bsudo\b|\bbrew install\b|\bzsh\b|\bosascript\b|\bpbcopy\b|\bmacOS\b/],
  ["node-script", /\bnode [^\s`]*\.mjs\b/],
  ["bash-script", /\bbash [^\s`]*\.sh\b|scripts\/[\w-]+\.sh\b/],
  ["java-tla", /tla2tools|\bjava\b|\bTLC\b/],
];
const LINK = /\]\(([^)\s#]+)(?:#[^)]*)?\)/g;
const TEXT_EXT = new Set([".md", ".sh", ".mjs", ".js", ".ts", ".json", ".yaml", ".yml", ".tsv", ".awk", ".ps1", ".tla", ".cfg", ".py", ".txt", ".toml", ""]);
// Python's str.splitlines breaks on more than \n.
const LINE_BREAK = /\r\n|[\n\r\v\f\x1c\x1d\x1e\x85\u2028\u2029]/;

const rel = (path, root) => relative(root, path).replaceAll("\\", "/");
const clean = (s) => Array.from(s.replace(/[\t\r\n]+/g, " ").trim()).slice(0, 160).join("");
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function allFiles(root) {
  const out = [];
  for (const entry of readdirSync(root, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
    if (entry.isDirectory()) {
      if (entry.name !== ".git") out.push(...allFiles(join(root, entry.name)));
    } else out.push(join(root, entry.name));
  }
  return out;
}

function readLines(path) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(readFileSync(path));
    const lines = text.split(LINE_BREAK);
    if (lines.at(-1) === "") lines.pop();
    return lines;
  } catch {
    return null;
  }
}

// `inst` is the installed skills dir, or null when scanning a packaged tree on its own.
export function scan(srcRoot, inst) {
  srcRoot = resolve(srcRoot);
  const rows = [];
  for (const path of allFiles(srcRoot)) {
    const r = rel(path, srcRoot);
    const inSkills = inst === null || r.startsWith("skills/");
    if (inst !== null) {
      if (inSkills) {
        if (!existsSync(join(inst, r.slice("skills/".length)))) rows.push(["missing-install", r, "0", "", "not in the bot's skills folder"]);
      } else rows.push(["outside-skills", r, "0", "", "skill import never brings this file"]);
    }
    if (!TEXT_EXT.has(extname(basename(r)).toLowerCase())) continue;
    const lines = readLines(path);
    if (lines === null) continue;
    lines.forEach((line, i) => {
      const n = String(i + 1);
      for (const [kind, rx] of PATTERNS) {
        const m = rx.exec(line);
        if (m) rows.push(["cc:" + kind, r, n, m[0], clean(line)]);
      }
      if (!r.endsWith(".md")) return;
      for (const m of line.matchAll(LINK)) {
        const target = m[1];
        if (/^[a-z]+:/.test(target) || target.startsWith("/")) continue;
        const srcTarget = normalize(join(dirname(path), target));
        const tRel = rel(srcTarget, srcRoot);
        const inTree = inst === null ? !tRel.startsWith("../") : tRel.startsWith("skills/") && inSkills;
        if (!inTree) {
          rows.push([existsSync(srcTarget) ? "link-outside" : "link-broken", r, n, target, "-> " + tRel]);
          continue;
        }
        if (inst === null) {
          if (!existsSync(srcTarget)) rows.push(["link-broken", r, n, target, "-> " + tRel]);
          continue;
        }
        if (existsSync(join(inst, tRel.slice("skills/".length)))) continue;
        rows.push([existsSync(srcTarget) ? "link-uninstalled" : "link-broken", r, n, target, "-> " + tRel]);
      }
    });
  }
  return rows.sort((a, b) => cmp(a[0], b[0]) || cmp(a[1], b[1]) || Number(a[2]) - Number(b[2]) || cmp(a[3], b[3]));
}

export const needsWork = (action) => action === "map" || action === "viết lại";

export const ACTIONS = new Set(["giữ", "bỏ", "map", "viết lại"]);

// rules.overrides narrows a kind's action for some files: each entry names its
// kinds, a `files` regex over the scanned path, the action, and the reason. The
// first entry that matches a row wins. A malformed entry throws, naming it.
export function parseRules(doc) {
  const overrides = (doc.overrides ?? []).map((o, i) => {
    const fail = (m) => {
      throw new Error(`rules.json overrides[${i}]: ${m}`);
    };
    if (!Array.isArray(o.kinds) || !o.kinds.length) fail("needs a non-empty kinds list");
    for (const k of o.kinds) if (!(k in doc.kinds)) fail(`unknown kind ${k}`);
    if (typeof o.files !== "string" || !o.files) fail("needs a files regex");
    if (!ACTIONS.has(o.action)) fail(`action must be one of ${[...ACTIONS].join(", ")}`);
    if (typeof o.reason !== "string" || !o.reason) fail("needs a reason");
    let files;
    try {
      files = new RegExp(o.files);
    } catch (e) {
      fail(`files ${JSON.stringify(o.files)} is not a valid regex: ${e.message}`);
    }
    return { ...o, kinds: new Set(o.kinds), files };
  });
  return { ...doc, overrides };
}

export function loadRules() {
  return parseRules(JSON.parse(readFileSync(new URL("./maus/rules.json", import.meta.url), "utf8")));
}

// A file the audit dropped as a whole carries "bỏ" for every row. Packaged paths
// have no skills/ prefix, so a rule also matches with it removed.
export function isDropped(file, dropped) {
  return dropped.some((d) => [d, d.replace(/^skills\//, "")].some((p) => file === p || (p.endsWith("/**") && file.startsWith(p.slice(0, -2)))));
}

export function actionFor(row, rules) {
  if (isDropped(row[1], rules.dropped)) return "bỏ";
  const o = (rules.overrides ?? []).find((o) => o.kinds.has(row[0]) && o.files.test(row[1]));
  if (o) return o.action;
  const rule = rules.kinds[row[0]];
  if (!rule) throw new Error(`no rule for kind ${row[0]}`);
  return rule.action;
}

export function filterKinds(rows, kinds) {
  if (!kinds) return rows;
  const want = new Set(kinds.flatMap((k) => [k, "cc:" + k]));
  return rows.filter((row) => want.has(row[0]));
}

const tsv = (cells) => cells.map(clean).join("\t") + "\n";

function main(argv) {
  const pos = [];
  let dist = null;
  let kinds = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dist") dist = argv[++i];
    else if (argv[i] === "--kinds") kinds = (argv[++i] ?? "").split(",").filter(Boolean);
    else pos.push(argv[i]);
  }
  if (dist === undefined || (dist === null ? pos.length !== 2 : pos.length !== 0)) {
    process.stderr.write("usage: tools/maus-scan.mjs <plugin root> <installed skills dir> [--kinds a,b]\n       tools/maus-scan.mjs --dist <dir> [--kinds a,b]\n");
    return 2;
  }
  let out = "";
  let code = 0;
  if (dist === null) {
    out += tsv(["kind", "file", "line", "match", "excerpt"]);
    for (const row of filterKinds(scan(pos[0], resolve(pos[1])), kinds)) out += tsv(row);
  } else {
    const rules = loadRules();
    out += tsv(["kind", "file", "line", "match", "excerpt", "action"]);
    for (const row of filterKinds(scan(dist, null), kinds)) {
      const action = actionFor(row, rules);
      if (needsWork(action)) code = 1;
      out += tsv([...row, action]);
    }
  }
  process.stdout.write(out);
  return code;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
