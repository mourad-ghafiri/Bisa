/**
 * What ties a tab strip to the panel its caller draws.
 *
 * The kit's strip draws no panel (`Tabs.tsx`): every caller renders its own
 * from `active`. A strip that is told the panel's id names each tab after it
 * and points each at it, and the caller spreads `tabPanelProps` on the
 * element it draws: one panel, named by the tab that is on. A strip told
 * nothing points nowhere — a reference to an element that is not there is
 * worse than none. Plain `.mjs`, so `node --test` reads it.
 */

/**
 * A tab's id, from its panel's: what the panel is labelled by.
 * @param {string} panel the panel element's id
 * @param {string} id the tab's
 */
export function tabId(panel, id) {
  return `${panel}-tab-${id}`;
}

/**
 * What the caller's panel element wears.
 * @param {string} panel the id the strip was given
 * @param {string} active the tab that is on
 */
export function tabPanelProps(panel, active) {
  return { id: panel, role: "tabpanel", "aria-labelledby": tabId(panel, active) };
}
