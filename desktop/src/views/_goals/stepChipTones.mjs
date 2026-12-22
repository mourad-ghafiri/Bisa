/**
 * How a step chip is painted, from the step's state: a border-and-text tone
 * and a soft fill, both theme roles — never a colour. `runView.mjs` says
 * which role a state has; this says how a chip wears it. Checked in the
 * test against the roles `theme/tokens.css` declares.
 */

/** Border and text per role. */
export const TONE_CLASS = Object.freeze({
  "text-dim": "text-text-dim border-border",
  accent: "text-accent-ink border-accent",
  warn: "text-warn border-warn",
  ok: "text-ok border-ok",
  danger: "text-danger border-danger",
});

/** The soft fill per role — what makes a chip read as a filled state, not an outline. */
export const TONE_FILL = Object.freeze({
  "text-dim": "bg-surface-2",
  accent: "bg-accent-soft",
  warn: "bg-warn-soft",
  ok: "bg-ok-soft",
  danger: "bg-danger-soft",
});

/**
 * Chip geometry per size: the disc, the glyph, the gap between chips, and
 * the failure badge on the disc's corner — `null` where the disc is too small
 * to carry one, and its glyph says the failure instead.
 */
export const CHIP_SIZE = Object.freeze({
  compact: { chip: "size-4", current: "size-4", glyph: 9, gap: "gap-0.5", badge: null },
  md: { chip: "size-7", current: "size-8", glyph: 14, gap: "gap-1.5", badge: 11 },
  lg: { chip: "size-9", current: "size-10", glyph: 16, gap: "gap-2", badge: 12 },
});

/** A step that never ran — cancelled, skipped — is a hollow disc with a dashed edge: a shape of its own, not a hue. */
const OFF_SHAPE = "border-dashed bg-transparent";

/**
 * The classes a chip in `role` wears. An unknown role paints as dim. `mark`
 * is the strip's word for what the state must say without its hue
 * (`goalStripModel.chipsOf`): `off` takes the hollow shape; a failure keeps
 * its fill — its mark is the badge the strip draws.
 */
export function chipClasses(role, mark = null) {
  const r = role in TONE_CLASS ? role : "text-dim";
  return mark === "off" ? `${TONE_CLASS[r]} ${OFF_SHAPE}` : `${TONE_CLASS[r]} ${TONE_FILL[r]}`;
}
