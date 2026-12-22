/**
 * A fact a pane needs the person to know, said once in a quiet box: why a
 * form is read-only, that a step has already run, that an operation writes
 * outside. Two tones — `neutral` for a plain fact, `warn` for a condition
 * worth caution — and never the accent: a note asks for nothing (DESIGN.md
 * §The One Summons Rule). A failure is not a note; it is the kit's
 * `ErrorNote`, in the danger roles.
 *
 * An optional `door` is the one thing to do about it — *Edit the steps*,
 * *Open in the designer* — drawn as a small raised button under the
 * sentence, so a read-only state is never a dead end (`PRODUCT.md`: doors,
 * not prose). Under, not beside: a note lives in narrow columns, where a
 * button on the sentence's line left the words one per row.
 */

import type { ReactNode } from "react";
import { Button } from "./Button";
import { cn } from "./cn";
import { ICON } from "./icons";

/** A toned line's ink: its words are text, dim or danger — never warn or ok, which are a glyph's and a chip's. */
const TONE_INK: Record<string, string> = { ok: "text-text", warn: "text-text", danger: "text-danger" };

/**
 * One line that carries a tone and no box of its own: what a check answered,
 * what a row lacks, which value still wins. A caution is the warn glyph and
 * the words in text ink — warn ink as the ink of a small sentence falls
 * under 4.5:1 on its own wash and on `surface-2` in every light family, and
 * ok ink is held to 3:1 only (DESIGN.md §Colour roles). A failure keeps the
 * danger ink the kit's errors wear; a good answer is plain text; anything
 * else is secondary. For a caution that is a box of its own: `Note`.
 */
export function ToneLine({
  tone,
  as: Tag = "p",
  role,
  className,
  children,
}: {
  /** `ok`, `warn`, `danger`; any other word is a quiet line. A model's tone word is handed over as it is. */
  tone: string;
  /** A `span` when the line sits inside a row of other things. */
  as?: "p" | "span";
  role?: "status" | "alert";
  className?: string;
  children: ReactNode;
}) {
  const ink = TONE_INK[tone] ?? "text-text-dim";
  if (tone !== "warn") return <Tag role={role} className={cn("text-2xs", ink, className)}>{children}</Tag>;
  return (
    <Tag role={role} className={cn(Tag === "span" ? "inline-flex" : "flex", "items-start gap-1.5 text-2xs", ink, className)}>
      <ICON.warn size={12} aria-hidden className="mt-0.5 shrink-0 text-warn" />
      <span className="min-w-0">{children}</span>
    </Tag>
  );
}

export function Note({
  tone = "neutral",
  door,
  children,
  className,
}: {
  tone?: "neutral" | "warn";
  door?: { label: string; onClick: () => void } | null;
  children: ReactNode;
  className?: string;
}) {
  const Glyph = tone === "warn" ? ICON.warn : ICON.info;
  return (
    <div
      role={tone === "warn" ? "status" : undefined}
      className={cn(
        "flex flex-col items-start gap-2 rounded-control border px-3 py-2 text-2xs leading-relaxed",
        // The plain edge on both tones: a status colour never carries alpha (DESIGN.md §Don't), as `ErrorNote` keeps `border` over `danger-soft`.
        tone === "warn" ? "border-border bg-warn-soft text-text" : "border-border bg-surface-2/70 text-text",
        className,
      )}
    >
      <span className="flex min-w-0 items-start gap-1.5 self-stretch">
        <Glyph size={12} aria-hidden className={cn("mt-0.5 shrink-0", tone === "warn" ? "text-warn" : "text-text-dim")} />
        <span className="min-w-0">{children}</span>
      </span>
      {door && (
        <Button size="sm" onClick={door.onClick} className="ml-4.5">
          {door.label}
        </Button>
      )}
    </div>
  );
}
