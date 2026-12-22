export declare function nextStripIndex(key: string, at: number, count: number, axis?: "x" | "y"): number | null;
export declare function stripTabStop(ids: readonly string[], active: string | null): string | null;
/** How far a strip's scrollport moves to show a tab whole (edges in the scrollport's coordinates); 0 while it is in view. */
export declare function revealShift(tab: { start: number; end: number }, width: number): number;
