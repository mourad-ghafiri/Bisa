/**
 * The device mirror's cadence and its marks (ide/19). Run with
 * `node --test desktop/src/views/_workbench/deviceMirrorModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { ERROR_MS, FRAME_MS, MAX_ERRORS, NO_PICTURES, bootDoorWords, drawnRect, frameArrived, markCss, markFromDrag, mirrorCadence, mirrorStatus, pictureSources, shownPicture } from "./deviceMirrorModel.mjs";

test("the mirror polls every half second while the device is up and the window awake — behind another window too — and backs off after an error", () => {
  const well = { up: true, awake: true, errors: 0 };
  assert.deepEqual(mirrorCadence(well), { poll: true, every: FRAME_MS, reason: null, stopped: false });
  assert.equal(FRAME_MS, 500);
  // The app is touched in the Simulator window, which takes the focus: a window that is not in front still mirrors.
  assert.deepEqual(mirrorCadence({ ...well, focused: false }), mirrorCadence(well), "losing the focus is no pause");
  const missed = mirrorCadence({ ...well, errors: 1 });
  assert.deepEqual({ poll: missed.poll, every: missed.every, stopped: missed.stopped }, { poll: true, every: ERROR_MS, stopped: false }, "slower after a failure");
  assert.equal(missed.reason, "the last frame did not arrive — trying again", "and the picture on screen is said to be the last one");
  assert.equal(mirrorCadence({ ...well, errors: MAX_ERRORS }).poll, false, "and it stops after enough");
  assert.ok(mirrorCadence({ ...well, errors: MAX_ERRORS }).reason.includes("stopped answering"));
  // The screen offers *Try again* on the flag — never by reading the reason's words, which are the window's language.
  assert.equal(mirrorCadence({ ...well, errors: MAX_ERRORS }).stopped, true);
  for (const pause of [{ up: false }, { awake: false }]) assert.equal(mirrorCadence({ ...well, ...pause }).stopped, false);
  assert.equal(mirrorCadence({ ...well, up: false }).poll, false);
  assert.equal(mirrorCadence({ ...well, up: false }).reason, "the device is shut down");
  assert.deepEqual({ poll: mirrorCadence({ ...well, awake: false }).poll, reason: mirrorCadence({ ...well, awake: false }).reason }, { poll: false, reason: "the window is hidden" });
});

test("the mirror says one line about itself: a capture, why the picture is not live, or what the wand does — and nothing while it is simply live", () => {
  const live = { cadence: mirrorCadence({ up: true, awake: true, errors: 0 }), taking: false, inspecting: false, pending: false };
  assert.equal(mirrorStatus(live), null, "a live mirror says nothing");
  // A press on the live picture does nothing on the device: the mirror says so then, and only then.
  assert.deepEqual(mirrorStatus({ ...live, touched: true }), { words: "This is a picture of the screen. Touch the app in the device's own window.", tone: "quiet", drawn: true });
  assert.equal(mirrorStatus({ ...live, touched: true, taking: true }).words, "capturing the screen…", "what is happening is said before it");
  assert.equal(mirrorStatus({ ...live, touched: true, inspecting: true, hinted: true }).words, "Drag a rectangle, or click for the whole screen", "with the wand on a press is a mark, never a touch");
  assert.deepEqual(mirrorStatus({ ...live, taking: true, inspecting: true }), { words: "capturing the screen…", tone: "quiet", drawn: true }, "the capture first: it is what is happening");
  assert.deepEqual(mirrorStatus({ ...live, cadence: mirrorCadence({ up: true, awake: true, errors: MAX_ERRORS }) }), { words: "The device stopped answering.", tone: "warn", drawn: true });
  assert.deepEqual(mirrorStatus({ ...live, cadence: mirrorCadence({ up: true, awake: true, errors: 2 }), inspecting: true, hinted: true }), { words: "the last frame did not arrive — trying again", tone: "warn", drawn: true }, "a frozen picture is said before the wand's hint, and always written");
  assert.equal(mirrorStatus({ ...live, cadence: mirrorCadence({ up: true, awake: false, errors: 0 }) }).words, "the window is hidden");
  // How to mark: read out when the wand comes on, and written under the picture
  // only where the tray below is not already saying it.
  assert.deepEqual(mirrorStatus({ ...live, inspecting: true }), { words: "Drag a rectangle, or click for the whole screen", tone: "quiet", drawn: true });
  assert.deepEqual(mirrorStatus({ ...live, inspecting: true, hinted: true }), { words: "Drag a rectangle, or click for the whole screen", tone: "quiet", drawn: false }, "said once on screen, not twice in two rows");
  // A mark waiting for its note is the note box's to say: it holds the keyboard.
  assert.equal(mirrorStatus({ ...live, inspecting: true, pending: true }), null, "nothing is said over a note being written");
  assert.equal(mirrorStatus({ ...live, inspecting: true, pending: true, taking: true }).words, "capturing the screen…");
});

test("a drag maps to device pixels through the picture's drawn box, clamped, and a click is no mark", () => {
  // A 1170×2532 screen drawn in a 400×800 element: scale 0.316, letterboxed left and right.
  const box = { clientWidth: 400, clientHeight: 800, naturalWidth: 1170, naturalHeight: 2532 };
  const drawn = drawnRect(box);
  assert.ok(Math.abs(drawn.scale - 800 / 2532) < 1e-9);
  assert.ok(drawn.left > 0 && drawn.top === 0, "letterboxed on the sides");
  const mark = markFromDrag({ x: drawn.left + 10, y: 20 }, { x: drawn.left + 60, y: 120 }, box);
  assert.deepEqual(mark, { x: Math.round(10 / drawn.scale), y: Math.round(20 / drawn.scale), width: Math.round(60 / drawn.scale) - Math.round(10 / drawn.scale), height: Math.round(120 / drawn.scale) - Math.round(20 / drawn.scale) });
  assert.equal(markFromDrag({ x: 100, y: 100 }, { x: 101, y: 101 }, box), null, "a click");
  const clamped = markFromDrag({ x: -50, y: -50 }, { x: 1000, y: 2000 }, box);
  assert.deepEqual(clamped, { x: 0, y: 0, width: 1170, height: 2532 }, "clamped to the screen");
  assert.equal(markFromDrag({ x: 0, y: 0 }, { x: 10, y: 10 }, { ...box, naturalWidth: 0 }), null, "no picture yet");
  // And back to a box over the element.
  const css = markCss({ x: 0, y: 0, width: 1170, height: 2532 }, box);
  assert.ok(Math.abs(css.left - drawn.left) < 1e-9 && css.top === 0 && Math.abs(css.height - 800) < 1e-9);
  assert.equal(markCss({ x: 1, y: 1, width: 1, height: 1 }, { ...box, clientWidth: 0 }), null);
});

test("the boot door says what to do for a simulator, an emulator and a phone — and offers no boot to one on its way up or not answering", () => {
  assert.deepEqual(bootDoorWords({ name: "iPhone 16", kind: "simulator", state: "shutdown" }).verb, "Boot");
  assert.equal(bootDoorWords({ name: "Pixel 8", kind: "emulator", state: "shutdown" }).verb, "Start");
  const phone = bootDoorWords({ name: "SM G991B", kind: "physical", state: "offline" });
  assert.equal(phone.verb, null);
  assert.ok(phone.title.endsWith("is offline") && phone.hint.includes("trust this computer"));
  assert.equal(bootDoorWords({ name: "SM G991B", kind: "physical", state: "offline" }, "boot").verb, null, "a phone is never booted");
  // Booting — pressed here, or seen in the list — is waited for, not pressed again.
  for (const coming of [bootDoorWords({ name: "iPhone 16", kind: "simulator", state: "shutdown" }, "boot"), bootDoorWords({ name: "iPhone 16", kind: "simulator", state: "booting" })]) {
    assert.deepEqual(coming, { title: "iPhone 16 is booting", hint: "Its screen appears here once it is up.", verb: null, waiting: true });
  }
  // An emulator adb sees and cannot talk to is not booted over by its serial.
  const stuck = bootDoorWords({ name: "Pixel 8", kind: "emulator", state: "offline" });
  assert.deepEqual({ title: stuck.title, verb: stuck.verb, waiting: stuck.waiting }, { title: "Pixel 8 is not answering", verb: null, waiting: false });
  assert.ok(stuck.hint.includes("still starting, or stuck"));
  assert.equal(bootDoorWords({ name: "iPhone 16", kind: "simulator", state: "shutdown" }).waiting, false);
});

test("the picture on screen is the last frame that arrived: the next one loads in the other picture, and a frame that fails takes nothing off the screen", () => {
  // Nothing asked, nothing drawn — a mirror that opens in a hidden window asks for no frame.
  assert.deepEqual(pictureSources(NO_PICTURES, null), [null, null]);
  assert.equal(shownPicture(NO_PICTURES), null);
  // The first frame is asked for out of sight: until it arrives there is no picture, never a broken one.
  assert.deepEqual(pictureSources(NO_PICTURES, "f1"), [null, "f1"]);
  assert.equal(shownPicture(NO_PICTURES), null);
  // It arrived: it is the one shown, and it is not asked for a second time.
  const one = frameArrived(NO_PICTURES, 1, "f1");
  assert.equal(shownPicture(one), "f1");
  assert.deepEqual(pictureSources(one, "f1"), [null, "f1"], "the frame on screen is not fetched again");
  // The next frame is asked of the other picture; the one shown keeps what it holds.
  assert.deepEqual(pictureSources(one, "f2"), ["f2", "f1"]);
  // It failed: nothing arrived, so the screen still shows the last frame — and the retry goes to the same picture.
  assert.equal(shownPicture(one), "f1", "a missed frame leaves the last one drawn");
  assert.deepEqual(pictureSources(one, "f3"), ["f3", "f1"]);
  const two = frameArrived(one, 0, "f3");
  assert.equal(shownPicture(two), "f3");
  assert.deepEqual(pictureSources(two, "f3"), ["f3", "f1"], "the picture that left the screen is not asked again for what it held");
  assert.deepEqual(pictureSources(two, "f4"), ["f3", "f4"]);
  // Paused — nothing new asked: both keep what they hold, so nothing is fetched.
  assert.deepEqual(pictureSources(two, null), ["f3", "f1"]);
  // A load reported by the picture on screen is not an arrival: it changes nothing.
  assert.equal(frameArrived(two, 0, "f9"), two);
  assert.ok(Object.isFrozen(NO_PICTURES) && Object.isFrozen(two), "a value, never edited in place");
});
