/**
 * The feed's keyboard: ↑ and ↓ between its rows.
 *
 * Tab still walks every control — a row's fold, its door — which in a feed
 * of two hundred rows is four hundred stops before the footer. The arrows go
 * a row at a time, from wherever the focus is in a row to the next row's
 * door, or to its fold when it opens nothing; a row with neither is passed
 * over. The window draws a slice, and the browser brings the row that takes
 * the focus into view, which draws the next slice: the arrows walk the
 * whole feed without knowing how long it is. Which key steps which way is
 * `pulseModel.rowStep`.
 */

import type { KeyboardEvent } from "react";
import { rowStep } from "./pulseModel.mjs";

export function onFeedKeys(e: KeyboardEvent<HTMLElement>): void {
  const step = rowStep(e.key, e.altKey || e.ctrlKey || e.metaKey || e.shiftKey);
  if (step === 0) return;
  const from = (e.target as HTMLElement).closest<HTMLElement>("[data-feed-row]");
  if (!from) return;
  const rows = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-feed-row]"));
  for (let i = rows.indexOf(from) + step; i >= 0 && i < rows.length; i += step) {
    const stop = rows[i]!.querySelector<HTMLElement>("[data-feed-door]") ?? rows[i]!.querySelector<HTMLElement>("button");
    if (!stop) continue;
    e.preventDefault();
    stop.focus();
    return;
  }
}
