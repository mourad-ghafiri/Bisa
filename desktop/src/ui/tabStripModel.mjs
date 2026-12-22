/**
 * A document strip's keyboard, as facts (`ui/TabStrip.tsx`).
 *
 * The strip is one tab stop, as a tab list should be: Tab lands on the open
 * tab — or the first, when nothing in the strip is open — and the arrows walk
 * the rest. ← and → move focus one tab, Home and End jump to the ends, and
 * nothing wraps, the way the icon rail's keys behave (`iconRailModel.mjs`).
 * Focus moves; selection does not: Enter or Space opens the focused tab,
 * because a strip of terminals that switched on every arrow would start
 * redrawing a terminal per key.
 */

/** The keys that step a strip forward and back, by the way it stands: a row walks with ← →, a rail with ↑ ↓. */
const STEP_KEYS = Object.freeze({
  x: Object.freeze({ ArrowRight: 1, ArrowLeft: -1 }),
  y: Object.freeze({ ArrowDown: 1, ArrowUp: -1 }),
});

/**
 * Where focus goes for a key on the strip: an index into the tabs, or `null`
 * for a key the strip does not take. A strip that stands upright (`"y"` — a
 * rail of rows beside a panel) takes ↑ and ↓ and leaves ← and → alone.
 * @param {string} key
 * @param {number} at the focused tab's index
 * @param {number} count
 * @param {"x" | "y"} [axis]
 * @returns {number | null}
 */
export function nextStripIndex(key, at, count, axis = "x") {
  if (count <= 0 || at < 0) return null;
  const last = count - 1;
  if (key === "Home") return 0;
  if (key === "End") return last;
  const step = STEP_KEYS[axis][key];
  return step === undefined ? null : Math.min(last, Math.max(0, at + step));
}

/**
 * The strip's one tab stop: the open tab when it is in the strip, else the
 * first — so a strip whose open document lives elsewhere is still reachable.
 * @param {readonly string[]} ids
 * @param {string | null} active
 * @returns {string | null}
 */
export function stripTabStop(ids, active) {
  if (active !== null && ids.includes(active)) return active;
  return ids[0] ?? null;
}

/**
 * How far a strip's scrollport moves to show a tab whole: nothing while the
 * tab is in view, else the least distance that brings it in. A tab cut at
 * the left, or wider than the strip, shows from its start.
 * @param {{start: number, end: number}} tab the tab's edges in the scrollport's own coordinates (0 is its left edge)
 * @param {number} width the scrollport's width
 * @returns {number} what to add to the scrollport's `scrollLeft`
 */
export function revealShift(tab, width) {
  if (tab.start < 0 || tab.end - tab.start > width) return tab.start;
  return tab.end > width ? tab.end - width : 0;
}
