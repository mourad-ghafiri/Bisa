// Run with `node --test desktop/src/ui/firstPlacesModel.test.mjs`.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { spriteBox } from "../pet/petModel.mjs";
import { BOTTOM_RIGHT_REACH, FIRST_GAP, FIRST_PLACES, FIRST_ROW } from "./firstPlacesModel.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the bottom row stands side by side: notes, drawings, the pet, and nothing on anything", () => {
  assert.deepEqual(FIRST_PLACES.notes, { h: "right", x: 24, v: "bottom", y: 24 });
  assert.deepEqual(FIRST_PLACES.draw, { h: "right", x: 84, v: "bottom", y: 24 });
  // The pet stood at 96: on three quarters of the drawings dock, which is drawn above it and took its clicks.
  assert.deepEqual(FIRST_PLACES.pet, { h: "right", x: 144, v: "bottom", y: 24 });
  let edge = 0;
  for (const item of FIRST_ROW) {
    const place = FIRST_PLACES[item.id];
    assert.ok(place.x >= edge, `${item.id} starts past what stands before it`);
    edge = place.x + item.width + FIRST_GAP;
  }
  assert.equal(BOTTOM_RIGHT_REACH, edge, "the row's reach is where its last thing ends, with the row's own air");
  assert.equal(BOTTOM_RIGHT_REACH, 252);
  assert.ok(Object.isFrozen(FIRST_PLACES) && Object.isFrozen(FIRST_PLACES.pet), "a store reads its place, it never moves the table's");
});

test("the row's widths are their owners' own numbers", () => {
  const dock = Number(/export const DOCK_SIZE = (\d+);/.exec(read("./Dock.tsx"))[1]);
  assert.equal(FIRST_ROW.find((item) => item.id === "notes").width, dock);
  assert.equal(FIRST_ROW.find((item) => item.id === "draw").width, dock);
  assert.equal(FIRST_ROW.find((item) => item.id === "pet").width, spriteBox(0, 0).width, "the pet's cell at its default size");
});

test("the three stores and the addon windows read the one table", () => {
  assert.ok(read("../notes/notesStore.ts").includes("const DEFAULT_DOCK: Placement = FIRST_PLACES.notes;"));
  assert.ok(read("../draw/drawStore.ts").includes("const DEFAULT_DOCK: Placement = FIRST_PLACES.draw;"));
  assert.ok(read("../pet/petStore.ts").includes("const DEFAULT_DOCK: Placement = FIRST_PLACES.pet;"));
  assert.ok(read("../addons/addonWindowModel.mjs").includes("export const BOTTOM_RIGHT_CLEARANCE = BOTTOM_RIGHT_REACH;"));
});
