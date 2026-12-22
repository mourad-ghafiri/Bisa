import { test } from "node:test";
import assert from "node:assert/strict";
import { nextStripIndex, revealShift, stripTabStop } from "./tabStripModel.mjs";

test("the arrows walk the strip one tab at a time and never wrap", () => {
  assert.equal(nextStripIndex("ArrowRight", 0, 3), 1);
  assert.equal(nextStripIndex("ArrowRight", 2, 3), 2);
  assert.equal(nextStripIndex("ArrowLeft", 2, 3), 1);
  assert.equal(nextStripIndex("ArrowLeft", 0, 3), 0);
});

test("Home and End jump to the ends", () => {
  assert.equal(nextStripIndex("Home", 2, 5), 0);
  assert.equal(nextStripIndex("End", 0, 5), 4);
});

test("other keys, an empty strip and a tab not in the strip are not the strip's", () => {
  assert.equal(nextStripIndex("ArrowDown", 1, 3), null);
  assert.equal(nextStripIndex("Enter", 1, 3), null);
  assert.equal(nextStripIndex("ArrowRight", 0, 0), null);
  assert.equal(nextStripIndex("ArrowRight", -1, 3), null);
});

test("the one tab stop is the open tab, or the first when the open one is elsewhere", () => {
  assert.equal(stripTabStop(["a", "b", "c"], "b"), "b");
  assert.equal(stripTabStop(["a", "b", "c"], "z"), "a");
  assert.equal(stripTabStop(["a", "b"], null), "a");
  assert.equal(stripTabStop([], null), null);
});

test("the active tab is shown whole: the strip moves by the least distance that brings it in, and not at all when it is in view", () => {
  // Edges in the scrollport's own coordinates: 0 is its left edge, `width` its right.
  assert.equal(revealShift({ start: 20, end: 120 }, 300), 0, "in view: nothing moves");
  assert.equal(revealShift({ start: 0, end: 300 }, 300), 0, "exactly filling it is in view");
  assert.equal(revealShift({ start: 240, end: 360 }, 300), 60, "cut at the right: its end comes to the edge");
  assert.equal(revealShift({ start: 400, end: 520 }, 300), 220, "wholly past the right");
  assert.equal(revealShift({ start: -80, end: 40 }, 300), -80, "cut at the left: its start comes to the edge");
  assert.equal(revealShift({ start: -400, end: -280 }, 300), -400, "wholly past the left");
  assert.equal(revealShift({ start: 50, end: 450 }, 300), 50, "wider than the strip: it shows from its start");
});

test("a strip that stands upright walks with ↑ and ↓, and leaves ← and → alone", () => {
  assert.equal(nextStripIndex("ArrowDown", 0, 3, "y"), 1);
  assert.equal(nextStripIndex("ArrowDown", 2, 3, "y"), 2, "nothing wraps");
  assert.equal(nextStripIndex("ArrowUp", 2, 3, "y"), 1);
  assert.equal(nextStripIndex("ArrowUp", 0, 3, "y"), 0);
  assert.equal(nextStripIndex("Home", 2, 5, "y"), 0);
  assert.equal(nextStripIndex("End", 0, 5, "y"), 4);
  assert.equal(nextStripIndex("ArrowRight", 1, 3, "y"), null, "a rail beside a panel: → is not its key");
  assert.equal(nextStripIndex("ArrowLeft", 1, 3, "y"), null);
  assert.equal(nextStripIndex("ArrowDown", -1, 3, "y"), null);
});
