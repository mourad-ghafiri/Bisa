/**
 * What stands beside a number setting's box (`SettingControl.tsx`): its unit
 * and the range the registry holds it to.
 *
 * Of the registry's number settings a handful say their unit in the label;
 * for the rest — *Autosave delay* 800, *Idle TTL* 300, a cache box holding
 * 30000 — it was only in the key, behind the copy glyph. The key already
 * names it (`…delay_ms`, `…ttl_secs`), and the kind already carries the
 * bounds a typed value is clamped to; both are read here and said beside
 * the box, so nobody types 5 meaning minutes into a box that counts seconds,
 * or 2 into one that silently becomes 5.
 */

import { number } from "../../i18n/format.mjs";
import { t } from "../../i18n/l10n.mjs";

/** The unit suffixes the registry's keys end in. */
const UNITS = ["ms", "secs", "hours", "days", "lines", "tokens"];

/** A bound past this is a type's limit, not a range a person meets. */
const CEILING = 1e12;

/**
 * The unit a key names in its last word (`editor.autosave.delay_ms` → `ms`),
 * or null. The suffix is a whole word after an underscore: `forms` is not a
 * count of milliseconds.
 * @param {string} key
 * @returns {"ms" | "secs" | "hours" | "days" | "lines" | "tokens" | null}
 */
export function settingUnit(key) {
  const last = String(key ?? "").split(".").pop() ?? "";
  const at = last.lastIndexOf("_");
  const suffix = at < 0 ? "" : last.slice(at + 1);
  return UNITS.includes(suffix) ? /** @type {"ms"} */ (suffix) : null;
}

/** A unit's word beside the box. */
function unitWord(unit) {
  switch (unit) {
    case "ms":
      return t("settings-measure-unit-ms");
    case "secs":
      return t("settings-measure-unit-secs");
    case "hours":
      return t("settings-measure-unit-hours");
    case "days":
      return t("settings-measure-unit-days");
    case "lines":
      return t("settings-measure-unit-lines");
    case "tokens":
      return t("settings-measure-unit-tokens");
    default:
      return null;
  }
}

/** A bound a person can meet, or null. */
const bound = (n) => (typeof n === "number" && Number.isFinite(n) && Math.abs(n) < CEILING ? n : null);

/** The range a typed value is held to, in words; null when nothing clamps. */
function rangeWords(kind) {
  const min = bound(kind.min);
  const max = bound(kind.max);
  // Grouped as the app groups every number (`i18n/format.number`): 30000 is read as thirty thousand at a glance.
  if (min !== null && max !== null) return t("settings-measure-range", { min: number(min), max: number(max) });
  if (min !== null) return t("settings-measure-at-least", { min: number(min) });
  if (max !== null) return t("settings-measure-at-most", { max: number(max) });
  return null;
}

/**
 * The words beside a number setting's box: the unit, then the range. Null
 * for a kind that is not a number, and for a number with neither.
 * @param {{ key: string, kind: { type: string, min?: number, max?: number } }} def
 * @returns {string | null}
 */
export function settingMeasure(def) {
  if (def.kind.type !== "integer" && def.kind.type !== "number") return null;
  const words = [unitWord(settingUnit(def.key)), rangeWords(def.kind)].filter(Boolean);
  return words.length > 0 ? words.join(" · ") : null;
}
