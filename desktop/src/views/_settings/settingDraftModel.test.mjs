/**
 * What a typed setting commits, and when Settings asks before it leaves a
 * panel — tested where the rules live. Run with
 * `node --test desktop/src/views/_settings/settingDraftModel.test.mjs`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { structuredCommit, structuredDraftOf, structuredFollow, SAVED_NOTE_MS, committedValue, draftOf } from "./settingDraftModel.mjs";
import { leaveAsks, markForm } from "./unsavedModel.mjs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");

test("a box shows the value's own spelling, and blank for none", () => {
  assert.equal(draftOf("http://proxy:3128"), "http://proxy:3128");
  assert.equal(draftOf(0.25), "0.25");
  assert.equal(draftOf(null), "");
  assert.equal(draftOf(undefined), "");
});

test("text commits what was typed, and nothing when the draft says what is already there", () => {
  const text = { type: "text" };
  assert.equal(committedValue(text, "https://example.test", ""), "https://example.test");
  assert.equal(committedValue(text, "", "https://example.test"), "", "clearing a box is a value");
  assert.equal(committedValue(text, "same", "same"), undefined, "a blur is not an edit");
  assert.equal(committedValue(text, "", null), undefined, "blank over nothing writes nothing");
});

test("a number commits only a number, held to its bounds; a blank or a word puts the value back", () => {
  const ratio = { type: "number", min: 0, max: 1 };
  assert.equal(committedValue(ratio, "0.35", 0.5), 0.35);
  assert.equal(committedValue(ratio, " 2 ", 0.5), 1, "held to the max");
  assert.equal(committedValue(ratio, "-1", 0.5), 0, "held to the min");
  assert.equal(committedValue(ratio, "", 0.5), undefined, "a blank is not 0");
  assert.equal(committedValue(ratio, "half", 0.5), undefined);
  assert.equal(committedValue(ratio, "0.5", 0.5), undefined, "unchanged");
  const count = { type: "integer", min: 1, max: 100 };
  assert.equal(committedValue(count, "12.9", 4), 12, "an integer drops the decimal, never rounds");
  assert.equal(committedValue(count, "0", 4), 1);
});

test("the Saved note is a moment, not a fixture", () => {
  assert.ok(SAVED_NOTE_MS >= 1000 && SAVED_NOTE_MS <= 4000);
});

test("leaving a panel asks only while a form holds unsaved edits, and only when the rail moves", () => {
  const none = new Set();
  const one = markForm(none, "identity-profile", true);
  assert.equal(markForm(one, "identity-profile", true), one, "marked twice: the same set");
  assert.equal(markForm(none, "global-git", false), none, "clean and clean: the same set");
  assert.deepEqual([...one], ["identity-profile"]);
  assert.equal(none.size, 0, "the set handed in is not changed");
  assert.equal(leaveAsks(one, "identity", "appearance"), true);
  assert.equal(leaveAsks(one, "identity", "identity"), false, "staying put asks nothing");
  assert.equal(leaveAsks(none, "identity", "appearance"), false);
  assert.equal(markForm(one, "identity-profile", false).size, 0, "saved or discarded: clean again");
});

test("the wiring: boxes commit on blur or Enter and are never disabled under their own write; Save forms share one footer", () => {
  const control = read("./SettingControl.tsx");
  assert.ok(control.includes("committedValue(def.kind, draft, value)") && control.includes("onBlur={commit}") && control.includes('e.key === "Enter"'), "a draft, committed on blur or Enter");
  assert.ok(control.includes("<NumberInput") && !control.includes('type="number"'), "integers are the kit's number box");
  const registry = read("./RegistryPanel.tsx");
  assert.ok(!registry.includes("disabled={busy}") && registry.includes("<SavedNote at={savedAt} />"), "the registry row stays live and says Saved");
  assert.ok(registry.includes('<Card className="flex flex-col divide-y divide-hairline">'), "one card, rows on hairlines");
  const network = read("./NetworkPanel.tsx");
  assert.ok(!network.includes("disabled={busy} />") && network.includes("<SavedNote at={savedAt} />"), "the proxy fields too");
  for (const file of ["./GlobalGitPanel.tsx", "./IdentityPanel.tsx", "./SecurityPanels.tsx"]) assert.ok(read(file).includes("<SaveFooter"), `${file}: the shared footer`);
  assert.ok(read("./SaveFooter.tsx").includes("useUnsavedForm(form, dirty)"), "the footer tells the rail");
  const screen = read("../Settings.tsx");
  assert.ok(screen.includes("leaveAsks(unsavedNow(), from.current, panelOfAddress(next))") && screen.includes("<ConfirmDialog") && screen.includes("forgetUnsaved();"), "every move of the address asks first, and a yes forgets the drafts");
  assert.ok(screen.includes('<div className="flex max-w-3xl flex-col gap-6 px-6 pb-10">'), "one content width");
});

test("JSON in a box follows its value until it is typed in, and a blur that edited nothing writes nothing — a chord recorded in the table is never written back by the box under it", () => {
  const was = { "tab.next": "Ctrl+Tab" };
  const now = { "tab.next": "Ctrl+Tab", "tab.close": "Mod+W" };
  assert.equal(structuredDraftOf(was), JSON.stringify(was, null, 2));
  assert.equal(structuredDraftOf(undefined), "{}", "no value is an empty object");
  assert.equal(structuredDraftOf(null), "{}");

  // The box was seeded from `was`; the keymap's table then wrote `now`.
  const seed = structuredDraftOf(was);
  // Untouched, it follows: the text and what it was seeded from are the new value's.
  assert.deepEqual(structuredFollow(seed, seed, now), { text: structuredDraftOf(now), seed: structuredDraftOf(now) });
  // And a blur on the way — before the box caught up — commits nothing: the old text was never typed.
  assert.deepEqual(structuredCommit(seed, seed, now), { kind: "none" }, "an untouched box never writes its old text over a value that moved");

  // Typed in, it is a draft: the value moving elsewhere does not take it away…
  const typed = '{ "tab.next": "Ctrl+PageDown" }';
  assert.deepEqual(structuredFollow(typed, seed, now), { text: typed, seed });
  // …and leaving the box writes what was typed.
  assert.deepEqual(structuredCommit(typed, seed, now), { kind: "write", value: { "tab.next": "Ctrl+PageDown" } });
  // Once the write has landed the box is the value's again — in the value's own spelling — and follows the next writer.
  const landed = { "tab.next": "Ctrl+PageDown" };
  assert.deepEqual(structuredFollow(typed, seed, landed), { text: structuredDraftOf(landed), seed: structuredDraftOf(landed) });

  // Typed back to what is there writes nothing; so does spacing alone.
  assert.deepEqual(structuredCommit(JSON.stringify(now), seed, now), { kind: "none" });
  assert.deepEqual(structuredCommit("{}", structuredDraftOf(undefined) + " ", undefined), { kind: "none" }, "no value and an empty object are the same thing");
  // What does not parse is refused in place, and is still a draft.
  assert.deepEqual(structuredCommit("{ nope", seed, now), { kind: "bad" });
  assert.deepEqual(structuredFollow("{ nope", seed, now), { text: "{ nope", seed });

  const control = readFileSync(new URL("./SettingControl.tsx", import.meta.url), "utf8");
  assert.ok(control.includes("const next = structuredFollow(draft.text, draft.seed, value);"), "the box follows its value");
  assert.ok(control.includes("const act = structuredCommit(draft.text, draft.seed, value);"), "and commits by the one rule");
  assert.ok(!control.includes("JSON.stringify(next) !== JSON.stringify(value ?? {})"), "the comparison lives in the model");
});

test("the unsaved question is the address's, not the rail's: any move that leaves the panel asks — another panel, another screen — and a move inside it does not", async () => {
  const { panelOfAddress } = await import("./unsavedModel.mjs");
  assert.equal(panelOfAddress("#/settings?tab=security-guard"), "security-guard");
  assert.equal(panelOfAddress("#/settings?tab=security-guard&scope=machine"), "security-guard", "a key of the panel's own is the same panel");
  assert.equal(panelOfAddress("#/settings"), panelOfAddress("#/settings?tab=nothing-by-this-name"), "no tab and an unknown one open the first panel");
  assert.equal(panelOfAddress("#/goals"), null, "another screen is no panel");
  assert.equal(panelOfAddress("#/settings/else"), null);
  assert.equal(panelOfAddress(""), null);
  const dirty = new Set(["guard-rules"]);
  assert.equal(leaveAsks(dirty, "security-guard", panelOfAddress("#/settings?tab=security-guard&scope=machine")), false, "the scope picker moves the address and stays");
  assert.equal(leaveAsks(dirty, "security-guard", panelOfAddress("#/settings?tab=security-redactor")), true, "the rail, a link in a panel, the palette");
  assert.equal(leaveAsks(dirty, "security-guard", panelOfAddress("#/inbox")), true, "the sidebar, Back, Forward, a deep link");
  assert.equal(leaveAsks(new Set(), "security-guard", panelOfAddress("#/inbox")), false, "nothing unsaved, nothing asked");
});

test("the wiring of the question: the router asks its one guard before any move it writes or hears, and Settings is that guard while it is open", () => {
  const router = read("../../router.ts");
  assert.ok(router.includes("export function guardLeaving(guard: LeaveGuard): () => void {"), "a screen takes the guard and gives it back");
  assert.ok(router.includes("if (!parked(wouldLand(hash, exact), run)) run();"), "a move the router makes — a link by code, the rail, the palette — is asked before the memory hears of it");
  for (const door of ["asking(hash, false, () => {", 'asking(hash, false, () => write(land(hash, false), "replace"));', 'asking(next, true, () => write(land(next, true), opts?.replace ? "replace" : "push"));']) assert.ok(router.includes(door), `every door of the router asks: ${door}`);
  assert.ok(router.includes('if (parked(wouldLand(given, exact), () => write(land(given, exact), "push"))) {'), "a move the window made — a link, Back, Forward — is parked too");
  assert.ok(router.includes('if (exact) window.history.pushState(STAMP, "", urlOf(current));') && router.includes("else window.history.back();"), "and the address the screen stands on is put back");
  // Six landings, each inside a move that was let through: the launch, the window's own (now, or once the person says leave), and the three doors.
  assert.equal(router.split(/\bland\(/).length - 1, 6, "nothing lands outside a move that was let through");
  assert.ok(read("../../shell/placeMemoryStore.ts").includes("return arrive(places, hash, { exact }).land;"), "the look-ahead records nothing");
  const screen = read("../Settings.tsx");
  assert.ok(screen.includes("guardLeaving((next, proceed) => {") && screen.includes("setLeaving({ go: proceed });"), "the parked move is kept, and run when the person says leave");
  assert.ok(!screen.includes("const go = (to: SettingsTab)"), "the rail has no question of its own: it moves the address like every other way out");
});
