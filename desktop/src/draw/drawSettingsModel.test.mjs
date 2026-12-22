import { strict as assert } from "node:assert";
import { test } from "node:test";
import { DEFAULT_SNAPSHOT_WIDTH, MAX_SNAPSHOT_WIDTH, MIN_SNAPSHOT_WIDTH, POLICIES, policyWords, snapshotWidth } from "./drawSettingsModel.mjs";

test("the snapshot width is the setting within bounds, and the default for anything that is not a number", () => {
  assert.equal(snapshotWidth(undefined), DEFAULT_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth(""), DEFAULT_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth(true), DEFAULT_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth("abc"), DEFAULT_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth(10), MIN_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth(99999), MAX_SNAPSHOT_WIDTH);
  assert.equal(snapshotWidth("1920.4"), 1920);
});

test("the three policies each have a sentence", () => {
  assert.deepEqual([...POLICIES], ["everyone", "assigned", "nobody"]);
  const words = POLICIES.map(policyWords);
  assert.equal(new Set(words).size, 3);
  assert.ok(words.every((w) => w.length > 10));
});


test("a delay is said in the reader's language, and a chord as ARIA spells one", async () => {
  const { ariaChord, secondsWords } = await import("./drawSettingsModel.mjs");
  assert.equal(secondsWords(1000, "en"), "1.0s");
  assert.equal(secondsWords(700, "en"), "0.7s");
  assert.match(secondsWords(1500, "fr"), /^1,5\s?s$/, "the decimal mark and the unit are the language's");
  assert.equal(typeof secondsWords(1000), "string", "the runtime's language when none is given");
  assert.equal(ariaChord("Mod+Alt+D", true), "Meta+Alt+D");
  assert.equal(ariaChord("Mod+Alt+D", false), "Control+Alt+D");
  assert.equal(ariaChord("Alt+N", true), "Alt+N");
  assert.equal(ariaChord(null, true), undefined);
});

test("the dock's switch says what still opens the panel when the dock is off: the chord as it is bound, or the footer", async () => {
  const { dockHintWords } = await import("./drawSettingsModel.mjs");
  const { readFileSync } = await import("node:fs");
  const { t } = await import("../i18n/l10n.mjs");
  // The twin panel named its chord and this one said "the keymap"; a chord somebody unbound is not promised.
  assert.equal(dockHintWords("⌘⌥D"), "The round button in the corner. ⌘⌥D still opens the panel when this is off.");
  assert.equal(dockHintWords(null), "The round button in the corner. The footer's read-out still opens the panel when this is off.");
  assert.equal(dockHintWords(""), dockHintWords(null));
  const panel = readFileSync(new URL("../views/_settings/DrawPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes('hint={dockHintWords(chord ? keyLabel(chord) : null)}') && panel.includes('chordFor(currentKeymap(), "toggle_draw")'), "the chord is the keymap's, as it stands");
  // The dock starts beside the notes button, on its row (`ui/firstPlacesModel.mjs`): Settings said "above".
  assert.equal(t("settings-draw-panel-dock-where-started"), "The dock is where it starts, beside the notes button.");
  // A note stays on this machine unless its repository is pushed: the panel's lead said "a note never leaves it".
  assert.ok(!t("screens-settings-how-much-scratchpad-screen-how-behaves").includes("never leaves"));
  assert.match(t("screens-settings-how-much-scratchpad-screen-how-behaves"), /unless you push/);
});

test("a dock's name and its chord are a tooltip the keyboard reaches, never a native title", async () => {
  const { readFileSync } = await import("node:fs");
  for (const [path, label] of [["./DrawDock.tsx", 'chordLabel(t("draw-dock-drawings"), chord)'], ["../notes/NoteDock.tsx", 'chordLabel(t("notes-note-dock-notes"), "Alt+N")']]) {
    const dock = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.ok(!/\btitle=\{t\(/.test(dock), `${path}: no native title`);
    assert.ok(dock.includes(`<Tooltip label={${label}} active={!drag.dragging}>`), `${path}: the name with its chord, standing by during a drag`);
  }
});
