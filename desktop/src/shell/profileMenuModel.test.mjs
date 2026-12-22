import { strict as assert } from "node:assert";
import { test } from "node:test";

import { PROFILE_ITEMS, profileItems } from "./profileMenuModel.mjs";

test("the profile menu keeps what needs no node: only Identity waits for the workspace", () => {
  assert.deepEqual([...PROFILE_ITEMS], ["identity", "settings", "update", "about"]);
  assert.deepEqual(profileItems(true), ["identity", "settings", "update", "about"]);
  // The node away, or not yet answered: Settings, Update and About are the app's own, so the menu never shuts.
  assert.deepEqual(profileItems(false), ["settings", "update", "about"]);
});
