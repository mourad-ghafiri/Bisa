/** Types for `linkSettleModel.mjs`. */

import type { LinkReading } from "../ui/linkContext";
import type { LinkResolution, LinkRoot, UnlistedResolution } from "../ui/linkModel.mjs";

export declare const MAX_READINGS: number;

/** The two doors a click is settled through, and where the surface stands. */
export interface SettleDoors {
  /** The absolute directory a relative path is read from, when the surface stands in one. */
  from?: string | null;
  /** The shell's look at absolute paths, answered in the order asked; `null` where nobody can look. */
  look: (paths: string[]) => Promise<unknown>;
  /** The node's word on a guess under a root: the document, the folder, or nothing it vouches for. */
  confirm: (unlisted: UnlistedResolution) => Promise<LinkResolution>;
}

/** The reading of a clicked path that was taken, and where it points. */
export interface SettledLink {
  hit: LinkReading;
  res: LinkResolution;
}

export declare function readingsOf(hit: { path: string; line?: number | null; col?: number | null; raw?: string; longer?: unknown }): LinkReading[];
export declare function settleLink(hit: { path: string; line?: number | null; col?: number | null; raw?: string; longer?: unknown }, roots: readonly LinkRoot[], doors: SettleDoors): Promise<SettledLink>;
