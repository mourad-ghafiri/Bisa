/**
 * A run that failed, said above its steps: where it failed, the reason the
 * step recorded, and the ways on — so the one thing that matters on the page
 * is not its quietest line, after every row. The danger roles as the design
 * record has them: the `danger-soft` wash with the plain edge, the head in
 * `danger` with its glyph, and the reason in the text ink, whole — it is the
 * node's own sentence, and the failed row below stands open with the rest.
 * A standing fact, not an event: no live region announces it on every visit.
 */
import type { ReactNode } from "react";
import { ICON } from "../../ui";

export function RunFailedNote({
  head,
  reason,
  next = null,
  children,
}: {
  /** Where the run failed, in a sentence (`progressModel.failureNote`). */
  head: string;
  /** The reason the failed step recorded, when it recorded one. */
  reason: string | null;
  /** Who acts next, in one sentence (`runControl.afterFailureWords`), where the page knows. */
  next?: string | null;
  /** The ways on: *Restart*, *New run…*. */
  children?: ReactNode;
}) {
  return (
    <section aria-label={head} className="flex flex-col gap-2 rounded-control border border-border bg-danger-soft px-3 py-2">
      <div className="flex flex-col gap-1">
        <p className="flex items-start gap-1.5 text-xs font-medium text-danger">
          <ICON.danger size={13} aria-hidden className="mt-0.5 shrink-0" />
          {head}
        </p>
        {reason && <p className="text-2xs leading-relaxed break-words text-text">{reason}</p>}
        {next && <p className="text-2xs leading-relaxed text-text">{next}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </section>
  );
}
