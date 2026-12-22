/**
 * A text area as tall as what is written in it, up to the ceiling its own
 * `max-height` sets — past that it scrolls.
 *
 * A one-row box that never grew showed a five-line message as one line and
 * a sliver: nobody could read back what they were about to send. The height
 * is measured from nothing each time (`auto` first), so a deleted line is
 * given back; and again when the box's width changes, since a narrower pane
 * wraps the same words onto more lines.
 */

import { useLayoutEffect, type RefObject } from "react";

export function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    // Only a change of width re-wraps the words; the height is this hook's own doing.
    let width = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      fit();
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref, value]);
}
