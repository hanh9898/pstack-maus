#!/usr/bin/env bun
// Counts the skill description characters a bot carries in every prompt once
// the install guide's skills are turned off. The list to turn off is read from
// the packaged setup-pstack note, the same list docs/maus-install.md points to.
//   bun tools/maus-desc-chars.mjs [--dist dist/maus]
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { descriptionOf } from "./maus-package.mjs";

const i = process.argv.indexOf("--dist");
const dist = i === -1 ? "dist/maus" : process.argv[i + 1];
const note = readFileSync(join(dist, "skills/setup-pstack/references/maus.md"), "utf8");
const section = /^## Skills to turn off\n([\s\S]*?)(?=^## )/m.exec(note)?.[1];
if (!section) throw new Error("setup-pstack references/maus.md has no '## Skills to turn off' section");
const off = new Set([...section.matchAll(/^- `([a-z0-9-]+)`$/gm)].map((m) => m[1]));

const skills = readdirSync(join(dist, "skills"));
for (const s of off) if (!skills.includes(s)) throw new Error(`turn-off list names ${s}, which is not packaged`);
const count = (names) =>
  names.reduce((n, s) => n + [...descriptionOf(readFileSync(join(dist, "skills", s, "SKILL.md"), "utf8"))].length, 0);
const on = skills.filter((s) => !off.has(s));
console.log(`all: ${skills.length} skills, ${count(skills)} chars`);
console.log(`turned off: ${off.size} skills, ${count([...off])} chars`);
console.log(`enabled: ${on.length} skills, ${count(on)} chars`);
