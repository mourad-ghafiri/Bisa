/**
 * The assignee picker's small rules — what its search is called, and where
 * focus goes when a row or a chip leaves under it. `AssigneePicker.tsx`
 * draws; nothing here touches the page.
 */

import { t } from "../../i18n/l10n.mjs";

/**
 * What the search is for, by the kinds the picker offers — never naming one
 * it does not hold: a team's roster offers no teams, and its search was
 * still called *Search agents, people and teams*. A mix no surface offers
 * today is the bare verb.
 * @param {readonly string[]} kinds
 */
export function searchWords(kinds) {
  const has = (kind) => kinds.includes(kind);
  if (has("agent") && has("human") && has("team")) return t("work-assignee-picker-search-label");
  if (has("agent") && has("human")) return t("work-assignee-picker-search-agents-people");
  if (has("agent") && has("team")) return t("work-assignee-picker-search-agents-teams");
  if (has("agent")) return t("work-assignee-picker-search-agents");
  return t("work-assignee-picker-search");
}

/**
 * The search field's accessible name: the words a person sees in it — a
 * caller's own placeholder less its ellipsis, the kinds' words where none is
 * given — so what is read aloud is what is shown.
 * @param {readonly string[]} kinds @param {string | undefined} placeholder
 */
export function searchName(kinds, placeholder) {
  return placeholder ? placeholder.replace(/(…|\.{3})$/, "").trim() : searchWords(kinds);
}

/**
 * The chip focus goes to when one is removed: the one that takes its place,
 * else the one before it, else `null` — nothing is left, and the search
 * takes it. A removed chip used to take focus with it, out of the dialog's
 * order altogether.
 * @param {readonly string[]} keys the picked keys, as drawn @param {string} removed
 * @returns {string | null}
 */
export function chipAfter(keys, removed) {
  const at = keys.indexOf(removed);
  if (at < 0) return null;
  return keys[at + 1] ?? keys[at - 1] ?? null;
}

/**
 * Where an arrow key lands among `count` rows from row `index` (`-1`: focus
 * is on no row). Down stops at the last; up from the first — or from no row —
 * answers `-1`: back to the search.
 * @param {number} index @param {1 | -1} delta @param {number} count
 */
export function rowStep(index, delta, count) {
  if (count <= 0) return -1;
  if (index < 0) return delta > 0 ? 0 : -1;
  return Math.min(index + delta, count - 1);
}
