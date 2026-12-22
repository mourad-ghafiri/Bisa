/**
 * Types for `workflowForm.mjs`. This file is the only reason TypeScript never
 * has to read it.
 */

import type { InputDef, Step } from "../../types";

export type InputValues = Record<string, unknown>;

export declare function initialValues(inputs: readonly InputDef[] | null | undefined): InputValues;
export declare function validateInputs(
  inputs: readonly InputDef[] | null | undefined,
  values: InputValues | null | undefined,
): Record<string, string>;
export declare function toRequest(
  inputs: readonly InputDef[] | null | undefined,
  values: InputValues | null | undefined,
): Record<string, unknown>;
/** Whom a run is for: a goal, or the workspace. */
export type RunHome = "goal" | "workspace";
/** The line under an input's field: required or not, and what picking a project does. What is wrong is the field's error. */
export declare function inputHint(def: Pick<InputDef, "kind" | "required"> | null | undefined, home: RunHome): string;
/** The first input a refusal names, in the order the fields are drawn; `null` when none is. */
export declare function firstRefused(inputs: readonly Pick<InputDef, "name">[] | null | undefined, errors: Record<string, string> | null | undefined): string | null;
export declare function accountChoices(accounts: readonly { id: string; label: string; default?: boolean }[] | null | undefined): { id: string; label: string; isDefault: boolean }[];
/** The line under an account input's picker: the read's failure, no account yet, or nothing. */
/** The option for an account the input holds and the machine does not; null when there is none to name. */
export declare function strayAccountChoice(value: string, accounts: readonly { id: string }[] | null): string | null;
export declare function accountFieldNote(state: { connector: string | null; loading: boolean; error: string | null | undefined; count: number }): { tone: "danger" | "quiet"; text: string } | null;
export declare function nextInputName(inputs: readonly InputDef[] | null | undefined): string;
export declare const INPUT_KINDS: readonly InputDef["kind"][];
/** An input kind in words, never its wire slug. */
export declare function inputKindWords(kind: InputDef["kind"] | string): string;
export type IdProblem = "grammar" | "taken";
/** Why an id or a name as typed cannot be taken, or `null` when it may. */
export declare function idProblem(draft: string, current: string, taken: (name: string) => boolean): IdProblem | null;
/** The reason in words — and, with `kept`, that the old value was put back. */
export declare function idProblemWords(problem: IdProblem | null, what: "step" | "input", kept?: string | null): string | null;
export declare function optionsText(options: readonly string[] | null | undefined): string;
export declare function optionsFrom(text: string): string[];
