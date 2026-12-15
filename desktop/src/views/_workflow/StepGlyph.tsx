/**
 * A step's glyph, wherever a step is drawn with its name: the canvas card,
 * the Properties header, a door to another step, a row of a run's progress.
 *
 * A connector step that names a connector installed here wears that
 * connector's mark — which platform the step calls is what tells one
 * connector step from the next. Every other step, and a connector step
 * whose connector is not chosen yet or not installed here, wears its kind's
 * glyph in its family's ink (`familyInk`).
 *
 * The mark is named: a step's own name stands beside it, never its
 * connector's.
 *
 * It asks for a kind and a connector, not a step: a row of a goal's plan is
 * drawn from the run strip, which holds no step (`progressModel.mjs`).
 * `connectorOf` reads them off a step where there is one.
 */

import type { Step } from "../../types";
import { ConnectorMark, cn, stepKindIcon } from "../../ui";
import { useConnectorOf } from "./connectorIndex";
import { familyInk } from "./familyInk";

/** The connector a step calls: a connector step's, and no other kind's. */
export function connectorOf(step: Step): string | null {
  return step.kind === "connector" ? (step.connector ?? null) : null;
}

export function StepGlyph({ kind, connector, size = 14, className }: { kind: string; connector: string | null; size?: number; className?: string }) {
  const named = useConnectorOf(connector);
  if (named) return <ConnectorMark origin={named.origin} name={named.name} size={size} named className={className} />;
  const Icon = stepKindIcon(kind);
  return <Icon size={size} aria-hidden className={cn("shrink-0", familyInk(kind), className)} />;
}
