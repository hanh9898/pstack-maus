import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "../tools/maus-package.mjs";
import { manageRole } from "../tools/maus-role.mjs";
import { hash, loadRoleBundle, roles } from "../tools/maus/role-bundle.mjs";
import { openMaus } from "../tools/maus/role-native.mjs";

const tmp = mkdtempSync(join(tmpdir(), "maus-role-"));
const first = join(tmp, "first");
const second = join(tmp, "second");
const oldCommit = "1".repeat(40);
const newCommit = "2".repeat(40);
let fixture;

beforeAll(() => {
  build({ srcRoot: "plugins/pstack", outDir: first, pstackCommit: oldCommit });
  const source = join(tmp, "source");
  cpSync("plugins/pstack", source, { recursive: true });
  for (const name of ["poteto-mode", "architect", "arena"]) {
    appendFileSync(join(source, "skills", name, "SKILL.md"), "\nCanary release change.\n");
  }
  appendFileSync(join(source, "skills", "poteto-mode", "SKILL.md"), "\n[Additional dependency](../thermo-nuclear-review/SKILL.md)\n");
  build({ srcRoot: source, outDir: second, pstackCommit: newCommit });
});

afterAll(() => rmSync(tmp, { recursive: true, force: true }));

beforeEach(() => {
  const directory = mkdtempSync(join(tmp, "case-"));
  const data = join(directory, "app-data");
  mkdirSync(data);
  const state = join(directory, "state.json");
  const installed = new Map();
  const writes = [];
  const profile = { name: "Canary", title: "Personal title", soul: "Keep this.\n", cwd: "/work" };
  const chat = ["Recorded chat"];
  const notes = ["Private notes"];
  let receipt = 0;
  const native = {
    data,
    async profile() { return structuredClone(profile); },
    async inspect(names) { return new Map(names.map((name) => [name, structuredClone(installed.get(name) ?? null)])); },
    async remove(name) {
      writes.push(["remove", name]);
      installed.delete(name);
    },
    async importSkill(name, upload) {
      writes.push(["import", name]);
      installed.set(name, {
        enabled: false, receipt: String(++receipt),
        files: upload.map(({ path, base64 }) => ({ path, sha256: hash(Buffer.from(base64, "base64")) })),
      });
    },
    async enable(name, enabled) {
      writes.push(["enable", name, enabled]);
      installed.get(name).enabled = enabled;
    },
  };
  fixture = {
    directory, state, profile, chat, notes, native, writes, installed,
    run(command, options = {}) {
      return manageRole(command, { bot: "a", state, bundle: first, role: "lead", ...options }, async () => native);
    },
  };
});

afterEach(() => rmSync(fixture.directory, { recursive: true, force: true }));

test("Lead installs the dependency closure and Reviewer exposes only its own entrypoint", () => {
  const lead = loadRoleBundle(first, "lead");
  const reviewer = loadRoleBundle(first, "reviewer");
  expect([...lead.skills].filter(([, skill]) => skill.enabled).map(([name]) => name)).toEqual(["poteto-mode"]);
  for (const name of ["architect", "principle-boundary-discipline", "poteto-playbooks-pr"]) {
    expect(lead.skills.get(name)?.enabled).toBe(false);
  }
  expect([...reviewer.skills].filter(([, skill]) => skill.enabled).map(([name]) => name)).toEqual(["thermo-nuclear-review"]);
  expect(reviewer.skills.has("poteto-mode")).toBe(false);
  expect(roles.reviewer.routing).toContain("without editing");
});

test("diff is read-only and compares routing without printing private SOUL", async () => {
  const { run, writes, state } = fixture;
  const report = await run("diff");
  expect(report.profile.title).toEqual({ current: "Personal title", suggested: "pstack Lead" });
  expect(report.profile.soul.missingRouting).toEqual(roles.lead.routing);
  expect(JSON.stringify(report)).not.toContain("Keep this.");
  expect(report.applied).toBe(false);
  expect(existsSync(state)).toBe(false);
  expect(writes).toEqual([]);
});

test("clean install and exact reapply retain hashes, switches, and ownership", async () => {
  const { run, writes, state, installed } = fixture;
  expect((await run("install", { apply: true })).applied).toBe(true);
  const bytes = readFileSync(state);
  const count = writes.length;
  const result = await run("install", { apply: true });
  expect(result.applied).toBe(false);
  expect(result.changedSkills).toEqual([]);
  expect(writes.length).toBe(count);
  expect(readFileSync(state)).toEqual(bytes);
  expect(installed.get("poteto-mode").enabled).toBe(true);
  expect(installed.get("principle-boundary-discipline").enabled).toBe(false);
  expect(installed.get("poteto-mode").files).toEqual(loadRoleBundle(first, "lead").skills.get("poteto-mode").files);
  expect(writes.at(-1)).toEqual(["enable", "poteto-mode", true]);
});

test("does not adopt an identical existing skill and never writes before detecting a collision", async () => {
  const { run, writes, installed } = fixture;
  const entry = loadRoleBundle(first, "lead").skills.get("poteto-mode");
  installed.set("poteto-mode", { files: entry.files, enabled: entry.enabled });
  await expect(run("install", { apply: true })).rejects.toThrow("unmanaged skill collision");
  expect(writes).toEqual([]);
});

test("refuses modified hashes, switches, or matching reimports before changing any skill", async () => {
  const { run, writes, installed } = fixture;
  await run("install", { apply: true });
  writes.length = 0;
  const entry = installed.get("poteto-mode");
  const upgrade = () => run("install", { bundle: second, apply: true });
  installed.set("poteto-mode", { ...entry, enabled: false });
  await expect(upgrade()).rejects.toThrow("managed skill missing or modified");
  installed.set("poteto-mode", { ...entry, files: [...entry.files, { path: "private.md", sha256: hash("notes") }] });
  await expect(upgrade()).rejects.toThrow("managed skill missing or modified");
  installed.set("poteto-mode", { ...entry, receipt: "user-imported" });
  await expect(upgrade()).rejects.toThrow("managed skill was re-imported");
  expect(writes).toEqual([]);
});

test("failed upgrade after a write restores both the changed skill and the earlier steps", async () => {
  const { run, native, installed, state } = fixture;
  await run("install", { apply: true });
  const importSkill = native.importSkill;
  let failed = false;
  native.importSkill = async (name, upload) => {
    await importSkill(name, upload);
    if (name === "architect" && !failed) {
      failed = true;
      throw new Error("Dropped response after native write");
    }
  };
  await expect(run("install", { bundle: second, apply: true })).rejects.toThrow("reverted this bot's skill changes");
  expect(JSON.parse(readFileSync(state)).pending).toBe(null);
  expect((await run("diff")).changedSkills).toEqual([]);
  expect(installed.get("poteto-mode").enabled).toBe(true);
});

test("interrupted recovery retains a journal and can resume when the app is reachable again", async () => {
  const { run, native, state } = fixture;
  await run("install", { apply: true });
  const { importSkill, inspect } = native;
  native.importSkill = async () => {
    native.inspect = async () => { throw new Error("Server offline"); };
    throw new Error("Server offline");
  };
  await expect(run("install", { bundle: second, apply: true })).rejects.toThrow("recovery stopped");
  expect(JSON.parse(readFileSync(state)).pending.active).toBe("architect");
  native.importSkill = importSkill;
  native.inspect = inspect;
  await expect(run("install", { bundle: second })).rejects.toThrow("Unfinished role change");
  expect((await run("recover", { apply: true })).recovered).toBe(true);
  expect((await run("diff")).changedSkills).toEqual([]);
});

test("upgrade and rollback are scoped to pstack, leaving profile, chat, private notes and unrelated skills untouched", async () => {
  const { run, profile, chat, notes, installed, writes } = fixture;
  await run("install", { apply: true });
  const unrelated = { enabled: true, files: [], receipt: "unrelated" };
  installed.set("other", unrelated);
  const next = await run("install", { bundle: second, apply: true });
  expect(next.changedSkills.sort()).toEqual(["architect", "arena", "poteto-mode", "thermo-nuclear-review"]);
  expect(installed.get("thermo-nuclear-review").enabled).toBe(false);
  profile.soul = "Personal change made after upgrade.";
  expect((await run("rollback")).applied).toBe(false);
  const result = await run("rollback", { apply: true });
  expect(result.desired.commit).toBe(oldCommit);
  expect((await run("diff")).changedSkills).toEqual([]);
  expect(profile).toEqual({ name: "Canary", title: "Personal title", soul: "Personal change made after upgrade.", cwd: "/work" });
  expect(chat).toEqual(["Recorded chat"]);
  expect(notes).toEqual(["Private notes"]);
  expect(installed.get("other")).toEqual(unrelated);
  expect(installed.has("thermo-nuclear-review")).toBe(false);
  expect(writes.some(([, name]) => name === "other")).toBe(false);
});

test("a tampered prior bundle blocks an upgrade before the bot is touched", async () => {
  const { directory, run, writes } = fixture;
  const copy = join(directory, "old");
  cpSync(first, copy, { recursive: true });
  await run("install", { bundle: copy, apply: true });
  appendFileSync(join(copy, "skills", "poteto-mode", "SKILL.md"), "\nModified.\n");
  writes.length = 0;
  await expect(run("install", { bundle: second, apply: true })).rejects.toThrow("manifest inventory");
  expect(writes).toEqual([]);
});

test("native connection refuses non-loopback targets before any request", async () => {
  await expect(openMaus({ url: "http://192.0.2.1:8799", bot: "a" }, () => {
    throw new Error("Unexpected request");
  })).rejects.toThrow("exact local OpenMausBot HTTP origin");
});

test("native connection sends the operator token only after checking the local lease", async () => {
  const { directory } = fixture;
  const tokenFile = join(directory, "operator");
  const lease = join(directory, "openmausbot-server.lease");
  const url = "http://127.0.0.1:8799";
  const options = { url, dataDir: directory, bot: "canary", tokenFile };
  const health = Response.json({ app: "openmausbot", version: "0.1.198", pid: process.pid });
  writeFileSync(tokenFile, "fixture-operator\n", { mode: 0o600 });
  const requests = [];
  const request = async (uri, options) => {
    requests.push({ uri, ...options });
    if (uri === url + "/api/health") return health.clone();
    const status = options.headers.Authorization === "Bearer fixture-operator" ? 200 : 403;
    return Response.json({ bots: [{ id: "canary" }] }, { status });
  };
  await expect(openMaus(options, request)).rejects.toThrow("same running OpenMausBot");
  expect(requests.map(({ headers }) => headers)).toEqual([{}]);
  writeFileSync(lease, JSON.stringify({ host: hostname(), pid: process.pid }));
  writeFileSync(join(directory, "bots.json"), JSON.stringify([{ id: "canary" }]));
  const adapter = await openMaus(options, request);
  expect(await adapter.profile()).toEqual({ id: "canary" });
  expect(requests.slice(1).map(({ uri, headers, redirect }) => [uri, headers, redirect])).toEqual([
    [url + "/api/health", {}, "error"],
    [url + "/api/bots?messages=0", { Authorization: "Bearer fixture-operator" }, "error"],
  ]);
});
