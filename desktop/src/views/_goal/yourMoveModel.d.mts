/**
 * Types for `yourMoveModel.mjs`. This file is the only reason TypeScript
 * never has to read it.
 */

import type { NeedsAction } from "../../types";

/** Whether the band stands folded: a person's word, else by the tab under it and its height. */
export declare function bandFolded(standing: { said: boolean | null; roomy: boolean; tall: boolean }): boolean;
/** The steps of `run` whose ask the band holds, by step id; none for a plan not started. */
export declare function heldSteps(actions: readonly Pick<NeedsAction, "run" | "step">[] | null | undefined, run: string | null | undefined): Set<string>;
/** Whether the open band takes more than half of the scrollport it heads. */
export declare function bandTall(band: number, port: number): boolean;
/** The band's head: how many things wait, what the first one asks, and whether the count is said beside the line; `null` when nothing is owed. */
export declare function bandHead(actions: readonly NeedsAction[] | null | undefined, folded?: boolean): { count: string; line: string; counted: boolean } | null;
