/**
 * The devices of the Project IDE (ide/19): which device a tab stands for, a
 * device's words and glyph, and the Devices button's menu. Run with
 * `node --test desktop/src/views/_workbench/devicesModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  actDoneWords,
  actFailedWords,
  busyRefusal,
  busyWord,
  deviceById,
  deviceFacts,
  deviceForTab,
  deviceIcon,
  deviceKey,
  deviceMenu,
  deviceNote,
  deviceStanding,
  deviceTitle,
  isBootable,
  isUp,
  kindWord,
  launcherName,
  platformAllows,
  problemLine,
  stateWord,
  tabKeyFor,
} from "./devicesModel.mjs";

const sim = (id, name, state, os = "iOS 18.2") => ({ id, name, platform: "ios", kind: "simulator", state, os });
const emu = (id, name, state, image = null) => ({ id, name, platform: "android", kind: "emulator", state, os: null, image });
const phone = (id, name, state) => ({ id, name, platform: "android", kind: "physical", state, os: null });

test("a device says itself in one line, wears a glyph by its kind, and is up when booted or running", () => {
  assert.equal(deviceTitle(sim("A", "iPhone 16", "booted")), "iPhone 16 · iOS 18.2 · simulator · booted");
  assert.equal(deviceTitle(emu("P", "Pixel 8", "shutdown")), "Pixel 8 · emulator · shut down");
  assert.equal(deviceFacts(phone("R", "SM G991B", "offline")), "device · offline");
  assert.equal(deviceIcon(sim("A", "iPhone 16", "booted")), "simulator");
  assert.equal(deviceIcon(phone("R", "SM G991B", "running")), "device");
  assert.ok(isUp(sim("A", "x", "booted")) && isUp(phone("R", "x", "running")));
  assert.ok(!isUp(emu("P", "x", "shutdown")) && !isUp(phone("R", "x", "offline")) && !isUp(sim("A", "x", "booting")));
  assert.equal(deviceNote(sim("A", "x", "booted")), null);
  assert.equal(deviceNote(sim("A", "x", "shutdown")), "shut down");
  assert.equal(deviceById([sim("A", "x", "booted")], "A").name, "x");
  assert.equal(deviceById([], "A"), null);
  assert.ok(platformAllows("both", "ios") && platformAllows("android", "android") && !platformAllows("ios", "android"));
});

test("every state and kind the wire has is a person's word, and one it does not have is said as unknown — never shown raw", () => {
  assert.deepEqual(["booted", "running", "shutdown", "offline", "booting"].map(stateWord), ["booted", "running", "shut down", "offline", "booting"]);
  assert.equal(stateWord("hibernating"), "in a state this version does not know");
  assert.ok(!deviceTitle(sim("A", "x", "hibernating")).includes("hibernating"), "the wire's word is not a person's");
  assert.deepEqual(["simulator", "emulator", "physical"].map(kindWord), ["simulator", "emulator", "device"]);
  assert.deepEqual(["boot", "shutdown", "show"].map(busyWord), ["booting…", "shutting down…", "bringing its window forward…"]);
  // The bar over the mirror: what the device is doing — its OS is the bar's own, folded away in a narrow pane.
  assert.equal(deviceStanding(sim("A", "x", "booted"), { running: true }), "running the app");
  assert.equal(deviceStanding(sim("A", "x", "booted"), { running: false }), "up");
  assert.equal(deviceStanding(emu("P", "x", "shutdown"), { running: false }), "shut down");
  assert.equal(deviceStanding(emu("P", "x", "offline"), { running: false }), "offline");
  assert.equal(deviceStanding(emu("P", "x", "shutdown"), { running: false, busy: "boot" }), "booting…", "the act under way is what it is doing");
  assert.equal(deviceNote(sim("A", "x", "booting")), "booting");
});

test("a tab stands for its device across a boot: an emulator is kept under its image, which its id leaves when it boots", () => {
  const down = emu("Pixel_8", "Pixel 8", "shutdown", "Pixel_8");
  const up = emu("emulator-5554", "Pixel 8", "running", "Pixel_8");
  assert.equal(deviceKey(down), "Pixel_8");
  assert.equal(deviceKey(up), "Pixel_8", "the same key, booted or not");
  assert.equal(deviceKey(sim("A", "x", "booted")), "A", "a simulator's id does not move");
  assert.equal(deviceForTab([up], "Pixel_8"), up, "the tab opened while it was shut down is its tab once it is up");
  assert.equal(deviceForTab([down], "Pixel_8"), down);
  assert.equal(deviceForTab([up], "emulator-5554"), up, "a tab kept under the serial still finds it while it runs");
  assert.equal(deviceForTab([up], "Pixel_9"), null);
  assert.ok(isBootable(down) && !isBootable(up) && !isBootable(phone("R", "x", "offline")));
  assert.ok(!isBootable(emu("emulator-5554", "x", "offline", "Pixel_8")), "an emulator that is there and not answering is not booted over");
  assert.ok(!isBootable(sim("A", "x", "booting")), "nor one on its way up");
  // The document opens under the tab already there, else under the key.
  assert.equal(tabKeyFor([], up), "Pixel_8");
  assert.equal(tabKeyFor(["emulator-5554"], up), "emulator-5554", "a tab from before the image was known is shown, not doubled");
  assert.equal(tabKeyFor(["Pixel_8", "emulator-5554"], up), "Pixel_8");
});

test("the main click shows the running device, else runs on the one that is up, else waits for one on its way, else boots one, else opens the setup", () => {
  const facts = { platforms: "both", tabs: [], running: [] };
  const none = deviceMenu({ ...facts, devices: [] });
  assert.equal(none.main.id, "check");
  const cold = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "shutdown"), phone("R", "SM G991B", "offline")] });
  assert.equal(cold.main.id, "boot:A", "a simulator to boot beats a phone that is offline");
  const up = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted"), emu("P", "Pixel 8", "shutdown")] });
  assert.equal(up.main.id, "run:A");
  const running = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted"), emu("P", "Pixel 8", "running")], running: ["P"] });
  assert.equal(running.main.id, "view:P", "the device the app runs on");
  assert.equal(running.main.label, "Show Pixel 8");
  // A boot under way is waited for: the main click does not boot a second device beside it.
  const booting = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "shutdown"), sim("B", "iPad", "shutdown")], busy: { A: "boot" } });
  assert.deepEqual({ id: booting.main.id, label: booting.main.label, disabled: booting.main.disabled }, { id: "booting:A", label: "Booting iPhone 16…", disabled: true });
  const elsewhere = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booting")] });
  assert.equal(elsewhere.main.id, "booting:A", "booted from anywhere else, it is waited for all the same");
  // A device with an act under way is not run on; another one's act does not hold this one.
  assert.equal(deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted")], busy: { A: "shutdown" } }).main.disabled, true);
  assert.ok(!deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted")], busy: { Z: "boot" } }).main.disabled);
  // A checkout that is not on disk yet holds the button, and the hint says both.
  const held = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted")], held: "the folder is not on disk yet" });
  assert.equal(held.main.disabled, true);
  assert.ok(held.main.hint.endsWith(" — the folder is not on disk yet"), held.main.hint);
  assert.equal(deviceMenu({ ...facts, devices: [], held: "the folder is not on disk yet" }).main.disabled, undefined, "the setup is never held");
});

test("the caret lists each device's verbs by state and platform — up first — and the setup last", () => {
  const facts = { platforms: "both", tabs: ["A"], running: ["A"] };
  const menu = deviceMenu({ ...facts, devices: [emu("P", "Pixel 8", "shutdown"), sim("A", "iPhone 16", "booted"), phone("R", "SM G991B", "offline"), emu("Q", "Pixel Fold", "running")] });
  const ids = menu.items.map((i) => i.id);
  assert.deepEqual(ids, ["view:A", "stop:A", "shutdown:A", "run:Q", "view:Q", "shutdown:Q", "boot:P", "offline:R", "check"]);
  // A row leads with its verb, so type-ahead is given the device's name: typing "pix" lands on a Pixel, never nowhere.
  assert.deepEqual(menu.items.map((i) => i.typeahead ?? null), ["iPhone 16", "iPhone 16", "iPhone 16", "Pixel Fold", "Pixel Fold", "Pixel Fold", "Pixel 8", "SM G991B", null]);
  assert.equal(menu.items[0].label, "Show iPhone 16", "a device with a document open is shown");
  assert.equal(menu.items[1].danger, true);
  assert.equal(menu.items[2].disabled, true, "not shut down under the app");
  assert.equal(menu.items[2].hint, "The app is running on it — stop the app first", "and the item says why");
  assert.equal(menu.items[4].label, "Open Pixel Fold beside the code");
  assert.equal(menu.items[3].separatorBefore, true, "one group per device");
  assert.equal(menu.items[6].hint, "emulator · shut down", "a device to boot says what it is — two of one name are told apart");
  assert.equal(menu.items[7].disabled, true, "an offline phone is said, not offered");
  assert.ok(menu.items[7].hint.includes("trust this computer"), "with what to do about it");
  assert.equal(menu.items[8].separatorBefore, true);
  // A platform that is off hides its devices, and says so when nothing is left.
  const ios = deviceMenu({ ...facts, platforms: "ios", tabs: [], running: [], devices: [emu("P", "Pixel 8", "running")] });
  assert.deepEqual(ios.items.map((i) => i.id), ["check"]);
  assert.ok(ios.main.hint.includes("platform that is off"), ios.main.hint);
});

test("a held item says why on its second line: an act under way, an emulator not answering, a platform that could not be listed", () => {
  const facts = { platforms: "both", tabs: [], running: [] };
  // An emulator that is there and not answering is said, never booted by its serial.
  const stuck = deviceMenu({ ...facts, devices: [emu("emulator-5554", "Pixel 8", "offline", "Pixel_8")] });
  assert.deepEqual(stuck.items.map((i) => i.id), ["offline:emulator-5554", "check"]);
  assert.ok(stuck.items[0].disabled && stuck.items[0].hint.includes("not answering"), stuck.items[0].hint);
  assert.equal(stuck.main.id, "check", "and the main click does not boot it");
  // A boot under way, from here or from anywhere: one held line, no second Boot.
  const coming = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "shutdown"), sim("B", "iPad", "booting")], busy: { A: "boot" } });
  assert.deepEqual(coming.items.map((i) => [i.id, i.label, i.disabled]), [["booting:A", "Booting iPhone 16…", true], ["booting:B", "Booting iPad…", true], ["check", "Check the setup…", undefined]]);
  // A shutdown under way holds the device's verbs and says so.
  const going = deviceMenu({ ...facts, devices: [sim("A", "iPhone 16", "booted")], busy: { A: "shutdown" } });
  assert.deepEqual(going.items.map((i) => [i.id, i.disabled ?? false]), [["run:A", true], ["view:A", false], ["shutdown:A", true], ["check", false]]);
  assert.equal(going.items[2].label, "Shutting iPhone 16 down…");
  // A tab open under the image is this device's document.
  const open = deviceMenu({ ...facts, tabs: ["Pixel_8"], devices: [emu("emulator-5554", "Pixel 8", "running", "Pixel_8")] });
  assert.equal(open.items[1].label, "Show Pixel 8");
  // A platform whose tool failed is a line with the node's sentence — and the reason nothing is listed.
  const problem = { platform: "ios", error: "simctl did not answer in 20 seconds" };
  const broken = deviceMenu({ ...facts, devices: [emu("P", "Pixel 8", "running")], problems: [problem] });
  assert.deepEqual(broken.items.map((i) => i.id), ["run:P", "view:P", "shutdown:P", "problem:ios", "check"]);
  assert.deepEqual({ label: broken.items[3].label, hint: broken.items[3].hint, disabled: broken.items[3].disabled, rule: broken.items[3].separatorBefore }, { label: "The iOS devices could not be listed", hint: problem.error, disabled: true, rule: true });
  const nothing = deviceMenu({ ...facts, devices: [], problems: [{ platform: "android", error: "adb failed" }] });
  assert.equal(nothing.main.hint, "The Android devices could not be listed: adb failed");
  assert.equal(problemLine(problem), "The iOS devices could not be listed: simctl did not answer in 20 seconds");
  // The list itself could not be read: the devices drawn are the last ones read, and the menu says so — never "no device here".
  const stale = deviceMenu({ ...facts, devices: [emu("P", "Pixel 8", "running")], problems: [problem], failed: "the node did not answer" });
  assert.deepEqual(stale.items.map((i) => i.id), ["run:P", "view:P", "shutdown:P", "problem:list", "check"], "one line for the list, in place of each platform's");
  assert.deepEqual({ label: stale.items[3].label, hint: stale.items[3].hint, disabled: stale.items[3].disabled }, { label: "The devices could not be listed", hint: "the node did not answer", disabled: true });
  const unread = deviceMenu({ ...facts, devices: [], failed: "the node did not answer" });
  assert.equal(unread.main.id, "check");
  assert.equal(unread.main.hint, "The devices could not be listed: the node did not answer");
});

test("an act says what it did, what failed, and what is already under way; the button's name starts with the word on it", () => {
  assert.equal(actDoneWords("boot", "iPhone 16"), "iPhone 16 is up");
  assert.equal(actDoneWords("shutdown", "iPhone 16"), "iPhone 16 is shut down");
  assert.equal(actDoneWords("show", "iPhone 16"), null, "a window brought forward is its own word");
  assert.deepEqual(["boot", "shutdown", "show"].map((v) => actFailedWords(v, "Pixel 8")), ["Pixel 8 could not be booted.", "Pixel 8 could not be shut down.", "The window of Pixel 8 could not be brought forward."]);
  assert.deepEqual(["boot", "shutdown", "show"].map((v) => busyRefusal("Pixel 8", v)), ["Pixel 8 is already booting", "Pixel 8 is already shutting down", "The window of Pixel 8 is already being brought forward"]);
  assert.equal(launcherName({ main: "Run on iPhone 16", up: 2 }), "Devices, 2 up — Run on iPhone 16");
  assert.equal(launcherName({ main: "No device — check the setup…", up: 0 }), "Devices — No device — check the setup…");
  assert.equal(launcherName({ main: "Run on iPhone 16", up: 1, root: "main" }), "Devices, 1 up — Run on iPhone 16 — main");
});
