/**
 * Clearing a tray of chips. Run with
 * `node --test desktop/src/views/_workbench/trayClearModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { KEPT_NOTE, TRAY_UNDO, clearedWords, waitingInIdeWords } from "./trayClearModel.mjs";

test("a cleared tray says what went, counted in words, and the toast's one button takes it back", () => {
  assert.equal(clearedWords("annotations", 1), "Cleared 1 annotation.");
  assert.equal(clearedWords("annotations", 4), "Cleared 4 annotations.");
  assert.equal(clearedWords("captures", 1), "Cleared 1 capture.");
  assert.equal(clearedWords("captures", 3), "Cleared 3 captures.");
  assert.equal(TRAY_UNDO, "Undo");
});

test("a tray of annotations says how long its notes are kept and how one is changed", () => {
  assert.match(KEPT_NOTE, /until Bisa quits/);
  assert.match(KEPT_NOTE, /click its element again/);
});

test("beside any other screen a page's notes are not drawn, so the pane says they wait and where", () => {
  assert.equal(waitingInIdeWords(0), null, "none waiting: nothing said");
  assert.equal(waitingInIdeWords(1), "1 annotation waits for this page in the Project IDE.");
  assert.equal(waitingInIdeWords(3), "3 annotations wait for this page in the Project IDE.");
});
