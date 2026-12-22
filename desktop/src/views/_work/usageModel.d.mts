import type { Reference } from "../../types";

/** Whether anything still points at the record; `null` (not answered, or failed) blocks nothing. */
export declare function isBlocked(refs: readonly Reference[] | null | undefined): refs is readonly Reference[];
/** The delete dialog's title: the caller's question, or that the record is in use. */
export declare function usageTitle(question: string, name: string, refs: readonly Reference[] | null | undefined): string;
/** Whether a gate policy is among the holders. */
export declare function holdsGatePolicy(refs: readonly Pick<Reference, "kind">[] | null | undefined): boolean;
