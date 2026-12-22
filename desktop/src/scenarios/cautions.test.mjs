/**
 * A caution said in words (DESIGN.md §Colour roles, §Don't): the words are
 * `text` ink and the warn colour is the glyph's — on the kit's warn `Note`
 * when it is a box of its own. Warn ink is a chip's and a glyph's; as the
 * ink of a 12 px sentence it is under 4.5:1 on its own wash and on
 * `surface-2` in every light family (the first-run critique measured 4.03:1
 * and 3.15:1). Source guards, file by file as each surface is brought to the
 * rule.
 *
 * Run with `node --test desktop/src/scenarios/cautions.test.mjs`.
 */
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");

/** A status colour with alpha (`border-warn/40`, `bg-warn-soft/30`): never, on any family. */
const STATUS_ALPHA = /\b(?:warn|ok|danger)(?:-soft)?\/\d/;

test("Settings › People says that relays are off in the kit's warn note: the wash, the plain edge, text ink", () => {
  const panel = src("../views/_settings/PeoplePanel.tsx");
  assert.ok(panel.includes('<Note tone="warn" className="mb-2">'), "the kit's note, not a box drawn by hand");
  assert.ok(panel.includes('{tr("settings-people-panel-relays-off-nobody-can-claim-invitation")}{" "}') && panel.includes('<SettingsLink tab="sync">'), "the sentence, then its door to Settings › Sync");
  assert.ok(!STATUS_ALPHA.test(panel), "no status colour with alpha");
});

test("the new-project dialog's line about a remote keeps its words in text ink; the warn colour is the glyph's", () => {
  const dialog = src("../views/_work/NewProjectDialog.tsx");
  assert.ok(!dialog.includes('"text-warn" :') && !dialog.includes('gap-2 text-warn"'), "warn ink is never the ink of the sentence");
  assert.ok(dialog.includes('{line.tone === "warn" && <ICON.warn size={12} aria-hidden className="shrink-0 text-warn" />}'), "a line that is a caution says so with the glyph");
  assert.ok(dialog.includes('<div className="flex flex-wrap items-center gap-2 text-text">'), "and the sign-in caution's words are text ink");
  assert.ok(!STATUS_ALPHA.test(dialog), "no status colour with alpha");
});

test("no Settings panel lays a status colour or the accent on with alpha, and none names a colour that does not exist", () => {
  const dir = new URL("../views/_settings/", import.meta.url);
  const panels = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
  assert.ok(panels.length > 30, "the folder was read");
  for (const file of panels) {
    const text = readFileSync(new URL(file, dir), "utf8");
    assert.ok(!STATUS_ALPHA.test(text), `${file}: a status colour with alpha`);
    assert.doesNotMatch(text, /\b(?:border|bg|text)-accent(?:-soft|-ink)?\/\d/, `${file}: the accent with alpha`);
    assert.doesNotMatch(text, /className="(?:[^"]* )?text-dim(?: [^"]*)?"/, `${file}: the dim ink is text-text-dim`);
  }
});

test("an off Switch is drawn in secondary ink — its edge and its thumb — the pair the theme holds at 4.5:1 on a card and on the page", () => {
  // `themes.test.mjs` holds text-dim on bg and on surface for every family; the off dress was the
  // border token on surface-2 with a surface thumb: 1.9:1 and 1.3:1 in light, no thumb to see in dark.
  const kit = src("../ui/Switch.tsx");
  assert.ok(kit.includes('"data-[state=unchecked]:border-text-dim data-[state=unchecked]:bg-transparent data-[state=unchecked]:hover:border-text"'), "the off edge, on a clear track");
  assert.ok(kit.includes("data-[state=unchecked]:bg-text-dim"), "the off thumb");
  assert.ok(kit.includes('"data-[state=checked]:border-accent data-[state=checked]:bg-accent"') && kit.includes("data-[state=checked]:bg-surface"), "on, it keeps its fill and its light thumb");
});

test("in Settings a toned sentence is the kit's ToneLine: warn and ok ink are a glyph's and a chip's, never a sentence's", () => {
  const dir = new URL("../views/_settings/", import.meta.url);
  const panels = readdirSync(dir).filter((name) => name.endsWith(".tsx"));
  assert.ok(panels.length > 25, "the panels were read");
  for (const name of panels) {
    const lines = readFileSync(new URL(name, dir), "utf8").split("\n");
    lines.forEach((line, i) => {
      if (!/\btext-(?:warn|ok)\b/.test(line)) return;
      // The one place the colour belongs in a panel: on a glyph from the kit's icon set.
      assert.match(line, /<ICON\.\w+[^>]*className="[^"]*\btext-(?:warn|ok)\b/, `${name}:${i + 1}: warn or ok ink off a glyph`);
      assert.equal(line.split(/\btext-(?:warn|ok)\b/).length - 1, line.split("<ICON.").length - 1, `${name}:${i + 1}: every use is a glyph's`);
    });
  }
  const kit = src("../ui/Note.tsx");
  assert.ok(kit.includes("export function ToneLine("), "one component draws a toned line");
  assert.ok(kit.includes('<ICON.warn size={12} aria-hidden className="mt-0.5 shrink-0 text-warn" />'), "a caution: the warn glyph, then the words in text ink");
  assert.ok(!/TONE_INK[^;]*text-(?:warn|ok)/.test(kit), "no tone sets its words in warn or ok ink");
});

test("a slider's keyboard focus is the app's ring on its thumb: a clear gap, then two solid pixels of accent", () => {
  // It was a 2px halo at 40 % of the accent — 1.8:1 on its ground in light, 2.3:1 in dark — and inputs do not get the global ring.
  const kit = src("../ui/Slider.tsx");
  assert.ok(!kit.includes("ring-accent/40"), "no halo of a part of the accent");
  for (const thumb of ["[&::-webkit-slider-thumb]", "[&::-moz-range-thumb]"]) {
    assert.ok(kit.includes(`${thumb}:box-border`) && kit.includes(`${thumb}:border-2 ${thumb}:border-accent ${thumb}:bg-accent`), `${thumb}: sixteen pixels with its edge inside, at rest all accent`);
    assert.ok(kit.includes(`focus-visible:${thumb}:border-transparent focus-visible:${thumb}:bg-clip-padding focus-visible:${thumb}:ring-2 focus-visible:${thumb}:ring-accent`), `${thumb}: focused, the edge goes clear and a solid ring stands outside it`);
  }
});

test("an addon's grant switches stand eight pixels apart, so no two 24px targets overlap", () => {
  // Sixteen-pixel switches at a 22px pitch: their 24px targets overlapped by two (WCAG 2.5.8).
  const panel = src("../views/_settings/AddonsPanel.tsx");
  assert.equal(panel.split('<ul className="flex flex-col gap-2">').length - 1, 2, "the addon's own list and the review's");
  assert.ok(!panel.includes('<ul className="flex flex-col gap-1">'));
});

/** Every source file the app draws from, tests aside. */
function sources(dir = new URL("../", import.meta.url)) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const at = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
    if (entry.isDirectory()) out.push(...sources(at));
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) out.push(at);
  }
  return out;
}

test("nowhere in the app is a status colour laid on with alpha, and no focus ring is a part of the accent", () => {
  // The Words Stay Solid Rule (DESIGN.md): on a glass family the ground is see-through, so a status colour at 40 %
  // is a different colour over every wallpaper — the amber edge measured 1.85:1. A box that warns is the soft wash
  // with the plain edge (the kit's `Note`, `ErrorNote`); a small mark's edge is the colour itself.
  const files = sources();
  assert.ok(files.length > 400, "the tree was read");
  const found = [];
  for (const file of files) {
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (STATUS_ALPHA.test(line) || /focus-visible:ring-accent\/\d/.test(line)) found.push(`${file.pathname.split("/src/")[1]}:${i + 1}`);
      });
  }
  assert.deepEqual(found, []);
});
