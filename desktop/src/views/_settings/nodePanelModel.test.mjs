/**
 * Settings › Node: the facts its controls follow (`nodePanelModel.mjs`).
 *
 * Run with `node --test desktop/src/views/_settings/nodePanelModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { engineVerb, nodePlaces, restartDoor } from "./nodePanelModel.mjs";

test("the engine offers the one verb its state allows: Pause while it runs, Resume while it is paused", () => {
  assert.deepEqual(engineVerb(false, false), { verb: "pause", disabled: false, reason: null });
  assert.deepEqual(engineVerb(true, false), { verb: "resume", disabled: false, reason: null });
  assert.deepEqual(engineVerb(true, true), { verb: "resume", disabled: true, reason: null }, "a write on its way holds the verb, and needs no reason");
  for (const unknown of [null, undefined]) {
    assert.deepEqual(engineVerb(unknown, false), { verb: "pause", disabled: true, reason: "The node has not said whether the engine is running." });
  }
});

test("a restart is offered only where the app runs the node, and says why where it does not", () => {
  assert.deepEqual(restartDoor(true), { disabled: false, reason: null });
  assert.deepEqual(restartDoor(false), { disabled: true, reason: "Only the desktop app can restart the node." });
});

test("where the node is: its address, its data folder and its log folder, each with its name", () => {
  assert.deepEqual(nodePlaces(null), []);
  assert.deepEqual(nodePlaces(undefined), []);
  const info = { listen: "http://127.0.0.1:4141", socket: "/data/run/node.sock", data_dir: "/data", logs_dir: "/data/logs" };
  assert.deepEqual(nodePlaces(info), [
    { key: "address", label: "Address", value: "http://127.0.0.1:4141" },
    { key: "data", label: "Data folder", value: "/data" },
    { key: "logs", label: "Log folder", value: "/data/logs" },
  ]);
  assert.equal(nodePlaces({ ...info, listen: null })[0].value, "/data/run/node.sock", "a node that listens on no port is met at its socket");
  assert.deepEqual(nodePlaces({ listen: "", socket: "", data_dir: "/data", logs_dir: "" }).map((p) => p.key), ["data"], "a place the node did not name is not a row");
});

test("the panel draws what the model says: one engine verb, a reasoned restart, the doors of a node that is away, the places", () => {
  const panel = readFileSync(new URL("./NodePanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /const verb = engineVerb\(paused, busy\);/);
  assert.equal(panel.split("setPause(").length - 1, 1, "one verb, one door");
  assert.match(panel, /disabled=\{verb\.disabled\} disabledReason=\{verb\.reason \?\? undefined\}/);
  assert.match(panel, /const door = restartDoor\(inDesktopShell\(\)\);/);
  assert.match(panel, /disabled=\{door\.disabled\} disabledReason=\{door\.reason \?\? undefined\}/);
  assert.match(panel, /\{away \? <NodeDoors className="mt-2" \/> : /, "a node that does not answer is met with the doors every other place offers");
  assert.match(panel, /nodePlaces\(info\.data\)/);
  assert.doesNotMatch(panel, /function isTauri/, "the shell is asked through the one door");
});

test("Logging shows the log folder itself, not a chip that names it", () => {
  const panel = readFileSync(new URL("./LoggingPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /<CopyText value=\{logs\.data\.dir\} \/>/);
});
