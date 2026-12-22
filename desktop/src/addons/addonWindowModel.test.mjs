import test from "node:test";
import assert from "node:assert/strict";
import { BAR_HEIGHT, BOTTOM_BAND, BOTTOM_RIGHT_CLEARANCE, CASCADE, DEFAULT_MIN, EDGE, TILE_GAP, VIEWPORT_MARGIN, boxHeight, firstPlaces, clampSize, defaultPlacement, hiddenByLayer, placementAfterResize, sizeBounds, sizeFrom, windowPrefFrom } from "./addonWindowModel.mjs";

const viewport = { width: 1200, height: 800, top: 40 };
const manifest = { width: 200, height: 120, min_width: 120, min_height: 80, max_width: 400, max_height: 300 };

test("bounds are the manifest's, kept inside the window", () => {
  assert.deepEqual(sizeBounds(manifest, viewport), { minWidth: 120, minHeight: 80, maxWidth: 400, maxHeight: 300 });
  const open = sizeBounds({ width: 200, height: 120 }, viewport);
  assert.deepEqual(open, { minWidth: DEFAULT_MIN.width, minHeight: DEFAULT_MIN.height, maxWidth: 1200 - 2 * VIEWPORT_MARGIN, maxHeight: 800 - 40 - 2 * VIEWPORT_MARGIN });
  const tiny = sizeBounds(manifest, { width: 300, height: 200, top: 40 });
  assert.equal(tiny.maxWidth, 300 - 32, "never wider than the window");
  assert.ok(tiny.minWidth <= tiny.maxWidth && tiny.minHeight <= tiny.maxHeight, "the bounds stay ordered");
});

test("a size is clamped and a corner drag lands inside the bounds", () => {
  const b = sizeBounds(manifest, viewport);
  assert.deepEqual(clampSize({ width: 50, height: 5000 }, b), { width: 120, height: 300 });
  assert.deepEqual(clampSize({ width: NaN, height: "x" }, b), { width: 120, height: 80 });
  assert.deepEqual(sizeFrom({ width: 200, height: 120 }, 50, -10, b), { width: 250, height: 110 });
  assert.deepEqual(sizeFrom({ width: 200, height: 120 }, 900, 900, b), { width: 400, height: 300 });
});

test("a resize keeps the corner the person did not touch", () => {
  const right = { h: "right", x: 100, v: "bottom", y: 40 };
  assert.deepEqual(placementAfterResize(right, { width: 200, height: 120 }, { width: 260, height: 150 }), { h: "right", x: 40, v: "bottom", y: 10 });
  assert.deepEqual(placementAfterResize(right, { width: 200, height: 120 }, { width: 400, height: 400 }), { h: "right", x: 0, v: "bottom", y: 0 }, "never past the edge");
  const left = { h: "left", x: 24, v: "top", y: 60 };
  assert.deepEqual(placementAfterResize(left, { width: 200, height: 120 }, { width: 260, height: 150 }), left, "a top-left window grows away from its anchors");
});

test("windows open in their corner, stepped by more than a bar, and clear of the docks and the pet", () => {
  assert.deepEqual(defaultPlacement("top_left", 0), { h: "left", x: EDGE, v: "top", y: EDGE });
  assert.deepEqual(defaultPlacement("top_right", 2), { h: "right", x: EDGE + 2 * CASCADE, v: "top", y: EDGE + 2 * CASCADE });
  assert.deepEqual(defaultPlacement("bottom_left", 1), { h: "left", x: EDGE + CASCADE, v: "bottom", y: BOTTOM_BAND + CASCADE });
  assert.deepEqual(defaultPlacement("bottom_right", 0), { h: "right", x: BOTTOM_RIGHT_CLEARANCE, v: "bottom", y: BOTTOM_BAND });
  // The step was 16 px under a 24 px bar: each window hid the title, the grip and most of the close of the one beneath.
  assert.equal(CASCADE, BAR_HEIGHT + 4, "a stepped window leaves the whole bar of the one beneath, and air");
  assert.equal(BAR_HEIGHT, 28, "a bar tall enough for a 24 px close");
  assert.equal(BOTTOM_RIGHT_CLEARANCE, 252, "past the pet's reach, which the 160 it was fell 32 px short of");
  // A window that opens at the bottom opens above where a person answers: the footer and a pinned composer with its address tray
  // stand in the window's last 124 px, and the first place used to be 24 px up — on the Inbox's Reply field and its Send.
  assert.ok(BOTTOM_BAND >= 124 + 8, "clear of the composer's band, with the docks' own air");
  assert.equal(BOTTOM_BAND % 4, 0, "on the spacing grid");
  assert.equal(defaultPlacement("top_right", 0).y, EDGE, "a top corner has no such band");
  assert.deepEqual(defaultPlacement(undefined, 0), defaultPlacement("bottom_right", 0), "the manifest's default corner");
  const places = new Set([0, 1, 2, 3, 4, 5].map((i) => JSON.stringify(defaultPlacement("top_left", i))));
  assert.equal(places.size, 6, "six windows, six places");
});

test("a window hides only while it meets a showing browser layer", () => {
  const box = { left: 100, top: 100 };
  const size = { width: 200, height: 120 };
  const browser = { visible: true, layer: "browser", rect: { left: 150, top: 150, width: 600, height: 400 } };
  assert.equal(hiddenByLayer(box, size, [browser]), true);
  assert.equal(hiddenByLayer({ left: 900, top: 100 }, size, [browser]), false, "beside it");
  assert.equal(hiddenByLayer(box, size, [{ ...browser, layer: "terminal" }]), false, "the terminal layer is not a page");
  assert.equal(hiddenByLayer(box, size, [{ ...browser, visible: false }]), false);
  assert.equal(hiddenByLayer(box, size, [{ ...browser, rect: null }]), false);
  assert.equal(hiddenByLayer(box, size, []), false);
  assert.equal(hiddenByLayer(box, size, [browser], true), false, "never hidden where the platform cuts around it: it shows over the live page");
});

test("a stored preference is judged half by half", () => {
  const b = sizeBounds(manifest, viewport);
  const fallback = defaultPlacement("bottom_right", 0);
  const opening = { width: 200, height: 120 };
  assert.deepEqual(windowPrefFrom(null, opening, fallback, b), { dock: fallback, size: opening });
  assert.deepEqual(windowPrefFrom("{ not json", opening, fallback, b), { dock: fallback, size: opening });
  const stored = JSON.stringify({ dock: { h: "left", x: 10, v: "top", y: 50 }, size: { width: 300, height: 5000 } });
  assert.deepEqual(windowPrefFrom(stored, opening, fallback, b), { dock: { h: "left", x: 10, v: "top", y: 50 }, size: { width: 300, height: 300 } });
  const badDock = JSON.stringify({ dock: { h: "middle", x: -1 }, size: { width: 250, height: 100 } });
  assert.deepEqual(windowPrefFrom(badDock, opening, fallback, b), { dock: fallback, size: { width: 250, height: 100 } });
});

test("a window that leaves gives back every count it holds, and a page loaded afresh wears no title of the last one's", async () => {
  const { readFileSync } = await import("node:fs");
  const win = readFileSync(new URL("./AddonWindow.tsx", import.meta.url), "utf8");
  const leave = win.slice(win.indexOf("if (shielding.current) onShield(false);"), win.indexOf("const under = hiddenByLayer("));
  assert.ok(leave.includes("if (resizing.current) onShield(false);"), "a resize's count is given back at unmount, as a drag's is — a leaked count shields every frame for good");
  assert.ok(win.includes("useEffect(() => setTitle(null), [frameKey]);"), "the bar's title is reset with the frame");
});

test("two sizes are the same size when both edges are", async () => {
  const { sameSize } = await import("./addonWindowModel.mjs");
  assert.equal(sameSize({ width: 200, height: 120 }, { width: 200, height: 120 }), true);
  assert.equal(sameSize({ width: 200, height: 120 }, { width: 201, height: 120 }), false);
  assert.equal(sameSize({ width: 200, height: 120 }, { width: 200, height: 121 }), false);
});

test("an arrow key is a step: eight pixels, thirty-two with Shift, and nothing for any other key", async () => {
  const { keyStep } = await import("./addonWindowModel.mjs");
  assert.deepEqual(keyStep("ArrowLeft", false), { dx: -8, dy: 0 });
  assert.deepEqual(keyStep("ArrowRight", false), { dx: 8, dy: 0 });
  assert.deepEqual(keyStep("ArrowUp", true), { dx: 0, dy: -32 });
  assert.deepEqual(keyStep("ArrowDown", true), { dx: 0, dy: 32 });
  assert.equal(keyStep("Enter", false), null);
  assert.equal(keyStep("a", true), null);
});

test("first places stand side by side while the window has room, then a row further in, and step only when neither is left", () => {
  const win = (id, width, height = 200, dock = "bottom_right") => ({ id, dock, width, height });
  const wide = { width: 1440, height: 900, top: 40 };
  const three = firstPlaces([win("clock", 240), win("pomodoro", 320), win("sticky", 200)], wide);
  assert.deepEqual(three.get("clock"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE, v: "bottom", y: BOTTOM_BAND });
  assert.deepEqual(three.get("pomodoro"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE + 240 + TILE_GAP, v: "bottom", y: BOTTOM_BAND });
  assert.deepEqual(three.get("sticky"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE + 240 + TILE_GAP + 320 + TILE_GAP, v: "bottom", y: BOTTOM_BAND }, "nothing stands on anything");

  // By id, whatever order the list came in: a re-read of the list moves nobody.
  const shuffled = firstPlaces([win("sticky", 200), win("clock", 240), win("pomodoro", 320)], wide);
  assert.deepEqual([...shuffled], [...three].sort(([a], [b]) => a.localeCompare(b)).map(([id]) => [id, three.get(id)]));

  // At 1024 the third no longer fits beside the two: it starts a row above them, clear of the tallest
  // beneath it. A step onto the first window hid a frameless one whole.
  const narrow = { width: 1024, height: 768, top: 40 };
  const rows = firstPlaces([win("clock", 240, 240), win("pomodoro", 320, 180), win("sticky", 200), win("tally", 100, 120), win("zen", 100, 300)], narrow);
  assert.deepEqual(rows.get("pomodoro"), three.get("pomodoro"), "what fits stands where it stood");
  const above = BOTTOM_BAND + 240 + TILE_GAP;
  assert.deepEqual(rows.get("sticky"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE, v: "bottom", y: above }, "a second row, above the tallest of the first");
  assert.deepEqual(rows.get("tally"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE + 240 + TILE_GAP + 320 + TILE_GAP, v: "bottom", y: BOTTOM_BAND }, "a narrower one after it still takes the room that is left beneath");
  assert.ok(BOTTOM_RIGHT_CLEARANCE + 240 + TILE_GAP + 320 + TILE_GAP + 100 + VIEWPORT_MARGIN <= narrow.width);
  assert.deepEqual(rows.get("zen"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE + 200 + TILE_GAP, v: "bottom", y: above }, "the next takes the row that has room");

  // A window taller than a row that already has one above it would reach into that one: it joins the last row.
  const tall = firstPlaces([win("a", 240, 100), win("b", 320, 100), win("c", 500, 100), win("d", 100, 300)], narrow);
  assert.deepEqual(tall.get("c"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE, v: "bottom", y: BOTTOM_BAND + 100 + TILE_GAP });
  assert.ok(BOTTOM_RIGHT_CLEARANCE + 240 + TILE_GAP + 320 + TILE_GAP + 100 + VIEWPORT_MARGIN <= narrow.width, "it would have fitted beside the first two");
  assert.deepEqual(tall.get("d"), { h: "right", x: BOTTOM_RIGHT_CLEARANCE + 500 + TILE_GAP, v: "bottom", y: BOTTOM_BAND + 100 + TILE_GAP });

  // No room beside and none above: only then a window steps in from the corner, a bar and air — and the next a step further.
  const low = { width: 1024, height: 500, top: 40 };
  const stepped = firstPlaces([win("a", 240, 240), win("b", 900, 240), win("c", 900, 240)], low);
  assert.deepEqual(stepped.get("a"), defaultPlacement("bottom_right", 0));
  assert.deepEqual(stepped.get("b"), defaultPlacement("bottom_right", 1));
  assert.deepEqual(stepped.get("c"), defaultPlacement("bottom_right", 2));

  // Each corner has rows of its own, and a window wider than the room still opens in its corner.
  const corners = firstPlaces([win("a", 300, 200, "top_left"), win("b", 300, 200, "top_left"), win("c", 300, 200, "top_right"), win("d", 5000, 200, "bottom_left"), win("e", 200, 200, undefined)], wide);
  assert.deepEqual(corners.get("a"), { h: "left", x: EDGE, v: "top", y: EDGE });
  assert.deepEqual(corners.get("b"), { h: "left", x: EDGE + 300 + TILE_GAP, v: "top", y: EDGE });
  assert.deepEqual(corners.get("c"), { h: "right", x: EDGE, v: "top", y: EDGE });
  assert.deepEqual(corners.get("d"), { h: "left", x: EDGE, v: "bottom", y: BOTTOM_BAND }, "the first of a corner takes the corner");
  assert.deepEqual(corners.get("e"), defaultPlacement("bottom_right", 0), "the manifest's default corner");

  // A top corner's second row goes down, measured from where the first is painted: under the chrome, which is taller than the corner's edge.
  const slim = { width: 700, height: 900, top: 40 };
  const down = firstPlaces([win("a", 300, 200, "top_left"), win("b", 300, 200, "top_left"), win("c", 300, 200, "top_left")], slim);
  assert.deepEqual(down.get("b"), { h: "left", x: EDGE + 300 + TILE_GAP, v: "top", y: EDGE });
  assert.deepEqual(down.get("c"), { h: "left", x: EDGE, v: "top", y: slim.top + 200 + TILE_GAP });
  assert.ok(slim.top > EDGE);
  // And it stays above the band where a person answers: with no room for that, it steps.
  const squat = firstPlaces([win("a", 300, 200, "top_left"), win("b", 300, 200, "top_left"), win("c", 300, 200, "top_left")], { ...slim, height: 560 });
  assert.deepEqual(squat.get("c"), defaultPlacement("top_left", 1));
  assert.equal(firstPlaces([], wide).size, 0);
});

test("a window's whole box is its page and, when it wears one, its bar", () => {
  assert.equal(boxHeight(160, "bar"), 160 + BAR_HEIGHT);
  assert.equal(boxHeight(160, "none"), 160, "a frameless window is its page alone");
});
