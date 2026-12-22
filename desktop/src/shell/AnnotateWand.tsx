/**
 * The wand (ide/03 §Annotate, ide/18): *Annotate the page for an agent* —
 * one button wherever a page is annotated, the rendered file's bar and a
 * page tab's bar. On, it is pressed (`aria-pressed`, which the kit draws on
 * the neutral `selected` ground: a mode, not a summons). Held, it stays in
 * the Tab order and says its reason alone (the kit's `disabledReason`).
 * The annotations waiting are counted twice, once for each reader: a
 * number at the button's corner for the eye, in the accent the page's own
 * badges wear (`WandCount`, the device wand's too), and in the button's
 * name for a screen reader (`wandName`). The words are
 * `browserChromeModel.mjs`'s; this file draws.
 */

import { Button, ICON, Tooltip } from "../ui";
import { wandName, wandWords } from "./browserChromeModel.mjs";

/** How many wait, at a wand's corner — for the eye; the wand's name says it in words. The wand is `relative`. */
export function WandCount({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span aria-hidden className="tnum absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-3xs font-semibold text-accent-contrast">
      {n}
    </span>
  );
}

export function AnnotateWand({
  inspecting,
  count,
  held = null,
  glyph = 14,
  onToggle,
}: {
  /** The wand is on: the pointer picks elements. */
  inspecting: boolean;
  /** The annotations waiting in the tray. */
  count: number;
  /** Why the page cannot be annotated, or `null` while it can. */
  held?: string | null;
  /** The glyph's size, to sit with its bar's others. */
  glyph?: number;
  onToggle: () => void;
}) {
  return (
    <Tooltip label={wandWords(inspecting)} active={held === null}>
      <Button size="icon" variant="ghost" className="relative h-7 w-7" aria-pressed={inspecting} aria-label={wandName(count)} disabled={held !== null} disabledReason={held ?? undefined} onClick={onToggle}>
        <ICON.annotate size={glyph} aria-hidden />
        <WandCount n={count} />
      </Button>
    </Tooltip>
  );
}
