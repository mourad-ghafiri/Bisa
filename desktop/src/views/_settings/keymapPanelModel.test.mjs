/**
 * The Keymap panel's words: a scope's name and meaning, a preset's name, and
 * what a row's last cell offers (`keymapPanelModel.mjs`).
 *
 * Run with `node --test --import ./src/i18n/preload.mjs desktop/src/views/_settings/keymapPanelModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { PRESETS, WHENS } from "../../shell/keymapModel.mjs";
import { presetName, rowDoors, scopeWords } from "./keymapPanelModel.mjs";

test("every scope the keymap has is named in words and says when it is live — the Workflow Designer's had neither", () => {
  for (const when of WHENS) {
    const words = scopeWords(when);
    assert.notEqual(words.name, when, `${when} is named, not printed as its id`);
    assert.ok(words.blurb.length > 0, `${when} says when it is live`);
  }
  assert.deepEqual(scopeWords("designer"), { name: "Workflow Designer", blurb: "While the Workflow Designer is on screen." });
  assert.deepEqual(scopeWords("global"), { name: "Global", blurb: "Everywhere." });
  assert.deepEqual(scopeWords("later"), { name: "later", blurb: "" }, "a scope this build does not know is shown by its id, never as another");
});

test("a preset is offered by its name", () => {
  assert.deepEqual(PRESETS.map(presetName), ["Default", "VS Code", "Vim"]);
});

test("a row's last cell: a fixed command says so; a recording row offers the way out; any other row may take the recording", () => {
  const free = { id: "new_goal", always: false, chord: "Mod+Shift+I", source: "preset" };
  assert.deepEqual(rowDoors(free, null), { fixed: false, cancel: false, record: true, unbind: true, reset: false });
  assert.deepEqual(rowDoors(free, "new_goal"), { fixed: false, cancel: true, record: false, unbind: false, reset: false }, "while it records, the one act is to cancel");
  assert.deepEqual(rowDoors(free, "new_channel"), { fixed: false, cancel: false, record: true, unbind: true, reset: false }, "another row's Record stays live: pressing it moves the recording");
  assert.deepEqual(rowDoors({ ...free, chord: null, source: "override" }, null), { fixed: false, cancel: false, record: true, unbind: false, reset: true });
  assert.deepEqual(rowDoors({ id: "omnibox", always: true, chord: "Mod+K", source: "preset" }, null), { fixed: true, cancel: false, record: false, unbind: false, reset: false });
});

test("the panel draws it: a chord that is taken is said in the row and the recording goes on; the way out is a button", () => {
  const panel = readFileSync(new URL("./KeymapPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("setClash({ chord, other:"), "a taken chord is kept beside the row");
  assert.ok(!/toast\.error\(t\("settings-keymap-panel-already-means/.test(panel), "not a toast that ends the recording");
  assert.ok(panel.includes('<ToneLine tone="danger" role="alert">'), "and announced");
  assert.ok(panel.includes("<td colSpan={3}"), "on a line of its own under the row, the table's whole width: in the command's cell it ran four lines");
  assert.ok(panel.includes("chord: keyLabel(clash.chord)"), "the chord as the table draws it, not as it is stored");
  assert.ok(panel.includes('className="border-t border-hairline align-baseline"'), "a row's name, chord and verbs share a baseline");
  assert.ok(panel.includes('onClick={stopRecording}>{t("settings-connectors-panel-cancel")}'), "Cancel, beside Esc");
  assert.ok(panel.includes('disabled={busy} onClick={() => startRecording(b.id)}'), "no Record is shut while another row records");
  assert.ok(panel.includes("{presetName(p)}") && panel.includes("{words.name}"), "names, not ids");
});
