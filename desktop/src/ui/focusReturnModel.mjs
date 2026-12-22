/**
 * Where the focus goes when a dialog leaves.
 *
 * A dialog of the kit is opened by state, never by a Radix trigger, so Radix
 * has nothing to hand the focus back to and the person lands at the top of
 * the page — every Tab after a Cancel starts again from the sidebar. The kit
 * remembers what held the focus as the dialog opened and gives it back,
 * unless somebody has taken it since: an act that put the focus in a field,
 * a page that drew anew, the person themselves.
 */

/**
 * Whether the dialog that leaves gives the focus back to what held it.
 * @param {object} at
 * @param {boolean} at.connected what held the focus as the dialog opened is still in the document
 * @param {"nowhere" | "around" | "elsewhere"} at.held where the focus stands as the dialog leaves: on nothing; on something around what held it — a dialog under this one, which caught the focus; or somewhere else
 */
export function givesFocusBack({ connected, held }) {
  return connected && held !== "elsewhere";
}
