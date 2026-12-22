/**
 * How the goal page's Your-move band stands.
 *
 * The band is everything owed to a person on a goal — or on a run of the
 * workspace — and it heads the page's scrollport. Open, it is the asks
 * themselves, each answerable in place; folded, it is one line: how many
 * things wait, what the first one asks, and the button that opens it. It
 * never goes away while something waits — what changes is how much of the
 * page it takes: its whole form on every tab left the Workflow tab's map 39
 * pixels at 1024 × 768, and the Progress tab not one whole step row.
 *
 * Plain `.mjs` with a `.d.mts` beside it: when the asks are in view is a
 * fact a person acts on, and `node --test` reaches it here.
 */

import { needLine } from "../_studio/inboxModel.mjs";
import { t } from "../../i18n/l10n.mjs";

/**
 * Whether the band stands folded. A person's word wins — *Answer* opened
 * it, *Fold* put it away. Else it is open over a tab that reads downward
 * and can spare the height (`roomy`: Progress), and folded over one that
 * needs its height whole — the map, the thread, the details — and wherever
 * its asks would take more than half of the scrollport (`tall`).
 * @param {{said: boolean | null, roomy: boolean, tall: boolean}} standing
 */
export function bandFolded({ said, roomy, tall }) {
  if (said !== null) return said;
  return !roomy || tall;
}

/**
 * The steps of `run` whose ask the band holds — by step id. Their rows in
 * the step list point up to the band rather than asking the same thing a
 * second time. An ask that names no run is the page's own. A plan not
 * started (`run` null) holds nothing.
 * @param {readonly {run?: string | null, step?: string | null}[] | null | undefined} actions
 * @param {string | null | undefined} run
 * @returns {Set<string>}
 */
export function heldSteps(actions, run) {
  if (!run || !Array.isArray(actions)) return new Set();
  return new Set(actions.filter((a) => a.step && (!a.run || a.run === run)).map((a) => a.step));
}

/**
 * Whether the open band — its head and its asks — takes more than half of
 * the scrollport it heads. A scrollport not laid out yet says nothing.
 * @param {number} band the open band's whole height, in pixels
 * @param {number} port the scrollport's height
 */
export function bandTall(band, port) {
  return port > 0 && band > port / 2;
}

/**
 * The band's head: how many things wait, and what the first one asks, in
 * the words the Inbox's row says it in. `null` when nothing is owed — and
 * then there is no band. Folded, the head says the line; and it says the
 * count as well only when the line is not the whole of it (`counted`): one
 * thing waiting is the line itself, and "one thing waits on you" beside it
 * took the room the question needed.
 * @param {readonly object[] | null | undefined} actions
 * @param {boolean} [folded]
 * @returns {{count: string, line: string, counted: boolean} | null}
 */
export function bandHead(actions, folded = false) {
  const owed = Array.isArray(actions) ? actions : [];
  if (owed.length === 0) return null;
  return {
    count: owed.length === 1 ? t("goal-your-move-band-one-thing-waits") : t("goal-your-move-band-things-wait", { actions: owed.length }),
    line: needLine(owed[0]),
    counted: !folded || owed.length > 1,
  };
}
