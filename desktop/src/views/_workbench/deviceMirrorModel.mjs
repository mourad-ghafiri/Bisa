/**
 * The device mirror (ide/19): a `<img>` of the device's screen, read from
 * the node a few times a second while it is worth reading, and a rectangle
 * the person drags over it, mapped to the device's pixels. Facts with no
 * React in them: when to poll and how often, the one line the mirror says
 * about itself, how a drag becomes a mark and a mark a box to draw, and the
 * words of the door drawn while the device is not up. Plain `.mjs`, so
 * `node --test` reads it.
 */

import { t } from "../../i18n/l10n.mjs";

/** Between two frames while all is well: a few a second, never a video. */
export const FRAME_MS = 500;
/** After a frame failed: slower, so a device that is going down is not hammered. */
export const ERROR_MS = 2000;
/** Failures in a row before the mirror stops and says so. */
export const MAX_ERRORS = 5;
/** A mark smaller than this in device pixels is a click, not a rectangle. */
const MIN_MARK = 4;

/**
 * Whether to read a frame now, and how soon the next: only while the device
 * is up and the window is awake — a mirror nobody can see costs the device a
 * capture for nothing — and not after too many failures. The window being
 * **behind another is not a pause**: the app is touched in the Simulator or
 * emulator window, which takes the focus, and a mirror that froze there
 * froze exactly when it was being looked at.
 * @param {{up: boolean, awake: boolean, errors: number}} facts
 * @returns {{poll: boolean, every: number, reason: string | null, stopped: boolean}}
 *   `reason`: why what is on screen is not the device's screen right now, or `null` while frames arrive;
 *   `stopped`: the device stopped answering — the one pause a person can end by asking again
 */
export function mirrorCadence({ up, awake, errors }) {
  if (!up) return { poll: false, every: 0, reason: t("workbench-device-mirror-device-shut-down"), stopped: false };
  if (errors >= MAX_ERRORS) return { poll: false, every: 0, reason: t("workbench-device-mirror-device-stopped-answering-boot-again-check"), stopped: true };
  if (!awake) return { poll: false, every: 0, reason: t("workbench-device-mirror-window-hidden"), stopped: false };
  if (errors > 0) return { poll: true, every: ERROR_MS, reason: t("workbench-device-mirror-frame-missed-trying-again"), stopped: false };
  return { poll: true, every: FRAME_MS, reason: null, stopped: false };
}

/**
 * The one line the mirror says about itself, for the strip under the
 * picture and for a screen reader (a polite live region): a capture being
 * taken, why the picture is not the device's screen right now, or — with
 * the wand on — what a drag and a click do. `null` while the mirror is
 * simply live, and while a mark waits for its note: the note box holds the
 * keyboard and says what it asks. A press on the live picture (`touched`)
 * does nothing on the device — the mirror only watches — so for a moment
 * the line says that, and where the app is touched.
 *
 * `drawn` says whether the strip writes the words: how to mark is read out
 * when the wand comes on, and written only where the tray under the picture
 * is not already saying it (`hinted`) — one sentence, not two rows of it.
 * @param {{cadence: {reason: string | null, stopped: boolean}, taking: boolean, inspecting: boolean, pending: boolean, hinted?: boolean, touched?: boolean}} facts
 *   `pending`: a mark is waiting for its note; `hinted`: the tray below is saying how to mark; `touched`: the live picture was just pressed
 * @returns {{words: string, tone: "warn" | "quiet", drawn: boolean} | null}
 */
export function mirrorStatus({ cadence, taking, inspecting, pending, hinted = false, touched = false }) {
  if (taking) return { words: t("workbench-device-doc-capturing-screen"), tone: "quiet", drawn: true };
  if (cadence.stopped) return { words: t("workbench-device-doc-device-stopped-answering"), tone: "warn", drawn: true };
  if (cadence.reason) return { words: cadence.reason, tone: "warn", drawn: true };
  if (inspecting && pending) return null;
  if (inspecting) return { words: t("workbench-device-doc-drag-rectangle-click-whole-screen"), tone: "quiet", drawn: !hinted };
  if (touched) return { words: t("workbench-device-mirror-picture-touch-own-window"), tone: "quiet", drawn: true };
  return null;
}

/**
 * The two pictures a mirror swaps between. The one on screen (`front`) holds
 * the last frame that arrived and keeps it; the next frame is asked of the
 * other, out of sight, and takes the screen only once it has arrived. So a
 * frame that fails — a device that stopped answering, a node away for a
 * moment — takes nothing off the screen, and a mirror that pauses fetches
 * nothing: neither picture's address changes.
 * @typedef {{front: 0 | 1, held: readonly [string | null, string | null]}} MirrorPictures
 */
export const NO_PICTURES = Object.freeze({ front: /** @type {0 | 1} */ (0), held: Object.freeze(/** @type {[string | null, string | null]} */ ([null, null])) });

/** The frame on screen: the last one that arrived, or `null` before the first. @param {MirrorPictures} pictures */
export function shownPicture(pictures) {
  return pictures.held[pictures.front];
}

/**
 * What each picture asks for: the one on screen keeps the frame it holds;
 * the other asks for `asked` — unless that is the frame already on screen,
 * which is never fetched twice. `asked` is `null` before any frame is asked.
 * @param {MirrorPictures} pictures @param {string | null} asked
 * @returns {[string | null, string | null]}
 */
export function pictureSources(pictures, asked) {
  const back = pictures.front === 0 ? 1 : 0;
  const shown = shownPicture(pictures);
  /** @type {[string | null, string | null]} */
  const sources = [null, null];
  sources[pictures.front] = shown;
  sources[back] = asked !== null && asked !== shown ? asked : pictures.held[back];
  return sources;
}

/**
 * A frame arrived in a picture: it is the one on screen now. A load the
 * picture on screen reports is not an arrival, and changes nothing.
 * @param {MirrorPictures} pictures @param {0 | 1} slot @param {string} frame
 * @returns {MirrorPictures}
 */
export function frameArrived(pictures, slot, frame) {
  if (slot === pictures.front) return pictures;
  const held = /** @type {[string | null, string | null]} */ ([...pictures.held]);
  held[slot] = frame;
  return Object.freeze({ front: slot, held: Object.freeze(held) });
}

/**
 * Where the picture is drawn inside its element under `object-fit: contain`:
 * scaled to fit, centred, letterboxed on the longer side.
 * @param {{clientWidth: number, clientHeight: number, naturalWidth: number, naturalHeight: number}} box
 */
export function drawnRect(box) {
  const { clientWidth, clientHeight, naturalWidth, naturalHeight } = box;
  if (!(clientWidth > 0 && clientHeight > 0 && naturalWidth > 0 && naturalHeight > 0)) return null;
  const scale = Math.min(clientWidth / naturalWidth, clientHeight / naturalHeight);
  const width = naturalWidth * scale;
  const height = naturalHeight * scale;
  return { left: (clientWidth - width) / 2, top: (clientHeight - height) / 2, width, height, scale };
}

/**
 * A drag over the picture as a rectangle in device pixels, clamped to the
 * screen; `null` for a drag too small to be a rectangle — a click — or a
 * picture not drawn yet.
 * @param {{x: number, y: number}} start the pointer, relative to the element
 * @param {{x: number, y: number}} end
 * @param {{clientWidth: number, clientHeight: number, naturalWidth: number, naturalHeight: number}} box
 * @returns {{x: number, y: number, width: number, height: number} | null}
 */
export function markFromDrag(start, end, box) {
  const drawn = drawnRect(box);
  if (!drawn) return null;
  const clamp = (v, max) => Math.min(Math.max(v, 0), max);
  const toDevice = (p) => ({
    x: clamp(Math.round((p.x - drawn.left) / drawn.scale), box.naturalWidth),
    y: clamp(Math.round((p.y - drawn.top) / drawn.scale), box.naturalHeight),
  });
  const a = toDevice(start);
  const b = toDevice(end);
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const width = Math.abs(a.x - b.x);
  const height = Math.abs(a.y - b.y);
  if (width < MIN_MARK || height < MIN_MARK) return null;
  return { x, y, width, height };
}

/**
 * A mark as a box to draw over the element, in its pixels.
 * @param {{x: number, y: number, width: number, height: number}} mark
 * @param {{clientWidth: number, clientHeight: number, naturalWidth: number, naturalHeight: number}} box
 * @returns {{left: number, top: number, width: number, height: number} | null}
 */
export function markCss(mark, box) {
  const drawn = drawnRect(box);
  if (!drawn) return null;
  return {
    left: drawn.left + mark.x * drawn.scale,
    top: drawn.top + mark.y * drawn.scale,
    width: mark.width * drawn.scale,
    height: mark.height * drawn.scale,
  };
}

/**
 * The words of the door drawn where the mirror would be while the device
 * is not up: a phone to plug in and unlock; a simulator or an emulator on
 * its way up — booted from here or from anywhere else — which is waited
 * for, not booted twice; an emulator that is there and not answering, which
 * is not booted over; one that is shut down, with the verb that boots it.
 * @param {{name: string, kind: "simulator" | "emulator" | "physical", state: string}} device
 * @param {"boot" | "shutdown" | "show" | null} [busy] the act under way on it
 * @returns {{title: string, hint: string, verb: string | null, waiting: boolean}} `waiting`: nothing to press — it is coming up
 */
export function bootDoorWords(device, busy = null) {
  if (device.kind === "physical") {
    return { title: t("workbench-device-mirror-offline", { device: device.name }), hint: t("workbench-device-mirror-plug-unlock-trust-computer-mirror-follows"), verb: null, waiting: false };
  }
  if (busy === "boot" || device.state === "booting") {
    return { title: t("workbench-device-mirror-booting", { device: device.name }), hint: t("workbench-device-mirror-screen-appears-once-up"), verb: null, waiting: true };
  }
  if (device.state !== "shutdown") {
    return { title: t("workbench-device-mirror-not-answering", { device: device.name }), hint: t("workbench-devices-emulator-not-answering"), verb: null, waiting: false };
  }
  return { title: t("workbench-device-mirror-shut-down", { device: device.name }), hint: device.kind === "simulator" ? t("workbench-device-mirror-boot-simulator-see-screen-here-run") : t("workbench-device-mirror-start-emulator-see-screen-here-run"), verb: device.kind === "simulator" ? t("workbench-device-mirror-boot") : t("workbench-device-mirror-start"), waiting: false };
}
