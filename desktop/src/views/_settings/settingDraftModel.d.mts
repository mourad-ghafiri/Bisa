/** Types for `settingDraftModel.mjs`. */

/** How long the quiet *Saved* beside a row stays after a write lands, in ms. */
export declare const SAVED_NOTE_MS: number;
/** The box's text for a value. */
export declare function draftOf(value: unknown): string;
/** The value a draft commits, or `undefined` when it commits nothing. */
export declare function committedValue(
  kind: { type: string; min?: number; max?: number },
  draft: string,
  current: unknown,
): string | number | undefined;
/** The box's text for a structured value: its JSON, indented; an empty object for none. */
export declare function structuredDraftOf(value: unknown): string;
/** The box after its value moved: followed when untouched or already saying it, kept when a draft is in progress. */
export declare function structuredFollow(text: string, seed: string, value: unknown): { text: string; seed: string };
/** What leaving a JSON box commits: nothing untouched or unchanged, a refusal for what does not parse, else the value. */
export declare function structuredCommit(
  text: string,
  seed: string,
  value: unknown,
): { kind: "none" } | { kind: "bad" } | { kind: "write"; value: unknown };
