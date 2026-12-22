import type { Route, SearchPatch } from "../../routeModel.mjs";

/** The rows a list shows and how many of what the search left are not installed. */
export declare function catalogList<E extends { installed: boolean }>(matched: readonly E[], show: "all" | "free"): { rows: readonly E[]; free: number };

/** The door an installed entry's row offers; null for a kind this build does not know. */
export declare function homeOf(kind: string, slug: string): { route: Route; search: SearchPatch | null } | null;

/** What an entry brings, in install order: its plan without the entry itself. */
export declare function planParts<E>(plan: { entries: readonly E[] }): E[];

/** The word beside one part of a plan: what the install will do with it, or — once the entry is installed — what is. */
export declare function planWord(owner: { installed: boolean }, part: { installed: boolean }): string;
