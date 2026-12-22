/**
 * A run as a strip of step chips: kind glyph, filled and toned by state, the
 * current step ringed and a size larger. Chips are state, not actions —
 * clicking one opens the goal's Workflow tab focused on that step, one
 * gesture with one meaning. Roving tabindex, Left/Right between chips.
 *
 * Three sizes: `md` on the Goals list, `lg` in a goal's header, `compact`
 * where a strip is a detail in a header meta line. How a chip is painted is
 * `stepChipTones.mjs`, checked against the theme's roles.
 */
import { useRef } from "react";
import { ICON, Tooltip, cn, stepKindIcon } from "../../ui";
import type { RunStrip } from "../../types";
import { chipsOf, stripTabStop } from "./goalStripModel.mjs";
import { CHIP_SIZE, chipClasses, type ChipSize } from "./stepChipTones.mjs";
import { t } from "../../i18n/l10n.mjs";

export function StepChipStrip({
  strip,
  compact = false,
  size,
  className,
  onOpenStep,
}: {
  strip: RunStrip;
  /** The header-meta size; shorthand for `size="compact"`. */
  compact?: boolean;
  size?: ChipSize;
  className?: string;
  onOpenStep?: (step: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const chips = chipsOf(strip);
  if (chips.length === 0) return null;
  const geometry = CHIP_SIZE[size ?? (compact ? "compact" : "md")];
  // One Tab stop for the strip, resting where the run stands; the arrows walk the rest.
  const stop = stripTabStop(chips);
  const move = (from: HTMLElement, dir: 1 | -1) => {
    const all = [...(ref.current?.querySelectorAll<HTMLElement>("[data-chip]") ?? [])];
    const next = all[all.indexOf(from) + dir];
    next?.focus();
  };
  return (
    <div
      ref={ref}
      role="group"
      aria-label={strip.workflow_name ? t("goals-step-chip-strip-run", { workflow_name: strip.workflow_name }) : t("goals-step-chip-strip-run-unnamed")}
      className={cn("flex min-w-0 flex-wrap items-center", geometry.gap, className)}
    >
      {chips.map((c, i) => {
        // A failure is told by a mark, never the red alone: a badge on the disc's corner, or — on a disc too small to carry one — the glyph itself.
        const failed = c.mark === "failed";
        const Icon = failed && geometry.badge === null ? ICON.danger : stepKindIcon(c.kind);
        return (
          <Tooltip key={c.id} label={c.label}>
            <button
              type="button"
              data-chip
              tabIndex={i === stop ? 0 : -1}
              aria-label={c.label}
              aria-current={c.current ? "step" : undefined}
              onClick={() => onOpenStep?.(c.id)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") move(e.currentTarget, 1);
                if (e.key === "ArrowLeft") move(e.currentTarget, -1);
              }}
              className={cn(
                "anim relative inline-flex shrink-0 items-center justify-center rounded-full border",
                c.current ? geometry.current : geometry.chip,
                chipClasses(c.role, c.mark),
                // Where the run stands, not a summons: a neutral ring, strong enough to be seen against every family's grounds. The chip's own tone says its state.
                c.current && "ring-2 ring-text/70 ring-offset-2 ring-offset-surface",
              )}
            >
              <Icon size={c.current ? geometry.glyph + 1 : geometry.glyph} aria-hidden />
              {failed && geometry.badge !== null && (
                <span className="absolute -top-1 -right-1 inline-flex rounded-full bg-surface text-danger">
                  <ICON.danger size={geometry.badge} aria-hidden />
                </span>
              )}
            </button>
          </Tooltip>
        );
      })}
    </div>
  );
}
