/**
 * The device list's rules (ide/19): the list is followed while someone reads
 * it and read when someone starts, a read asked for during a read is read
 * again, a refusal is told apart from a list, and one device takes one act
 * at a time across every surface. Run with
 * `node --test desktop/src/shell/devicesStoreModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { DeviceBusyError, EMPTY_DEVICES, createDevicesStore, wantsRead } from "./devicesStoreModel.mjs";

const sim = (id, state) => ({ id, name: `iPhone ${id}`, platform: "ios", kind: "simulator", state, os: "iOS 18.2" });

/** A promise a test settles by hand, and the door that hands them out in order. */
function deferred() {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function rig() {
  const lists = [];
  const acts = [];
  /** The change listeners following now. */
  const following = new Set();
  const store = createDevicesStore({
    follow: (changed) => {
      following.add(changed);
      return () => following.delete(changed);
    },
    list: () => {
      const d = deferred();
      lists.push(d);
      return d.promise;
    },
    act: (verb, id) => {
      const d = deferred();
      acts.push({ verb, id, ...d });
      return d.promise;
    },
    words: (e) => `said: ${e.message}`,
    off: (e) => e.off === true,
  });
  return { store, lists, acts, following };
}

const off = () => Object.assign(new Error("mobile development is off"), { off: true });
const tick = () => new Promise((resolve) => setImmediate(resolve));

test("the list is read once and told to every surface, with what could not be asked beside it", async () => {
  const { store, lists } = rig();
  assert.deepEqual(store.get(), EMPTY_DEVICES);
  assert.ok(wantsRead(store.get()), "nothing has answered yet");
  let told = 0;
  const stop = store.subscribe(() => told++);
  const read = store.refresh();
  assert.equal(store.get().reading, true, "a read under way is said");
  assert.ok(!wantsRead(store.get()), "and not asked for twice");
  const problem = { platform: "android", error: "adb did not answer" };
  lists[0].resolve({ devices: [sim("A", "booted")], problems: [problem] });
  await read;
  assert.deepEqual(store.get(), { devices: [sim("A", "booted")], problems: [problem], read: true, settled: true, reading: false, refused: null, error: null, busy: {} });
  assert.ok(told >= 2, "the start and the answer are both told");
  assert.ok(!wantsRead(store.get()), "a list that was read is not read again by a surface that mounts");
  stop();
  const before = told;
  void store.refresh();
  assert.equal(told, before, "a surface that left hears nothing");
  lists[1].resolve({ devices: [] });
  await tick();
  assert.deepEqual(store.get().problems, [], "no problems said is none");
});

test("a read asked for during a read is read again: the answer is never one taken before the ask", async () => {
  const { store, lists } = rig();
  const first = store.refresh();
  // A boot ends while the first read is still out: its ask must not be answered by that read.
  const second = store.refresh();
  const third = store.refresh();
  assert.equal(lists.length, 1, "one request at a time");
  let settled = false;
  void second.then(() => (settled = true));
  lists[0].resolve({ devices: [sim("A", "shutdown")] });
  await tick();
  assert.equal(settled, false, "the ask made during the read waits for the read made after it");
  assert.equal(lists.length, 2, "and that read is made — once, for the whole burst");
  assert.equal(store.get().reading, true);
  lists[1].resolve({ devices: [sim("A", "booted")] });
  await Promise.all([first, second, third]);
  assert.equal(lists.length, 2);
  assert.equal(store.get().devices[0].state, "booted", "the later answer is the one kept");
  assert.equal(store.get().reading, false);
});

test("a refusal is not a list: off empties it, a failure keeps the last one, and either is read again when asked", async () => {
  const { store, lists } = rig();
  let read = store.refresh();
  lists[0].resolve({ devices: [sim("A", "booted")] });
  await read;
  // The node could not be reached: the last list stays, the reason is said.
  read = store.refresh();
  lists[1].reject(new Error("no answer"));
  await read;
  assert.deepEqual(
    { devices: store.get().devices.length, read: store.get().read, refused: store.get().refused, error: store.get().error },
    { devices: 1, read: true, refused: "failed", error: "said: no answer" },
  );
  assert.ok(wantsRead(store.get()), "a surface that starts reading asks again after a refusal");
  // Mobile development was turned off: nothing is listed, and the list is not called read.
  read = store.refresh();
  lists[2].reject(off());
  await read;
  assert.deepEqual(
    { devices: store.get().devices, read: store.get().read, settled: store.get().settled, refused: store.get().refused },
    { devices: [], read: false, settled: true, refused: "off" },
  );
  // Turned on again: the refusal leaves with the answer.
  read = store.refresh();
  lists[3].resolve({ devices: [sim("B", "shutdown")] });
  await read;
  assert.deepEqual({ refused: store.get().refused, error: store.get().error, read: store.get().read }, { refused: null, error: null, read: true });
});

test("one device takes one act at a time, whichever surface asks, and the list is read before the act answers", async () => {
  const { store, lists, acts } = rig();
  const booting = store.run("A", "boot");
  assert.deepEqual(store.get().busy, { A: "boot" }, "every surface sees the device is busy");
  await assert.rejects(store.run("A", "shutdown"), (e) => e instanceof DeviceBusyError && e.verb === "boot", "a second press is refused, and says what is under way");
  assert.equal(acts.length, 1, "the node was asked once");
  const other = store.run("B", "boot");
  assert.deepEqual(store.get().busy, { A: "boot", B: "boot" }, "another device is its own");
  let answered = false;
  void booting.then(() => (answered = true));
  acts[0].resolve(sim("A", "booted"));
  await tick();
  assert.equal(answered, false, "the act waits for the list");
  assert.equal(store.get().busy.A, "boot", "and the device stays busy until the list says where it stands");
  lists[0].resolve({ devices: [sim("A", "booted")] });
  assert.deepEqual(await booting, sim("A", "booted"), "the device it became");
  assert.deepEqual(store.get().busy, { B: "boot" });
  // B's boot ends while nothing is being read: one more read, then it answers.
  acts[1].resolve(sim("B", "booted"));
  await tick();
  lists[1].resolve({ devices: [sim("A", "booted"), sim("B", "booted")] });
  await other;
  assert.deepEqual(store.get().busy, {});
  assert.equal(store.get().devices.length, 2);
});

test("an act that failed frees the device at once, says why, and reads the list again", async () => {
  const { store, lists, acts } = rig();
  const shutting = store.run("A", "shutdown");
  acts[0].reject(new Error("no device A"));
  await assert.rejects(shutting, /no device A/, "the act's own failure, not the list's");
  assert.deepEqual(store.get().busy, {}, "free to be asked again");
  assert.equal(lists.length, 1, "the list is read again: the device may be gone");
  lists[0].resolve({ devices: [] });
  await tick();
  assert.equal(store.get().read, true);
});

test("bringing a window forward changes no list, so none is read — unless it failed", async () => {
  const { store, lists, acts } = rig();
  const shown = store.run("A", "show");
  assert.deepEqual(store.get().busy, { A: "show" });
  acts[0].resolve(sim("A", "booted"));
  await shown;
  assert.equal(lists.length, 0);
  assert.deepEqual(store.get().busy, {});
  const again = store.run("A", "show");
  acts[1].reject(new Error("gone"));
  await assert.rejects(again);
  assert.equal(lists.length, 1);
  lists[0].resolve({ devices: [] });
  await tick();
});

test("the list is followed while someone reads it, and read when someone starts: nothing held from before anybody looked is shown as now", async () => {
  const { store, lists, following } = rig();
  assert.equal(following.size, 0, "nobody reads the list: the bus is not followed");
  const leaveLauncher = store.attach();
  assert.equal(following.size, 1, "followed once");
  assert.equal(lists.length, 1, "and read");
  lists[0].resolve({ devices: [sim("A", "shutdown")] });
  await tick();
  // A second surface: the same following, and no second read of a list that is in hand.
  const leaveDocument = store.attach();
  assert.equal(following.size, 1, "one following for every surface");
  assert.equal(lists.length, 1, "a list in hand and followed is not read again");
  // A change on the bus is a read for all of them.
  for (const changed of following) changed();
  assert.equal(lists.length, 2);
  lists[1].resolve({ devices: [sim("A", "booted")] });
  await tick();
  assert.equal(store.get().devices[0].state, "booted");
  // One leaves: still followed. Leaving twice is leaving once.
  leaveDocument();
  leaveDocument();
  assert.equal(following.size, 1);
  leaveLauncher();
  assert.equal(following.size, 0, "the last one out stops the following");
  // Mobile development is turned off and on again while nobody looks: no frame reaches the store.
  // The surface that comes back reads — the list in hand is from before.
  const back = store.attach();
  assert.equal(lists.length, 3, "the first surface in reads, whatever is held");
  lists[2].resolve({ devices: [] });
  await tick();
  assert.deepEqual(store.get().devices, []);
  back();
});

test("a surface that starts after a refusal asks again, though the bus is already followed", async () => {
  const { store, lists } = rig();
  const first = store.attach();
  lists[0].reject(off());
  await tick();
  assert.equal(store.get().refused, "off");
  const second = store.attach();
  assert.equal(lists.length, 2, "the switch may have been turned on since");
  lists[1].resolve({ devices: [sim("A", "booted")] });
  await tick();
  assert.equal(store.get().refused, null);
  first();
  second();
});
