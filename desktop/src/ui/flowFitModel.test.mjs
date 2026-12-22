import assert from "node:assert/strict";
import { test } from "node:test";
import { FIT_PADDING, OPEN_CEILING, OPEN_FLOOR, OPEN_MARGIN, boundsOf, openingView, readingStart, wholeZoom } from "./flowFitModel.mjs";

const card = (id, x, y, width = 220, height = 60) => ({ id, x, y, width, height });
/** A column of `n` cards, 110 apart, the way a workflow reads downward. */
const column = (n, x = 0) => Array.from({ length: n }, (_, i) => card(`s${i}`, x, i * 110));

test("the bounds are the box around every rect that has a size", () => {
  assert.deepEqual(boundsOf([card("a", 10, 20), card("b", -30, 200, 100, 40)]), { x: -30, y: 20, width: 260, height: 220 });
  assert.deepEqual(boundsOf([card("a", 0, 0), { id: "unmeasured", x: 900, y: 900, width: 0, height: 0 }]), { x: 0, y: 0, width: 220, height: 60 }, "a node not yet measured is not part of the picture");
  for (const none of [[], null, undefined, [{ id: "a", x: 0, y: 0, width: Number.NaN, height: 10 }], [{ id: "a", x: 0, y: 0, width: 10 }], [null]]) assert.equal(boundsOf(none), null);
});

test("the whole picture's scale is the tighter side's, with the fit's padding", () => {
  const bounds = { x: 0, y: 0, width: 200, height: 1000 };
  assert.equal(wholeZoom(bounds, { width: 480, height: 600 }), 600 / (1000 * (1 + FIT_PADDING)));
  assert.equal(wholeZoom({ x: 0, y: 0, width: 1000, height: 200 }, { width: 600, height: 480 }), 600 / (1000 * (1 + FIT_PADDING)));
  for (const pane of [null, undefined, { width: 0, height: 600 }, { width: 480, height: Number.POSITIVE_INFINITY }, { width: 480 }]) assert.equal(wholeZoom(bounds, pane), null);
  assert.equal(wholeZoom(null, { width: 480, height: 600 }), null);
});

test("reading starts at the topmost rect, the leftmost of a row", () => {
  const a = card("a", 300, 0);
  const b = card("b", 0, 0);
  const c = card("c", -50, 400);
  assert.equal(readingStart([a, b, c]), b);
  assert.equal(readingStart([c, a]), a);
  assert.equal(readingStart([{ id: "unmeasured", x: -900, y: -900, width: 0, height: 0 }, c]), c);
  for (const none of [[], null, undefined]) assert.equal(readingStart(none), null);
});

test("a picture that can be read whole is shown whole — and so is one nothing can measure yet", () => {
  // Three cards: 280 tall, 220 wide; a 480 by 600 pane takes them above the floor.
  assert.deepEqual(openingView({ rects: column(3), pane: { width: 480, height: 600 } }), { whole: true });
  // Exactly at the floor still counts.
  const atFloor = { width: 400, height: 1000 * OPEN_FLOOR * (1 + FIT_PADDING) };
  assert.deepEqual(openingView({ rects: [card("a", 0, 0, 220, 1000)], pane: atFloor }), { whole: true });
  for (const input of [undefined, {}, { rects: [], pane: { width: 480, height: 600 } }, { rects: column(9), pane: null }, { rects: column(9), pane: { width: 0, height: 0 } }]) {
    assert.deepEqual(openingView(input), { whole: true });
  }
});

test("a tall workflow opens at its own size on Start, and scrolls: the nine-step case", () => {
  // Nine cards: 940 tall. The whole would be drawn at 0.53; the pane is wide enough for a card at 1.
  const pane = { width: 480, height: 600 };
  const view = openingView({ rects: column(9), pane });
  assert.equal(view.whole, false);
  assert.equal(view.zoom, OPEN_CEILING, "the short side fits, so a step is drawn at its own size");
  assert.equal(view.x, (480 - 220) / 2, "the column is centred across");
  assert.equal(view.y, OPEN_MARGIN, "Start stands a margin under the pane's top");
});

test("a run opens on the step it stands on: in the middle where there is picture on both sides, held at the ends", () => {
  const pane = { width: 480, height: 600 };
  const rects = column(9);
  const middle = openingView({ rects, pane, openOn: "s4" });
  assert.equal(middle.y, 600 / 2 - (4 * 110 + 30), "the step's centre is the pane's");
  const last = openingView({ rects, pane, openOn: "s8" });
  assert.equal(last.y, 600 - OPEN_MARGIN - 940, "the last step leaves no empty room under the picture");
  const first = openingView({ rects, pane, openOn: "s0" });
  assert.equal(first.y, OPEN_MARGIN);
  assert.deepEqual(openingView({ rects, pane, openOn: "gone" }), openingView({ rects, pane }), "a step the picture does not hold opens it on Start");
  assert.deepEqual(openingView({ rects: [...rects, { id: "late", x: 0, y: 5000, width: 0, height: 0 }], pane, openOn: "late" }), openingView({ rects, pane }), "and so does one not measured yet");
});

test("a picture too large both ways opens at the floor, never under it", () => {
  // Three columns of nine in a narrow pane: neither side fits at the floor.
  const rects = [...column(9, 0), ...column(9, 400).map((r) => ({ ...r, id: `m${r.id}` })), ...column(9, 800).map((r) => ({ ...r, id: `r${r.id}` }))];
  const pane = { width: 480, height: 600 };
  const view = openingView({ rects, pane });
  assert.equal(view.zoom, OPEN_FLOOR);
  assert.equal(view.x, OPEN_MARGIN, "the first column a margin in");
  assert.equal(view.y, OPEN_MARGIN);
  const far = openingView({ rects, pane, openOn: "rs8" });
  assert.equal(far.x, 480 - OPEN_MARGIN - 1020 * OPEN_FLOOR);
  assert.equal(far.y, 600 - OPEN_MARGIN - 940 * OPEN_FLOOR);
});

test("a wide, short picture fits its height and scrolls across; between the floor and the ceiling the short side decides", () => {
  const row = Array.from({ length: 9 }, (_, i) => card(`s${i}`, i * 300, 0));
  // 2620 wide, 60 tall: the height fits many times over, so the ceiling holds.
  const view = openingView({ rects: row, pane: { width: 800, height: 400 } });
  assert.equal(view.zoom, OPEN_CEILING);
  assert.equal(view.y, (400 - 60) / 2, "centred down");
  assert.equal(view.x, OPEN_MARGIN);
  // A column whose cards are wider than the pane likes: the width's own scale, between the two bounds.
  const wide = Array.from({ length: 9 }, (_, i) => card(`s${i}`, 0, i * 110, 400, 60));
  const tight = openingView({ rects: wide, pane: { width: 432, height: 600 } });
  assert.equal(tight.zoom, 432 / (400 * (1 + FIT_PADDING)));
  assert.ok(tight.zoom > OPEN_FLOOR && tight.zoom < OPEN_CEILING);
  assert.equal(tight.x, 432 / 2 - 200 * tight.zoom, "and the column is centred at that scale");
});
