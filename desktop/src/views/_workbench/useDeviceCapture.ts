/**
 * Marking a device's screen for an agent (ide/19): the wand's state, the
 * capture taken the moment a rectangle is drawn — the screen changes under
 * a running app, so the picture is the one the person marked — the note
 * asked for it, and the draft of captures kept per device for the session:
 * each with its picture and the path of the picture's named copy (what a
 * harness in a terminal opens), and with what the tray asks for — a change
 * or a review — which outlives the rows.
 * The rules are `captureModel.mjs`'s; this hook only holds and asks.
 *
 * What is being marked — the wand, and the mark waiting for its note — is
 * the session's too, under the tab's key: a tab shown again still has the
 * rectangle that was drawn and the picture taken for it. A second mark waits
 * for the first (`beginRefusal`): it never replaces a picture without a word
 * — the document says which, and puts the keyboard in the note.
 */

import { useEffect, useState } from "react";
import type { MobileDevelopmentShot } from "../../types";
import { sayFailure, useToast } from "../../ui";
import { takeDeviceShot } from "../../shell/deviceShots";
import { useSessionDraft } from "../_work/gitPanelStore";
import { EMPTY_CAPTURE_DRAFT, addCapture, beginRefusal, capturesKey, clearedDraft, pendingKey } from "./captureModel.mjs";
import type { CaptureDraft, Mark } from "./captureModel.mjs";
import { t } from "../../i18n/l10n.mjs";

export interface PendingCapture {
  readonly mark: Mark | null;
  readonly shot: MobileDevelopmentShot;
}

/** What is being marked on a device: the wand, and the mark waiting for its note. */
interface Marking {
  readonly inspecting: boolean;
  readonly pending: PendingCapture | null;
}
const IDLE: Marking = Object.freeze({ inspecting: false, pending: null });

export interface DeviceCapture {
  readonly inspecting: boolean;
  readonly setInspecting: (on: boolean) => void;
  /** A rectangle drawn and its picture taken, waiting for its note. */
  readonly pending: PendingCapture | null;
  /** The picture is being taken. */
  readonly taking: boolean;
  readonly draft: CaptureDraft;
  readonly setDraft: (next: CaptureDraft | ((prev: CaptureDraft) => CaptureDraft)) => void;
  /**
   * A rectangle was drawn (`null` for the whole screen): capture the screen
   * now, then ask for the note. Answers why it did not begin, or `null`.
   */
  readonly begin: (mark: Mark | null) => "down" | "taking" | "pending" | null;
  readonly add: (note: string) => void;
  readonly cancel: () => void;
  /** The captures left the tray — sent, attached or cleared. */
  readonly done: () => void;
}

export function useDeviceCapture({
  wid,
  tabKey,
  deviceId,
  label,
  up,
  settled,
}: {
  wid: string;
  /** The device's tab key — what the drafts are kept under, the same before and after a boot. */
  tabKey: string;
  /** The device's id as the node lists it now — what a capture is taken from. */
  deviceId: string;
  label: string;
  up: boolean;
  /** The device list has answered: `up` is the node's word, not the start's. */
  settled: boolean;
}): DeviceCapture {
  const toast = useToast();
  const scope = `workstream:${wid}`;
  const [marking, setMarking] = useSessionDraft<Marking>(pendingKey(scope, tabKey), IDLE);
  const [taking, setTaking] = useState(false);
  const [draft, setDraft] = useSessionDraft<CaptureDraft>(capturesKey(scope, tabKey), EMPTY_CAPTURE_DRAFT);
  const { inspecting, pending } = marking;

  // A device that went down has no screen to mark — once the list has said
  // so, never while it has not answered yet.
  useEffect(() => {
    if (settled && !up && (inspecting || pending)) setMarking(IDLE);
    // `setMarking` writes the session's store under this key; it is not state of this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, up, inspecting, pending]);

  const setInspecting = (on: boolean) => setMarking((was) => ({ ...was, inspecting: on }));
  const begin = (mark: Mark | null) => {
    const refusal = beginRefusal({ up, taking, pending: pending !== null });
    if (refusal) return refusal;
    setTaking(true);
    void takeDeviceShot(deviceId)
      .then((shot) => setMarking((was) => ({ ...was, pending: { mark, shot } })))
      .catch((e: unknown) => toast.error(sayFailure("devices", t("workbench-device-doc-could-not-capture"), e)))
      .finally(() => setTaking(false));
    return null;
  };
  const add = (note: string) => {
    if (!pending) return;
    const taken = pending;
    setDraft((prev) => addCapture(prev, { shot: taken.shot.attachment, path: taken.shot.path, mark: taken.mark, label, width: taken.shot.width ?? null, height: taken.shot.height ?? null }, note));
    setMarking((was) => ({ ...was, pending: null }));
  };
  const cancel = () => setMarking((was) => ({ ...was, pending: null }));
  const done = () => {
    // The rows and the words leave; what the person was asking for stays.
    setDraft((prev) => clearedDraft(prev));
    setMarking(IDLE);
  };

  return { inspecting, setInspecting, pending, taking, draft, setDraft, begin, add, cancel, done };
}
