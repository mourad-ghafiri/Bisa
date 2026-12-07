/**
 * What the person hid from the project rail: read the `rail.hidden` setting
 * and produce the next value after a click.
 */

/** The `rail.hidden` setting shape. */
export interface RailHidden {
  /** Project ids, in the order they were hidden. */
  projects?: string[];
  /** Headings, by what each folds: `group:<name>`, `goal:<id>`, `workflow:<id>`. */
  sections?: string[];
}

/** One thing the person can hide or show: a project, or a heading that names something. */
export type HideTarget =
  | { kind: "project"; id: string; label: string }
  | { kind: "section"; under: string; label: string };

/** How a row under the *Hidden* heading got there: it is the hidden thing, or it sits inside one. */
export type HiddenMark = "itself" | "within";

export declare const HIDDEN_FOLD_KEY: string;
export declare const MAX_HIDDEN: number;
export declare function hiddenProjects(hidden: unknown): string[];
export declare function hiddenSections(hidden: unknown): string[];
export declare function anyHidden(hidden: unknown): boolean;
export declare function isHidden(hidden: unknown, target: Pick<HideTarget, "kind"> & { id?: string; under?: string } | null | undefined): boolean;
export declare function hide(hidden: RailHidden | null | undefined, target: HideTarget | null | undefined): RailHidden;
export declare function show(hidden: RailHidden | null | undefined, target: HideTarget | null | undefined): RailHidden;
/** The eye a row carries: what one click on it does, and to what. */
export type RailEye = { act: "hide" | "show"; target: HideTarget };
/** The eye a rail row carries: hide where listed, show where it is the hidden thing, null otherwise. */
export declare function eyeOf(row: object | null | undefined): RailEye | null;
export declare function renameGroup(hidden: RailHidden | null | undefined, old: string, next: string): RailHidden;
export declare function prune(hidden: RailHidden | null | undefined, groups: readonly string[] | null | undefined): RailHidden;
export declare function hiddenWords(act: "hide" | "show", name: string): string;
/** The eye's words: its name on the row (tip and accessible name), and the verb in the row's menu. */
export declare function eyeWords(eye: RailEye): { label: string; menu: string };
export declare const UNDO_WORD: string;
export declare function hiddenHeadingWords(count: number): { tip: string; count: string };
/** Whether a fold starts folded: the *Hidden* heading alone. */
export declare function foldedAtFirst(key: string): boolean;
export declare function sameHidden(a: unknown, b: unknown): boolean;
/** A write the rail holds until the store catches up: its value, and what the store held when the node took it — null until it has. */
export interface WrittenHidden {
  value: RailHidden;
  since: RailHidden | null;
}
export declare function settled(written: WrittenHidden | null, stored: RailHidden): boolean;
