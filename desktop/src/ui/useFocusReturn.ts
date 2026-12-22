/**
 * A dialog's way back: what held the focus as it opened gets it again when
 * it leaves, by `focusReturnModel`'s rule.
 *
 * Both moments are Radix's own events. `remember` is called from
 * `onOpenAutoFocus`, which fires before the focus moves into the dialog;
 * `giveBack` is `onCloseAutoFocus`, the dialog's last word once it is out
 * of the document. Radix's own answer there is its trigger — and a dialog
 * opened by state has none.
 */

import { useLayoutEffect, useMemo, useRef } from "react";
import { givesFocusBack } from "./focusReturnModel.mjs";
import type { HeldAsItLeaves } from "./focusReturnModel.mjs";

export interface FocusReturn {
  /** The dialog's first word, before the focus moves in: remember what holds it. */
  readonly remember: () => void;
  /** The dialog's last word: give the focus back. */
  readonly giveBack: (e: Event) => void;
}

function heldAround(to: HTMLElement): HeldAsItLeaves {
  const at = document.activeElement;
  if (!at || at === document.body) return "nowhere";
  return at.contains(to) ? "around" : "elsewhere";
}

/** @param open whether the dialog is shown */
export function useFocusReturn(open: boolean): FocusReturn {
  const from = useRef<HTMLElement | null>(null);
  const shown = useRef(open);
  useLayoutEffect(() => {
    shown.current = open;
    return () => {
      shown.current = false;
    };
  }, [open]);
  return useMemo(
    () => ({
      remember: () => {
        const at = document.activeElement;
        from.current = at instanceof HTMLElement && at !== document.body ? at : null;
      },
      giveBack: (e) => {
        // Radix would turn to its trigger, and there is none.
        e.preventDefault();
        // Development mounts every effect twice: that first unmount is not the dialog leaving.
        if (shown.current) return;
        const to = from.current;
        from.current = null;
        if (!to) return;
        const held = heldAround(to);
        if (givesFocusBack({ connected: to.isConnected, held })) to.focus();
      },
    }),
    [],
  );
}
