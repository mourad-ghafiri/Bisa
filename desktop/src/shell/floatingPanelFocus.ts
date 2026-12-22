/**
 * The focus of a floating panel (Notes, Drawings): `floatingPanelModel`'s
 * rules applied to the page.
 *
 * The panel takes the focus when a person opens it and when its content
 * changes under them — on the element marked `data-panel-focus` (the list's
 * search box, a note's text), else on the panel itself — and gives it back
 * when it closes: to what held it before it opened, else to its dock.
 *
 * *Within* is whether the person's last place was in the panel, kept from
 * the page's own events rather than read at the moment of the change: by
 * then what held the focus is already gone from the document. A dialog or a
 * menu laid over the page does not count as a place — it gives the focus
 * back itself — so a change that went through a question (unsaved work, a
 * deletion) still knows where the person was, and waits for the question to
 * let go before it moves the focus.
 */

import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { panelFocus, panelFocusWait } from "./floatingPanelModel.mjs";
import type { Held } from "./floatingPanelModel.mjs";

/** What is laid over the page and gives the focus back itself. */
const LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"]';

function held(): Held {
  const at = document.activeElement;
  if (!at || at === document.body) return "nowhere";
  return at.closest(LAYER) ? "layer" : "elsewhere";
}

/**
 * @param open whether the panel is drawn
 * @param panel the panel's element
 * @param content what it shows — a note's or a drawing's id, `null` for the list
 * @param dock a selector for the dock that opens it, the focus's last resort
 */
export function useFloatingPanelFocus(open: boolean, panel: RefObject<HTMLElement | null>, content: string | null, dock: string): void {
  const was = useRef<boolean | null>(null);
  const within = useRef(false);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const seen = (e: Event) => {
      const at = e.target;
      if (!(at instanceof Element)) return;
      if (panel.current?.contains(at)) within.current = true;
      else if (!at.closest(LAYER)) within.current = false;
    };
    document.addEventListener("focusin", seen);
    document.addEventListener("pointerdown", seen, true);
    return () => {
      document.removeEventListener("focusin", seen);
      document.removeEventListener("pointerdown", seen, true);
    };
  }, [open, panel]);

  useLayoutEffect(() => {
    const opened = was.current === false && open;
    const move = panelFocus({ was: was.current, now: open, within: within.current, held: held() });
    was.current = open;
    if (!open) within.current = false;
    if (move === null) return;
    const enter = () => {
      const el = panel.current;
      (el?.querySelector<HTMLElement>("[data-panel-focus]") ?? el)?.focus({ preventScroll: true });
      within.current = true;
    };
    if (move === "in") {
      if (opened) {
        const at = document.activeElement;
        opener.current = at instanceof HTMLElement && at !== document.body ? at : null;
      }
      enter();
      return;
    }
    const back = () => {
      const to = opener.current?.isConnected ? opener.current : document.querySelector<HTMLElement>(dock);
      opener.current = null;
      to?.focus({ preventScroll: true });
    };
    if (move === "back") {
      back();
      return;
    }
    // The question the change went through still holds the focus: moved once it lets go.
    const go = open ? enter : back;
    let looks = 0;
    let frame = requestAnimationFrame(function look() {
      looks += 1;
      const next = panelFocusWait(held(), looks);
      if (next === "go") go();
      else if (next === "wait") frame = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, content, panel, dock]);
}
