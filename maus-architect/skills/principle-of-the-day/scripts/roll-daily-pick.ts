import { createHash, randomInt, randomUUID } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync } from "node:fs";

const kinds = ["principle", "prompt", "skill"] as const;
const modes = ["mixed", "new", "tweak"] as const;
const spices = [1, 2, 3] as const;
const targets = ["pstack-department", "maus-architect", "pstack"];
const cards = ["Stress triggers", "Creative operators", "Industries", "Taboos"] as const;
const borrow = "Borrow a mechanism from another industry.";
const maxCount = 5;
const historyLimit = 14;
type Kind = typeof kinds[number];
type Mode = typeof modes[number];
type Draw = (max: number) => number;
type Candidate = { target: string; path: string; key: string };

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

export function options(args: string[], draw: Draw = randomInt) {
  const switches = ["--surprise", "--non-interactive"];
  const flags = ["--kind", "--count", "--mode", "--target", "--spice", "--history", "--root"];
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
  const count = rawCount === undefined ? (surprise ? draw(maxCount) + 1 : 1) : Number(rawCount);
  const explicitMode = values.has("--mode");
  const mode = explicitMode ? oneOf("--mode", values.get("--mode"), modes) : surprise ? choose(modes, draw) : "mixed";
  const rawSpice = values.get("--spice");
  const spice = rawSpice === undefined ? (surprise ? choose(spices, draw) : "random")
    : rawSpice === "random" ? rawSpice : Number(oneOf("--spice", rawSpice, ["1", "2", "3"] as const));
  const target = values.get("--target");
  if (target && !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,79}$/u.test(slug(target))) {
    throw new Error("--target must be a name or slug, not a path.");
  }
  return { kind, count, mode, explicitMode, spice, target, surprise, root: values.get("--root"), history: values.get("--history") };
}

function loadDecks() {
  const decks = new Map<string, string[]>();
  let section: string | undefined;
  for (const line of readFileSync(new URL("../references/creative-decks.md", import.meta.url), "utf8").split(/\r?\n/)) {
    if (line.startsWith("## ")) section = line.slice(3);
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
  if (!decks.get("Creative operators")!.includes(borrow)) throw new Error("Missing industry-borrowing operator.");
  return decks;
}

function missing(error: unknown) {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}

function stat(path: string) {
  try { return lstatSync(path); } catch (error) { if (!missing(error)) throw error; }
}

function entries(dir: string) {
  return stat(dir)?.isDirectory() ? readdirSync(dir, { withFileTypes: true }).filter((entry) => !entry.name.startsWith(".")) : [];
}

function candidatePaths(dir: string, kind: Kind): string[] {
  const markdown = (folder: string) => entries(`${dir}/${folder}`)
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md")).map((entry) => `${folder}/${entry.name}`);
  const isPrinciple = (name: string) => name.startsWith("principle-") && name !== "principle-of-the-day";
  const skills = (principle: boolean) => entries(`${dir}/skills`).filter((entry) => entry.isDirectory()
    && isPrinciple(entry.name) === principle).map((entry) => `skills/${entry.name}/SKILL.md`)
    .filter((path) => stat(`${dir}/${path}`)?.isFile());
  if (kind === "principle") return [...markdown("principles"), ...skills(true)];
  if (kind === "skill") return skills(false);
  const manifests = ["bot.md", "team.md"].filter((path) => stat(`${dir}/${path}`)?.isFile());
  return [
    ...["SOUL.md", "bot/SOUL.md"].filter((path) =>
      (!path.includes("/") || stat(`${dir}/bot`)?.isDirectory()) && stat(`${dir}/${path}`)?.isFile()),
    ...["prompts", "handoffs"].flatMap(markdown),
    ...(manifests.length ? manifests : markdown("routines")),
  ];
}

function shelf(input: string | undefined, kind: Kind, target: string | undefined): Candidate[] {
  if (!input) return [];
  if (!stat(input)?.isDirectory()) throw new Error("--root must be an existing, non-symlink directory.");
  const resolved = realpathSync(input);
  const root = (process.platform === "win32" ? resolved.replace(/\\/g, "/") : resolved).replace(/\/$/, "");
  const name = root.split("/").at(-1)!;
  const scoped = (scope: string, dir: string) =>
    candidatePaths(dir, kind).map((path) => ({ target: slug(scope), path: `${dir}/${path}`, key: `${slug(scope)}/${path}` }));
  if ([...targets, ...(target ? [slug(target)] : [])].includes(slug(name))) return scoped(name, root);
  if (!target) {
    const direct = scoped(name, root);
    if (direct.length) return direct;
  }
  return entries(root).filter((entry) => entry.isDirectory())
    .flatMap((entry) => scoped(entry.name, `${root}/${entry.name}`));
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

export function roll(config: ReturnType<typeof options>, draw: Draw = randomInt) {
  const { kind, count, mode, explicitMode, spice, target, surprise, root, history } = config;
  const branches = Array.from({ length: count }, () =>
    mode === "mixed" ? (draw(2) === 0 ? "new" : "tweak") : mode);
  const shelfFiles = branches.includes("tweak") ? shelf(root, kind, target) : [];
  const canUsePrimary = (file: Candidate) => !target || file.target === slug(target);
  const primaryCount = shelfFiles.filter(canUsePrimary).length;
  if (mode === "tweak" && explicitMode && primaryCount < count) {
    throw new Error(`Only ${primaryCount} eligible files for ${count} tweaks. Choose a reviewed --root, a smaller count, or mixed/new mode.`);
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
    const primary = available.length
      ? pick(selectTarget(available, (file) => file.target), `${kind}:candidate`, (file) => file.key) : undefined;
    if (branch === "tweak" && !primary) warnings.push(`Item ${index + 1}: no unused authorized file; drew a new proposal instead.`);
    const subject = target ?? (primary?.target ?? pick(selectTarget(targets, (name) => name), "target", (name) => name));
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
    const stress_trigger = card("Stress triggers");
    const creative_operator = card("Creative operators");
    return {
      mode: primary ? "tweak" : "new",
      target: subject,
      spice: spice === "random" ? choose(spices, draw) : spice,
      stress_trigger,
      creative_operator,
      ...(creative_operator === borrow ? { industry: card("Industries") } : {}),
      taboo: card("Taboos"),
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
