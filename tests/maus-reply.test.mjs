import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";
import { loadSubst, plan } from "../tools/maus-package.mjs";

// PLAN PR5d: nothing in dist/maus forces English, bans headings, or names principles in the reply.
const srcRoot = fileURLToPath(new URL("../plugins/pstack", import.meta.url));
const FORBIDDEN = /\bin English\b|\bplain (spoken )?English\b|\bsection headers\b|\bname each principle\b/i;

function hits(subst) {
  const { files } = plan({ srcRoot, subst });
  const found = [];
  for (const [d, c] of files) {
    if (!d.endsWith(".md")) continue;
    c.toString()
      .split("\n")
      .forEach((line, i) => {
        if (FORBIDDEN.test(line)) found.push(`${d}:${i + 1}: ${line.slice(0, 120)}`);
      });
  }
  return found;
}

const files = new Map(plan({ srcRoot, subst: loadSubst() }).files);
const text = (d) => files.get(d).toString();

test("dist/maus has no phrase that forces English, bans headings, or names principles in the reply", () => {
  expect(hits(loadSubst())).toEqual([]);
});

test("without subst/reply.json the same check finds those phrases", () => {
  expect(hits(loadSubst().filter((s) => s.name !== "subst/reply.json")).length).toBeGreaterThan(0);
});

test("poteto-mode's reply section asks for the user's language and the result first", () => {
  const pm = text("skills/poteto-mode/SKILL.md");
  expect(pm).toContain("Write in the user's language");
  expect(pm).toContain("Lead with the result");
});

// PR8 live test: a one-turn answer opened with the restated goal, because the first-message trigger
// asked for it and the first message was also the final report.
const GOAL_FIRST = /restate the user's goal and the smallest change that meets it, then proceed/;

test("no reply opens with the restated goal: every reply's first sentence is the result", () => {
  const pm = text("skills/poteto-mode/SKILL.md");
  expect(pm).not.toMatch(GOAL_FIRST);
  expect(pm).toContain("The first sentence of every reply to the user is the result");
  expect(pm).toContain("Never open a reply by restating the goal");
});

test("without subst/reply.json poteto-mode still asks to restate the goal first", () => {
  const raw = new Map(plan({ srcRoot, subst: loadSubst().filter((s) => s.name !== "subst/reply.json") }).files);
  expect(raw.get("skills/poteto-mode/SKILL.md").toString()).toMatch(GOAL_FIRST);
});

test("ketchup counts its word limits in the reply's language", () => {
  expect(text("skills/ketchup/SKILL.md")).toContain("keep the same length of meaning in the reply's language");
});
