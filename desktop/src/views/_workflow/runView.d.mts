/**
 * Types for `runView.mjs`. This file is the only reason TypeScript never has
 * to read it.
 */

import type { RunStatus, RunSummary, Step, StepRecord, StepState, WorkflowRun } from "../../types";
import type { GraphEdge } from "./workflowGraph.mjs";

export type Role = "text-dim" | "accent" | "warn" | "ok" | "danger";
export type StepAction = "answer" | "done" | "decide" | "release" | "open";
export type EdgeTone = "default" | "taken" | "skipped";

export declare const STEP_TONE_TOKENS: Record<StepState["state"], Role>;
/** The states the legend above a run's canvas names, in order. */
export declare const LEGEND_STATES: readonly StepState["state"][];
/** A ring of the run's canvas with its word; `yours` is the accent's entry, *waiting on you*. */
export interface LegendEntry {
  key: string;
  /** The state whose glyph it wears. */
  state: StepState["state"];
  token: Role;
  word: string;
}
export declare function legendEntries(): LegendEntry[];
/** The word for a step's state. */
export declare function stepStateWord(state: string): string;
export declare function stepTone(run: WorkflowRun | null | undefined, id: string): Role;
export declare function branchesChosen(state: StepState | null | undefined): string[];
export declare function stepLabel(run: WorkflowRun | null | undefined, id: string): string;
/** The sentence beside the door to an agent step's work item: an agent is on it while it is live, worked on it after. */
export declare function openWords(record: Pick<StepRecord, "state"> | null | undefined): string;
/** The line beside a step's state chip: what the label adds to it, or `null` where it would say the state again. */
export declare function labelBeside(run: WorkflowRun | null | undefined, id: string): string | null;
export declare function progress(run: WorkflowRun | null | undefined): number;
/** "3 of 7 steps": the one way a count of steps is said; *No steps yet*, or *No steps* once nothing is to come. */
export declare function stepsCount(reached: number, total: number, over?: boolean): string;
export declare function currentSteps(run: WorkflowRun | null | undefined): string[];
export declare function firedBoundaries(run: WorkflowRun | null | undefined, id: string): Set<string>;
export declare function stepActions(step: Step, record: StepRecord | null | undefined): StepAction[];
/** The acts that make a waiting step the person's move. */
export declare const YOUR_ACTS: readonly StepAction[];
/** Whether the step waits on the person. */
export declare function yours(step: Step, record: StepRecord | null | undefined): boolean;
export declare function edgeTone(run: WorkflowRun | null | undefined, edge: GraphEdge): EdgeTone;
export declare function failedStep(run: WorkflowRun | null | undefined): { id: string; name: string; error: string | null } | null;
/** The step a run's canvas opens on: the first live one, else the one it failed at, else none. */
export declare function openingStep(run: WorkflowRun | null | undefined): string | null;

/** A moment the strip names: the word before it, and when. */
export interface OverlayMoment {
  word: string;
  at: number | null;
}
/** The strip above a run's canvas, as facts. */
export interface OverlayFacts {
  /** The run's status read off the run itself — the core's projection. */
  status: RunStatus;
  /** The status in words: its place when queued, its cause when cancelled. */
  word: string;
  tone: "quiet" | "accent" | "warn" | "ok" | "danger";
  queued: boolean;
  /** Its number among the goal's runs; `null` when the list does not hold it. */
  index: number | null;
  revision: number | null;
  /** How far it got, 0 to 100: the bar's width. */
  percent: number;
  /** The steps of work that reached an end of their own, over those there are — and the count in words, as a goal's header says it. */
  reached: number;
  total: number;
  count: string;
  /** The steps live right now. */
  live: string[];
  /** When it began: started, or queued while it waits its turn. */
  began: OverlayMoment;
  /** How it ended: finished, or the cause of its cancel; `null` while it goes. */
  ended: OverlayMoment | null;
}
export declare function overlayFacts(run: WorkflowRun, runs: readonly RunSummary[] | null | undefined): OverlayFacts;
