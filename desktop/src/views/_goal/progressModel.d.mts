import type { Answer, RunStrip, StepState, WorkflowRun } from "../../types";

export type StepHolder = "you" | "agents" | "world" | null;

export interface ProgressRow {
  id: string;
  name: string;
  kind: string;
  /** The connector a connector step calls; `null` for every other kind and for one not chosen yet. */
  connector: string | null;
  state: StepState;
  holder: StepHolder;
  startedAt: number | null;
  finishedAt: number | null;
  durationSecs: number | null;
  /** How long it took, or has been going, in words; `null` for a step that never started. */
  duration: string | null;
  /** The span as the row says it — *took 1m*, *1m so far*; `null` for a step that never started. */
  span: string | null;
  workItem: string | null;
  output: unknown | null;
  error: string | null;
  answer: Answer | null;
  visits: number;
  actions: string[];
  current: boolean;
}

export declare function stepHolder(kind: string, state: string, until?: string | null): StepHolder;
/** The rows: a run's frozen steps, or the strip's ghosted plan. Of the strip it reads the live steps and the plan, nothing else. */
export declare function progressRows(run: WorkflowRun | null | undefined, strip: Pick<RunStrip, "current" | "steps">, now?: number): ProgressRow[];
/** The transcript a row can show inline: its work item, and whether it is still being written. `null` for a row with no item. */
export declare function transcriptOf(row: Pick<ProgressRow, "workItem" | "state">): { item: string; live: boolean } | null;
/** Whether a step's row stands open: what a person said of it by hand, else as it stands on its own (`standsOpen`). */
export declare function rowOpen(said: ReadonlySet<string>, id: string, live: boolean): boolean;
/** Whether a row stands open on its own: live now or when the page opened, or the step the run failed at. */
export declare function standsOpen(row: Pick<ProgressRow, "id" | "current">, wasLive: ReadonlySet<string>, failedStep: string | null, result?: string | null): boolean;
/** The line under a run that ended without failing: its words, when it ended, how long it took. */
export declare function finishedLine(run: Pick<WorkflowRun, "outcome" | "started_at" | "finished_at"> | null | undefined): { words: string; at: number | null; took: string | null };
/** The step a finished run's result is read at; `null` for a run not done, or one that produced nothing. */
export declare function resultStep(run: Pick<WorkflowRun, "outcome" | "steps"> | null | undefined): string | null;
/** The holder's words beside a step's state chip: none when the chip says them (a step that waits on you) or nobody holds it. */
export declare function holderBeside(row: { holder: string | null }): string | null;
/** The verbs a row draws under itself: all its step admits but the door to its work item, which the row draws itself. */
export declare function verbsHere(row: Pick<ProgressRow, "actions">): string[];
/** Whether a row has anything under it; `made` counts the projects its step made. */
export declare function hasBody(row: Pick<ProgressRow, "error" | "output" | "workItem" | "answer" | "actions">, made?: number): boolean;
/** What a person has said after pressing a step's row. */
export declare function rowPressed(said: ReadonlySet<string>, id: string, live: boolean): ReadonlySet<string>;
export declare function progressCount(strip: RunStrip | null | undefined, closed?: boolean): { reached: number; total: number; label: string };
/** The steps of a run that are live — running or waiting — in definition order. */
export declare function liveSteps(run: WorkflowRun | null | undefined): WorkflowRun["workflow"]["steps"];
/** The quiet line under a run that ended without failing: what it came to. */
export declare function finishedWords(run: Pick<WorkflowRun, "outcome"> | null | undefined): string;
/** The step a failed run failed at, with the reason it recorded; `null` for a run that did not fail. */
export declare function failedAt(run: Pick<WorkflowRun, "outcome" | "cancelled" | "workflow" | "steps"> | null | undefined): { id: string; name: string; error: string | null } | null;
/** The failure note over a failed run's steps — where it failed, and the reason recorded; `null` where nothing failed. */
export declare function failureNote(run: Pick<WorkflowRun, "outcome" | "cancelled" | "workflow" | "steps"> | null | undefined): { head: string; reason: string | null } | null;

/** A duration as one more part of a line, or nothing. */
export declare function durationSuffix(duration: string | null | undefined): string;
