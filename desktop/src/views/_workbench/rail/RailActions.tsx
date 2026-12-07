/**
 * The verbs a rail row reveals on hover, one recipe: a cluster that stops
 * the row's click once, and small square buttons in it — `+`, `⋯`, restart,
 * the stop mark, the eye that hides a row. A menu's trigger is the same
 * square. A cluster drawn `always` is not waiting for the pointer: the eye
 * that shows a hidden row again is the row's one verb, so it is there to be
 * seen. The cluster names itself (`data-rail-verbs`) so a muted row keeps it
 * at full strength (`RailRow`). A hover cluster keeps its room at rest, so a
 * name is never re-cut under the pointer — but for a verb marked `late`
 * (`.row-action-late`, `styles.css`), which takes none until the row shows
 * its verbs: the eye joined rows whose names already had their width.
 */

import type { ReactNode } from "react";
import { ICON, Menu, Tooltip, cn } from "../../../ui";
import type { MenuItem } from "../../../ui";
import { eyeWords } from "../railHiddenModel.mjs";
import type { RailEye } from "../railHiddenModel.mjs";
import { t } from "../../../i18n/l10n.mjs";

/** The square: it washes in `surface-2` on a rest row and in `surface` on the current one, so it never vanishes into the selected wash. */
const SQUARE = "anim flex h-5 w-5 shrink-0 items-center justify-center rounded text-text-dim hover:bg-surface-2/70 hover:text-text group-data-[current]:hover:bg-surface/70";

export function RailActions({ children, always = false }: { children: ReactNode; always?: boolean }) {
  return (
    <span data-rail-verbs className={cn("inline-flex shrink-0 items-center gap-0.5", !always && "row-actions")} onClick={(e) => e.stopPropagation()}>
      {children}
    </span>
  );
}

export function RailAction({
  label,
  onClick,
  danger = false,
  late = false,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  /** Takes no room in a hover cluster until the row shows its verbs. */
  late?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip label={label}>
      <button type="button" aria-label={label} onClick={onClick} className={cn(SQUARE, danger && "hover:text-danger", late && "row-action-late")}>
        {children}
      </button>
    </Tooltip>
  );
}

/**
 * The eye (`railHiddenModel.eyeOf`): one click hides a listed row — the
 * crossed eye, among the row's hover verbs — or shows a hidden one again —
 * the open eye, which the caller draws in a cluster of its own, `always`.
 * The glyph is the act, and its name says what it acts on.
 */
export function RailEyeAction({ eye, onClick }: { eye: RailEye; onClick: () => void }) {
  const Glyph = eye.act === "show" ? ICON.eye : ICON.eyeOff;
  return (
    <RailAction label={eyeWords(eye).label} onClick={onClick} late={eye.act === "hide"}>
      <Glyph size={14} aria-hidden />
    </RailAction>
  );
}

/** The row's `⋯`: its context menu, as a button. */
export function RailMenu({ items, label }: { items: MenuItem[]; label: string }) {
  return (
    <Menu
      items={items}
      trigger={
        <span aria-label={label} title={t("workbench-rail-actions-actions")} className={SQUARE}>
          <ICON.more size={14} aria-hidden />
        </span>
      }
    />
  );
}
