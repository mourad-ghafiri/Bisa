/**
 * Where each floating thing stands before anyone moved it.
 *
 * One row along the bottom, read from the right edge inward: the notes dock,
 * the drawings dock, the pet. And the room that row takes
 * (`BOTTOM_RIGHT_REACH`), which an addon's window opens clear of.
 *
 * One table, because each store kept a number of its own and the numbers
 * met: the pet's first place stood on three quarters of the drawings dock,
 * which is drawn above it and took its clicks, and an addon's window stood
 * 32 px into the pet. A thing somebody moved is not in this table: it stands
 * where they left it (`dockModel.mjs`).
 *
 * The kit names the three because they share one corner: a row is one fact,
 * and three files each holding a third of it is how it broke.
 */

/** How far from the corner the row starts, and how far up it stands. */
const FROM_EDGE = 24;
/** The air between two things of the row. */
export const FIRST_GAP = 12;

/**
 * The row, from the corner inward, each with the width it has when nobody
 * resized it. The widths are their owners' numbers — the kit's dock, the
 * pet's cell at its default size — and a test holds each to its owner.
 */
export const FIRST_ROW = Object.freeze([
  Object.freeze({ id: "notes", width: 48 }),
  Object.freeze({ id: "draw", width: 48 }),
  Object.freeze({ id: "pet", width: 96 }),
]);

/** The row laid out: each thing past the one before it, with the row's air. */
function layOut(row) {
  const places = {};
  let x = FROM_EDGE;
  for (const item of row) {
    places[item.id] = Object.freeze({ h: "right", x, v: "bottom", y: FROM_EDGE });
    x += item.width + FIRST_GAP;
  }
  return { places: Object.freeze(places), reach: x };
}

const ROW = layOut(FIRST_ROW);

/** Each thing's first placement, anchored to the bottom right as every default is. */
export const FIRST_PLACES = ROW.places;

/** How far from the right edge the row reaches, its own air included. */
export const BOTTOM_RIGHT_REACH = ROW.reach;
