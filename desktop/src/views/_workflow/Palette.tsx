/**
 * The eighteen step kinds (`STEP_KINDS`) in four headed groups — **Events**
 * (Start · Wait · Emit signal · End), **Gateways** (Decide · If · Switch ·
 * Judge · Parallel), **Loops** (For each · While), **Tasks** (Agent · Human ·
 * Approval · Check · Connector · Notify · Spawn) — ready to drag onto the
 * canvas or click to add.
 *
 * HTML5 drag-and-drop with our own MIME type (`STEP_MIME`), because the
 * target is the flow canvas, which takes native drops of its own; the rest of
 * the app drags through `ui/dnd`. A drop zone that accepted `text/plain`
 * would also accept a URL from another window, and a step kind is not text.
 *
 * Each item is a `div` with the button role, not a `<button>`: WebKit is
 * unreliable about starting a drag from a form control, and the desktop's
 * webview takes no drops of its own (`dragDropEnabled: false`) so
 * the DOM sees this one. Enter and Space add, like a button would.
 *
 * The eighteen are one tab stop: the arrows, Home and End walk them (the
 * icon rail's own rule, `nextRailIndex`) and Tab leaves for the canvas.
 * Disabled — a read-only designer — each says why in its tip and none
 * invites a drag.
 */

import { useState, type KeyboardEvent } from "react";
import { STEP_KIND_ICON, Tooltip, cn } from "../../ui";
import { nextRailIndex } from "../../ui/iconRailModel.mjs";
import { FAMILIES, FAMILY_LABEL, STEP_KINDS, STEP_MIME, paletteTip, type KindDef, type StepKindName } from "./stepKinds.mjs";
import { familyInk } from "./familyInk";
import { t } from "../../i18n/l10n.mjs";

/** The arrows walk the items; any other key is the item's own. */
function onArrowKeys(e: KeyboardEvent<HTMLElement>): void {
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[data-palette-item]"));
  const next = nextRailIndex(e.key, items.indexOf(document.activeElement as HTMLElement), items.length);
  if (next === null) return;
  e.preventDefault();
  items[next]?.focus();
}

function PaletteItem({
  k,
  onAdd,
  disabled,
  reason,
  compact,
  stop,
  onStop,
}: {
  k: KindDef;
  onAdd: (kind: StepKindName) => void;
  disabled?: boolean;
  reason?: string;
  compact?: boolean;
  /** The palette's one tab stop is this item. */
  stop: boolean;
  onStop: (kind: StepKindName) => void;
}) {
  const Icon = STEP_KIND_ICON[k.kind];
  return (
    <li>
      {/* Folded to its glyph, the item's name moves into its tooltip and its accessible name. */}
      <Tooltip label={paletteTip(k, { compact, reason: disabled ? reason : null })} side="right">
        <div
          role="button"
          data-palette-item
          aria-label={compact ? k.label : undefined}
          tabIndex={!disabled && stop ? 0 : -1}
          onFocus={() => onStop(k.kind)}
          aria-disabled={disabled || undefined}
          draggable={!disabled}
          style={{ WebkitUserDrag: disabled ? "none" : "element" } as React.CSSProperties}
          onDragStart={(e) => {
            if (disabled) {
              e.preventDefault();
              return;
            }
            e.dataTransfer.setData(STEP_MIME, k.kind);
            e.dataTransfer.effectAllowed = "copy";
          }}
          onClick={() => !disabled && onAdd(k.kind)}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onAdd(k.kind);
            }
          }}
          className={cn(
            "anim flex h-row w-full select-none items-center gap-2 rounded-control text-left text-xs outline-none focus-visible:ring-1 focus-visible:ring-accent",
            compact ? "justify-center" : "px-2",
            // The kit's one disabled weight.
            disabled ? "cursor-not-allowed opacity-45" : "cursor-grab hover:bg-surface-2 active:cursor-grabbing",
          )}
        >
          <Icon size={14} aria-hidden className={`shrink-0 ${familyInk(k.kind)}`} />
          {!compact && k.label}
        </div>
      </Tooltip>
    </li>
  );
}

export function Palette({
  onAdd,
  disabled,
  disabledReason,
  compact = false,
  className,
}: {
  onAdd: (kind: StepKindName) => void;
  disabled?: boolean;
  /** Why it is disabled, said in each item's tip. */
  disabledReason?: string;
  /** A narrow window's palette: glyphs only, each group parted by a hairline, its heading kept for a screen reader. */
  compact?: boolean;
  className?: string;
}) {
  // The one tab stop: the kind last focused, the first until then.
  const [stop, setStop] = useState<StepKindName>(STEP_KINDS[0].kind);
  return (
    <div aria-label={t("workflow-palette-step-kinds")} onKeyDown={onArrowKeys} className={cn("flex flex-col", compact ? "gap-2" : "gap-5", className)}>
      {FAMILIES.map((family, i) => (
        <section key={family} aria-labelledby={`palette-${family}`} className={cn(compact && i > 0 && "border-t border-hairline pt-2")}>
          <h4 id={`palette-${family}`} className={compact ? "sr-only" : "px-2 pb-1 text-2xs font-semibold text-text-dim"}>
            {FAMILY_LABEL[family]}
          </h4>
          <ul className="flex flex-col gap-0.5">
            {STEP_KINDS.filter((k) => k.family === family).map((k) => (
              <PaletteItem key={k.kind} k={k} onAdd={onAdd} disabled={disabled} reason={disabledReason} compact={compact} stop={k.kind === stop} onStop={setStop} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
