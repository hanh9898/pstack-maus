import { expect, test } from "bun:test";
import { realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const checkout = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const picker = join(checkout, "maus-architect/skills/playbook-of-the-day/scripts/roll-daily-pick.ts");

test.each([
  ["maus-architect", "reflect-to-creative-upgrade.md"],
  ["pstack-department", "department-reflect-to-creative-upgrade.md"],
])("Playbook of the Day discovers the %s reflection playbook", (target, file) => {
  const shelf = join(checkout, target);
  const expectedPath = join(shelf, "playbooks", file).split(sep).join("/");
  for (const scope of [[], ["--root", shelf]]) {
    const result = Bun.spawnSync([
      process.execPath, "run", picker, "--kind", "playbook", "--mode", "tweak",
      "--target", target, "--count", "1", "--non-interactive", ...scope,
    ], { cwd: checkout });

    expect(result.stderr.toString()).toBe("");
    expect(result.exitCode).toBe(0);
    const roll = JSON.parse(result.stdout.toString());
    expect(roll.warnings).toEqual([]);
    expect(roll.items).toEqual([expect.objectContaining({ mode: "tweak", target, primary_file: expectedPath })]);
    if (scope.length) expect(roll.items[0]).not.toHaveProperty("donor_file");
  }
});
