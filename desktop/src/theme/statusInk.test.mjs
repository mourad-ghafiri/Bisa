/**
 * The status inks as words (`themes/*.css`, `--color-warn`, `--color-ok`,
 * `--color-danger`): a chip's label, an added line of a patch, a modified
 * file's name, a caution's glyph beside its sentence. `themes.test.mjs`
 * holds each of them to 3:1 against the page — the floor for a dot or a
 * glyph — and only `danger` to a word's 4.5:1, on its own wash. A status ink
 * is drawn as a word on four grounds, and this file holds all three inks on
 * all four:
 *
 * - **the page** (`bg`) and **a card** (`surface`), where a line of status
 *   text sits;
 * - **a pressed step** (`surface-2`), which is every hovered row, every
 *   inset group and code block, and the ground a patch is drawn on;
 * - **its own wash** (`warn-soft`, `ok-soft`, `danger-soft`), which is every
 *   status chip.
 *
 * Every family, both sides; a glass family over white and over black, since
 * what is behind the window is unknowable. The whole-product audit of
 * 2026-12 measured the light sides at 3.2–4.4:1 on the wash and the pressed
 * step: every *waiting*, *not set up* and *ready* chip, and every added
 * line of a diff.
 *
 * Run with `node --test desktop/src/theme/statusInk.test.mjs`.
 */

import { strict as assert } from "node:assert";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { composite, contrast, parseOklch } from "./contrast.mjs";

const THEMES_DIR = join(dirname(fileURLToPath(import.meta.url)), "themes");

/** A word's floor (WCAG 1.4.3, text under 18 px). */
const WORD = 4.5;
const STATUSES = ["warn", "ok", "danger"];

/** The two grounds a transparent window can sit on. */
const BEHIND = { white: "oklch(1 0 0)", black: "oklch(0 0 0)" };

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Every innermost block that answers the status roles, as `{ selector, values }`. */
function blocks(css) {
  const out = [];
  for (const m of strip(css).matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
    const values = {};
    for (const decl of m[2].split(";")) {
      const at = decl.indexOf(":");
      if (at !== -1) values[decl.slice(0, at).trim()] = decl.slice(at + 1).trim();
    }
    if (values["--color-warn"]) out.push({ selector: m[1].replace(/\s+/g, " ").trim(), values });
  }
  return out;
}

const role = (values, name) => values[`--color-${name}`];
const translucent = (values) => (parseOklch(role(values, "bg"))?.alpha ?? 1) < 1;

/** The four grounds as a reader sees them: the page over what is behind the window, the rest over the page. */
function grounds(values, behind) {
  const bg = composite(role(values, "bg"), behind);
  const surface = composite(role(values, "surface"), bg);
  return {
    "the page": bg,
    "a card": surface,
    "a pressed step": composite(role(values, "surface-2"), bg),
    wash: (status) => composite(role(values, `${status}-soft`), surface),
  };
}

const files = readdirSync(THEMES_DIR).filter((f) => f.endsWith(".css"));

test("every theme file answers the status roles on both of its sides", () => {
  assert.ok(files.length >= 5, "the five families");
  for (const file of files) assert.ok(blocks(readFileSync(join(THEMES_DIR, file), "utf8")).length >= 2, `${file}: a light side and a dark side`);
});

for (const file of files) {
  for (const { selector, values } of blocks(readFileSync(join(THEMES_DIR, file), "utf8"))) {
    const behinds = translucent(values) ? Object.entries(BEHIND) : [["itself", role(values, "bg")]];
    for (const [where, behind] of behinds) {
      test(`${file} ${selector} over ${where}: a status ink reads as a word on the page, a card, a pressed step and its own wash`, () => {
        const on = grounds(values, behind);
        for (const status of STATUSES) {
          const ink = role(values, status);
          assert.ok(parseOklch(ink) && parseOklch(ink).alpha === 1, `${status} is a solid oklch() value: ${ink}`);
          for (const name of ["the page", "a card", "a pressed step"]) {
            const ratio = contrast(ink, on[name]);
            assert.ok(ratio >= WORD, `${status} on ${name}: ${ratio.toFixed(2)} < ${WORD}`);
          }
          const washed = contrast(ink, on.wash(status));
          assert.ok(washed >= WORD, `${status} on its wash: ${washed.toFixed(2)} < ${WORD}`);
        }
      });
    }
  }
}
