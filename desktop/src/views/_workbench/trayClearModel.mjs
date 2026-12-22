/**
 * Clearing a tray of chips (ide/03 §Annotate, ide/18, ide/19), as words: a
 * tray is cleared at once — a draft is the person's own, and one press
 * brings it back — so the toast that says what went carries **Undo** (The
 * Irreversible Asks Rule: what can be undone goes at once). And the one
 * line a tray of annotations says about its notes: how long they are kept,
 * and how one is changed — and, where no tray is drawn, that they wait.
 * Plain `.mjs`, so `node --test` reads it.
 */

import { t } from "../../i18n/l10n.mjs";

/** The toast's one button. */
export const TRAY_UNDO = t("workbench-tray-clear-undo");

/** What a tray of annotations says under its rows: where the notes live, and the way to change one. */
export const KEPT_NOTE = t("workbench-annotation-rows-kept-change");

/**
 * What went, counted in words.
 * @param {"annotations" | "captures"} kind the tray's rows
 * @param {number} count how many it held
 */
export function clearedWords(kind, count) {
  return kind === "captures" ? t("workbench-capture-tray-cleared", { count }) : t("workbench-annotation-tray-cleared", { count });
}

/**
 * What the page pane says beside any screen but the Project IDE, where a
 * page's annotations are neither drawn nor sent: that they wait, and where.
 * `null` with none waiting.
 * @param {number} count the annotations waiting on the page shown
 */
export function waitingInIdeWords(count) {
  return count > 0 ? t("workbench-annotation-rows-wait-in-ide", { count }) : null;
}
