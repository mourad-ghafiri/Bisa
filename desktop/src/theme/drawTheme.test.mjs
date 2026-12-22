/**
 * The drawing canvas's selected state, enforced.
 *
 * `draw.css` redirects the two custom properties Excalidraw paints a
 * selected tool from — violet by default, a third hue beside the app's
 * neutral selection and its accent — to the text role. A name the library
 * does not read would leave the violet in silence, so each one set here must
 * be defined and read in the installed stylesheet; no value names a colour;
 * and the rule must outrank the library's own whichever sheet loads last.
 *
 * Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ours = readFileSync(join(HERE, "draw.css"), "utf8");
const theirs = readFileSync(join(HERE, "../../node_modules/@excalidraw/excalidraw/dist/prod/index.css"), "utf8");
const rules = ours.replace(/\/\*[\s\S]*?\*\//g, "");

function declarations() {
  return [...rules.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
}

test("the selected ground and its ink are the two the library paints a selected tool from", () => {
  assert.deepEqual(declarations().map(([name]) => name).sort(), ["--color-on-primary-container", "--color-surface-primary-container"]);
  for (const [name] of declarations()) {
    assert.ok(theirs.includes(`${name}:`), `${name} is one the library defines`);
    assert.ok(theirs.includes(`var(${name})`), `${name} is one the library reads`);
  }
  assert.ok(/\.ToolIcon_type_radio:checked\+\.ToolIcon__icon[^{}]*\{background:var\(--color-surface-primary-container\)/.test(theirs), "the selected tool's ground");
  assert.ok(/\.ToolIcon_type_radio:checked\+\.ToolIcon__icon svg[^{}]*\{color:var\(--color-on-primary-container\)\}/.test(theirs), "the selected tool's ink");
});

test("no value names a colour: the ground is the text role mixed into the library's own island, the ink the text role", () => {
  const value = Object.fromEntries(declarations());
  // The app's selection is nine parts of the text ink in a hundred (`tokens.css`), over whatever it stands on. Here it is mixed into the island, so a button that floats on the canvas with no island under it keeps an opaque ground.
  assert.equal(value["--color-surface-primary-container"], "color-mix(in oklch, var(--color-text) 9%, var(--island-bg-color))");
  assert.equal(value["--color-on-primary-container"], "var(--color-text)");
  const tokens = readFileSync(join(HERE, "tokens.css"), "utf8");
  assert.ok(tokens.includes("--color-selected: color-mix(in oklch, var(--color-text) 9%, transparent);"), "the same nine parts as the app's selection");
  const region = tokens.match(/@roles:start\s*\*\/([\s\S]*?)\/\*\s*@roles:end/);
  assert.ok(region[1].includes("--color-text:"), "the text ink is a role every theme answers");
  // The library's island is opaque in both schemes; a glass family's surface is not, and an island floats over the drawing.
  assert.ok(theirs.includes("--island-bg-color: #ffffff") && theirs.includes("--island-bg-color: #232329"));
  assert.ok(!declarations().some(([name]) => name === "--island-bg-color"), "the island stays the library's");
  // The library defines no property under one of the app's role names that this rule reads.
  assert.ok(!theirs.includes("--color-text:"));
});

test("the rule outranks the library's own in both schemes, and the app loads it", () => {
  assert.ok(rules.includes(".excalidraw.excalidraw,\n.excalidraw.excalidraw.theme--dark {"), "the class doubled: above `.excalidraw` and `.excalidraw.theme--dark` whichever sheet loads last");
  assert.ok(theirs.includes(".excalidraw.theme--dark{"), "the selector the dark scheme's values come under");
  assert.ok(readFileSync(join(HERE, "../styles.css"), "utf8").includes('@import "./theme/draw.css";'));
});
