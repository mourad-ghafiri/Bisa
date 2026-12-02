/**
 * The device list's rules (ide/19), with no React and no client in them —
 * `devicesStore.ts` hands in the node's doors. Four rules, each one a way
 * the list used to say something untrue:
 *
 * - **The list is followed while someone reads it, and read when someone
 *   starts.** The bus is followed once for every surface; the first surface
 *   in reads — nobody was following, so what is held may be from before a
 *   device booted or the switch was turned — and a later one reads only when
 *   nothing has answered yet or the last answer was a refusal.
 * - **A read asked for during a read is read again.** A burst of frames is
 *   still one request at a time, but an ask made while a read is out is
 *   answered by a read made after it — a boot that ends mid-read is never
 *   answered with the list taken before it.
 * - **A refusal is not a list.** *Off* empties the list and is not called
 *   read; a failure keeps the last list and says why; either is asked again
 *   by the next surface that starts reading, and leaves with the next answer.
 * - **One device takes one act at a time**, whichever surface asks: the busy
 *   device is in the state every surface draws, a second press is refused
 *   with what is under way, and an act answers only once the list has been
 *   read — so nothing flips back to *Boot* for a device that is up.
 *
 * Plain `.mjs`, so `node --test` reads it.
 */

/**
 * @typedef {import("../types").MobileDevice} Device
 * @typedef {import("../types").MobileDevelopmentProblem} Problem
 * @typedef {"boot" | "shutdown" | "show"} DeviceVerb
 * @typedef {{
 *   devices: readonly Device[],
 *   problems: readonly Problem[],
 *   read: boolean,
 *   settled: boolean,
 *   reading: boolean,
 *   refused: "off" | "failed" | null,
 *   error: string | null,
 *   busy: Readonly<Record<string, DeviceVerb>>,
 * }} DevicesState
 */

/** Nothing asked yet: no list, no refusal, nobody busy. */
export const EMPTY_DEVICES = Object.freeze({
  devices: Object.freeze([]),
  problems: Object.freeze([]),
  /** A list was answered — what is shown is the node's, not the start's. */
  read: false,
  /** The node has answered once, with a list or a refusal. */
  settled: false,
  /** A read is out. */
  reading: false,
  /** The last answer was a refusal: mobile development is off, or the read failed. */
  refused: null,
  /** The refusal's reason, for a person. */
  error: null,
  /** The act under way per device id — one at a time, for every surface. */
  busy: Object.freeze({}),
});

/** A second act asked of a device while one is under way; `verb` is the one under way. */
export class DeviceBusyError extends Error {
  /** @param {string} id @param {DeviceVerb} verb */
  constructor(id, verb) {
    // No words of its own: a surface says what is under way (`devicesModel.busyRefusal`).
    super();
    this.name = "DeviceBusyError";
    this.id = id;
    this.verb = verb;
  }
}

/**
 * Whether a surface that starts reading should ask: nothing answered yet,
 * or the last answer was a refusal — and no read is out already.
 * @param {DevicesState} state
 */
export function wantsRead(state) {
  return !state.reading && (!state.settled || state.refused !== null);
}

/**
 * The store: the state, its subscribers, the read and the acts.
 * @param {{
 *   list: () => Promise<{devices: Device[], problems?: Problem[] | null}>,
 *   act: (verb: DeviceVerb, id: string) => Promise<Device>,
 *   words: (error: unknown) => string,
 *   off: (error: unknown) => boolean,
 *   follow?: (changed: () => void) => () => void,
 * }} doors `words` the reason a person reads for a failed read; `off` whether a refusal says mobile development is off;
 *   `follow` listens for a change to the devices and answers the door it stops by
 */
export function createDevicesStore({ list, act, words, off, follow = () => () => {} }) {
  /** @type {DevicesState} */
  let state = EMPTY_DEVICES;
  const listeners = new Set();
  /** @type {Promise<void> | null} */
  let inflight = null;
  let dirty = false;

  const set = (next) => {
    state = next;
    for (const l of listeners) l();
  };

  const readOnce = async () => {
    try {
      const answer = await list();
      set({ ...state, devices: answer.devices, problems: answer.problems ?? [], read: true, settled: true, refused: null, error: null });
    } catch (e) {
      // Off: nothing is listed, and what was shown is not this machine's any more.
      if (off(e)) set({ ...state, devices: [], problems: [], read: false, settled: true, refused: "off", error: words(e) });
      else set({ ...state, settled: true, refused: "failed", error: words(e) });
    }
  };

  /** Read the list again. An ask made while a read is out is answered by the read made after it. */
  const refresh = () => {
    if (inflight) {
      dirty = true;
      return inflight;
    }
    set({ ...state, reading: true });
    inflight = (async () => {
      do {
        dirty = false;
        await readOnce();
      } while (dirty);
    })().finally(() => {
      inflight = null;
      set({ ...state, reading: false });
    });
    return inflight;
  };

  const free = (id) => {
    const { [id]: _done, ...busy } = state.busy;
    set({ ...state, busy });
  };

  /**
   * Boot a device, shut it down, or bring its window forward — one act per
   * device at a time. Answers the device it became, after the list was read.
   * @param {string} id @param {DeviceVerb} verb
   * @returns {Promise<Device>}
   */
  const run = async (id, verb) => {
    const under = state.busy[id];
    if (under) throw new DeviceBusyError(id, under);
    set({ ...state, busy: { ...state.busy, [id]: verb } });
    let after;
    try {
      after = await act(verb, id);
    } catch (e) {
      // Free at once — the person may ask again — and read: the device may be gone.
      free(id);
      void refresh();
      throw e;
    }
    // A window brought forward changes no list; a boot and a shutdown do.
    if (verb !== "show") await refresh();
    free(id);
    return after;
  };

  let surfaces = 0;
  /** @type {(() => void) | null} */
  let unfollow = null;

  /**
   * A surface starts reading the list; answers the door it leaves by. The
   * changes are followed once for all of them, and stopped when the last
   * one leaves.
   * @returns {() => void}
   */
  const attach = () => {
    const first = surfaces++ === 0;
    if (first) unfollow = follow(() => void refresh());
    // The first one in reads whatever is held: nobody was following.
    if (first || wantsRead(state)) void refresh();
    let left = false;
    return () => {
      if (left) return;
      left = true;
      if (--surfaces === 0) {
        unfollow?.();
        unfollow = null;
      }
    };
  };

  return {
    get: () => state,
    subscribe: (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    refresh,
    run,
    attach,
  };
}
