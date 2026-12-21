#!/usr/bin/env bun
/**
 * Sync upstream backnotprop/pstack skills into pstack-openmaus/skills/ using a
 * 3-layer model:
 *   1. Upstream passthrough + deterministic mechanical transforms (auto-synced)
 *   2. Minimal file-level overrides under pstack-openmaus/overrides/<skill>/
 *   3. OpenMausBot-only extensions (openmausbot-harness, department-*, *-of-the-day)
 *
 * Usage:
 *   bun scripts/sync-pstack.ts [--ref <git-ref>] [--source <local-pstack-dir>] [--check]
 */
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface UpstreamLock {
  repo: string;
  commit: string;
  syncedAt: string;
  overrides: string[];
  excludedSubpaths: string[];
}

export interface SyncOptions {
  addonDir: string;
  sourceDir?: string;
  ref?: string;
  check?: boolean;
}

export interface SyncResult {
  oldCommit: string;
  newCommit: string;
  upstreamSkills: number;
  overriddenFiles: number;
  overrideDrift: Array<{ skill: string; diffStat: string }>;
  checkDiffs: string[];
}

export const HARNESS_BANNER =
  "> **OpenMausBot:** pair with `openmausbot-harness`; active Department gates, native handoffs, configured models (`inherit-parent`), and the repository's forge CLI override IDE-specific steps below.";

const HARNESS_TRIGGER_RE =
  /\b(Cursor|Claude Code|Codex|subagent|generalPurpose|poteto-agent|AskQuestion|TodoWrite|gh pr|agent-transcripts|pstack-models|cursor-team-kit|scripts\/watch-pr)\b|\/loop\b|\/deslop\b/;

interface ParagraphAdaptation {
  path: string;
  label: string;
  title: string;
  upstream: string;
  adapted: string;
}

const PARAGRAPH_ADAPTATIONS: ParagraphAdaptation[] = [
  {
    path: "principle-make-operations-idempotent/SKILL.md",
    label: "idempotency guidance",
    title: "Scout, then finish",
    upstream:
      "Derive each step from the state that exists, not from what the previous run meant to do. Read the current state, compare it to the goal, and apply only the difference.",
    adapted:
      "Scout: read the target. Already correct? Stop. Unknown? Don't write. Finisher: apply only the difference, conditional on the state you saw; if it changed, scout again.",
  },
  {
    path: "principle-test-behavior-not-implementation/SKILL.md",
    label: "test-keeping",
    title: "Silence is not proof",
    upstream:
      "Keep a test that catches the first edit and survives the second. Rewrite or delete the rest. Drive the code through its public interface with a concrete input, and derive the expected value from the requirement. What an external service receives is behavior. A call to an internal helper is not. Pair \"this never happens\" with a case where it does happen. Assert the error type that callers branch on, not the message.",
    adapted:
      "Silence is not proof: break the behavior once and watch the test go red; a test never seen failing counts as missing. Name it for the observable behavior, so a newcomer reading only the failure knows what broke. Rewrite or delete the rest. Drive the code through its public interface with a concrete input, and derive the expected value from the requirement. What an external service receives is behavior. A call to an internal helper is not. Pair \"this never happens\" with a case where it does happen. Assert the error type that callers branch on, not the message.",
  },
];

export function stripDisableModelInvocation(markdown: string): string {
  const m = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return markdown;
  const fmLines = m[1]!
    .split(/\r?\n/)
    .filter((line) => !/^\s*disable-model-invocation\s*:/.test(line));
  return `---\n${fmLines.join("\n")}\n---\n${m[2]!}`;
}

export function rewriteSiblingLinks(markdown: string): string {
  return markdown
    .replace(/\[[^\]]+\]\(\.\.\/([a-z0-9-]+)\/SKILL\.md\)/g, "**$1**")
    .replace(/\[[^\]]+\]\(\.\.\/poteto-mode\/(playbooks\/[^)]+)\)/g, "**poteto-mode** (`$1`)");
}

export function injectHarnessBannerIfNeeded(markdown: string): string {
  if (markdown.includes(HARNESS_BANNER) || !HARNESS_TRIGGER_RE.test(markdown)) {
    return markdown;
  }
  const lines = markdown.split(/\r?\n/);
  let bodyStart = 0;
  if (lines[0] === "---") {
    const endIdx = lines.indexOf("---", 1);
    if (endIdx !== -1) bodyStart = endIdx + 1;
  }
  for (let i = bodyStart; i < lines.length; i++) {
    if (/^#{1,3}\s+/.test(lines[i]!)) {
      lines.splice(i + 1, 0, "", HARNESS_BANNER);
      return lines.join("\n");
    }
  }
  lines.splice(bodyStart, 0, "", HARNESS_BANNER, "");
  return lines.join("\n");
}

export function transformUpstreamMarkdown(markdown: string, isSkillMd: boolean): string {
  let out = isSkillMd ? stripDisableModelInvocation(markdown) : markdown;
  out = rewriteSiblingLinks(out);
  out = injectHarnessBannerIfNeeded(out);
  return out.endsWith("\n") ? out : `${out}\n`;
}

function applyParagraphAdaptation(markdown: string, adaptation: ParagraphAdaptation): string {
  const parts = markdown.split(/(\r?\n\r?\n|\r?\n$)/);
  const matches = parts.filter((part) => part === adaptation.upstream || part === adaptation.adapted);
  if (matches.length !== 1) {
    throw new Error(`${adaptation.path}: expected one ${adaptation.label} paragraph; review the ${adaptation.title} adaptation against upstream.`);
  }
  return parts.map((part) => part === adaptation.upstream ? adaptation.adapted : part).join("");
}

function isExcluded(skillRelPath: string, excludedSubpaths: string[]): boolean {
  const parts = skillRelPath.split("/");
  if (parts.some((p) => p === ".DS_Store" || p === "node_modules" || p === "__pycache__" || p === ".git")) {
    return true;
  }
  for (const pattern of excludedSubpaths) {
    if (pattern.startsWith("*/")) {
      const suffix = pattern.slice(2);
      if (parts.length >= 2 && parts.slice(1).join("/") === suffix) return true;
      if (parts.length >= 2 && parts[1] === suffix) return true;
    } else if (skillRelPath === pattern || skillRelPath.startsWith(`${pattern}/`)) {
      return true;
    }
  }
  return false;
}

function walkFiles(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    const st = lstatSync(full);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) {
      out.push(...walkFiles(full, base));
    } else if (st.isFile()) {
      out.push(relative(base, full).replace(/\\/g, "/"));
    }
  }
  return out;
}

function git(cwd: string, args: string[]): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function resolveUpstreamCheckout(lock: UpstreamLock, sourceDir?: string, ref?: string): { dir: string; commit: string; temp: boolean } {
  if (sourceDir) {
    const abs = resolve(sourceDir);
    let commit = lock.commit;
    if (existsSync(join(abs, ".git"))) {
      commit = git(abs, ["rev-parse", ref || "HEAD"]);
    }
    return { dir: abs, commit, temp: false };
  }
  const tmp = mkdtempSync(join(tmpdir(), "pstack-upstream-"));
  const targetRef = ref || lock.commit;
  execFileSync("git", ["init", "-q"], { cwd: tmp });
  execFileSync("git", ["remote", "add", "origin", lock.repo], { cwd: tmp });
  execFileSync("git", ["fetch", "--depth=1", "origin", targetRef], { cwd: tmp, stdio: ["ignore", "pipe", "pipe"] });
  execFileSync("git", ["checkout", "-q", "FETCH_HEAD"], { cwd: tmp });
  const commit = git(tmp, ["rev-parse", "HEAD"]);
  return { dir: tmp, commit, temp: true };
}

function computeOverrideDrift(
  repo: string,
  oldCommit: string,
  newCommit: string,
  overrides: string[],
  checkoutDir: string,
): Array<{ skill: string; diffStat: string }> {
  if (!oldCommit || oldCommit === newCommit || !existsSync(join(checkoutDir, ".git"))) {
    return [];
  }
  try {
    try {
      git(checkoutDir, ["cat-file", "-e", `${oldCommit}^{commit}`]);
    } catch {
      execFileSync("git", ["fetch", "--depth=1", "origin", oldCommit], {
        cwd: checkoutDir,
        stdio: ["ignore", "pipe", "pipe"],
      });
    }
  } catch {
    return [];
  }
  const report: Array<{ skill: string; diffStat: string }> = [];
  for (const skill of overrides) {
    try {
      const stat = git(checkoutDir, ["diff", "--stat", `${oldCommit}..${newCommit}`, "--", `skills/${skill}`]);
      if (stat) report.push({ skill, diffStat: stat });
    } catch {
      // Ignore if skill did not exist in old commit
    }
  }
  return report;
}

export function syncPstack(opts: SyncOptions): SyncResult {
  const addonDir = resolve(opts.addonDir);
  const lockPath = join(addonDir, "upstream-lock.json");
  const skillsDir = join(addonDir, "skills");
  const overridesDir = join(addonDir, "overrides");
  const lock: UpstreamLock = JSON.parse(readFileSync(lockPath, "utf8"));

  const upstream = resolveUpstreamCheckout(lock, opts.sourceDir, opts.ref);
  try {
    const upSkillsDir = join(upstream.dir, "skills");
    if (!existsSync(upSkillsDir)) {
      throw new Error(`Upstream checkout missing skills/ directory: ${upSkillsDir}`);
    }
    const upstreamSkillNames = readdirSync(upSkillsDir)
      .filter((name) => lstatSync(join(upSkillsDir, name)).isDirectory())
      .sort();

    const stagedRoot = mkdtempSync(join(tmpdir(), "pstack-staged-"));
    let overriddenFiles = 0;
    const adaptedPaths = new Set<string>();

    try {
      for (const skill of upstreamSkillNames) {
        const srcSkill = join(upSkillsDir, skill);
        const dstSkill = join(stagedRoot, skill);
        mkdirSync(dstSkill, { recursive: true });

        for (const rel of walkFiles(srcSkill)) {
          const skillRel = `${skill}/${rel}`;
          if (isExcluded(skillRel, lock.excludedSubpaths)) continue;
          const srcFile = join(srcSkill, rel);
          const dstFile = join(dstSkill, rel);
          mkdirSync(dirname(dstFile), { recursive: true });
          if (rel.endsWith(".md")) {
            const raw = readFileSync(srcFile, "utf8");
            const transformed = transformUpstreamMarkdown(raw, rel === "SKILL.md");
            const adaptation = PARAGRAPH_ADAPTATIONS.find((a) => a.path === skillRel);
            if (adaptation) {
              writeFileSync(dstFile, applyParagraphAdaptation(transformed, adaptation), "utf8");
              adaptedPaths.add(skillRel);
            } else {
              writeFileSync(dstFile, transformed, "utf8");
            }
          } else {
            copyFileSync(srcFile, dstFile);
            const mode = lstatSync(srcFile).mode;
            if (mode & 0o111) chmodSync(dstFile, 0o755);
          }
        }

        // Layer 2: file-level override overlay
        const ovSkillDir = join(overridesDir, skill);
        if (existsSync(ovSkillDir)) {
          for (const rel of walkFiles(ovSkillDir)) {
            const srcFile = join(ovSkillDir, rel);
            const dstFile = join(dstSkill, rel);
            mkdirSync(dirname(dstFile), { recursive: true });
            copyFileSync(srcFile, dstFile);
            const mode = lstatSync(srcFile).mode;
            if (mode & 0o111) chmodSync(dstFile, 0o755);
            overriddenFiles++;
          }
        }
      }

      for (const adaptation of PARAGRAPH_ADAPTATIONS) {
        if (!adaptedPaths.has(adaptation.path)) {
          throw new Error(`Missing upstream ${adaptation.path}; review the ${adaptation.title} adaptation against upstream.`);
        }
      }

      const checkDiffs: string[] = [];
      if (opts.check) {
        for (const skill of upstreamSkillNames) {
          const expectedFiles = walkFiles(join(stagedRoot, skill));
          const actualFiles = walkFiles(join(skillsDir, skill));
          const allRel = Array.from(new Set([...expectedFiles, ...actualFiles])).sort();
          for (const rel of allRel) {
            const expPath = join(stagedRoot, skill, rel);
            const actPath = join(skillsDir, skill, rel);
            if (!existsSync(expPath)) {
              checkDiffs.push(`EXTRA ${skill}/${rel}`);
            } else if (!existsSync(actPath)) {
              checkDiffs.push(`MISSING ${skill}/${rel}`);
            } else if (!readFileSync(expPath).equals(readFileSync(actPath))) {
              checkDiffs.push(`DIFF ${skill}/${rel}`);
            }
          }
        }
      } else {
        for (const skill of upstreamSkillNames) {
          const targetSkillDir = join(skillsDir, skill);
          if (existsSync(targetSkillDir)) rmSync(targetSkillDir, { recursive: true, force: true });
          mkdirSync(targetSkillDir, { recursive: true });
          for (const rel of walkFiles(join(stagedRoot, skill))) {
            const srcFile = join(stagedRoot, skill, rel);
            const dstFile = join(targetSkillDir, rel);
            mkdirSync(dirname(dstFile), { recursive: true });
            copyFileSync(srcFile, dstFile);
            const mode = lstatSync(srcFile).mode;
            if (mode & 0o111) chmodSync(dstFile, 0o755);
          }
        }
        const nextLock: UpstreamLock = {
          ...lock,
          commit: upstream.commit,
          syncedAt: new Date().toISOString(),
        };
        writeFileSync(lockPath, `${JSON.stringify(nextLock, null, 2)}\n`, "utf8");
      }

      const overrideDrift = computeOverrideDrift(lock.repo, lock.commit, upstream.commit, lock.overrides, upstream.dir);
      return {
        oldCommit: lock.commit,
        newCommit: upstream.commit,
        upstreamSkills: upstreamSkillNames.length,
        overriddenFiles,
        overrideDrift,
        checkDiffs,
      };
    } finally {
      rmSync(stagedRoot, { recursive: true, force: true });
    }
  } finally {
    if (upstream.temp) rmSync(upstream.dir, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  let ref: string | undefined;
  let sourceDir: string | undefined;
  let check = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--ref" && args[i + 1]) ref = args[++i];
    else if (args[i] === "--source" && args[i + 1]) sourceDir = args[++i];
    else if (args[i] === "--check") check = true;
    else {
      console.error(`Unknown argument: ${args[i]}`);
      process.exit(2);
    }
  }
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const res = syncPstack({ addonDir: join(repoRoot, "pstack-openmaus"), sourceDir, ref, check });
  console.log(
    `pstack sync (${check ? "CHECK" : "APPLIED"}): ${res.oldCommit.slice(0, 8)} -> ${res.newCommit.slice(0, 8)} | ` +
      `${res.upstreamSkills} upstream skills, ${res.overriddenFiles} override files applied.`,
  );
  if (res.overrideDrift.length > 0) {
    console.log("\nUpstream changes touching overridden skills (review manually):");
    for (const item of res.overrideDrift) {
      console.log(`- ${item.skill}:\n${item.diffStat}`);
    }
  } else {
    console.log("Override drift: none.");
  }
  if (check) {
    if (res.checkDiffs.length > 0) {
      console.error(`\nOut of sync (${res.checkDiffs.length} files):`);
      for (const d of res.checkDiffs.slice(0, 30)) console.error(`  ${d}`);
      process.exit(1);
    }
    console.log("Check OK: skills/ matches upstream-lock.json + overrides/.");
  }
}
