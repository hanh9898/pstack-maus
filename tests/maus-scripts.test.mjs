// The OpenMausBot install copies dist/maus/scripts/ into the bot's own folder
// (skills/setup-pstack/maus-scripts.md). Each script here runs from such a copy,
// with nothing else of the repository beside it.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "../tools/maus-package.mjs";

const repoRoot = fileURLToPath(new URL("..", import.meta.url));
const pluginRoot = join(repoRoot, "plugins", "pstack");
const tmp = realpathSync(mkdtempSync(join(tmpdir(), "maus-scripts-")));
const scripts = join(tmp, "workspaces", "bot", "pstack-scripts");
const home = join(tmp, "home");
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

// A fresh home, so the person's own ~/.agents/playbooks and transcripts stay out.
const env = {
  ...process.env,
  HOME: home,
  USERPROFILE: home,
  CLAUDE_CONFIG_DIR: join(home, ".claude"),
  CODEX_HOME: join(home, ".codex"),
  PI_CODING_AGENT_DIR: join(home, ".pi", "agent"),
};

// On Windows a bare `bash` can be WSL's; take the one that ships with Git.
function gitBash() {
  if (process.platform !== "win32") return "bash";
  const exec = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
  const bash = resolve(exec, "..", "..", "..", "bin", "bash.exe");
  return existsSync(bash) ? bash : "bash";
}

const run = (cmd, args, opts = {}) =>
  spawnSync(cmd, args, { encoding: "utf8", env, timeout: 60_000, killSignal: "SIGKILL", ...opts });

function gitRepo(name) {
  const dir = join(tmp, name);
  mkdirSync(dir, { recursive: true });
  const git = (...args) => execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", env, stdio: ["ignore", "pipe", "pipe"] }).trim();
  git("init", "-q", "-b", "main");
  git("config", "user.name", "Fixture");
  git("config", "user.email", "fixture@example.invalid");
  git("commit", "-q", "--allow-empty", "-m", "Initial");
  return { dir, git };
}

beforeAll(() => {
  const dist = join(tmp, "dist");
  build({ srcRoot: pluginRoot, outDir: dist });
  cpSync(join(dist, "scripts"), scripts, { recursive: true });
  mkdirSync(home, { recursive: true });
}, 120_000);

describe("check-playbooks.mjs", () => {
  const script = () => join(scripts, "poteto-mode", "check-playbooks.mjs");
  const project = (name, body) => {
    const dir = join(tmp, name);
    mkdirSync(join(dir, ".agents", "playbooks"), { recursive: true });
    writeFileSync(join(dir, ".agents", "playbooks", "local.md"), body);
    return dir;
  };

  test("passes a project playbook that extends a bundled one", () => {
    const dir = project(
      "playbooks-ok",
      '---\nwhen: fixing a bug here\nextends: bug-fix\n---\n\n- **After** "Verify on the same surface." run the repo smoke test.\n',
    );
    const r = run("node", [script(), dir]);
    expect(r.stderr).toBe("");
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("Every project playbook matches");
  });

  test("still checks against the bundled playbooks: an unknown anchor fails", () => {
    const dir = project(
      "playbooks-bad",
      '---\nwhen: fixing a bug here\nextends: bug-fix\n---\n\n- **After** "A step no playbook has." run it.\n',
    );
    const r = run("node", [script(), dir]);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("is not in any playbook it extends");
  });
});

test("resume.mjs publishes and reads a checkpoint", () => {
  const { dir } = gitRepo("resume-project");
  const script = join(scripts, "poteto-mode", "resume.mjs");
  const resume = (...args) => {
    const r = run("node", [script, ...args, "--project", dir]);
    return { status: r.status, stderr: r.stderr, value: r.stdout ? JSON.parse(r.stdout) : null };
  };
  const begun = resume("begin");
  expect(begun.status).toBe(0);
  const note = join(begun.value.directory, "resume.md");
  const artifact = join(begun.value.directory, "questions.md");
  writeFileSync(artifact, "1. Who owns retries?\n");
  writeFileSync(note, "Start with [the questions](questions.md).\n");
  const published = resume("publish", "--note", note, "--artifact", artifact);
  expect(published.stderr).toBe("");
  expect(published.status).toBe(0);
  const read = resume("read");
  expect(read.status).toBe(0);
  expect(read.value.kind).toBe("checkpoint");
  expect(readFileSync(read.value.checkpoint.artifacts[0].path, "utf8")).toBe("1. Who owns retries?\n");
});

test("worktree-audit.mjs audits a repository with a linked worktree", () => {
  const { dir, git } = gitRepo("audit-repo");
  const wt = join(tmp, "audit-wt");
  git("worktree", "add", "-q", "-b", "feature", wt);
  const transcripts = join(tmp, "transcripts");
  mkdirSync(transcripts, { recursive: true });
  const r = run("node", [join(scripts, "poteto-mode", "worktree-audit.mjs"), dir, transcripts], { cwd: dir });
  expect(r.status).toBe(0);
  expect(r.stdout).toContain("audit-wt");
});

test("log.sh appends a row under Git Bash", () => {
  const log = join(tmp, "decisions.tsv");
  const r = run(gitBash(), [join(scripts, "show-me-your-work", "log.sh"), log, "plan", "use node", "it is on PATH", "node --version", "ok"]);
  expect(r.stderr).toBe("");
  expect(r.status).toBe(0);
  const rows = readFileSync(log, "utf8").trimEnd().split("\n").map((l) => l.split("\t"));
  expect(rows[0]).toEqual(["ts", "phase", "decision", "why", "evidence", "result"]);
  expect(rows[1].slice(1)).toEqual(["plan", "use node", "it is on PATH", "node --version", "ok"]);
});

describe("statechart", () => {
  // Proves the copied entry point and its imports load; TLC itself is not needed for usage.
  test("statechart.ts starts under node from the copy and prints its usage", () => {
    const r = run("node", ["--disable-warning=ExperimentalWarning", join(scripts, "statechart", "statechart.ts"), "--help"], { cwd: tmp });
    expect(r.error).toBeUndefined();
    expect(r.stderr + r.stdout).toContain("Usage: statechart SPEC.tla");
  });

  // The suite stands in for java with POSIX shell scripts (STATECHART_JAVA) and signals
  // process groups, so PLAN PR6 skips it on Windows. Elsewhere the timeout bounds it.
  test.skipIf(process.platform === "win32")(
    "node --test of the statechart suite (skipped on Windows)",
    () => {
      const dir = join(pluginRoot, "skills", "statechart", "scripts");
      const r = spawnSync("node", ["--disable-warning=ExperimentalWarning", "--test", "--test-timeout=60000", "test/*.test.ts"], {
        cwd: dir,
        encoding: "utf8",
        timeout: 110_000,
        killSignal: "SIGKILL",
      });
      expect(r.error).toBeUndefined();
      expect(r.status).toBe(0);
    },
    120_000,
  );
});
