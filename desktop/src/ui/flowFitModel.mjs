/**
 * Where a flow canvas opens, with no DOM in it.
 *
 * A canvas that fits its whole picture whatever the scale draws a nine-step
 * workflow at four tenths of its size: every step is there and none can be
 * read. So the opening view has a floor. The whole picture is shown when a
 * step keeps at least `OPEN_FLOOR` of its size, and never more than
 * `OPEN_CEILING` — a lone Start is a card, not a poster; that is the
 * library's own fit, and the canvas asks it for it (`whole`). Otherwise the
 * canvas opens at a scale that can be read — the picture's short side fitted
 * where it can be, between the floor and the ceiling — placed on the step
 * the caller names (where a run stands) or on the first in reading order,
 * and the long side scrolls. The view never runs past the picture: on a side
 * with more picture than room it stops a margin short of the picture's
 * edge, and on a side with room to spare the picture is centred.
 *
 * *Fit* stays the person's own act: it shows the whole picture at any scale
 * (`ui/FlowCanvas.tsx`). Plain `.mjs`, so `node --test` reads it.
 */

/** The least share of its own size a step is opened at. */
export const OPEN_FLOOR = 0.75;
/** The most: a picture with room to spare is not magnified. */
export const OPEN_CEILING = 1;
/** The room a whole picture keeps around itself, as the library counts it: a share of the picture. */
export const FIT_PADDING = 0.2;
/** The room kept between the picture's edge and the pane's where the picture is the larger, in screen pixels. */
export const OPEN_MARGIN = 24;

const positive = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;

/** The box around every rect, or `null` when there is none with a size. */
export function boundsOf(rects) {
  let box = null;
  for (const r of rects ?? []) {
    if (!positive(r?.width) || !positive(r?.height)) continue;
    const right = r.x + r.width;
    const bottom = r.y + r.height;
    box = box
      ? { x: Math.min(box.x, r.x), y: Math.min(box.y, r.y), right: Math.max(box.right, right), bottom: Math.max(box.bottom, bottom) }
      : { x: r.x, y: r.y, right, bottom };
  }
  return box ? { x: box.x, y: box.y, width: box.right - box.x, height: box.bottom - box.y } : null;
}

/**
 * The scale each side of the picture would take to fit its side of the pane
 * with the fit's padding, or `null` while either has no size.
 */
function sideZooms(bounds, pane) {
  if (!bounds || !positive(pane?.width) || !positive(pane?.height)) return null;
  return [pane.width / (bounds.width * (1 + FIT_PADDING)), pane.height / (bounds.height * (1 + FIT_PADDING))];
}

/** The scale at which the whole picture fits the pane, or `null` while either has no size. */
export function wholeZoom(bounds, pane) {
  const sides = sideZooms(bounds, pane);
  return sides ? Math.min(...sides) : null;
}

/** The first rect in reading order — the topmost, then the leftmost — or `null` when none has a size. */
export function readingStart(rects) {
  let first = null;
  for (const r of rects ?? []) {
    if (!positive(r?.width) || !positive(r?.height)) continue;
    if (!first || r.y < first.y || (r.y === first.y && r.x < first.x)) first = r;
  }
  return first;
}

/**
 * One side's offset: the picture centred where the pane has room for it and
 * its margins, else the anchor in the middle, held a margin inside the
 * picture's two edges.
 */
function along(room, start, size, anchor, zoom) {
  if (size * zoom + 2 * OPEN_MARGIN <= room) return room / 2 - (start + size / 2) * zoom;
  const nearEdge = OPEN_MARGIN - start * zoom;
  const farEdge = room - OPEN_MARGIN - (start + size) * zoom;
  return Math.min(nearEdge, Math.max(farEdge, room / 2 - anchor * zoom));
}

/**
 * The view a canvas opens on. `whole` asks for the library's own fit — the
 * picture can be read whole, or nothing can be measured yet; otherwise the
 * viewport to set, at a readable scale, on the step named by `openOn` (the
 * first in reading order when it names none the picture holds).
 * @param {{rects?: readonly {id: string, x: number, y: number, width: number, height: number}[] | null, pane?: {width: number, height: number} | null, openOn?: string | null}} input
 * @returns {{whole: true} | {whole: false, x: number, y: number, zoom: number}}
 */
export function openingView({ rects, pane, openOn } = {}) {
  const bounds = boundsOf(rects);
  const sides = sideZooms(bounds, pane);
  if (!sides || Math.min(...sides) >= OPEN_FLOOR) return { whole: true };
  const zoom = Math.min(OPEN_CEILING, Math.max(OPEN_FLOOR, ...sides));
  const named = openOn ? rects.find((r) => r.id === openOn && positive(r.width) && positive(r.height)) : undefined;
  const on = named ?? readingStart(rects);
  return {
    whole: false,
    x: along(pane.width, bounds.x, bounds.width, on.x + on.width / 2, zoom),
    y: along(pane.height, bounds.y, bounds.height, on.y + on.height / 2, zoom),
    zoom,
  };
}
