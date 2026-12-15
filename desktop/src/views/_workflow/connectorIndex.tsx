/**
 * The connectors installed here, by id, for whatever draws a step: a step
 * names its connector by id alone, and the mark it wears is decided by the
 * connector's origin and name (`ui/ConnectorMark.tsx`).
 *
 * One read per page, not one per step: the page that draws steps — the
 * designer, a goal, a run — mounts `ConnectorIndexProvider` once, and every
 * canvas card, row and door under it asks `useConnectorOf`. The read is
 * `useConnectors`'s, so the index follows an install, an edit and a removal
 * as Settings does.
 *
 * Outside a provider, while the list is on its way, and for an id nothing
 * here answers to, there is no connector: the step keeps its kind's glyph
 * (`StepGlyph`). Nothing is guessed from an id.
 */

import { createContext, useContext, useMemo, type ReactNode } from "react";
import type { ConnectorRow } from "../../types";
import { useConnectors } from "./useConnectors";

/** What a mark needs of a connector. */
export type NamedConnector = Pick<ConnectorRow, "name" | "origin">;

const NONE: ReadonlyMap<string, NamedConnector> = new Map();
const ConnectorIndex = createContext<ReadonlyMap<string, NamedConnector>>(NONE);

export function ConnectorIndexProvider({ children }: { children: ReactNode }) {
  const { rows } = useConnectors();
  const index = useMemo(() => new Map<string, NamedConnector>(rows.map((row) => [row.id, row])), [rows]);
  return <ConnectorIndex.Provider value={index}>{children}</ConnectorIndex.Provider>;
}

/** The connector installed here under `id`, or `null` when none is — or none is named. */
export function useConnectorOf(id: string | null | undefined): NamedConnector | null {
  const index = useContext(ConnectorIndex);
  return (id ? index.get(id) : null) ?? null;
}
