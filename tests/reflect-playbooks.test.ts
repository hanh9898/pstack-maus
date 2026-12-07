import { expect, test } from "bun:test";
import { realpathSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";

const checkout = realpathSync(fileURLToPath(new URL("..", import.meta.url)));
const picker = join(checkout, "maus-architect/skills/playbook-of-the-day/scripts/roll-daily-pick.ts");

function pick(...args: string[]) {
  const result = Bun.spawnSync([
    process.execPath, "run", picker, "--count", "1", "--non-interactive", ...args,
  ], { cwd: checkout });
  expect(result.stderr.toString()).toBe("");
  expect(result.exitCode).toBe(0);
  return JSON.parse(result.stdout.toString());
}

test.each([
  ["maus-architect", "reflect-to-creative-upgrade.md"],
  ["pstack-department", "department-reflect-to-creative-upgrade.md"],
])("Playbook of the Day discovers the %s reflection playbook", (target, file) => {
  const shelf = join(checkout, target);
  const expectedPath = join(shelf, "playbooks", file).split(sep).join("/");
  for (const scope of [[], ["--root", shelf]]) {
    const roll = pick("--kind", "playbook", "--mode", "tweak", "--target", target, ...scope);
    expect(roll.warnings).toEqual([]);
    expect(roll.items).toEqual([expect.objectContaining({ mode: "tweak", target, primary_file: expectedPath })]);
    if (scope.length) expect(roll.items[0]).not.toHaveProperty("donor_file");
  }
});

test("a Chief-owned principle uses the Department shelf as its tweak target", () => {
  const shelf = join(checkout, "pstack-department");
  const primary = join(shelf, "skills", "principle-guard-the-context-window", "SKILL.md").split(sep).join("/");
  const roll = pick("--kind", "principle", "--mode", "tweak", "--target", "pstack-department", "--root", shelf);
  expect(roll.warnings).toEqual([]);
  expect(roll.items).toEqual([expect.objectContaining({ mode: "tweak", target: "pstack-department", primary_file: primary })]);
});

test("a pinned Department workflow reference gets playbook cards without selecting another file", () => {
  const reference = join(checkout, "pstack-department/skills/department-mode/references/dept-handoff.md");
  expect(statSync(reference).isFile()).toBe(true);

  const roll = pick("--kind", "playbook", "--mode", "new", "--target", "pstack-department");
  expect(roll).toMatchObject({ kind: "playbook", warnings: [] });
  expect(roll.items).toEqual([expect.objectContaining({
    mode: "new",
    target: "pstack-department",
    stress_trigger: expect.any(String),
    creative_operator: expect.any(String),
    taboo: expect.any(String),
  })]);
  expect(roll.items[0]).not.toHaveProperty("primary_file");
  expect(roll.items[0]).not.toHaveProperty("donor_file");
});
