/**
 * Marking a device's screen for an agent (ide/19), as facts with no React
 * in them — the mirror's cousin of `annotationModel.mjs`. A person turns
 * the wand on, drags a rectangle over the mirror (or marks the whole
 * screen) and says what should change; the screen is captured at that
 * moment (`POST /mobile-development/devices/{id}/screenshot`, an attachment the node
 * holds) and each capture becomes a numbered badge over the mirror and a
 * line in the tray. The captures are a **draft of the session** on that one
 * device — nothing on disk, nothing on the node but the pictures. Sending
 * posts them as `capture` chips; attaching moves them to the Agent pane's
 * tray; either empties the draft.
 *
 * **What is asked is the draft's too** (`modeOf`): a *change* to the app,
 * kept or undone in the conversation — or a *review* of the screen as it
 * is, which edits nothing and leads with the UI/UX Designer when the
 * workspace has it. The whole request for either is worded here
 * (`captureAsk`); the tray draws and posts it.
 */

import { t } from "../../i18n/l10n.mjs";
import { sentWords } from "./editorAgentModel.mjs";

/**
 * @typedef {import("../../types").Mark} Mark
 * @typedef {import("../../types").AttachmentRef} AttachmentRef
 * @typedef {"change" | "review"} CaptureMode
 * @typedef {{id: number, mark: Mark | null, note: string, shot: AttachmentRef, path: string, label: string, width: number | null, height: number | null}} Capture
 * @typedef {{seq: number, captures: Capture[], message: string, mode?: CaptureMode}} CaptureDraft
 */

/**
 * The agent a review leads with when the workspace has it: the catalog's
 * UI/UX Designer — an installed entry's id is its slug (`catalog.rs`).
 */
export const UI_UX_DESIGNER = "ux-designer";

/** What a tray of captures can ask for, in the order the tray offers them. */
export const CAPTURE_MODES = Object.freeze(["change", "review"]);

/** No capture, no words, a change asked: what a device starts with. */
export const EMPTY_CAPTURE_DRAFT = Object.freeze({ seq: 1, captures: Object.freeze([]), message: "", mode: "change" });

/** What a draft asks for: a review when it says so, a change otherwise. @param {CaptureDraft | null | undefined} draft @returns {CaptureMode} */
export function modeOf(draft) {
  return draft?.mode === "review" ? "review" : "change";
}

/** Ask for something else; the captures and the words stay. @param {CaptureDraft} draft @param {string} mode @returns {CaptureDraft} */
export function setCaptureMode(draft, mode) {
  const next = mode === "review" ? "review" : "change";
  return modeOf(draft) === next ? draft : { ...draft, mode: next };
}

/**
 * The draft once its rows left the tray — sent, attached or cleared: no
 * capture, no words, and what the person was asking for kept, so a second
 * review does not begin as a change.
 * @param {CaptureDraft} draft
 * @returns {CaptureDraft}
 */
export function clearedDraft(draft) {
  return { ...EMPTY_CAPTURE_DRAFT, captures: [], mode: modeOf(draft) };
}

/**
 * Add a capture — the screen as it was, the rectangle drawn (none for the
 * whole screen), the note for it — with the path of the picture's named
 * copy, which is what a harness in a terminal opens. A note with no words
 * adds nothing.
 * @param {CaptureDraft} draft
 * @param {{shot: AttachmentRef, path: string, mark: Mark | null, label: string, width?: number | null, height?: number | null}} taken
 * @param {string} note
 * @returns {CaptureDraft}
 */
export function addCapture(draft, taken, note) {
  const words = String(note ?? "").trim();
  if (!words) return draft;
  const capture = { id: draft.seq, mark: taken.mark ?? null, note: words, shot: taken.shot, path: taken.path, label: taken.label, width: taken.width ?? null, height: taken.height ?? null };
  return { ...draft, seq: draft.seq + 1, captures: [...draft.captures, capture] };
}

/**
 * Whether a new mark may begin, and if not, why: the device is down, a
 * picture is being taken, or a mark is still waiting for its note — a
 * second drag never replaces the first without a word.
 * @param {{up: boolean, taking: boolean, pending: boolean}} facts
 * @returns {"down" | "taking" | "pending" | null}
 */
export function beginRefusal({ up, taking, pending }) {
  if (!up) return "down";
  if (taking) return "taking";
  if (pending) return "pending";
  return null;
}

/** Drop one capture; its id is never reused, and the numbers shown follow the list. @param {CaptureDraft} draft @param {number} id */
export function removeCapture(draft, id) {
  const captures = draft.captures.filter((c) => c.id !== id);
  return captures.length === draft.captures.length ? draft : { ...draft, captures };
}

/** @param {CaptureDraft} draft @param {string} message */
export function setCaptureMessage(draft, message) {
  return { ...draft, message };
}

/** A mark as a sentence names it. @param {Mark | null} mark */
export function markWords(mark) {
  if (!mark) return t("workbench-capture-whole-screen");
  return t("workbench-capture-mark-at", { x: mark.x, y: mark.y, width: mark.width, height: mark.height });
}

/**
 * The device wand's name, as a screen reader hears it: the act, and how many
 * captures wait when any do — the number drawn on the button is for the eye.
 * @param {number} count the captures waiting in the tray
 */
export function markWandName(count) {
  return count > 0 ? t("workbench-device-doc-mark-screen-agent-waiting", { count }) : t("workbench-device-doc-mark-screen-agent");
}

/** A capture's line in the tray: its number, where, what. @param {number} n @param {Capture} c */
export function captureLabel(n, c) {
  return t("workbench-capture-label", { n, where: markWords(c.mark), note: c.note });
}

/**
 * The chip a capture becomes: the device by id and name, the picture as the
 * node holds it, the rectangle in device pixels, the change wanted — what
 * the engine frames as `[capture]` and hands the agent as a file to read.
 * @param {string} device
 * @param {string} label
 * @param {AttachmentRef} shot
 * @param {Mark | null} mark
 * @param {string} note
 */
export function captureChip(device, label, shot, mark, note) {
  return { kind: "capture", device, label, shot, mark: mark ?? null, note };
}

/** @param {string} device @param {string} label @param {readonly Capture[]} captures */
export function captureChips(device, label, captures) {
  return captures.map((c) => captureChip(device, label, c.shot, c.mark, c.note));
}

/** What the edit is about, for the request's target. @param {number} count @param {string} label */
export function capturesTarget(count, label) {
  return count === 1 ? t("workbench-capture-marked-spot-screen", { label }) : t("workbench-capture-marked-spots-screen", { count, label });
}

/** The request's text: the person's words, then what the chips are. @param {string} words @param {number} count */
export function capturesContent(words, count) {
  const own = String(words ?? "").trim();
  const where =
    count === 1
      ? t("workbench-capture-captured-screen-attached-chip-device-picture")
      : t("workbench-capture-each-captured-screens-attached-chip-device", { count });
  return own ? `${own}\n\n${where}` : where;
}

/**
 * A mark over its picture, as shares of the picture's own size in percent —
 * what draws the rectangle on a picture shown at any size. `null` for the
 * whole screen and for a picture not measured yet.
 * @param {Mark | null | undefined} mark
 * @param {{width: number, height: number} | null | undefined} natural the picture's pixels
 * @returns {{left: number, top: number, width: number, height: number} | null}
 */
export function markBox(mark, natural) {
  if (!mark || !natural || !(natural.width > 0 && natural.height > 0)) return null;
  const share = (v, of) => Math.min(Math.max((v / of) * 100, 0), 100);
  const left = share(mark.x, natural.width);
  const top = share(mark.y, natural.height);
  return { left, top, width: Math.min(share(mark.width, natural.width), 100 - left), height: Math.min(share(mark.height, natural.height), 100 - top) };
}

/** A mode's word on its segment. @param {string} mode */
export function modeLabel(mode) {
  return mode === "review" ? t("workbench-capture-tray-mode-review") : t("workbench-capture-tray-mode-change");
}

/** What the note box asks of a mark: its name, and the question in its field. @param {string} mode @returns {{label: string, placeholder: string}} */
export function captureQuestion(mode) {
  return mode === "review"
    ? { label: t("workbench-capture-tray-what-look-at-here"), placeholder: t("workbench-capture-tray-what-look-at-here-2") }
    : { label: t("workbench-capture-tray-what-should-change-here"), placeholder: t("workbench-capture-tray-what-should-change-here-2") };
}

/** The one sentence a tray with nothing in it says. @param {string} mode */
export function captureEmptyWords(mode) {
  return mode === "review" ? t("workbench-capture-tray-drag-rectangle-over-screen-say-what-look-at") : t("workbench-capture-tray-drag-rectangle-over-screen-click-whole");
}

/**
 * The whole request a tray of captures sends an agent: the person's words,
 * what the chips are, then what is asked — the app's source changed, kept or
 * undone in the conversation; or the screen reviewed as a designer would,
 * with no file edited. A screen is never "edited directly in the file".
 * @param {string} mode
 * @param {string} words the person's own
 * @param {number} count
 * @param {string} label the device's name
 */
export function captureRequest(mode, words, count, label) {
  const target = capturesTarget(count, label);
  if (mode === "review") {
    const own = String(words ?? "").trim();
    const attached = count === 1 ? t("workbench-capture-review-captured-screen-attached-chip") : t("workbench-capture-review-each-captured-screens-attached-chip", { count });
    return t("workbench-capture-review-request", { lead: `${own ? `${own}\n\n` : ""}${attached}\n\n`, target });
  }
  return t("workbench-capture-change-request", { lead: `${capturesContent(words, count)}\n\n`, target });
}

/**
 * What the tray's Send asks, as the one value `ContextTray` posts
 * (`TrayAsk`): the message, the tooltip naming the agent, the toast, and the
 * agent the request leads with while the person picked none — the UI/UX
 * Designer for a review, nobody of its own for a change.
 * @param {{mode: string, message: string, count: number, label: string, noun: string}} input
 * @returns {import("./editorAgentModel.mjs").TrayAsk}
 */
export function captureAsk({ mode, message, count, label, noun }) {
  const review = mode === "review";
  return {
    kind: review ? "review" : "change",
    body: (agentId, chips) => ({ content: captureRequest(mode, message, count, label), mentions: [agentId], context: [...(chips ?? [])] }),
    hint: (chosen) =>
      review
        ? t("workbench-capture-tray-send-review-answers-conversation", { noun, chosen, label })
        : t("workbench-context-tray-send-edits-keep-undo-change-conversation", { noun, chosen, about: t("workbench-capture-tray-app", { label }) }),
    sent: (agentName) => (review ? t("workbench-capture-tray-asked-review-answer-comes-conversation", { agentName }) : sentWords("edit", agentName)),
    prefers: review ? UI_UX_DESIGNER : null,
  };
}

/** The session draft's key for a device in a scope. @param {string} scope @param {string} deviceId */
export function capturesKey(scope, deviceId) {
  return `${scope}|captures|${deviceId}`;
}

/** The session's key for the mark waiting for its note on a device — kept there, so a tab shown again still has it. @param {string} scope @param {string} deviceId */
export function pendingKey(scope, deviceId) {
  return `${scope}|capture-pending|${deviceId}`;
}
