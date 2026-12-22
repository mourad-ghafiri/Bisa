/** Types for `goalPageModel.mjs`. */

import type { GateEntry, Goal, Listening, Step, WorkflowRun } from "../../types";

/** What of a run says where it stands. */
type RunEnd = Pick<WorkflowRun, "outcome" | "cancelled">;
/** A design, as far as its ways in go. */
type Design = { origin?: { origin?: string }; steps?: readonly Step[] };

export interface ListeningFacts {
  listening: Listening | null;
  /** The design begins on events: the goal's start arms them. */
  listens: boolean;
  /** The design's start by hand — where *Run now* begins; `null` when only events begin it. */
  manualEntry: string | null;
}

export declare const ADOPT_SUBJECT: string;
/** What the header names the goal by: its title over its statement, else the statement alone — never its id. */
/** The frames the goal page reads itself again on; `guided` only when its status moves the page. */
export declare const PAGE_FACTS: readonly string[];
export declare function wantsReload(payload: { type?: unknown; status?: unknown } | null | undefined): boolean;
export declare function headerWords(goal: { title?: string | null; statement?: string | null } | null | undefined): { title: string; subtitle: string | null };
export declare function adoptGateOf(pendingGates: readonly GateEntry[] | null | undefined): GateEntry | undefined;
export declare function runStanding(run: RunEnd | null | undefined): { finished: boolean; unfinished: boolean };
/** Whether an adoption is still owed among the goal's open questions, rebuilt from the journal. */
export declare function adoptionOwed(openQuestions: readonly { gate_kind?: string; subject?: string | null }[] | null | undefined): boolean;
export declare function isProposed(
  goal: Goal | null | undefined,
  pendingGates: readonly GateEntry[] | null | undefined,
  openQuestions?: readonly { gate_kind?: string; subject?: string | null }[] | null,
): boolean;
export declare function ownDesignOf<T extends { origin?: { origin?: string } }>(startable: T | null | undefined): T | null;
/** What the close dialog holds: the person's word on why, and the goal that takes this one's place. */
export interface CloseForm {
  rationale?: string | null;
  replacedBy?: string | null;
}
type GoalLike = { id: string; title?: string | null; statement?: string; status?: string; archived?: unknown };
/** The goal that took a closed goal's place, by its words; `null` when none did or the page has no row for it. */
export declare function supersededBy(
  goal: { closed?: { reason?: string; by?: string } | null } | null | undefined,
  goals: readonly { id: string; title?: string | null; statement?: string }[] | null | undefined,
): string | null;
export declare function replacements(goals: readonly GoalLike[] | null | undefined, goal: string): { id: string; label: string }[];
/** The body of `POST /goals/{id}/close`: a rationale, or the goal that replaces this one — never both. */
export declare function closeBody(form: CloseForm | null | undefined, goal: string): import("../../types").CloseGoalBody;
export declare function closeWords(form: CloseForm | null | undefined, goals: readonly GoalLike[] | null | undefined, goal: string): { records: string; closed: string };
export declare function listeningFacts(goal: Goal | null | undefined, startable: Design | null | undefined): ListeningFacts;
export declare function pageFacts<T extends Design>(data: {
  goal: Goal | null | undefined;
  run: RunEnd | null | undefined;
  pendingGates: readonly GateEntry[] | null | undefined;
  startable: T | null | undefined;
  /** `guidance.open_questions`: an adoption the journal still holds counts as proposed. */
  openQuestions?: readonly { gate_kind?: string; subject?: string | null }[] | null;
}): { closed: boolean; finished: boolean; unfinished: boolean; adoptGate: GateEntry | undefined; proposed: boolean; ownDesign: T | null } & ListeningFacts;
