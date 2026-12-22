/**
 * The collapsed Draw overlay: a button you can drag anywhere (19 — Drawings),
 * the notes dock's twin over `ui/Dock` — the raised fill, the full-strength
 * glyph, two edges instead of a shadow, for the reasons `NoteDock.tsx`
 * gives. It starts beside the notes dock, on its row
 * (`ui/firstPlacesModel.mjs`), so the two never overlap, and wears a working
 * dot while an agent draws. Its name and its chord are a tooltip.
 */

import { ariaChord } from "./drawSettingsModel.mjs";
import { chordLabel, isMac } from "../ui/KeyHint";
import { cn } from "../ui/cn";
import { ICON } from "../ui/icons";
import { Tooltip, WorkingDot } from "../ui";
import { useRef } from "react";
import { DOCK_SIZE, dockBox, dockStyle, useDockDrag, useDockViewport } from "../ui/Dock";
import { useBrowserClear } from "../shell/browserClear";
import { useDockFootprint } from "../ui/dockClearance";
import { chordFor } from "../shell/keymapModel.mjs";
import { currentKeymap } from "../shell/shortcuts";
import { useBusyDrawings } from "./drawActivityStore";
import { useDrawingCount } from "./drawingCount";
import { drawingWords } from "./drawRequestModel.mjs";
import { moveDrawDock, toggleDraw, useDrawOverlay } from "./drawStore";
import { t } from "../i18n/l10n.mjs";

/** The panel the dock opens, named so the dock can say which it controls. */
export const DRAW_PANEL_ID = "draw-panel";
/** The dock, for the panel's focus to come back to (`shell/floatingPanelFocus.ts`). */
export const DRAW_DOCK = '[data-dock="draw"]';

export function DrawDock() {
  // The count is the dock's own (`drawingCount.ts`), as the notes dock's is: every drawing there
  // is, kept whether or not the panel is open; `countBadge` says whether to paint it.
  const { dock, countBadge, open } = useDrawOverlay();
  const count = useDrawingCount();
  const showCount = countBadge;
  const busy = useBusyDrawings();
  const viewport = useDockViewport(DOCK_SIZE, { aboveFooter: true });
  const box = dockBox(dock, viewport);
  const drag = useDockDrag(box, viewport, moveDrawDock);
  useDockFootprint("draw", box, DOCK_SIZE);
  // Over a browser tab the layer leaves a round hole for the dock (ide/18), and one for
  // its count badge, as the notes dock's.
  const button = useRef<HTMLButtonElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  useBrowserClear("draw-dock", button, true);
  useBrowserClear("draw-dock-count", badge, showCount && Boolean(count));
  const chord = chordFor(currentKeymap(), "toggle_draw");

  return (
    <Tooltip label={chordLabel(t("draw-dock-drawings"), chord)} active={!drag.dragging}>
    <button
      ref={button}
      type="button"
      aria-label={count ? t("draw-dock-drawings-count", { count }) : t("draw-dock-drawings")}
      aria-keyshortcuts={ariaChord(chord, isMac)}
      aria-expanded={open}
      aria-controls={open ? DRAW_PANEL_ID : undefined}
      data-dock="draw"
      style={dockStyle(box)}
      onPointerDown={drag.onPointerDown}
      onClick={() => {
        if (drag.wasClick()) toggleDraw();
      }}
      className={cn(
        "anim fixed z-40 flex items-center justify-center rounded-full",
        "border border-border bg-surface-2 text-text",
        "shadow-lg ring-1 ring-inset ring-text/10",
        "hover:border-text-dim hover:ring-text/25 active:scale-95",
        drag.dragging ? "cursor-grabbing" : "cursor-grab",
      )}
    >
      <ICON.draw size={20} strokeWidth={2} aria-hidden />
      {busy.length > 0 && (
        <span className="absolute -top-0.5 -left-0.5">
          <WorkingDot title={drawingWords(busy.length)} />
        </span>
      )}
      {showCount && Boolean(count) && (
        <span ref={badge} aria-hidden className="tnum absolute -top-0.5 -right-0.5 min-w-4 rounded-full border border-border bg-bg px-1 text-3xs leading-tight text-text">
          {count}
        </span>
      )}
    </button>
    </Tooltip>
  );
}
