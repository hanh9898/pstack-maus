import { lstatSync, readFileSync, readdirSync, readlinkSync, realpathSync } from "node:fs";
import { hostname } from "node:os";
import { join, relative, resolve } from "node:path";
import { hash } from "./role-bundle.mjs";

export function stat(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

export function readJson(path) {
  const entry = stat(path);
  if (!entry) return undefined;
  if (!entry.isFile()) throw new Error(`Expected a regular file at ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}

function readIndex(path) {
  const value = readJson(path);
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Invalid skill index: ${path}`);
  return value;
}

function directory(root, ...parts) {
  for (const part of parts) {
    root = join(root, part);
    const entry = stat(root);
    if (entry && !entry.isDirectory()) throw new Error(`Expected a real directory at ${root}`);
  }
  return root;
}

function diskFiles(root) {
  if (!stat(root)) return null;
  const files = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      const rel = relative(root, path).split(/[\\/]/).join("/");
      if (entry.isDirectory() && rel === "references" && readdirSync(path).length) walk(path);
      else if (entry.isFile() && !(lstatSync(path).mode & 0o111)) {
        files.push({ path: rel, sha256: hash(readFileSync(path)) });
      } else throw new Error(`Unexpected or modified skill entry: ${path}`);
    }
  }
  walk(root);
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}

export async function openMaus({ url, dataDir, bot, tokenFile }, request = fetch) {
  const origin = new URL(url);
  if (!["127.0.0.1", "[::1]"].includes(origin.hostname) || origin.protocol !== "http:" ||
      !origin.port || origin.href !== origin.origin + "/" || origin.username || origin.password) {
    throw new Error("Specify the exact local OpenMausBot HTTP origin and port");
  }
  if (!/^[\w-]+$/.test(bot)) throw new Error("Invalid bot ID");
  const data = realpathSync(dataDir);
  const base = `/api/bots/${bot}/skills`;
  let token;

  async function api(path, method = "GET", body) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const response = await request(origin.origin + path, {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) {
      const suffix = [401, 403].includes(response.status) ? "; use an approved OpenMausBot operator token file" : "";
      throw new Error(`OpenMausBot ${method} ${path}: HTTP ${response.status}${suffix}`);
    }
    return response.json();
  }

  const leaseFile = "openmausbot-server.lease";
  const leases = () => [readJson(join(data, leaseFile)), readJson(join(directory(data, ".openmausbot-server-child"), leaseFile))];
  const { app, version, pid } = await api("/api/health");
  if (app !== "openmausbot" || version !== "0.1.198") throw new Error("Requires OpenMausBot v0.1.198");
  function checkLease() {
    if (!Number.isInteger(pid) || !leases().some((lease) => lease?.pid === pid && lease.host === hostname())) {
      throw new Error("URL and data directory do not belong to the same running OpenMausBot");
    }
  }
  checkLease();
  if (tokenFile) {
    if (!stat(tokenFile)?.isFile()) throw new Error("Token file must be a regular file");
    token = readFileSync(tokenFile, "utf8").trim();
    if (!/^[\x21-\x7e]+$/.test(token)) throw new Error("Invalid OpenMausBot token file");
  }

  async function profile() {
    checkLease();
    const { bots, botQueuedMessages } = await api("/api/bots?messages=0");
    const target = bots.find(({ id }) => id === bot);
    const records = readJson(join(data, "bots.json"));
    if (!target || !Array.isArray(records) || !records.some(({ id }) => id === bot)) {
      throw new Error(`No local bot with ID ${bot}`);
    }
    if ([target, ...(target.tasks ?? [])].some((thread) =>
      thread.busy || thread.waitingForTeammates || botQueuedMessages?.[thread.threadId]?.length)) {
      throw new Error("Wait for the target bot to become idle");
    }
    return target;
  }

  async function inspect(names) {
    checkLease();
    const target = await profile();
    const workspace = directory(data, "workspaces", bot);
    const root = directory(workspace, "skills");
    const state = directory(data, "skill-state", bot);
    if (stat(join(root, "skills.json"))) throw new Error("Resolve the legacy skill registry in OpenMausBot first");
    const local = readIndex(join(state, "skills.json"));
    const imported = readIndex(join(directory(data, "skill-state"), "imported-skills.json"));
    const { skills } = await api(base + (target.mainThreadId ? `?threadId=${encodeURIComponent(target.mainThreadId)}` : ""));
    const listedByName = new Map(skills.map((skill) => [skill.name, skill]));
    for (const [name, entry] of Object.entries(local)) {
      if (!entry || typeof entry.importedAt !== "string" || listedByName.get(name)?.importedAt !== entry.importedAt) {
        throw new Error("OpenMausBot's skill list does not match its private skill registry");
      }
    }
    const revisions = directory(root, ".revisions");
    const requested = new Set(names);
    if (stat(revisions)) {
      for (const item of readdirSync(revisions)) {
        if (!/^[a-f0-9]{64}$/.test(item)) continue;
        const file = join(directory(revisions, item), "SKILL.md");
        if (!stat(file)?.isFile()) throw new Error("Cannot verify reviewed skill storage");
        const match = /^name:[ \t]*([\w-]+)[ \t]*\r?$/m.exec(readFileSync(file, "utf8"));
        if (!match || requested.has(match[1])) throw new Error("A reviewed skill revision may conflict with this role");
      }
    }
    return new Map(names.map((name) => {
      const onDisk = join(root, name);
      const entry = Object.hasOwn(local, name) ? local[name] : null;
      const matches = skills.filter((skill) => skill.name === name);
      const listed = matches[0];
      if ((!entry && (stat(onDisk) || listed)) || Object.hasOwn(imported, name) || matches.length > 1) {
        throw new Error(`Skill name collision: ${name}`);
      }
      for (const engine of [".claude", ".agents", ".grok"]) {
        const link = join(directory(workspace, engine, "skills"), name);
        const existing = stat(link);
        if (existing && (!entry || !existing.isSymbolicLink() ||
          resolve(link, "..", readlinkSync(link).replace(/^\\\\\?\\/, "")) !== onDisk)) {
          throw new Error(`Skill name collision at ${link}`);
        }
      }
      if (!entry) return [name, null];
      if (entry.allBots || entry.package || entry.appliedStageId || entry.storageRevision || !listed ||
          entry.source !== "Local folder" || ![undefined, "private"].includes(listed.origin) ||
          typeof entry.importedAt !== "string" || listed.importedAt !== entry.importedAt ||
          typeof entry.enabled !== "boolean" || listed.enabled !== entry.enabled ||
          entry.skippedFiles?.length || entry.warnings?.length !== listed.warnings?.length) {
        throw new Error(`Unmanaged or modified skill: ${name}`);
      }
      directory(root, name);
      return [name, { enabled: entry.enabled, files: diskFiles(onDisk), receipt: entry.importedAt }];
    }));
  }

  return {
    data,
    profile,
    inspect,
    async importSkill(name, upload) {
      checkLease();
      const result = await api(base + "?from=folder", "POST", { files: upload });
      if (result.installed?.length !== 1 || result.installed[0].name !== name ||
          result.installed[0].enabled !== false || result.errors?.length ||
          result.imported?.[0]?.skippedCount !== 0 || result.imported[0].files !== upload.length) {
        throw new Error(`OpenMausBot did not import the entire disabled folder for ${name}`);
      }
    },
    async enable(name, enabled) {
      checkLease();
      await api(`${base}/${name}`, "PATCH", { enabled });
    },
    async remove(name) {
      checkLease();
      await api(`${base}/${name}`, "DELETE");
    },
  };
}
