/**
 * Where an addon's window stands and how big it is, as facts (18 — Addons).
 *
 * A window is a dock like the pet's — a placement anchored to its nearest
 * edges (`ui/dockModel.mjs`), painted clamped, never stored clamped — with a
 * **size** beside it, bounded by what the manifest allows and by the window
 * it stands in. Everything a drag, a resize, a first opening or a stored
 * preference has to get right is here, with tests; the component paints.
 */

import { placementFrom } from "../ui/dockModel.mjs";
import { BOTTOM_RIGHT_REACH, FIRST_GAP } from "../ui/firstPlacesModel.mjs";

/** The slim bar a framed window wears, in CSS px: room for a 24 px close and grip (WCAG 2.5.8). */
export const BAR_HEIGHT = 28;
/** The least a window may shrink to, when the manifest names nothing. */
export const DEFAULT_MIN = Object.freeze({ width: 120, height: 80 });
/** How far from a corner the first window opens. */
export const EDGE = 24;
/** The air between two windows standing side by side: the bottom row's own. */
export const TILE_GAP = FIRST_GAP;
/**
 * How far a window that found no room beside the others, and none for a row
 * further in, steps in from the corner: a bar and air, so the whole bar of the one beneath — its title, its
 * grip, its close — stays in reach. A 16 px step under a 24 px bar hid all three.
 */
export const CASCADE = BAR_HEIGHT + 4;
/** What the bottom-right corner already holds: the two docks and the pet (`ui/firstPlacesModel.mjs`). */
export const BOTTOM_RIGHT_CLEARANCE = BOTTOM_RIGHT_REACH;
/**
 * How far up a window opened at the bottom starts. The window's last 124 px
 * are where a person answers — the footer, and above it a pinned composer
 * with its address tray (the Inbox's Reply, a channel's box) — and a first
 * place 24 px up stood on the field and its Send. Above that band, with the
 * docks' own air. A window somebody placed by hand stays where they left it.
 */
export const BOTTOM_BAND = 132;
/** Room a window keeps from the viewport's edges when the manifest allows more. */
export const VIEWPORT_MARGIN = 16;

/**
 * The size bounds a manifest allows, kept inside the viewport.
 * @param {{width: number, height: number, min_width?: number | null, min_height?: number | null, max_width?: number | null, max_height?: number | null}} manifestWindow
 * @param {{width: number, height: number, top: number}} viewport
 * @returns {{minWidth: number, minHeight: number, maxWidth: number, maxHeight: number}}
 */
export function sizeBounds(manifestWindow, viewport) {
  const roomW = Math.max(DEFAULT_MIN.width, viewport.width - 2 * VIEWPORT_MARGIN);
  const roomH = Math.max(DEFAULT_MIN.height, viewport.height - viewport.top - 2 * VIEWPORT_MARGIN);
  const minWidth = Math.min(manifestWindow.min_width ?? DEFAULT_MIN.width, roomW);
  const minHeight = Math.min(manifestWindow.min_height ?? DEFAULT_MIN.height, roomH);
  const maxWidth = Math.max(minWidth, Math.min(manifestWindow.max_width ?? roomW, roomW));
  const maxHeight = Math.max(minHeight, Math.min(manifestWindow.max_height ?? roomH, roomH));
  return { minWidth, minHeight, maxWidth, maxHeight };
}

/**
 * A size inside the bounds, rounded to whole pixels.
 * @param {{width: number, height: number}} size
 * @param {{minWidth: number, minHeight: number, maxWidth: number, maxHeight: number}} bounds
 */
export function clampSize(size, bounds) {
  const clamp = (n, lo, hi) => Math.round(Math.min(Math.max(Number(n) || lo, lo), hi));
  return { width: clamp(size.width, bounds.minWidth, bounds.maxWidth), height: clamp(size.height, bounds.minHeight, bounds.maxHeight) };
}

/**
 * The size a corner drag lands on: the size the gesture began at, plus the
 * pointer's travel, inside the bounds.
 * @param {{width: number, height: number}} start
 * @param {number} dx @param {number} dy
 * @param {{minWidth: number, minHeight: number, maxWidth: number, maxHeight: number}} bounds
 */
export function sizeFrom(start, dx, dy, bounds) {
  return clampSize({ width: start.width + dx, height: start.height + dy }, bounds);
}

/**
 * The placement after a resize from the bottom-right corner, so the top-left
 * corner stays where the person left it: a window anchored to the right or
 * bottom edge is measured from that edge, so growing it moves that edge
 * inward by exactly what was added.
 * @param {{h: "left" | "right", x: number, v: "top" | "bottom", y: number}} placement
 * @param {{width: number, height: number}} before
 * @param {{width: number, height: number}} after
 */
export function placementAfterResize(placement, before, after) {
  const dw = after.width - before.width;
  const dh = after.height - before.height;
  return {
    h: placement.h,
    x: placement.h === "right" ? Math.max(0, placement.x - dw) : placement.x,
    v: placement.v,
    y: placement.v === "bottom" ? Math.max(0, placement.y - dh) : placement.y,
  };
}

/**
 * A corner's place, `index` steps in: the manifest's corner; at the bottom,
 * above the band a pinned composer and the footer take (`BOTTOM_BAND`), and
 * — bottom right — clear of the docks and the pet, which live there. The
 * first window of a corner stands at step 0; `firstPlaces` says who steps.
 * @param {"top_left" | "top_right" | "bottom_left" | "bottom_right"} dock
 * @param {number} index
 * @returns {{h: "left" | "right", x: number, v: "top" | "bottom", y: number}}
 */
export function defaultPlacement(dock, index = 0) {
  const step = Math.max(0, index) * CASCADE;
  switch (dock) {
    case "top_left":
      return { h: "left", x: EDGE + step, v: "top", y: EDGE + step };
    case "top_right":
      return { h: "right", x: EDGE + step, v: "top", y: EDGE + step };
    case "bottom_left":
      return { h: "left", x: EDGE + step, v: "bottom", y: BOTTOM_BAND + step };
    default:
      return { h: "right", x: BOTTOM_RIGHT_CLEARANCE + step, v: "bottom", y: BOTTOM_BAND + step };
  }
}

/** The four corners a manifest may name; anything else is the default one. */
const CORNERS = new Set(["top_left", "top_right", "bottom_left", "bottom_right"]);

/**
 * A window's whole box, top to bottom: its page and, when it wears one, its bar.
 * @param {number} pageHeight
 * @param {string} frame
 */
export function boxHeight(pageHeight, frame) {
  return pageHeight + (frame === "none" ? 0 : BAR_HEIGHT);
}

/** Whether a window has room beside what a row already holds. */
function fitsAcross(row, w, origin, viewport) {
  return origin.x + row.across + w.width + VIEWPORT_MARGIN <= viewport.width;
}

/**
 * Where a row stands, measured as its corner measures. The first row is the
 * corner's own place. A later row of a top corner is counted from where the
 * first is *painted* — under the chrome, which is taller than the corner's
 * edge — or it would start on the row it follows.
 */
function rowY(row, origin, viewport) {
  if (row.lift === 0) return origin.y;
  return (origin.v === "top" ? Math.max(origin.y, viewport.top) : origin.y) + row.lift;
}

/**
 * Whether a row that far in still shows the whole window: under the chrome
 * for a bottom corner's row, above the band where a person answers
 * (`BOTTOM_BAND`) for a top corner's.
 */
function fitsIn(lift, w, origin, viewport) {
  if (origin.v === "top") return Math.max(origin.y, viewport.top) + lift + w.height + BOTTOM_BAND <= viewport.height;
  return origin.y + lift + w.height + viewport.top <= viewport.height;
}

/**
 * The row a window joins: the first with room beside — an empty corner
 * always has room — whose height it does not pass, unless nothing stands
 * further in yet; else a new row further in, clear of the tallest window of
 * the last; `null` when the viewport has no room for one.
 */
function rowFor(rows, w, origin, viewport) {
  const last = rows[rows.length - 1];
  const beside = rows.find((row) => row.across === 0 || (fitsAcross(row, w, origin, viewport) && (row === last || w.height <= row.tall)));
  if (beside) return beside;
  const lift = last.lift + last.tall + TILE_GAP;
  if (!fitsIn(lift, w, origin, viewport)) return null;
  const row = { across: 0, tall: 0, lift };
  rows.push(row);
  return row;
}

/**
 * Where every window opens before anyone dragged it, by id.
 *
 * Side by side from its corner while the window has room; then a row further
 * in — above a bottom corner's row, below a top corner's — so nothing stands
 * on anything; and only when the viewport has no room for another row,
 * stepped in from the corner by a bar and air (`CASCADE`). The first of a
 * corner always takes the corner. In the order of the ids, so a list read
 * again in another order moves nobody; and worked out from every running
 * window, put away or not, so one that shows or hides moves nobody either.
 * A window somebody placed is not asked: it stands where they left it
 * (`windowPrefFrom`).
 * @param {ReadonlyArray<{id: string, dock?: string, width: number, height: number}>} windows — `height` is the whole box (`boxHeight`)
 * @param {{width: number, height: number, top: number}} viewport
 * @returns {Map<string, {h: "left" | "right", x: number, v: "top" | "bottom", y: number}>}
 */
export function firstPlaces(windows, viewport) {
  const places = new Map();
  const corners = new Map();
  for (const w of [...windows].sort((a, b) => a.id.localeCompare(b.id))) {
    const corner = CORNERS.has(w.dock) ? w.dock : "bottom_right";
    const held = corners.get(corner) ?? { rows: [{ across: 0, tall: 0, lift: 0 }], stepped: 0 };
    corners.set(corner, held);
    const origin = defaultPlacement(corner, 0);
    const row = rowFor(held.rows, w, origin, viewport);
    if (row) {
      places.set(w.id, { ...origin, x: origin.x + row.across, y: rowY(row, origin, viewport) });
      row.across += w.width + TILE_GAP;
      row.tall = Math.max(row.tall, w.height);
    } else {
      held.stepped += 1;
      places.set(w.id, defaultPlacement(corner, held.stepped));
    }
  }
  return places;
}

/**
 * Whether a window's box overlaps a native layer that is showing — a
 * browser tab paints above every DOM element, so where the platform cannot
 * cut around the window it hides while they meet and hears it (ide/18).
 * Where the browser layer leaves a hole for it (`cutsAround`, macOS), it
 * never hides: it shows and takes its own clicks over the live page.
 * @param {{left: number, top: number}} box
 * @param {{width: number, height: number}} size
 * @param {ReadonlyArray<{visible: boolean, layer: string | null, rect: {left: number, top: number, width: number, height: number} | null}>} slots
 * @param {boolean} [cutsAround]
 */
export function hiddenByLayer(box, size, slots, cutsAround = false) {
  if (cutsAround) return false;
  return slots.some((slot) => {
    if (!slot.visible || slot.layer !== "browser" || !slot.rect) return false;
    const r = slot.rect;
    return box.left < r.left + r.width && box.left + size.width > r.left && box.top < r.top + r.height && box.top + size.height > r.top;
  });
}

/**
 * A stored preference as `{dock, size}`, each half judged on its own: a
 * corrupt dock takes the default, a corrupt size the manifest's.
 * @param {unknown} raw the stored JSON text, or null
 * @param {{width: number, height: number}} opening the manifest's size
 * @param {{h: "left" | "right", x: number, v: "top" | "bottom", y: number}} fallbackDock
 * @param {{minWidth: number, minHeight: number, maxWidth: number, maxHeight: number}} bounds
 */
export function windowPrefFrom(raw, opening, fallbackDock, bounds) {
  let parsed = null;
  if (typeof raw === "string" && raw !== "") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  const dock = placementFrom(parsed && typeof parsed === "object" ? parsed.dock : null, fallbackDock);
  const rawSize = parsed && typeof parsed === "object" && parsed.size && typeof parsed.size === "object" ? parsed.size : null;
  const size = clampSize(rawSize && Number.isFinite(rawSize.width) && Number.isFinite(rawSize.height) ? rawSize : opening, bounds);
  return { dock, size };
}

/** Whether two sizes are the same size. @param {{width: number, height: number}} a @param {{width: number, height: number}} b */
export function sameSize(a, b) {
  return a.width === b.width && a.height === b.height;
}

/** A step of the keyboard, in pixels: an arrow, and an arrow with Shift. */
const KEY_STEP = 8;
const KEY_STEP_BIG = 32;

/**
 * What an arrow key moves by — a window by its grip, a size by its corner —
 * or nothing for any other key.
 * @param {string} key @param {boolean} shift
 * @returns {{dx: number, dy: number} | null}
 */
export function keyStep(key, shift) {
  const n = shift ? KEY_STEP_BIG : KEY_STEP;
  switch (key) {
    case "ArrowLeft":
      return { dx: -n, dy: 0 };
    case "ArrowRight":
      return { dx: n, dy: 0 };
    case "ArrowUp":
      return { dx: 0, dy: -n };
    case "ArrowDown":
      return { dx: 0, dy: n };
    default:
      return null;
  }
}
