#!/usr/bin/env bun
/**
 * Sync skills from pstack-openmaus/skills/ and dr-eggbot/skills/ into a local
 * OpenMausBot shared skills library (~/.openmausbot/skills-library/), updating
 * sha256 hashes and reviewState="approved" in index.json.
 *
 * Strictly default-off: never enables skills on any bot (never touches bots.json).
 *
 * Usage:
 *   bun scripts/install-local.ts [--root <skills-library-path>] [--dry-run] [--check]
 */
import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEEP_BACKUPS = 3;

export interface InstallLocalOptions {
  repoRoot: string;
  libRoot: string;
  dryRun?: boolean;
  check?: boolean;
  backupArchiveDir?: string;
}

export interface InstallLocalResult {
  updated: number;
  unchanged: number;
  drifted: string[];
}

function parseDescription(markdown: string): string {
  const m = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return "";
  const lines = m[1]!.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const km = lines[i]!.match(/^description:\s*(.*)$/);
    if (!km) continue;
    let val = km[1]!.trim();
    if (val === ">" || val === ">-" || val === "|" || val === "|-") {
      const parts: string[] = [];
      for (let j = i + 1; j < lines.length && /^\s+/.test(lines[j]!); j++) {
        parts.push(lines[j]!.trim());
      }
      return parts.join(" ").trim();
    }
    if (val.length >= 2 && ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'")))) {
      val = val.slice(1, -1);
    }
    return val;
  }
  return "";
}

function walkFiles(dir: string, base = dir): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir).sort()) {
    const full = join(dir, entry);
    const st = lstatSync(full);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) out.push(...walkFiles(full, base));
    else if (st.isFile()) out.push(relative(base, full).replace(/\\/g, "/"));
  }
  return out;
}

function makeWritableRecursive(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = lstatSync(full);
    if (st.isDirectory()) {
      chmodSync(full, 0o700);
      makeWritableRecursive(full);
    } else if (st.isFile()) {
      chmodSync(full, st.mode | 0o200);
    }
  }
}

function pruneBackups(libRoot: string, archiveDir?: string): void {
  const targetArchive = archiveDir || join(homedir(), ".openmausbot", "backups", "skills-library-index");
  const baks = readdirSync(libRoot)
    .filter((f) => f.startsWith("index.json.bak-"))
    .sort()
    .reverse();
  const old = baks.slice(KEEP_BACKUPS);
  if (old.length === 0) return;
  mkdirSync(targetArchive, { recursive: true });
  for (const f of old) {
    renameSync(join(libRoot, f), join(targetArchive, f));
  }
}

export function installLocal(opts: InstallLocalOptions): InstallLocalResult {
  const repoRoot = resolve(opts.repoRoot);
  const libRoot = resolve(opts.libRoot);
  const dryRun = Boolean(opts.dryRun || opts.check);
  const sources = [
    { dir: join(repoRoot, "pstack-openmaus", "skills"), prefix: "pstack-openmaus" },
    { dir: join(repoRoot, "dr-eggbot", "skills"), prefix: "dr-eggbot" },
  ];

  const idxPath = join(libRoot, "index.json");
  if (!existsSync(idxPath)) {
    throw new Error(`Missing index.json at ${idxPath}`);
  }

  const idx: Record<string, Record<string, unknown>> = JSON.parse(readFileSync(idxPath, "utf8"));
  const nowIso = new Date().toISOString();
  let updated = 0;
  let unchanged = 0;
  const drifted: string[] = [];

  if (!dryRun) {
    const stamp = nowIso.replace(/[-:TZ.]/g, "").slice(0, 14);
    copyFileSync(idxPath, join(libRoot, `index.json.bak-${stamp}-${Date.now()}`));
  }

  for (const { dir, prefix } of sources) {
    if (!existsSync(dir)) continue;
    for (const skill of readdirSync(dir).sort()) {
      const srcSkill = join(dir, skill);
      if (!lstatSync(srcSkill).isDirectory()) continue;
      const srcMd = join(srcSkill, "SKILL.md");
      if (!existsSync(srcMd)) continue;

      const rawMd = readFileSync(srcMd);
      const newHash = createHash("sha256").update(rawMd).digest("hex");
      const dstSkill = join(libRoot, "skills", skill);

      const prev = idx[skill];
      const filesChanged =
        !prev ||
        prev.sha256 !== newHash ||
        !existsSync(dstSkill) ||
        walkFiles(srcSkill).some((rel) => {
          const dstFile = join(dstSkill, rel);
          return !existsSync(dstFile) || !readFileSync(join(srcSkill, rel)).equals(readFileSync(dstFile));
        });

      if (!filesChanged && prev?.reviewState === "approved") {
        unchanged++;
        continue;
      }

      drifted.push(`${prefix}:${skill}`);
      if (!dryRun) {
        if (existsSync(dstSkill)) {
          makeWritableRecursive(dstSkill);
          rmSync(dstSkill, { recursive: true, force: true });
        }
        mkdirSync(dstSkill, { recursive: true });
        for (const rel of walkFiles(srcSkill)) {
          const srcFile = join(srcSkill, rel);
          const dstFile = join(dstSkill, rel);
          mkdirSync(dirname(dstFile), { recursive: true });
          copyFileSync(srcFile, dstFile);
          const mode = lstatSync(srcFile).mode;
          if (mode & 0o111) chmodSync(dstFile, 0o755);
        }
        idx[skill] = {
          name: skill,
          description: parseDescription(rawMd.toString("utf8")),
          source: `${prefix}:${skill}`,
          sha256: newHash,
          importedAt: (prev?.importedAt as string) || nowIso,
          reviewState: "approved",
          warnings: [],
          skippedFiles: [],
        };
      }
      updated++;
    }
  }

  if (!dryRun) {
    const tmpPath = `${idxPath}.tmp`;
    writeFileSync(tmpPath, `${JSON.stringify(idx, null, 2)}\n`, "utf8");
    renameSync(tmpPath, idxPath);
    pruneBackups(libRoot, opts.backupArchiveDir);
  }

  return { updated, unchanged, drifted };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  let libRoot = join(homedir(), ".openmausbot", "skills-library");
  let dryRun = false;
  let check = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--root" && args[i + 1]) libRoot = resolve(args[++i]!);
    else if (args[i] === "--dry-run") dryRun = true;
    else if (args[i] === "--check") check = true;
    else {
      console.error(`Unknown argument: ${args[i]}`);
      process.exit(2);
    }
  }

  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const res = installLocal({ repoRoot, libRoot, dryRun, check });
  const mode = check ? "CHECK" : dryRun ? "DRY-RUN" : "APPLIED";
  console.log(
    `install-local (${mode}): ${res.updated} ${check ? "out-of-sync" : "updated"}, ${res.unchanged} unchanged in ${libRoot} (bot assignments untouched).`,
  );
  if (check) {
    if (res.drifted.length > 0) {
      for (const d of res.drifted) console.error(`  DRIFT ${d}`);
      process.exit(1);
    }
    console.log("Check OK: local skills library matches pstack-maus.");
  }
}
