/**
 * Which Settings forms hold unsaved edits, for the screen to ask before the
 * address leaves the panel (`unsavedModel.mjs`). A form says so with
 * `useUnsavedForm(id, dirty)` while it is mounted; unmounting clears it, so
 * a panel that is gone never holds a move back. Nothing draws from this: it
 * is read at the moment of a move, by the router's guard.
 */

import { useEffect } from "react";
import { markForm } from "./unsavedModel.mjs";

let forms: ReadonlySet<string> = new Set();

/** The forms holding unsaved edits now. */
export function unsavedNow(): ReadonlySet<string> {
  return forms;
}

/** Forget every form's edits — the person chose to leave them. */
export function forgetUnsaved() {
  forms = new Set();
}

/** Mark the form `id` as holding unsaved edits while `dirty`, and clean once it unmounts. */
export function useUnsavedForm(id: string, dirty: boolean) {
  useEffect(() => {
    forms = markForm(forms, id, dirty);
  }, [id, dirty]);
  useEffect(
    () => () => {
      forms = markForm(forms, id, false);
    },
    [id],
  );
}
