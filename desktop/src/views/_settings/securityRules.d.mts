import type { GuardDecision, GuardRule, PolicyProblem, RedactRule, SecurityStatus } from "../../types";

export type LineTone = "ok" | "warn" | "danger" | "quiet";

export declare const KEYS: {
  redactor: { enabled: string; rules: string; builtinsOff: string; envAuto: string };
  guard: { enabled: string; rules: string; builtinsOff: string; terminalHooks: string };
  classifier: { enabled: string; agent: string; deadline: string; onHarmful: string; provider: string; harness: string; model: string; effort: string };
  net: { denyHosts: string; allowHosts: string };
};
export declare const SCALARS: { redactor: string[]; guard: string[]; net: string[]; classifier: string[] };
/** Each feature's master switch, drawn first in its panel. */
export declare const MASTER: { redactor: string[]; guard: string[]; classifier: string[] };
export declare const REMEMBERED_REASON: string;
export declare function offWords(feature: "redactor" | "guard"): { tone: LineTone; text: string };
export declare function envDetectorWords(status: Pick<SecurityStatus, "env_auto" | "env_detectors"> | null | undefined): { tone: LineTone; text: string };
export declare function judgeWords(d: Pick<GuardDecision, "by" | "rule" | "reason">): string;
export declare const ACTIONS: readonly string[];
export declare const MATCHERS: readonly string[];
export declare const HOSTS: readonly string[];

export declare function blankRedactRule(): RedactRule;
export declare function blankGuardRule(): GuardRule;
export declare function slugOf(label: string): string;
export declare function redactRuleProblem(rule: RedactRule, taken?: readonly string[]): string | null;
export declare function guardRuleProblem(rule: GuardRule, taken?: readonly string[]): string | null;
export declare function moveRule<T>(list: readonly T[], i: number, dir: -1 | 1): T[];
/** A row's key for React, stable across edits of the rule. */
export declare function rowKey(rule: object): string;
/** `next`, under the row key `prev` had. */
export declare function keepRowKey<T extends object>(prev: object, next: T): T;
export declare function toggleBuiltin(off: readonly string[], id: string, enabled: boolean): string[];
/** How many built-in rules a list holds and how many are switched off, as the line above its switches. */
export declare function builtinsLine(rules: readonly { enabled?: boolean }[]): { off: number; text: string };
/** Where an off built-in is off — the word its row keeps; null for a rule that is on. */
export declare function builtinOffWord(rule: { id: string; enabled?: boolean }, offHere: readonly string[], scope: string): string | null;
export declare function verdictWords(verdict: string): { tone: LineTone; text: string };
export declare function actionWords(action: string): string;
export declare function matcherWords(matcher: GuardRule["matcher"]): string;
export declare function appliesWords(rule: Pick<GuardRule, "applies_to">): string;
/** A rule's verdict as a row's chip says it: one short word an action; null for an action the model does not know. */
export declare function verdictOf(action: string | null | undefined): { key: "allow" | "deny" | "ask" | "classify"; word: string } | null;
/** A guard rule's detail line: where it applies when scoped, then what it looks at. */
export declare function ruleDetail(rule: Pick<GuardRule, "matcher" | "applies_to">): string;
export declare function detectorWords(detector: RedactRule["detector"]): string;
export declare function harnessGuardWords(h: { tool_guard: boolean; input_rewrite: boolean }): { tone: LineTone; text: string };
/** The classifier's readiness as a chip's word (none while nothing is known) and the sentence beside it. */
export declare function readinessLine(status: SecurityStatus | null | undefined): { tone: LineTone; word: string | null; text: string };
export declare function problemLines(problems: readonly PolicyProblem[] | undefined, feature: "redactor" | "guard"): string[];
export declare function classifierFieldsFor(provider: string): string[];

/** The rules a rule editor shows for a scope: its open draft, or what the scope holds. */
export declare function draftOf<T>(drafts: Readonly<Partial<Record<string, T[]>>>, scope: string, stored: T[]): { rules: T[]; dirty: boolean };
export declare function withDraft<T>(drafts: Readonly<Partial<Record<string, T[]>>>, scope: string, rules: T[]): Partial<Record<string, T[]>>;
export declare function withoutDraft<T>(drafts: Readonly<Partial<Record<string, T[]>>>, scope: string): Partial<Record<string, T[]>>;
