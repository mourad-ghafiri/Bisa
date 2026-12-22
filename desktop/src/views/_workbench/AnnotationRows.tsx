/**
 * The lines of an annotation tray (ide/03 §Annotate, ide/18): each
 * annotation as a numbered row — the element as an inspector names it, the
 * change wanted, × to drop it — the one line about the notes themselves
 * (kept with this page until the app quits; changed by clicking the element
 * again, `KEPT_NOTE`), and the one sentence a tray with nothing in it says.
 * A long note wraps to three lines and no further, so a tray of them never
 * pushes the page away; the whole of it is the row's tip. Shared by the checkout's tray (`AnnotationTray`) and the
 * screen's (`PaneAnnotationTray`), which differ only in where the chips go.
 */

import { ICON, Tooltip, cn } from "../../ui";
import { annotationLabel, removeAnnotation, staleWords } from "./annotationModel.mjs";
import type { AnnotationDraft } from "./annotationModel.mjs";
import { KEPT_NOTE } from "./trayClearModel.mjs";
import { t } from "../../i18n/l10n.mjs";

/** A tray row's × (an annotation's, a capture's): a 24px target around the small glyph, on rows a few pixels apart. */
export const DROP_BUTTON = "anim inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-text-dim hover:text-danger";

export function AnnotationRows({ draft, lost, onDraft }: { draft: AnnotationDraft; lost: readonly number[]; onDraft: (next: AnnotationDraft) => void }) {
  if (draft.annotations.length === 0) {
    return <p className="text-text-dim">{t("workbench-annotation-rows-point-element-page-say-what-should")}</p>;
  }
  return (
    <>
      <ul className="flex flex-col gap-1" aria-label={t("workbench-annotation-rows-annotated-elements")}>
        {draft.annotations.map((a, i) => {
          const stale = staleWords(lost, i + 1);
          return (
            <li key={a.id} className="group flex items-start gap-2">
              <span className="mt-1 inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-accent px-1 font-semibold text-accent-contrast">{i + 1}</span>
              <span className="min-w-0 flex-1 py-1">
                <Tooltip label={annotationLabel(i + 1, a)}>
                  <span className={cn("line-clamp-3 break-words", stale ? "text-text-dim" : "text-text")}>
                    <span className="font-mono text-text-dim">&lt;{a.tag}&gt;</span> {a.note}
                  </span>
                </Tooltip>
                {stale && <span className="block text-text-dim">{stale}</span>}
              </span>
              <Tooltip label={t("workbench-annotation-rows-drop-annotation")}>
                <button type="button" aria-label={t("workbench-annotation-rows-drop-annotation-2", { i: i + 1 })} className={DROP_BUTTON} onClick={() => onDraft(removeAnnotation(draft, a.id))}>
                  <ICON.close size={11} aria-hidden />
                </button>
              </Tooltip>
            </li>
          );
        })}
      </ul>
      <p className="text-text-dim">{KEPT_NOTE}</p>
    </>
  );
}
