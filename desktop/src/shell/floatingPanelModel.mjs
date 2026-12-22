/**
 * A floating panel's rules — Notes, Drawings: how wide it opens before anyone
 * sized it, where the focus goes when it opens, closes or changes what it
 * shows, and what Escape means in it.
 *
 * # The width
 *
 * Both are cards in the window's bottom-right corner, sized for a wide
 * window. In a narrow one the content column is about 745 px, and Notes at
 * its 560 covered three quarters of it, Drawings at its 720 all but 25 px:
 * the screen a note is written about was gone the moment the note opened.
 * So under `NARROW_WINDOW` a panel opens at three quarters of its width,
 * never under its own floor. A width somebody dragged is theirs, at any
 * window size (`useStoredSize`).
 *
 * # The focus
 *
 * The panel is drawn in a portal, last in the document: the reading order
 * never leads to it, and whatever leaves it with the focus drops the person
 * at the top of the page. So the panel takes the focus when a person opens
 * it, keeps it when its content changes under them (a note opened from the
 * list, Back to the list), and gives it back when it closes — to what held
 * it before, else to its dock. It never takes the focus from somebody who is
 * somewhere else: a panel restored open at the first draw, a change an agent
 * made, a close pressed on the dock all leave the focus where it is.
 *
 * A change that went through a question — unsaved work, a deletion — finds
 * the focus still in that dialog. The dialog gives it back itself, to the
 * button that asked, and that button left with the old content: so the
 * change waits for the dialog to let go, and moves the focus only if nothing
 * holds it then.
 *
 * # Escape
 *
 * One step back: a maximized panel restores, a panel on its list closes.
 * Inside a note or a drawing the key is the editor's — a find bar, a text
 * being written on the canvas — and a stray one never closes the work.
 */

/** Under this window width a panel opens narrower. */
export const NARROW_WINDOW = 1100;

/**
 * The opening width, on the spacing grid.
 * @param {number} base the width it opens at in a wide window
 * @param {number} min its floor
 * @param {number} viewport the window's width; 0 when it is not measured yet
 */
export function openingWidth(base, min, viewport) {
  if (!(viewport > 0) || viewport >= NARROW_WINDOW) return base;
  return Math.max(min, Math.round((base * 3) / 16) * 4);
}

/** How many frames a change waits for a layer over the page — the question it went through — to let the focus go. */
export const WAIT_LOOKS = 120;

/**
 * Where the focus goes when the panel is drawn again.
 * @param {object} at
 * @param {boolean | null} at.was whether it was open at the last draw; `null` at the first
 * @param {boolean} at.now whether it is open
 * @param {boolean} at.within whether the person's last place was in the panel
 * @param {"nowhere" | "layer" | "elsewhere"} at.held where the focus stands: on nothing (what held it is gone), in a dialog or a menu laid over the page, or on something else
 * @returns {"in" | "back" | "wait" | null} into the panel; back to what held it before; either of them once the layer lets go; or nowhere
 */
export function panelFocus({ was, now, within, held }) {
  if (was === null) return null;
  if (now && !was) return "in";
  if (!was || !within) return null;
  if (held === "nowhere") return now ? "in" : "back";
  return held === "layer" ? "wait" : null;
}

/**
 * One look while a change waits on a layer: move the focus as the change asked, look again, or let it be.
 * @param {"nowhere" | "layer" | "elsewhere"} held @param {number} looks how many looks so far, this one counted
 * @returns {"go" | "wait" | "drop"}
 */
export function panelFocusWait(held, looks) {
  if (held === "nowhere") return "go";
  return held === "layer" && looks < WAIT_LOOKS ? "wait" : "drop";
}

/**
 * What Escape does in the panel.
 * @param {object} at
 * @param {boolean} at.taken something inside took the key first: a find bar, a search box with words, a menu, the canvas
 * @param {boolean} at.maximized @param {boolean} at.inDocument a note or a drawing is open, rather than the list
 * @returns {"restore" | "close" | null}
 */
export function panelEscape({ taken, maximized, inDocument }) {
  if (taken) return null;
  if (maximized) return "restore";
  return inDocument ? null : "close";
}
