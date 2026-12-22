/**
 * The Pet read-out's words. Run with `node --test desktop/src/shell/petOverlayModel.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { positionWords, returningPet, sizeWords, switchWords, titleWords } from "./petOverlayModel.mjs";

const pets = [
  { id: "bisa-pets.midnight-shipping.moonrice", displayName: "Moonrice" },
  { id: "bisa-pets.midnight-shipping.jolt", displayName: "Jolt" },
];

test("the title names the pet shown, or says it is put away", () => {
  assert.equal(titleWords(null, pets), "Pet · put away");
  assert.equal(titleWords("bisa-pets.midnight-shipping.jolt", pets), "Pet · Jolt");
  assert.equal(titleWords("gone", pets), "Pet · a pet", "a pet the list lost is still a pet");
});

test("the switch reads by its state and names the pet it brings", () => {
  assert.equal(switchWords(null, "Moonrice").label, "Show the pet");
  // It said Moonrice whichever pet was shown last, and the store brings the last one back.
  assert.equal(switchWords(null, "Jolt").hint, "Off. Turning this on shows Jolt; or pick another below.");
  assert.equal(switchWords(null, null).hint, "Off. No pet is installed.");
  assert.equal(switchWords(null).hint, switchWords(null, null).hint);
  assert.ok(switchWords("x", "Jolt").hint.startsWith("On."));
});

test("the pet the switch brings is the last one shown, else the default, and none while one shows", () => {
  const jolt = "bisa-pets.midnight-shipping.jolt";
  assert.equal(returningPet(null, pets, jolt)?.displayName, "Jolt");
  assert.equal(returningPet(null, pets, null)?.displayName, "Moonrice");
  assert.equal(returningPet(null, pets, "gone")?.displayName, "Moonrice", "a pet removed since is not promised");
  assert.equal(returningPet(jolt, pets, jolt), null, "a pet on screen is marked as showing, not as coming");
  assert.equal(returningPet(null, [], null), null);
});

test("the popover shows three rows whole, sizes only a pet that shows, and marks the tile the switch brings", async () => {
  const { readFileSync } = await import("node:fs");
  const overlay = readFileSync(new URL("./PetOverlay.tsx", import.meta.url), "utf8");
  // 256px cut the third row of nine about 25px short, the default pet's name among what was cut, with no cue that it scrolls.
  assert.ok(overlay.includes('className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto p-1"') && !overlay.includes("max-h-64"), "three rows of tiles fit; a fourth shows its top as the cue");
  // A dial that moves nothing was drawn disabled with no reason under "the pet on screen is the preview".
  assert.ok(overlay.includes("{active && (\n        <Slider") && !overlay.includes("disabled={!active}"), "Size only while a pet shows, as Settings draws it");
  for (const file of ["./PetOverlay.tsx", "../views/_settings/PetPanel.tsx"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.ok(source.includes("const returning = returningPet(active, pets, lastActive);"), `${file}: the model says which`);
    assert.ok(source.includes("switchWords(active, returning?.displayName)"), `${file}: the switch names it`);
    assert.ok(source.includes("returning={returning?.id === pet.id}"), `${file}: its tile is marked`);
  }
});

test("the size and the position are said in words", () => {
  assert.equal(sizeWords(100), "104 px tall — the pet on screen is the preview.");
  assert.equal(sizeWords(50), "52 px tall — the pet on screen is the preview.");
  assert.equal(positionWords(true), "Dragged from its corner.");
  assert.equal(positionWords(false), "In its corner.");
});
