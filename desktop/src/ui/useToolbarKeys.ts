/**
 * A toolbar's keyboard: **one tab stop**, ← → Home End between its controls
 * (the strip's own rule, `tabStripModel.nextStripIndex` — nothing wraps).
 *
 * A row of four glyph verbs on every message is four Tab stops a message; a
 * thread of thirty was a hundred and twenty before the composer. As a
 * toolbar the row is one stop, and the arrows walk it.
 *
 * The controls are whatever buttons the bar draws. Some are a primitive's own
 * trigger (a menu's, a popover's), which takes no `tabIndex` from its caller,
 * so the one stop is kept on the elements themselves, after every render. A
 * key pressed inside a panel one of them opened is not the bar's: the panel
 * is drawn elsewhere, and its element is none of the bar's controls.
 *
 * The same holds for a rail of rows that stands upright (`axis: "y"` —
 * Settings' fifty-one panels were fifty-one stops before a panel's first
 * control): ↑ ↓ walk it. A rail has a row it stands on (`home`, a selector —
 * the open panel's): the stop starts there, and returns there when the focus
 * leaves the rail, so Tab always lands on where the person is.
 */

import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { nextStripIndex } from "./tabStripModel.mjs";

export function useToolbarKeys<T extends HTMLElement>({ axis = "x", home }: { axis?: "x" | "y"; home?: string } = {}) {
  const ref = useRef<T | null>(null);
  /** The control that holds the tab stop: where the arrows last left it — or, while `null`, the bar's home. */
  const stop = useRef<number | null>(null);
  const controls = () => Array.from(ref.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? []);
  const keep = (all: HTMLElement[]) => {
    const start = home ? all.findIndex((el) => el.matches(home)) : 0;
    const at = Math.min(stop.current ?? Math.max(0, start), all.length - 1);
    all.forEach((el, i) => {
      el.tabIndex = i === at ? 0 : -1;
    });
  };
  useLayoutEffect(() => keep(controls()));
  const onKeyDown = (e: KeyboardEvent<T>) => {
    const all = controls();
    const next = nextStripIndex(e.key, all.indexOf(document.activeElement as HTMLElement), all.length, axis);
    if (next === null) return;
    e.preventDefault();
    stop.current = next;
    keep(all);
    all[next]?.focus();
  };
  /** The focus left a bar that has a home: the stop goes back there. */
  const onBlur = (e: FocusEvent<T>) => {
    if (!home || ref.current?.contains(e.relatedTarget)) return;
    stop.current = null;
    keep(controls());
  };
  return { ref, onKeyDown, onBlur };
}
