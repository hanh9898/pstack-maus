import { createHash, randomInt, randomUUID } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, parse, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const kinds = ["principle", "prompt", "skill", "playbook"] as const;
const modes = ["mixed", "new", "tweak"] as const;
const spices = [1, 2, 3] as const;
const mausPackages = ["pstack-openmaus", "dr-eggbot"];
const mausTargets = [...mausPackages, "pstack"];
const botManifests = ["bot.md", "team.md"];
const twistDecks = {
  principle: "Principle twists",
  prompt: "Prompt twists",
  skill: "Skill twists",
  playbook: "Playbook twists",
} as const;
const cards = ["Stress triggers", "Creative operators", "Cross-industry lenses", "Taboos", ...Object.values(twistDecks)] as const;
const maxCount = 5;
const surpriseMaxCount = 3;
const historyLimit = 14;
type Kind = typeof kinds[number];
type Mode = typeof modes[number];
type Draw = (max: number) => number;
type Candidate = { target: string; path: string; key: string };
type Source = { name: string; dir: string; skillsOnly?: boolean };
type Locations = { cwd?: string; moduleRoot?: string; home?: string; cache?: string; mausData?: string };

function choose<T>(items: readonly T[], draw: Draw): T {
  return items[draw(items.length)]!;
}

function oneOf<T extends string>(flag: string, value: string | undefined, values: readonly T[]): T {
  if (!values.includes(value as T)) throw new Error(`${flag} must be ${values.join(" | ")}.`);
  return value as T;
}

function slug(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, "-");
}

function sourceSlug(name: string) {
  const normalized = slug(name).replace(/[^\p{L}\p{N}_.-]+/gu, "-").replace(/^[^\p{L}\p{N}]+/u, "");
  return [...normalized].slice(0, 80).join("") || "current-project";
}

export function options(args: string[], draw: Draw = randomInt) {
  const switches = ["--surprise", "--non-interactive"];
  const flags = ["--kind", "--count", "--mode", "--target", "--workspace-target", "--spice", "--history", "--root"];
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]!;
    if (values.has(flag)) throw new Error(`Duplicate option: ${flag}.`);
    if (switches.includes(flag)) values.set(flag, "");
    else if (flags.includes(flag)) {
      const value = args[++i];
      if (!value?.trim() || value.startsWith("--")) throw new Error(`Missing value for ${flag}.`);
      values.set(flag, value.trim());
    } else throw new Error(`Unknown option: ${flag}.`);
  }
  const kind = oneOf("--kind", values.get("--kind"), kinds);
  const surprise = values.has("--surprise");
  const rawCount = values.get("--count");
  if (rawCount !== undefined && !/^[1-5]$/.test(rawCount)) throw new Error("--count must be an integer from 1 to 5.");
  const count = rawCount === undefined ? (surprise ? draw(surpriseMaxCount) + 1 : 1) : Number(rawCount);
  const explicitMode = values.has("--mode");
  const mode = explicitMode ? oneOf("--mode", values.get("--mode"), modes) : surprise ? choose(modes, draw) : "mixed";
  const rawSpice = values.get("--spice");
  const spice = rawSpice === undefined ? (surprise ? choose(spices, draw) : "random")
    : rawSpice === "random" ? rawSpice : Number(oneOf("--spice", rawSpice, ["1", "2", "3"] as const));
  const target = values.get("--target"), workspaceTarget = values.get("--workspace-target"), root = values.get("--root");
  for (const [flag, value] of [["--target", target], ["--workspace-target", workspaceTarget]] as const) {
    if (value && !/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,79}$/u.test(slug(value))) {
      throw new Error(`${flag} must be a name or slug, not a path.`);
    }
  }
  if (root && workspaceTarget) throw new Error("--workspace-target cannot be used with --root.");
  return { kind, count, mode, explicitMode, spice, target, workspaceTarget, surprise, root, history: values.get("--history") };
}

function loadDecks() {
  const decks = new Map<string, string[]>();
  let section: string | undefined;
  for (const line of readFileSync(new URL("../references/creative-decks.md", import.meta.url), "utf8").split(/\r?\n/)) {
    if (line.startsWith("## ")) section = line.slice(3);
    else if (line.startsWith("### ") && section !== undefined) {
      const heading = line.slice(4);
      if (Object.values(twistDecks).some((name) => name === heading)) section = heading;
    }
    else if (section && line.startsWith("- ")) {
      const deck = decks.get(section) ?? [];
      deck.push(line.slice(2).trim());
      decks.set(section, deck);
    }
  }
  for (const name of cards) {
    const deck = decks.get(name) ?? [];
    if (new Set(deck.filter(Boolean)).size !== deck.length || deck.length < maxCount) throw new Error(`Invalid creative deck: ${name}.`);
  }
  return decks;
}

function missing(error: unknown) {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}

function stat(path: string) {
  try { return lstatSync(path); } catch (error) { if (!missing(error)) throw error; }
}

function entries(dir: string) {
  return stat(dir)?.isDirectory() ? readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith(".") && entry.name !== "node_modules") : [];
}

function markdown(dir: string) {
  return entries(dir).filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map((entry) => entry.name);
}

function skillPaths(dir: string, kind: Kind): string[] {
  if (kind === "prompt") return [];
  const names = entries(dir).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  if (kind === "playbook") return names.flatMap((name) =>
    markdown(dir + "/" + name + "/playbooks").map((file) => name + "/playbooks/" + file));
  return names.filter((name) =>
    (name.startsWith("principle-") && name !== "principle-of-the-day") === (kind === "principle"))
    .map((name) => name + "/SKILL.md").filter((path) => stat(dir + "/" + path)?.isFile());
}

function candidatePaths(dir: string, kind: Kind): string[] {
  const folder = (name: string) => markdown(dir + "/" + name).map((file) => name + "/" + file);
  const skills = () => skillPaths(dir + "/skills", kind).map((file) => "skills/" + file);
  if (kind === "principle") return [...folder("principles"), ...skills()];
  if (kind === "playbook") return [...folder("playbooks"), ...skills()];
  if (kind === "skill") return skills();
  const manifests = botManifests.filter((path) => stat(join(dir, path))?.isFile());
  return [
    ...["SOUL.md", "bot/SOUL.md"].filter((path) =>
      (!path.includes("/") || stat(`${dir}/bot`)?.isDirectory()) && stat(`${dir}/${path}`)?.isFile()),
    ...["prompts", "handoffs"].flatMap(folder),
    ...(manifests.length ? manifests : folder("routines")),
  ];
}

function slash(path: string) {
  return sep === "\\" ? path.replace(/\\/g, "/") : path;
}

function safeDirectory(input: string | undefined) {
  if (!input) return;
  const path = resolve(input);
  let dir = parse(path).root;
  // Reject symlinked anchors and ancestors before listing any candidates.
  if (!stat(dir)?.isDirectory()) return;
  for (const part of path.slice(dir.length).split(sep).filter(Boolean)) {
    dir = join(dir, part);
    if (!stat(dir)?.isDirectory()) return;
  }
  return slash(path);
}

function scoped(name: string, dir: string, kind: Kind, paths = candidatePaths(dir, kind)): Candidate[] {
  const target = sourceSlug(name);
  return paths.map((file) => ({ target, path: slash(join(dir, file)), key: target + "/" + file }));
}

function childShelves(root: string, kind: Kind) {
  return entries(root).filter((entry) => entry.isDirectory())
    .flatMap((entry) => scoped(entry.name, join(root, entry.name), kind));
}

function shelf(root: string, kind: Kind, target: string | undefined): Candidate[] {
  const name = sourceSlug(basename(root));
  if (!target || slug(target) === name || mausTargets.includes(name)) {
    const direct = scoped(name, root, kind);
    if (target || direct.length || mausTargets.includes(name)) return direct;
  }
  return childShelves(root, kind);
}

function runtimeLocations(): Locations {
  const skills = new URL("../../", import.meta.url);
  const home = homedir();
  return {
    cwd: process.cwd(),
    moduleRoot: basename(fileURLToPath(skills)) === "skills" ? fileURLToPath(new URL("../", skills)) : undefined,
    home,
    cache: process.platform === "linux" ? "/opt/.devin/plugins_cache/cache" : undefined,
    mausData: process.env.OMB_DATA_DIR || join(home, ".openmausbot"),
  };
}

function inspect<T>(input: string | undefined, scan: (dir: string) => T[]): T[] {
  try {
    const dir = safeDirectory(input);
    return dir ? scan(dir) : [];
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes((error as NodeJS.ErrnoException).code ?? "")) return [];
    throw error;
  }
}

function hasManifest(dir: string) {
  return botManifests.some((file) => stat(join(dir, file))?.isFile());
}

function projectSources(dir: string): Source[] {
  const name = basename(dir);
  const packages = mausPackages.filter((key) => stat(join(dir, key))?.isDirectory());
  return [{ name, dir }, ...packages.map((key) => ({ name: key, dir: join(dir, key) }))];
}

function installedSources({ home, cache }: Locations): Source[] {
  const user = home ? ([[".cursor", "cursor"], [".claude", "claude"], [".agents", "codex"]] as const).flatMap(([folder, name]) =>
    inspect(join(home, folder, "skills"), (dir) => [{ name, dir, skillsOnly: true }])) : [];
  const plugins = inspect(cache, (root) => entries(root).filter((entry) => entry.isDirectory()).flatMap((entry) =>
    inspect(join(root, entry.name), (plugin) => {
      const revisions = entries(plugin).filter((revision) => revision.isDirectory() && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(revision.name))
        .flatMap((revision) => {
          const dir = join(plugin, revision.name);
          const info = stat(dir);
          return info?.isDirectory() ? [{ dir, mtime: info.mtimeMs }] : [];
        });
      const latest = revisions.sort((a, b) => b.mtime - a.mtime || b.dir.localeCompare(a.dir))[0];
      const name = entry.name.replace(/-[a-f0-9]{8}$/i, "").replace(/^account-upload_[^-]+-|^github\.com_[^_]+_/, "");
      return latest ? [{ name, dir: latest.dir }] : [];
    })));
  return [...user, ...plugins];
}

function distinctCandidates(found: Candidate[], target: string | undefined) {
  const pinned = target && slug(target);
  if (pinned) found.sort((a, b) => Number(b.target === pinned) - Number(a.target === pinned));
  const seenPaths = new Set<string>();
  const seenKeys = new Set<string>();
  return found.filter(({ path, key }) => {
    if (seenPaths.has(path) || seenKeys.has(key)) return false;
    seenPaths.add(path);
    seenKeys.add(key);
    return true;
  });
}

function context(locations: Locations, { root, target, workspaceTarget }: Pick<ReturnType<typeof options>, "root" | "target" | "workspaceTarget">) {
  const { cwd, home, cache, moduleRoot, mausData } = locations;
  const cacheRoot = cache ? slash(resolve(cache)) : undefined;
  const inCache = (dir: string) => cacheRoot && (dir === cacheRoot || dir.startsWith(cacheRoot + "/"));
  // OpenMausBot v0.1.198 installs skills into the workspace without copying the package manifest.
  const native = !root && mausData ? inspect(moduleRoot, (dir) =>
    !inCache(dir) && slash(dirname(dir)) === slash(resolve(mausData, "workspaces"))
      ? [{ dir, name: workspaceTarget ?? basename(dir) }] : [])[0] : undefined;
  const projects = inspect(root ?? cwd, (dir) => {
    if (!root && (!basename(dir) || (home && dir === slash(resolve(home))) || inCache(dir))) return [];
    return dir === native?.dir ? [native] : projectSources(dir);
  });
  const siblings = root ? [] : native ? [native]
    : inspect(moduleRoot, (dir) => !inCache(dir) && (mausPackages.includes(basename(dir)) || hasManifest(dir)) ? projectSources(dir) : []);
  const isMaus = !!native || (projects.length ? projects.some(({ dir, name }) =>
    name === "pstack-maus" || mausPackages.includes(name) || hasManifest(dir)) : siblings.length > 0);
  let installed: Source[] | undefined;
  const installedOnce = () => installed ??= root ? [] : installedSources(locations);
  return {
    candidates(kind: Kind) {
      if (root) {
        const dir = safeDirectory(root);
        if (!dir) throw new Error("--root must be an existing, non-symlink directory.");
        return { files: shelf(dir, kind, target), local: new Set<string>() };
      }
      const discover = ({ name, dir, skillsOnly }: Source) => inspect(dir, (path) =>
        scoped(name, path, kind, skillsOnly ? skillPaths(path, kind) : undefined));
      const local = projects.flatMap(discover);
      const projectDirs = new Set(projects.map(({ dir }) => dir));
      const files = distinctCandidates([...local, ...siblings.filter(({ dir }) => !projectDirs.has(dir)).flatMap(discover),
        ...installedOnce().flatMap(discover)], target);
      return { files, local: new Set(local.map(({ path }) => path)) };
    },
    targets() {
      const projectNames = projects.map(({ name }) => name);
      if (isMaus) return [...new Set([...mausTargets, ...projectNames, ...siblings.map(({ name }) => name)].map(sourceSlug))];
      if (projectNames.length) return projectNames.map(sourceSlug);
      // An idle workspace yields names only; a roll never opens or selects another checkout as a root.
      const workspace = !root && !target && home && cwd && slash(resolve(cwd)) === slash(resolve(home))
        ? inspect(join(home, "repos"), (dir) => entries(dir).filter((entry) => entry.isDirectory())
          .filter(({ name }) => {
            const marker = stat(join(dir, name, ".git"));
            return marker?.isDirectory() || marker?.isFile();
          }).map(({ name }) => name)) : [];
      const names = workspace.length ? workspace : installedOnce().flatMap(({ name, dir, skillsOnly }) =>
        skillsOnly ? inspect(dir, (path) => entries(path).filter((entry) => entry.isDirectory()).map((entry) => entry.name)) : [name]);
      return names.length ? [...new Set(names.map(sourceSlug))] : ["current-project"];
    },
  };
}

function readHistory(path: string | undefined): string[][] {
  if (!path) return [];
  if (!path.endsWith(".json")) throw new Error("--history must be a JSON file.");
  const info = stat(path);
  if (info === undefined) return [];
  if (!info.isFile() || info.size > 128 * 1024) throw new Error("History must be a small regular file.");
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (data?.version !== 1 || !Array.isArray(data.runs) || !data.runs.every((run: unknown) =>
    Array.isArray(run) && run.every((id: unknown) => typeof id === "string" && /^[a-f0-9]{64}$/.test(id)))) {
    throw new Error("Invalid daily pick history; use a fresh JSON path.");
  }
  return data.runs.slice(-historyLimit);
}

function saveHistory(path: string, runs: string[][]) {
  const temp = `${path}.${randomUUID()}.tmp`;
  writeFileSync(temp, JSON.stringify({ version: 1, runs: runs.slice(-historyLimit) }) + "\n", { flag: "wx", mode: 0o600 });
  try { renameSync(temp, path); } catch (error) {
    unlinkSync(temp);
    throw error;
  }
}

export function roll(config: ReturnType<typeof options>, draw: Draw = randomInt, locate = runtimeLocations) {
  const { kind, count, mode, explicitMode, spice, target, surprise, root, history } = config;
  const branches = Array.from({ length: count }, () =>
    mode === "mixed" ? (draw(2) === 0 ? "new" : "tweak") : mode);
  const hasTweaks = branches.includes("tweak");
  const runtime = hasTweaks || !target ? context(root ? {} : locate(), config) : undefined;
  const { files: shelfFiles, local } = hasTweaks ? runtime!.candidates(kind)
    : { files: [], local: new Set<string>() };
  let defaultTargets: string[] | undefined;
  const canUsePrimary = (file: Candidate) => !target || file.target === slug(target);
  const primaryCount = shelfFiles.filter(canUsePrimary).length;
  if (mode === "tweak" && explicitMode && primaryCount < count) {
    throw new Error(`Only ${primaryCount} eligible files for ${count} tweaks. Try another target, a smaller count, or mixed/new mode.`);
  }
  const decks = loadDecks();
  const runs = readHistory(history);
  const recent = new Set(runs.flat());
  const used = new Set<string>();
  const seenTargets = new Set<string>();
  const warnings: string[] = [];
  const id = (group: string, label: string) => createHash("sha256").update(JSON.stringify([group, label])).digest("hex");
  function pick<T>(data: T[], group: string, label: (item: T) => string): T {
    const unseen = data.filter((item) => !recent.has(id(group, label(item))));
    const selected = choose(unseen.length ? unseen : data, draw);
    used.add(id(group, label(selected)));
    return selected;
  }
  const card = (name: typeof cards[number]) =>
    pick(decks.get(name)!.filter((label) => !used.has(id(name, label))), name, (label) => label);
  const freshFile = (file: Candidate) => !used.has(id(`${kind}:file`, file.path));
  const selectTarget = <T>(items: T[], key: (item: T) => string): T[] => {
    const unvisited = items.filter((item) => !seenTargets.has(key(item)));
    return unvisited.length ? unvisited : items;
  };
  const items = branches.map((branch, index) => {
    const available = branch === "tweak" ? shelfFiles.filter((file) => freshFile(file) && canUsePrimary(file)) : [];
    const nearby = available.filter((file) => local.has(file.path));
    const primary = available.length
      ? pick(selectTarget(nearby.length ? nearby : available, (file) => file.target), `${kind}:candidate`, (file) => file.key) : undefined;
    if (branch === "tweak" && !primary) warnings.push(`Item ${index + 1}: no unused authorized file; drew a new proposal instead.`);
    const subject = target ?? primary?.target
      ?? pick(selectTarget(defaultTargets ??= runtime!.targets(), (name) => name), "target", (name) => name);
    seenTargets.add(slug(subject));
    let donor: Candidate | undefined;
    if (primary) {
      used.add(id(`${kind}:file`, primary.path));
      used.add(id("target", primary.target));
      const needed = branches.slice(index + 1).filter((later) => later === "tweak").length;
      const spare = available.length - 1 > needed;
      if (draw(2) === 1) {
        const donors = shelfFiles.filter((file) => freshFile(file) && file.target !== primary.target
          && (spare || !canUsePrimary(file)));
        if (donors.length) {
          donor = pick(donors, `${kind}:candidate`, (file) => file.key);
          used.add(id(`${kind}:file`, donor.path));
        }
      }
    }
    const itemSpice = spice === "random" ? choose(spices, draw) : spice;
    return {
      mode: primary ? "tweak" : "new",
      target: subject,
      spice: itemSpice,
      stress_trigger: card("Stress triggers"),
      creative_operator: card("Creative operators"),
      taboo: card("Taboos"),
      kind_twist: card(twistDecks[kind]),
      ...(itemSpice >= 2 || draw(2) === 1 ? { industry: card("Cross-industry lenses") } : {}),
      ...(primary ? { primary_file: primary.path } : {}),
      ...(donor ? { donor_file: donor.path } : {}),
    };
  });
  if (history) saveHistory(history, [...runs, [...used]]);
  return { kind, count, mode, target: target ?? "random", spice, surprise, items, warnings };
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(roll(options(process.argv.slice(2))), null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
