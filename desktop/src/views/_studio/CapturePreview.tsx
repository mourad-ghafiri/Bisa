/**
 * A capture, seen (ide/19 §Captures): the picture the person marked, as the
 * node holds it, with the rectangle where it was drawn — in a popover on
 * whatever names the capture: its chip above the composer and on a sent
 * message, its line in the tray under the mirror. The mirror moves on with
 * the running app; this is the screen as it was when it was marked.
 *
 * `CaptureThumb` is the same picture small, in the place of a glyph: the
 * run's shared thumbnail (`usePhotoThumb`), so a tray, a composer and a
 * transcript naming one capture decode one bitmap — and the device's glyph
 * while it is made, or where this machine does not hold the bytes. A
 * picture this machine does not hold is said in the popover, never drawn
 * as a broken image.
 */

import { useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../api";
import type { AttachmentRef, Mark } from "../../types";
import { ICON, Popover, cn, usePhotoThumb } from "../../ui";
import { markBox } from "../_workbench/captureModel.mjs";
import { t } from "../../i18n/l10n.mjs";

/** The capture's picture at a glyph's size, in a box that never changes with what fills it. */
export function CaptureThumb({ sha256, className }: { sha256: string; className?: string }) {
  const thumb = usePhotoThumb(sha256);
  return (
    // An edge of its own: a light screen on a light surface is a picture, not a hole — and the screen's top, where an app's colour is.
    <span className={cn("inline-flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-sm", thumb && "border border-hairline bg-surface-2", className)}>
      {thumb ? <img src={thumb} alt="" draggable={false} className="h-full w-full object-cover object-top" /> : <ICON.device size={11} aria-hidden className="text-text-dim" />}
    </span>
  );
}

export function CapturePreview({
  shot,
  mark,
  label,
  where,
  note,
  trigger,
}: {
  /** The picture, as the node holds it. */
  shot: AttachmentRef;
  /** The rectangle marked on it, in the picture's pixels; none for the whole screen. */
  mark: Mark | null;
  /** The device's name. */
  label: string;
  /** Where on the screen, as a sentence names it. */
  where: string;
  /** What the person wrote for it. */
  note: string;
  /** What names the capture — a `<button>`, which the popover opens from. */
  trigger: ReactNode;
}) {
  return (
    <Popover trigger={trigger} label={t("workbench-capture-preview-screen", { label })} side="top" align="start" className="p-2">
      <CapturePicture shot={shot} mark={mark} label={label} where={where} note={note} />
    </Popover>
  );
}

/** The popover's body: mounted when it opens, so a capture nobody looks at fetches nothing but its thumbnail. */
function CapturePicture({ shot, mark, label, where, note }: { shot: AttachmentRef; mark: Mark | null; label: string; where: string; note: string }) {
  const [natural, setNatural] = useState<{ width: number; height: number } | null>(null);
  const [missing, setMissing] = useState(false);
  const box = markBox(mark, natural);
  return (
    <figure className="flex max-w-xs flex-col gap-2">
      {missing ? (
        <p className="text-xs text-text-dim">{t("workbench-capture-preview-not-here")}</p>
      ) : (
        // The frame hugs the picture, so the rectangle's shares are the picture's own.
        <div className="relative min-h-24 min-w-16 self-center overflow-hidden rounded-sm border border-hairline bg-surface-2">
          <img
            src={api.attachmentUrl(shot.sha256, { image: true })}
            alt={t("workbench-capture-preview-screen", { label })}
            draggable={false}
            onLoad={(e) => setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
            onError={() => setMissing(true)}
            className="block max-h-[min(60vh,28rem)] w-auto max-w-full"
          />
          {box && <span aria-hidden className="pointer-events-none absolute rounded-sm border-2 border-accent" style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%` }} />}
        </div>
      )}
      <figcaption className="flex flex-col gap-0.5">
        <span className="break-words text-xs text-text">{note}</span>
        <span className="text-2xs text-text-dim">{where}</span>
      </figcaption>
    </figure>
  );
}
