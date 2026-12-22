/**
 * Settings › You › Draw, as facts (19 — Drawings): the keys, the
 * three words `draw.agents` takes and what each means, the snapshot's width
 * within its bounds. The registry panel draws the group; the panel's own
 * switches are `drawStore.ts`'s. Plain `.mjs`, so `node --test` reads it.
 */

import { t } from "../i18n/l10n.mjs";

/**
 * A delay in milliseconds, said as seconds in the reader's language — one
 * decimal, the unit as that language writes it (`1.0s`, `1,0 s`).
 * @param {number} ms @param {string} [locale] a BCP 47 tag; the runtime's when absent
 */
export function secondsWords(ms, locale) {
  return new Intl.NumberFormat(locale, { style: "unit", unit: "second", unitDisplay: "narrow", minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(ms / 1000);
}

/**
 * A keymap chord as `aria-keyshortcuts` spells one: the keymap's `Mod` is
 * no key ARIA knows — it is `Meta` on a Mac and `Control` elsewhere.
 * @param {string | null | undefined} chord @param {boolean} mac
 * @returns {string | undefined}
 */
export function ariaChord(chord, mac) {
  return chord ? chord.replace(/\bMod\b/g, mac ? "Meta" : "Control") : undefined;
}


/**
 * What the dock's switch says under its label: the button it hides, and what
 * still opens the panel when it is off — the keymap's chord as it is bound
 * now, or, for a chord somebody unbound, the footer's read-out.
 * @param {string | null | undefined} chordText the chord as the platform writes it; nothing when unbound
 */
export function dockHintWords(chordText) {
  return chordText ? t("settings-draw-panel-dock-hint", { chord: chordText }) : t("settings-draw-panel-dock-hint-unbound");
}

export const ENABLED_KEY = "draw.enabled";
export const AGENTS_KEY = "draw.agents";
export const SNAPSHOT_WIDTH_KEY = "draw.snapshot.width";

/** Who may draw through the tools, in the order the switch shows. */
export const POLICIES = Object.freeze(["everyone", "assigned", "nobody"]);
export const DEFAULT_POLICY = "everyone";

export const MIN_SNAPSHOT_WIDTH = 320;
export const MAX_SNAPSHOT_WIDTH = 4096;
export const DEFAULT_SNAPSHOT_WIDTH = 1280;

/** The width a snapshot is rendered at: the setting's number, within bounds. @param {unknown} value */
export function snapshotWidth(value) {
  if (value === null || value === undefined || value === "" || typeof value === "boolean") return DEFAULT_SNAPSHOT_WIDTH;
  const n = Number(value);
  if (!Number.isFinite(n)) return DEFAULT_SNAPSHOT_WIDTH;
  return Math.min(MAX_SNAPSHOT_WIDTH, Math.max(MIN_SNAPSHOT_WIDTH, Math.round(n)));
}

/** What a policy means, in a sentence. @param {string} policy */
export function policyWords(policy) {
  switch (policy) {
    case "assigned":
      return t("draw-settings-only-agents-carrying-drawing-skill");
    case "nobody":
      return t("draw-settings-drawing-tools-refuse-every-agent");
    default:
      return t("draw-settings-any-agent-may-draw");
  }
}
