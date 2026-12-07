#!/usr/bin/env bun
import { randomUUID } from "node:crypto";
import { closeSync, openSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { hash, loadRoleBundle, profileDiff, roles } from "./maus/role-bundle.mjs";
import { openMaus, readJson } from "./maus/role-native.mjs";

const pick = (release, name) => release?.skills.get(name) ?? null;
const stateOf = (skill) => skill && { enabled: skill.enabled, files: skill.files };
const same = (a, b) => isDeepStrictEqual(stateOf(a), stateOf(b));

function pinned(pin) {
  if (!pin) return null;
  const release = loadRoleBundle(pin.bundle, pin.role);
  if (!isDeepStrictEqual(pin, release.pin)) throw new Error(`Pinned bundle changed: ${pin.bundle}`);
  return release;
}

function writeState(path, value) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temporary, JSON.stringify(value, null, 2) + "\n", { mode: 0o600, flag: "wx", flush: true });
  try {
    renameSync(temporary, path);
  } catch (error) {
    unlinkSync(temporary);
    throw error;
  }
}

const namesFor = (from, to) => [...new Set([...(from?.skills.keys() ?? []), ...(to?.skills.keys() ?? [])])].sort();

function match(name, actual, expected, receipt) {
  if (!same(actual, expected)) {
    throw new Error(`${name}: ${expected ? "managed skill missing or modified (files or enabled state)" : "unmanaged skill collision"}`);
  }
  if (expected && receipt !== undefined && actual.receipt !== receipt) throw new Error(`${name}: managed skill was re-imported`);
}

async function replaceSkill(native, name, before, after) {
  if (!same(before, after)) {
    const contentChanged = !isDeepStrictEqual(before?.files, after?.files);
    if (before && contentChanged) await native.remove(name);
    if (after && contentChanged) {
      await native.importSkill(name, after.upload);
      match(name, (await native.inspect([name])).get(name), { ...after, enabled: false });
    }
    if (after && (contentChanged ? after.enabled : before.enabled !== after.enabled)) {
      await native.enable(name, after.enabled);
    }
  }
  const installed = (await native.inspect([name])).get(name);
  match(name, installed, after);
  return installed?.receipt ?? null;
}

async function recover(native, state, save) {
  const { pending } = state;
  const before = pinned(state.current);
  const after = pinned(pending.target);
  const names = namesFor(before, after);
  const changed = names.filter((name) => !same(pick(before, name), pick(after, name)));
  const completed = new Set(Object.keys(pending.completed));
  if ([...completed, ...(pending.active ? [pending.active] : [])].some((name) => !changed.includes(name))) {
    throw new Error("Invalid recovery journal");
  }
  const actual = await native.inspect(names);
  for (const name of names) {
    const from = pick(before, name);
    const to = pick(after, name);
    const observed = actual.get(name);
    if (name === pending.active) {
      const possible = [from, to];
      if (!isDeepStrictEqual(from?.files, to?.files)) {
        possible.push(null, ...[from, to].filter(Boolean).map((skill) => ({ ...skill, enabled: false })));
      }
      if (!possible.some((skill) => same(skill, observed))) throw new Error(`${name}: unexpected files or state during recovery`);
    } else {
      match(name, observed, completed.has(name) ? to : from, completed.has(name) ? pending.completed[name] : state.owned[name] ?? null);
    }
  }
  const reverse = new Set([pending.active, ...[...completed].reverse()]);
  for (const name of reverse) {
    if (!name) continue;
    pending.active = name;
    save();
    const receipt = await replaceSkill(native, name, actual.get(name), pick(before, name));
    if (receipt) state.owned[name] = receipt;
    else delete state.owned[name];
    delete pending.completed[name];
    pending.active = null;
    save();
  }
  state.pending = null;
  save();
}

export async function manageRole(command, options, connect = openMaus) {
  if (!["diff", "install", "rollback", "recover"].includes(command)) throw new Error("Unknown role command");
  const { bot, state: stateFile, bundle, role } = options;
  const apply = command !== "diff" && options.apply;
  const native = await connect(options);
  const target = { data: native.data, bot };
  const stateArg = resolve(stateFile);
  const statePath = resolve(realpathSync(dirname(stateArg)), basename(stateArg));
  const toState = relative(native.data, statePath);
  if (toState !== ".." && !toState.startsWith(".." + sep) && !isAbsolute(toState)) {
    throw new Error("Keep the operator's role state outside OpenMausBot data");
  }
  const lock = statePath + ".lock";
  const fd = apply ? openSync(lock, "wx", 0o600) : null;
  try {
    const state = readJson(statePath) ?? { format: 1, target, current: null, previous: null, pending: null, owned: {} };
    if (state.format !== 1 || !isDeepStrictEqual(state.target, target)) throw new Error("Role state belongs to a different bot or format");
    const save = () => writeState(statePath, state);
    if (command === "recover") {
      if (!apply || !state.pending) throw new Error("recover requires --apply and an unfinished transition");
      await recover(native, state, save);
      return { recovered: true, current: state.current };
    }
    if (state.pending) throw new Error("Unfinished role change; run recover --apply before proceeding");

    const from = pinned(state.current);
    const to = command === "rollback" ? pinned(state.previous) : loadRoleBundle(bundle, role);
    if (!to) throw new Error("No previous release to roll back to");
    if (from && from.pin.role !== to.pin.role) throw new Error("Use a fresh canary for a different role");
    const names = namesFor(from, to);
    const profile = await native.profile();
    const actual = await native.inspect(names);
    for (const name of names) match(name, actual.get(name), pick(from, name), state.owned[name] ?? null);

    const changes = names.filter((name) => !same(pick(from, name), pick(to, name)));
    const report = {
      bot,
      current: from?.pin ?? null,
      desired: to.pin,
      profile: profileDiff(profile, to.pin.role),
      skills: Object.fromEntries(names.map((name) => [name, {
        current: stateOf(actual.get(name)),
        desired: stateOf(pick(to, name)),
      }])),
      changedSkills: changes,
      applied: false,
    };
    if (!apply || isDeepStrictEqual(from?.pin, to.pin)) return report;

    state.pending = {
      target: to.pin, completed: {}, active: null,
      profileSha256: hash(JSON.stringify([profile.name, profile.title, profile.description, profile.soul, profile.cwd])),
    };
    save();
    try {
      // Publish a changed entrypoint only after installing its dependencies.
      changes.sort((a, b) => Number(Boolean(pick(to, a)?.enabled)) - Number(Boolean(pick(to, b)?.enabled)));
      for (const name of changes) {
        const before = pick(from, name);
        const after = pick(to, name);
        match(name, (await native.inspect([name])).get(name), before, state.owned[name] ?? null);
        state.pending.active = name;
        save();
        state.pending.completed[name] = await replaceSkill(native, name, before, after);
        state.pending.active = null;
        save();
      }
      const installed = await native.inspect(names);
      for (const name of names) {
        const receipt = state.pending.completed[name] ?? state.owned[name] ?? null;
        match(name, installed.get(name), pick(to, name), receipt);
      }
    } catch (error) {
      try {
        await recover(native, state, save);
      } catch (rollbackError) {
        throw new Error(`${error.message}; recovery stopped: ${rollbackError.message}. Keep your state and both bundles.`);
      }
      throw new Error(`${error.message}; reverted this bot's skill changes`);
    }
    state.previous = state.current;
    state.current = to.pin;
    state.owned = Object.fromEntries(names.filter((name) => pick(to, name)).map((name) =>
      [name, state.pending.completed[name] ?? state.owned[name]]));
    state.pending = null;
    save();
    return { ...report, applied: true };
  } finally {
    if (fd !== null) {
      closeSync(fd);
      unlinkSync(lock);
    }
  }
}

const usage = `Usage:
  bun tools/maus-role.mjs template --role lead|reviewer
  bun tools/maus-role.mjs diff|install --url ORIGIN --data-dir DIR --bot ID --state FILE --bundle DIR --role ROLE [--token-file FILE] [--apply]
  bun tools/maus-role.mjs rollback|recover --url ORIGIN --data-dir DIR --bot ID --state FILE [--token-file FILE] [--apply]`;

function parse(argv) {
  const [command, ...args] = argv;
  if (!["template", "diff", "install", "rollback", "recover"].includes(command)) throw new Error(usage);
  const keys = command === "template" ? ["role"] : ["url", "data-dir", "bot", "state", ...(["install", "diff"].includes(command) ? ["bundle", "role"] : [])];
  const flags = command === "template" ? keys : [...keys, "token-file"];
  const options = {};
  while (args.length) {
    const flag = args.shift();
    if (!flag.startsWith("--")) throw new Error(usage);
    const key = flag.slice(2);
    if (key === "apply" && !["diff", "template"].includes(command) && !options.apply) options.apply = true;
    else if (flags.includes(key) && !options[key] && args[0] && !args[0].startsWith("--")) options[key] = args.shift();
    else throw new Error(usage);
  }
  if (keys.some((key) => !options[key])) throw new Error(usage);
  options.dataDir = options["data-dir"];
  options.tokenFile = options["token-file"];
  return [command, options];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length === 3 && process.argv[2] === "--help") {
      console.log(usage);
    } else {
      const [command, options] = parse(process.argv.slice(2));
      if (command === "template" && !Object.hasOwn(roles, options.role)) throw new Error("Choose role lead or reviewer");
      console.log(JSON.stringify(command === "template" ? roles[options.role] : await manageRole(command, options), null, 2));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
