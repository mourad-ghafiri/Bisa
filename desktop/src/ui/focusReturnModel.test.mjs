import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { givesFocusBack } from "./focusReturnModel.mjs";

// A dialog here is opened by state, never by a Radix trigger, so Radix has
// nothing to hand the focus back to: every dialog that closed left the
// keyboard at the top of the page. And a menu whose item ran an action took
// the focus from its trigger and gave it to nobody.

const read = (name) => readFileSync(new URL(`./${name}`, import.meta.url), "utf8");

test("a dialog that leaves gives the focus back to what held it, unless somebody has taken it since", () => {
  assert.equal(givesFocusBack({ connected: true, held: "nowhere" }), true, "the focus left with the dialog");
  assert.equal(givesFocusBack({ connected: true, held: "around" }), true, "a dialog under this one caught it: on to the control inside");
  assert.equal(givesFocusBack({ connected: true, held: "elsewhere" }), false, "the act put the focus in a field, or the person moved it");
  assert.equal(givesFocusBack({ connected: false, held: "nowhere" }), false, "the row that asked is gone");
  assert.equal(givesFocusBack({ connected: false, held: "around" }), false);
});

test("every dialog of the kit remembers and gives back, by that rule", () => {
  const hook = read("useFocusReturn.ts");
  assert.ok(hook.includes("givesFocusBack({ connected: to.isConnected, held })"), "the hook decides nothing itself");
  assert.ok(hook.includes("e.preventDefault();"), "Radix's own return is to a trigger these dialogs do not have");
  assert.ok(hook.includes("if (shown.current) return;"), "a second mount in development is not the dialog leaving");
  const dialog = read("Dialog.tsx");
  const choice = read("ChoiceDialog.tsx");
  assert.equal(dialog.split("useFocusReturn(open)").length - 1, 2, "the dialog and the confirmation");
  assert.equal(choice.split("useFocusReturn(open)").length - 1, 1, "the choice");
  assert.equal((dialog + choice).split("onCloseAutoFocus={focusReturn.giveBack}").length - 1, 3, "each gives the focus back as it leaves");
  assert.equal((dialog + choice).split("focusReturn.remember").length - 1, 3, "each remembers before the focus moves in");
});

test("a menu's trigger has the focus back before the chosen action runs", () => {
  const hook = read("useChosenOnClose.ts");
  assert.ok(hook.includes("queueMicrotask(run);"), "after the menu's last word, so a field the action mounts keeps the focus and a dialog it opens knows its way back");
  assert.ok(!hook.includes("preventDefault"), "the trigger is not denied its focus: an action that takes none leaves the person on the menu they pressed");
});
