/**
 * The tray under a device's mirror (ide/19): every capture as a numbered
 * line — its picture small, where on the screen, the note, × to drop it;
 * the line shows the picture whole (`CapturePreview`) — over the doors
 * every tray of chips has (`ContextTray`: Send to an agent, To a harness,
 * Attach to the Agent panel, Clear), and the note box a drawn rectangle
 * waits in.
 *
 * What the tray asks for stands before the message, both in sight:
 * **Change this** — the agent changes the app, and the change is kept or
 * undone in the conversation — or **Review this screen** — a design review
 * of the screen as it is, which leads with the UI/UX Designer when the
 * workspace has it and edits nothing. The choice is the draft's; the note's
 * question, the request, the agent it leads with and the words a harness
 * reads all follow it. The facts — the chips, the words, the request — are
 * `captureModel.mjs`'s; the words for a terminal are
 * `harnessHandoffModel.mjs`'s.
 */

import { useState } from "react";
import type { KeyboardEvent, Ref } from "react";
import { Button, ICON, SegmentedControl, TextInput, Tooltip, cn } from "../../ui";
import { CapturePreview, CaptureThumb } from "../_studio/CapturePreview";
import {
  CAPTURE_MODES,
  captureAsk,
  captureChips,
  captureEmptyWords,
  captureLabel,
  captureQuestion,
  modeLabel,
  modeOf,
  markWords,
  removeCapture,
  setCaptureMode,
  setCaptureMessage,
} from "./captureModel.mjs";
import type { CaptureDraft, CaptureMode, Mark } from "./captureModel.mjs";
import { ContextTray } from "./ContextTray";
import { DROP_BUTTON } from "./AnnotationRows";
import { captureHarnessWords } from "./harnessHandoffModel.mjs";
import { useTrayClear } from "./useTrayClear";
import { t } from "../../i18n/l10n.mjs";

export function CaptureTray({
  wid,
  pid,
  device,
  label,
  draft,
  onDraft,
  onDone,
}: {
  wid: string;
  pid: string | null;
  /** The device's id, as the node lists it. */
  device: string;
  /** The device's name — what the chips and the words call it. */
  label: string;
  draft: CaptureDraft;
  onDraft: (next: CaptureDraft) => void;
  onDone: () => void;
}) {
  const count = draft.captures.length;
  const chips = captureChips(device, label, draft.captures);
  const mode = modeOf(draft);
  const noun = t("workbench-capture-tray-captures");
  // Cleared at once; the toast's Undo puts the captures back — their pictures are the node's and were never dropped.
  const clear = useTrayClear("captures", count, draft, onDraft, onDone);
  return (
    <ContextTray
      wid={wid}
      pid={pid}
      chips={chips}
      count={count}
      message={draft.message}
      onMessage={(m) => onDraft(setCaptureMessage(draft, m))}
      ask={captureAsk({ mode, message: draft.message, count, label, noun })}
      noun={noun}
      title={t("workbench-capture-tray-title")}
      lead={
        <SegmentedControl<CaptureMode>
          size="sm"
          label={t("workbench-capture-tray-mode")}
          options={CAPTURE_MODES.map((id) => ({ id, label: modeLabel(id) }))}
          value={mode}
          onChange={(next) => onDraft(setCaptureMode(draft, next))}
        />
      }
      // A terminal reads a picture by its path: the rows as plain words, typed only where the person says.
      harness={{ words: () => captureHarnessWords({ mode, message: draft.message, device, label, captures: draft.captures }) }}
      rows={<CaptureRows draft={draft} mode={mode} onDraft={onDraft} />}
      onDone={onDone}
      onClear={clear}
    />
  );
}

/** The lines of a capture tray, and the one sentence a tray with nothing in it says. */
function CaptureRows({ draft, mode, onDraft }: { draft: CaptureDraft; mode: CaptureMode; onDraft: (next: CaptureDraft) => void }) {
  if (draft.captures.length === 0) {
    return <p className="text-text-dim">{captureEmptyWords(mode)}</p>;
  }
  return (
    <ul className="flex flex-col gap-1" aria-label={t("workbench-capture-tray-captured-spots")}>
      {draft.captures.map((c, i) => (
        <li key={c.id} className="group flex items-center gap-2">
          <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-accent px-1 font-semibold text-accent-contrast">{i + 1}</span>
          {/* The line is the door to its picture: the screen as it was when it was marked, which the mirror above no longer shows. */}
          <CapturePreview
            shot={c.shot}
            mark={c.mark}
            label={c.label}
            where={t("workbench-context-chips-capture-where", { where: markWords(c.mark), label: c.label })}
            note={c.note}
            trigger={
              <button type="button" title={t("workbench-capture-preview-show")} aria-label={captureLabel(i + 1, c)} className="anim flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-sm text-left hover:underline">
                <CaptureThumb sha256={c.shot.sha256} />
                <span className="min-w-0 truncate text-text">
                  <span className="font-mono text-text-dim">{markWords(c.mark)}</span> {c.note}
                </span>
              </button>
            }
          />
          <Tooltip label={t("workbench-capture-tray-drop-capture")}>
            <button type="button" aria-label={t("workbench-capture-tray-drop-capture-2", { i: i + 1 })} className={DROP_BUTTON} onClick={() => onDraft(removeCapture(draft, c.id))}>
              <ICON.close size={11} aria-hidden />
            </button>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}

/** The note a drawn rectangle waits for: Enter adds, Escape lets it go. Its question follows what the tray asks for. */
export function CaptureNoteBox({
  mark,
  label,
  mode,
  inputRef,
  onAdd,
  onClose,
}: {
  mark: Mark | null;
  label: string;
  /** What the tray asks for: a change's note says what should change, a review's what to look at. */
  mode: CaptureMode;
  /** The note's input — a second mark pressed meanwhile puts the keyboard back here. */
  inputRef?: Ref<HTMLInputElement>;
  onAdd: (note: string) => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState("");
  const words = note.trim();
  const question = captureQuestion(mode);
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && words) {
      e.preventDefault();
      onAdd(words);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };
  return (
    <div className={cn("flex shrink-0 flex-wrap items-center gap-2 border-t border-hairline px-3 py-2 text-2xs")} role="group" aria-label={question.label}>
      <span className="min-w-0 truncate text-text-dim">
        {label} · <span className="font-mono">{markWords(mark)}</span>
      </span>
      {/* The tray field's floor: in a narrow pane the note takes a line of its own and is never squeezed to a few letters. */}
      <TextInput ref={inputRef} autoFocus value={note} placeholder={question.placeholder} aria-label={question.label} className="min-w-40 flex-1 basis-40 text-2xs" onChange={(e) => setNote(e.target.value)} onKeyDown={key} />
      {/* The two answers wrap as one: Cancel is never left alone on a line. */}
      <span className="inline-flex items-center gap-2">
        <Button size="sm" variant="primary" disabled={!words} onClick={() => onAdd(words)}>{t("workbench-capture-tray-add")}</Button>
        <Button size="sm" variant="ghost" onClick={onClose}>{t("workbench-capture-tray-cancel")}</Button>
      </span>
    </div>
  );
}
