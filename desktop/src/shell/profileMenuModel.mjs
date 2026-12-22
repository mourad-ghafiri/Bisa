/**
 * The profile menu's entries, as facts — no React.
 */

/** The entries, in order. */
export const PROFILE_ITEMS = Object.freeze(["identity", "settings", "update", "about"]);

/**
 * The entries offered. *Identity* is the workspace's — the person's keys are
 * read from the node — so it waits for it; Settings, Update and About are
 * the app's own and stand while the node is away or not yet read: the menu
 * never shuts on somebody looking for the way to the node's settings.
 * @param {boolean} ready whether the workspace has answered
 * @returns {string[]}
 */
export function profileItems(ready) {
  return ready ? [...PROFILE_ITEMS] : PROFILE_ITEMS.filter((id) => id !== "identity");
}
