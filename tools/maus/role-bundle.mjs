import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { verifyBundle } from "../maus-package.mjs";

export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const roles = JSON.parse(readFileSync(new URL("./roles.json", import.meta.url), "utf8"));

export function loadRoleBundle(directory, role) {
  if (!Object.hasOwn(roles, role)) throw new Error("Choose role lead or reviewer");
  const bundle = realpathSync(directory);
  const manifest = verifyBundle(bundle);
  const { entrypoint } = roles[role];
  if (!manifest.skills[entrypoint]?.enabled) throw new Error(`Role entrypoint is missing or disabled: ${entrypoint}`);

  const skills = new Map();
  function include(name) {
    if (skills.has(name)) return;
    const { files, requires } = manifest.skills[name];
    const upload = files.map(({ path, sha256 }) => {
      const content = readFileSync(join(bundle, "skills", name, path));
      if (sha256 !== hash(content)) throw new Error(`Bundle changed while reading ${name}/${path}`);
      if (path === "SKILL.md") {
        const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content.toString("utf8"))?.[1];
        const names = [...(frontmatter ?? "").matchAll(/^name:[ \t]*(.*?)\s*$/gim)].map((match) => match[1]);
        if (names.length !== 1 || names[0] !== name) {
          throw new Error(`SKILL.md name does not match ${name}`);
        }
      }
      return { path, base64: content.toString("base64"), executable: false };
    });
    skills.set(name, { enabled: name === entrypoint, files, upload });
    requires.forEach(include);
  }
  include(entrypoint);
  return {
    pin: { bundle, role, commit: manifest.pstackCommit, sha256: hash(JSON.stringify(manifest)) },
    skills: new Map([...skills].sort(([a], [b]) => a.localeCompare(b))),
  };
}

export function profileDiff(profile, role) {
  const { title, routing } = roles[role];
  const soul = profile.soul ?? "";
  return {
    name: profile.name,
    title: { current: profile.title ?? null, suggested: title },
    soul: {
      currentSha256: hash(soul),
      missingRouting: soul.split(/\r?\n/).some((line) => line.trim() === routing) ? null : routing,
    },
    workingFolder: profile.cwd ?? null,
    changesApplied: false,
  };
}
