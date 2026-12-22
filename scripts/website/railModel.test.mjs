/**
 * The tour's rail (scripts/website/railModel.mjs, bundled into the served
 * script): the stop being read, each chip's state — the gate marked as
 * waiting on you until it is reached — the counter and the reading line.
 * Run with `node --test scripts/website/railModel.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { STATES, chipStates, counterWords, currentStep, nextSlide, previousSlide, progress, rowStart, shownWords, slideAt } from "./railModel.mjs";

test("the slide in view is the nearest whole slide, and the next one comes round after the last", () => {
  assert.equal(slideAt(0, 600, 7), 0);
  assert.equal(slideAt(1200, 600, 7), 2);
  assert.equal(slideAt(1490, 600, 7), 2, "mid-scroll, the nearer one");
  assert.equal(slideAt(1520, 600, 7), 3);
  assert.equal(slideAt(99999, 600, 7), 6, "past the end is the last");
  assert.equal(slideAt(-50, 600, 7), 0);
  assert.equal(slideAt(300, 0, 7), 0, "a track not laid out yet is on the first");
  assert.equal(slideAt(300, 600, 0), 0);
  assert.equal(nextSlide(0, 7), 1);
  assert.equal(nextSlide(6, 7), 0, "after the last, the first");
  assert.equal(nextSlide(0, 1), 0, "one slide stays");
  assert.equal(nextSlide(-1, 3), 0);
  assert.equal(previousSlide(3, 7), 2);
  assert.equal(previousSlide(0, 7), 6, "before the first, the last");
  assert.equal(previousSlide(0, 1), 0, "one slide stays");
});

test("the stop being read is the last whose top has passed the reading line — none before the first", () => {
  assert.equal(currentStep([100, 900, 1800], 360), 0, "before the second, the first");
  assert.equal(currentStep([-800, 200, 1100], 360), 1);
  assert.equal(currentStep([-3000, -2000, -900], 360), 2, "past every top, the last");
  assert.equal(currentStep([500, 900], 360), -1, "the page's opening, above the tour");
  assert.equal(currentStep([], 360), -1);
  assert.equal(currentStep([Number.NaN, 100], 360), 1, "a position that is not a number is skipped");
});

test("each chip wears its state: done behind, running where you read, pending ahead — and the gate marked as waiting until you reach it", () => {
  assert.deepEqual(STATES, ["pending", "running", "done", "waiting"]);
  assert.deepEqual(chipStates(8, 0), ["running", "pending", "pending", "pending", "pending", "pending", "pending", "waiting"], "the tour opens on its first stop, the gate only marked ahead");
  assert.deepEqual(chipStates(8, 3), ["done", "done", "done", "running", "pending", "pending", "pending", "waiting"]);
  assert.deepEqual(chipStates(8, 7), ["done", "done", "done", "done", "done", "done", "done", "running"], "reached, the gate is the one being read");
  assert.deepEqual(chipStates(3, 99), ["done", "done", "running"], "past the end is the end");
  assert.deepEqual(chipStates(3, -1), ["pending", "pending", "waiting"], "above the tour nothing runs, and the gate already waits");
  assert.deepEqual(chipStates(0, 0), []);
});

test("two stops that share a row are read together: both run, and the counter names the pair", () => {
  assert.equal(rowStart([-900, 200, 200, 1100], 2), 1, "the row begins at the first stop with the same top");
  assert.equal(rowStart([-900, 200, 200.4, 1100], 2), 1, "within a pixel is the same row");
  assert.equal(rowStart([100, 100, 100], 2), 0, "a row of three begins at its first");
  assert.equal(rowStart([-900, 200, 900], 1), 1, "a stop alone in its row begins it");
  assert.equal(rowStart([100, 900], -1), -1, "above the tour there is no row");
  assert.equal(rowStart([Number.NaN, 100], 1), 1, "a position that is not a number shares no row");
  assert.equal(rowStart([100, 100], 5), 5, "a stop that is not there shares none either");
  assert.deepEqual(chipStates(6, 3, 2), ["done", "done", "running", "running", "pending", "waiting"]);
  assert.deepEqual(chipStates(4, 3, 2), ["done", "done", "running", "running"], "a row that ends on the gate");
  assert.deepEqual(chipStates(6, 3, 3), chipStates(6, 3), "a stop alone is the stop");
  assert.deepEqual(chipStates(6, 3, 9), chipStates(6, 3), "a row cannot begin after its stop");
  assert.deepEqual(chipStates(6, 3, -1), chipStates(6, 3), "nor above the tour");
  assert.deepEqual(chipStates(3, -1, -1), ["pending", "pending", "waiting"]);
  assert.equal(counterWords(7, 12, 6), "7–8 of 12");
  assert.equal(counterWords(7, 12, 7), "8 of 12");
  assert.equal(counterWords(7, 12, 9), "8 of 12");
  assert.equal(counterWords(30, 12, 10), "11–12 of 12", "held to the stops there are");
  assert.equal(counterWords(-1, 12, -1), "");
});

test("the counter names the stop, says nothing above the tour, and never a stop that is not there", () => {
  assert.equal(counterWords(0, 12), "1 of 12");
  assert.equal(counterWords(11, 12), "12 of 12");
  assert.equal(counterWords(30, 12), "12 of 12");
  assert.equal(counterWords(-1, 12), "");
  assert.equal(counterWords(0, 0), "1 of 1");
});

test("the reading line runs from 0 to 1 over the room the page has to scroll", () => {
  assert.equal(progress(0, 5000, 1000), 0);
  assert.equal(progress(2000, 5000, 1000), 0.5);
  assert.equal(progress(4000, 5000, 1000), 1);
  assert.equal(progress(9000, 5000, 1000), 1);
  assert.equal(progress(-50, 5000, 1000), 0);
  assert.equal(progress(0, 800, 1000), 1, "a page shorter than the window is read whole");
});

test("a filtered list says how many of its rows show — the whole count alone when all of them do", () => {
  assert.equal(shownWords(100, 100), "100");
  assert.equal(shownWords(12, 100), "12 of 100");
  assert.equal(shownWords(0, 8), "0 of 8");
  // Never more than there are, never less than none, whole numbers only.
  assert.equal(shownWords(9, 8), "8");
  assert.equal(shownWords(-1, 8), "0 of 8");
  assert.equal(shownWords(2.7, 8.2), "2 of 8");
});
