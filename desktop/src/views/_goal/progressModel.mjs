/**
 * The run read downward: one row per step of work of the frozen workflow,
 * in definition order, with what a person needs to follow it — state, who
 * holds it, when it moved, what it produced — and the verbs the step admits
 * right now (`stepActions`, the same rule the canvas uses). A `start` and a
 * `parallel` are no work of their own — one is done the moment the run
 * enters it, the other the moment it fans out — so they are not rows. The
 * holder word per step mirrors the core's `waiting_holder`, checked in the
 * test against the Rust source.
 */
import { HOLDER_LABEL } from "../_goals/goalStripModel.mjs";
import { stepActions, stepsCount } from "../_workflow/runView.mjs";
import { answerSummary } from "../../askModel.mjs";
import { duration } from "../../i18n/format.mjs";
import { t } from "../../i18n/l10n.mjs";

/** The kinds that route or begin and hold nobody: never a row of work. */
const NOT_WORK = new Set(["start", "parallel"]);

/**
 * Who a live step waits on: the core's ladder, step-sized. `null` when the
 * step is not live. A wait held by the world — a delay, a moment, a
 * schedule, a signal, a message, a project's change, a run's end, a platform
 * event — waits on the world; one a person releases, on you.
 */
export function stepHolder(kind, state, until = null) {
  if (state === "running") return "agents";
  if (state !== "waiting") return null;
  if (kind === "human" || kind === "approval") return "you";
  if (kind === "wait") return until === "release" ? "you" : "world";
  if (kind === "spawn") return "world";
  return "agents";
}

function rowOf(step, record, current, now) {
  const state = record?.state ?? { state: "pending" };
  const started = record?.started_at ?? null;
  const finished = record?.finished_at ?? null;
  const live = state.state === "running" || state.state === "waiting";
  const until = step.kind === "wait" ? (step.until?.until ?? null) : null;
  const secs = started === null ? null : finished !== null ? Math.max(0, finished - started) : live ? Math.max(0, now - started) : null;
  return {
    id: step.id,
    name: step.name || step.id,
    kind: step.kind,
    // The connector a connector step calls, for the mark its row wears; no other kind calls one.
    connector: step.kind === "connector" ? (step.connector ?? null) : null,
    state,
    holder: stepHolder(step.kind, state.state, until),
    startedAt: started,
    finishedAt: finished,
    durationSecs: secs,
    // How long, in the platform's one way of saying a span; nothing for a step that never started.
    duration: secs === null ? null : duration(secs),
    // The same span as the row says it, with the word that tells it from the time beside it: over, or still going.
    span: secs === null ? null : live ? t("goal-step-row-so-far", { duration: duration(secs) }) : t("goal-step-row-took", { duration: duration(secs) }),
    workItem: record?.work_item ?? null,
    output: record?.output ?? null,
    error: record?.error ?? null,
    answer: record?.answer ?? null,
    visits: record?.visits ?? 0,
    actions: stepActions(stepShape(step), record ?? null),
    current,
  };
}

/** `stepActions` reads the whole step; a row carries the kind tag only. */
function stepShape(step) {
  return step.shape ?? step;
}

/**
 * The rows. With a run, its frozen workflow in definition order; without one,
 * the strip's ghosted definition as pending rows — a chosen workflow that has
 * not started reads as the plan it is.
 * @param {object|null} run   the `WorkflowRun` or null
 * @param {object} strip      the node's `RunStrip`
 * @param {number} [now]      unix seconds, for a live step's elapsed time
 */
export function progressRows(run, strip, now = Math.floor(Date.now() / 1000)) {
  const current = new Set(strip?.current ?? []);
  if (run?.workflow?.steps) {
    // The wire flattens a step's kind: `kind` is the word, the kind's fields
    // sit beside it (`until` on a wait step), and `stepActions` reads the step as is.
    return run.workflow.steps
      .filter((s) => !NOT_WORK.has(s.kind))
      .map((s) =>
        rowOf(
          { id: s.id, name: s.name, kind: s.kind, connector: s.connector, until: s.kind === "wait" ? s.until : undefined, shape: s },
          run.steps?.[s.id] ?? null,
          current.has(s.id),
          now,
        ),
      );
  }
  return (strip?.steps ?? []).filter((s) => !NOT_WORK.has(s.kind)).map((s) => rowOf({ id: s.id, name: s.name, kind: s.kind, connector: s.connector, shape: null }, null, current.has(s.id), now));
}

/**
 * The steps of a run that are live — running or waiting — in definition
 * order: the ones a person may act on without opening the goal.
 * @param {{workflow?: {steps?: {id: string}[]}, steps?: Record<string, {state?: {state: string}}>} | null | undefined} run
 */
/** A duration after the time it started, as one more part of the line; nothing when there is none. */
export function durationSuffix(duration) {
  return duration === null || duration === undefined || duration === "" ? "" : ` · ${duration}`;
}

export function liveSteps(run) {
  return (run?.workflow?.steps ?? []).filter((s) => {
    const state = run.steps?.[s.id]?.state?.state;
    return state === "running" || state === "waiting";
  });
}

/**
 * The quiet line under a run that ended without failing: what it came to.
 * A failure is not said here — it is the note above the steps
 * (`failureNote`).
 * @param {{outcome?: string | null} | null | undefined} run
 */
export function finishedWords(run) {
  return t("goal-progress-run-finished", { outcome: run?.outcome ?? "done" });
}

/**
 * The line under a run that ended without failing, as facts: the words,
 * when it ended and how long it took — each `null` where the node gave no
 * time, never an invented one.
 * @returns {{words: string, at: number | null, took: string | null}}
 */
export function finishedLine(run) {
  const at = run?.finished_at ?? null;
  const started = run?.started_at ?? null;
  return { words: finishedWords(run), at, took: at !== null && started !== null ? t("goal-step-row-took", { duration: duration(Math.max(0, at - started)) }) : null };
}

/**
 * The step a finished run's result is read at: the newest step that left
 * something to read — an output, or the item an agent worked in. `null`
 * for a run that is not done, and for one that produced nothing.
 * @returns {string | null}
 */
export function resultStep(run) {
  if (run?.outcome !== "done") return null;
  const made = Object.entries(run.steps ?? {})
    .filter(([, r]) => r?.state?.state === "done" && ((r.output ?? null) !== null || !!r.work_item))
    .sort((a, b) => (b[1].seq ?? 0) - (a[1].seq ?? 0))[0];
  return made ? made[0] : null;
}

/**
 * Whether a step's row has anything under it: what went wrong, what it
 * produced, the item it became, the answer it was given, a verb it admits
 * now, or a project it made (`made`, counted by the screen from the
 * workspace). A row with nothing under it is not a thing to open.
 * @param {{error: string | null, output: unknown, workItem: string | null, answer: unknown, actions: readonly string[]}} row
 * @param {number} [made] the projects this step of this run made
 */
export function hasBody(row, made = 0) {
  return !!row.error || row.output !== null || !!row.workItem || !!answerSummary(row.answer) || row.actions.length > 0 || made > 0;
}

/**
 * The holder's words beside a step's state chip. A step that waits on the
 * person says so on the chip itself, so nothing is said twice; a step
 * nobody holds, or one held by a holder this window has no words for, has none.
 * @param {{holder: string | null}} row
 */
export function holderBeside(row) {
  return row.holder === null || row.holder === "you" ? null : (HOLDER_LABEL[row.holder] ?? null);
}

/**
 * The verbs a row draws under itself: every one its step admits but the
 * door to its work item — the row draws that door itself, beside the
 * transcript, and one door is enough.
 * @param {{actions: readonly string[]}} row
 */
export function verbsHere(row) {
  return row.actions.filter((a) => a !== "open");
}

/** A run that came to a failure of its own: a failed outcome, never a cancel. */
function runFailed(run) {
  return run?.outcome === "failed" && !run.cancelled;
}

/**
 * The step a failed run failed at — the newest step in `failed`, the one
 * the outcome is about — by id, by name (the id when nothing names it) and
 * with the reason it recorded. `null` for a run that did not fail: one that
 * passed over a failure is done, one that was stopped was cancelled.
 * @param {{outcome?: string | null, cancelled?: unknown, workflow?: {steps?: {id: string, name: string}[]}, steps?: Record<string, {state?: {state: string}, seq?: number, error?: string | null}>} | null | undefined} run
 * @returns {{id: string, name: string, error: string | null} | null}
 */
export function failedAt(run) {
  if (!runFailed(run)) return null;
  const failed = Object.entries(run.steps ?? {})
    .filter(([, r]) => r?.state?.state === "failed")
    .sort((a, b) => (b[1].seq ?? 0) - (a[1].seq ?? 0))[0];
  if (!failed) return null;
  const [id, record] = failed;
  return { id, name: run.workflow?.steps?.find((s) => s.id === id)?.name || id, error: record.error ?? null };
}

/**
 * The failure note over a failed run's steps, as two facts the page can
 * rank: its head — where the run failed, or, with no failed step on record,
 * that it did — and the reason the step recorded. `null` where nothing
 * failed, and then there is no note.
 * @returns {{head: string, reason: string | null} | null}
 */
export function failureNote(run) {
  if (!runFailed(run)) return null;
  const at = failedAt(run);
  return { head: at ? t("goal-progress-run-failed", { name: at.name }) : t("goal-progress-run-finished-failed"), reason: at?.error ?? null };
}

/**
 * Whether a step's row stands open on its own, before a person says
 * anything of it: its step is live, or was when the page opened — a row
 * that closed under the reader the moment its step finished would take what
 * it had just produced out of sight — or it is the step the run failed at,
 * so the reason is read where the run stopped, or the step a finished run's
 * result is read at (`resultStep`), so a goal that is done shows what it
 * came to.
 * @param {{id: string, current: boolean}} row
 * @param {ReadonlySet<string>} wasLive the steps live when the page opened
 * @param {string | null} failedStep the step a failed run failed at
 * @param {string | null} [result] the step a finished run's result is read at
 */
export function standsOpen(row, wasLive, failedStep, result = null) {
  return row.current || wasLive.has(row.id) || row.id === failedStep || row.id === result;
}

/** The word that says a person closed a step's row by hand, beside the step's id for one opened by hand. */
const closedWord = (id) => `!${id}`;

/**
 * Whether a step's row stands open: what a person said of it by hand, else
 * open while it is live. `said` holds a step's id for a row opened by hand
 * and `!<id>` for one closed by hand — the words the screen keeps.
 * @param {ReadonlySet<string>} said
 * @param {string} id the step
 * @param {boolean} live the step is live, or was when the page opened
 */
export function rowOpen(said, id, live) {
  if (said.has(id)) return true;
  return live && !said.has(closedWord(id));
}

/**
 * What a person has said after pressing a step's row: a row standing open
 * is closed, one standing closed is opened. A word is kept only where it
 * says other than the row does on its own — a live row closed, a quiet row
 * opened — so a step that goes quiet closes by itself unless it was opened
 * by hand. A new set either way.
 * @param {ReadonlySet<string>} said
 * @param {string} id the step
 * @param {boolean} live
 * @returns {Set<string>}
 */
export function rowPressed(said, id, live) {
  const open = rowOpen(said, id, live);
  const next = new Set(said);
  next.delete(id);
  next.delete(closedWord(id));
  if (open && live) next.add(closedWord(id));
  if (!open && !live) next.add(id);
  return next;
}

/**
 * "3 of 7 steps", from the strip's reached/total. With no steps: *No steps
 * yet* — or, on a closed goal, *No steps*: nothing is still to come.
 */
export function progressCount(strip, closed = false) {
  const reached = strip?.reached ?? 0;
  const total = strip?.total ?? 0;
  return { reached, total, label: stepsCount(reached, total, closed) };
}

/**
 * The transcript a step's row can show inline: its work item, and whether
 * the item is still being written — running or waiting — so the row tails
 * it; `null` for a row that became no item (a wait, a gate, a check).
 * @param {Pick<import("./progressModel.d.mts").ProgressRow, "workItem" | "state">} row
 */
export function transcriptOf(row) {
  if (!row?.workItem) return null;
  const live = row.state?.state === "running" || row.state?.state === "waiting";
  return { item: row.workItem, live };
}
