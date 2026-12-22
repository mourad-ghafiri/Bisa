// Run with `node --test desktop/src/shell/documentSaveModel.test.mjs`.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { saveHeld, saveState, saveStateTone } from "./documentSaveModel.mjs";

test("where a save stands is one state, the heaviest first", () => {
  assert.equal(saveState({ gone: true, conflict: true, error: true, saving: true, dirty: true }), "gone");
  assert.equal(saveState({ conflict: true, error: true, saving: true, dirty: true }), "conflict");
  assert.equal(saveState({ error: true, saving: true, dirty: true }), "saving", "a save under way is said while it runs, whatever the last one did");
  assert.equal(saveState({ error: true, dirty: true }), "failed");
  assert.equal(saveState({ dirty: true }), "unsaved");
  // A failure that left nothing unsaved — a delete, a rename, a re-read — is the banner's to say: what was written is saved.
  assert.equal(saveState({ error: true }), "saved");
  assert.equal(saveState({}), "saved");
});

test("only a conflict and a failed save are said in the danger ink", () => {
  assert.deepEqual(["gone", "conflict", "saving", "failed", "unsaved", "saved"].map(saveStateTone), ["dim", "danger", "dim", "danger", "dim", "dim"]);
});

test("Save is held in every state that has nothing a press could write, and says which", () => {
  assert.equal(saveHeld("unsaved"), null);
  assert.equal(saveHeld("failed"), null, "a failed save is tried again by a press");
  assert.deepEqual(["gone", "conflict", "saving", "saved"].map(saveHeld), ["gone", "conflict", "saving", "saved"]);
});
