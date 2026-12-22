/** What the search is for, by the kinds the picker offers. */
export declare function searchWords(kinds: readonly string[]): string;
/** The search field's accessible name: the placeholder's words, or the kinds'. */
export declare function searchName(kinds: readonly string[], placeholder: string | undefined): string;
/** The chip that takes focus when `removed` leaves: the next, else the previous, else `null` (the search). */
export declare function chipAfter(keys: readonly string[], removed: string): string | null;
/** The row an arrow lands on from `index`; `-1` is the search. */
export declare function rowStep(index: number, delta: 1 | -1, count: number): number;
