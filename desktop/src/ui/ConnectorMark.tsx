/**
 * A connector's mark: the glyph of the platform it calls, or its letters —
 * what a connector wears wherever one is *named*, so which platform a card,
 * a step or a row speaks of reads before its words do. The plug stays the
 * glyph of the connector *kind* (the palette, a settings tab, a step whose
 * connector is not installed here).
 *
 * `connectorMarkModel.mjs` decides which: a connector installed from the
 * catalog wears its brand's glyph when the icon set carries one, and every
 * other — nine built-ins and whatever a person writes — a tile with its
 * letters. Both stand in the same square, so a column of them lines up.
 *
 * - **The glyph** is a single path from Simple Icons (CC0; `NOTICES.md`),
 *   inline: the desktop bundles no image files. It wears its brand's colour
 *   on the sides where that can be seen and the text colour on the others
 *   (`inkFor`); which side is in force is the stylesheet's to say
 *   (`theme/marks.css`), so a theme change moves it with no render.
 * - **The tile** is the picture chip's box (`DESIGN.md`, *a chip that is a
 *   picture*): the small radius, a hairline edge, `surface-2` behind. It
 *   holds two letters from 18px up and the first alone under that, where
 *   two would be too small to read — at a letter size the tile's side sets,
 *   so tiles of one size read as one set (`tileOf`).
 *
 * The mark is decoration beside a connector's name. Where the name does not
 * stand beside it — a step on the canvas — `named` gives it the name, for a
 * screen reader and on hover.
 */

import type { CSSProperties } from "react";
import type { Origin } from "../types";
import { cn } from "./cn";
import { inkFor, markOf, tileOf } from "./connectorMarkModel.mjs";
import { ICON } from "./icons";

export interface ConnectorMarkProps {
  /** The connector's origin, as its row carries it: only the catalog's own definition wears a glyph. */
  origin: Origin | null | undefined;
  /** The connector's name: its letters, and what a `named` mark is called. */
  name: string;
  /** The square's side, in px. */
  size?: number;
  className?: string;
  /** Call the mark by the connector's name — where the name is not beside it. */
  named?: boolean;
}

export function ConnectorMark({ origin, name, size = 16, className, named = false }: ConnectorMarkProps) {
  const mark = markOf(origin, name);
  const label = named && name ? name : undefined;

  if (mark.kind === "glyph") {
    // Unset where the brand's colour would vanish: the stylesheet then falls back to the text colour.
    const ink = { "--mark-light": inkFor(mark.hex, "light") ?? undefined, "--mark-dark": inkFor(mark.hex, "dark") ?? undefined } as CSSProperties;
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={ink} className={cn("connector-mark shrink-0", className)} role={label ? "img" : undefined} aria-hidden={label ? undefined : true}>
        {label && <title>{label}</title>}
        <path d={mark.path} />
      </svg>
    );
  }

  // A name with no letter in it has nothing to wear but the kind's own glyph.
  if (mark.letters === "") {
    const Plug = ICON.connector;
    return <Plug size={size} className={cn("shrink-0 text-text-dim", className)} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
  }

  const tile = tileOf(mark.letters, size);
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
      style={{ width: size, height: size, fontSize: tile.fontSize }}
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-sm border border-hairline bg-surface-2 font-semibold leading-none text-text", className)}
    >
      {tile.letters}
    </span>
  );
}
