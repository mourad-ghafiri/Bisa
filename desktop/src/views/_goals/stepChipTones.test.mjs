import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CHIP_SIZE, TONE_CLASS, TONE_FILL, chipClasses } from "./stepChipTones.mjs";
import { STEP_TONE_TOKENS } from "../_workflow/runView.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const TOKENS = readFileSync(join(HERE, "../../theme/tokens.css"), "utf8");

/** A utility class names a role when the token sheet declares that colour. */
function namesARole(cls) {
  const role = cls.replace(/^(bg|text|border)-/, "");
  return role === "surface" || role === "surface-2" || role === "border" || TOKENS.includes(`--color-${role}`) || TOKENS.includes(`--${role}`);
}

test("every step-state role has a border tone and a fill, and every class names a theme role", () => {
  const roles = new Set(Object.values(STEP_TONE_TOKENS));
  for (const r of roles) {
    assert.ok(TONE_CLASS[r], `${r} has a tone`);
    assert.ok(TONE_FILL[r], `${r} has a fill`);
  }
  for (const cls of [...Object.values(TONE_CLASS), ...Object.values(TONE_FILL)].flatMap((c) => c.split(" "))) {
    assert.ok(namesARole(cls), `${cls} names a role`);
  }
});

test("an unknown role paints as dim rather than unstyled", () => {
  assert.equal(chipClasses("nonsense"), chipClasses("text-dim"));
  assert.match(chipClasses("ok"), /bg-ok-soft/);
});

test("a step that never ran is a hollow, dashed disc — a shape of its own beside a pending one — and a failure has room for its badge where the disc is large enough", () => {
  // Pending keeps the filled disc; cancelled and skipped lose the fill and take a dashed edge: two cues, neither a hue.
  assert.equal(chipClasses("text-dim", "off"), "text-text-dim border-border border-dashed bg-transparent");
  assert.equal(chipClasses("text-dim", null), chipClasses("text-dim"));
  assert.equal(chipClasses("danger", "failed"), chipClasses("danger"), "a failure keeps its fill: its mark is the badge the strip draws");
  // The badge sits on the disc's corner at the two sizes that can carry one; the compact disc swaps its glyph instead.
  assert.equal(CHIP_SIZE.compact.badge, null);
  assert.ok(CHIP_SIZE.md.badge > 0 && CHIP_SIZE.lg.badge >= CHIP_SIZE.md.badge);
});

test("the three sizes grow monotonically and the current chip is never smaller than its neighbours", () => {
  const px = (cls) => Number(cls.replace("size-", ""));
  assert.ok(px(CHIP_SIZE.compact.chip) < px(CHIP_SIZE.md.chip) && px(CHIP_SIZE.md.chip) < px(CHIP_SIZE.lg.chip));
  for (const s of Object.values(CHIP_SIZE)) assert.ok(px(s.current) >= px(s.chip));
});
