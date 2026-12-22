/**
 * A tray's *Clear* (ide/03 §Annotate, ide/18, ide/19): the rows go at once,
 * and the toast that says what went carries **Undo**, which puts the very
 * draft back — rows, words and all (The Irreversible Asks Rule: what can be
 * undone goes at once, and is never asked about). The draft is written back
 * under the key it was cleared from, so an Undo pressed after the tab moved
 * on restores the page it was cleared on, not the one now showing. The words
 * are `trayClearModel.mjs`'s.
 */

import { useToast } from "../../ui";
import { TRAY_UNDO, clearedWords } from "./trayClearModel.mjs";
import type { TrayKind } from "./trayClearModel.mjs";

export function useTrayClear<D>(kind: TrayKind, count: number, draft: D, onDraft: (next: D) => void, onDone: () => void): () => void {
  const toast = useToast();
  return () => {
    if (count === 0) return;
    const kept = draft;
    onDone();
    toast.ok(clearedWords(kind, count), { action: { label: TRAY_UNDO, onClick: () => onDraft(kept) } });
  };
}
