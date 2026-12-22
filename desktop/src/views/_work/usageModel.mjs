/**
 * What a usage check's answer means to the dialog that draws it — the facts
 * `LibraryRefs.tsx` reads and never works out itself.
 */

import { t } from "../../i18n/l10n.mjs";

/**
 * Whether anything still points at the record: the node removes nothing
 * while something does. `null` — not answered yet, or the check failed — is
 * nothing known to block.
 * @param {readonly unknown[] | null | undefined} refs
 */
export function isBlocked(refs) {
  return Array.isArray(refs) && refs.length > 0;
}

/**
 * The dialog's title. A delete that can go through is asked as the caller's
 * question; one that cannot is no question at all — *Delete Developer?* over
 * a body that only lists holders and a lone Close — so it says the record
 * is in use.
 * @param {string} question the caller's own, e.g. `Delete Developer?`
 * @param {string} name the record's name
 * @param {readonly unknown[] | null | undefined} refs
 */
export function usageTitle(question, name, refs) {
  return isBlocked(refs) ? t("work-library-refs-name-in-use", { name }) : question;
}

/**
 * Whether a gate policy is among the holders — the one case a caller's note
 * about why a gate policy counts is worth saying.
 * @param {readonly {kind?: string}[] | null | undefined} refs
 */
export function holdsGatePolicy(refs) {
  return (refs ?? []).some((r) => r.kind === "governance");
}
