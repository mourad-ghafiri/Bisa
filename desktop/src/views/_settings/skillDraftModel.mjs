/**
 * A skill's draft: what it still lacks before it can be sent
 * (`SkillsPanel.tsx`'s New skill and Edit).
 *
 * The node refuses a skill with a blank name, id, description or procedure
 * rather than shipping one. The form held *Create skill* shut until all
 * four were there and never said which was missing; here the missing ones
 * are named, in the form's order, so the shut button can say why.
 */

/** The fields a skill cannot be sent without, in the form's order. */
const REQUIRED = /** @type {const} */ (["name", "id", "description", "markdown"]);

/**
 * The required fields still blank — spaces are blank.
 * @param {{id: string, name: string, description: string, markdown: string}} draft
 * @returns {("name" | "id" | "description" | "markdown")[]}
 */
export function skillMissing(draft) {
  return REQUIRED.filter((field) => !String(draft[field] ?? "").trim());
}

/** Enough to send: nothing required is blank. */
export function skillDraftReady(draft) {
  return skillMissing(draft).length === 0;
}
