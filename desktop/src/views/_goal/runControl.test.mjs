/**
 * The run verbs a goal offers, and the words around them, tested where the
 * rule lives. Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { FROZEN_HINT, afterFailure, afterFailureWords, startVariant, anyRunLive, cancelWords, listenVerb, liveRun, panelFrozen, queuedRuns, restartWords, runIndex, runIsLive, runIsQueued, runRows, runStatus, runVerbs, runWords, stopWords, summaryIsLive, summaryIsQueued, liveSessionsOf, sessionsByGoal, spawnedOpen, listenOffer } from "./runControl.mjs";

const goal = { id: "01G", mode: "manual", closed: null };
const manual = { mode: "manual", design_enabled: true, phase: "manual", design: null, open_questions: [] };
const running = { id: "01R", started_at: 10, outcome: null, cancelled: null, steps: {} };
const queued = { id: "01Q", started_at: null, outcome: null, cancelled: null, steps: {} };
const done = { id: "01R", started_at: 10, outcome: "done", cancelled: null, steps: {} };
const failed = { id: "01R", started_at: 10, outcome: "failed", cancelled: null, steps: {} };
const stopped = { id: "01R", started_at: 10, outcome: null, cancelled: { cause: "stopped", rationale: null }, steps: {} };
const withdrawn = { id: "01Q", started_at: null, outcome: null, cancelled: { cause: "withdrawn" }, steps: {} };
const s = (id, status, over = {}) => ({ id, status, workflow: "01W", revision: 1, queued_at: Number(id.replace(/\D/g, "")) || 1, ...over });
const args = (over) => ({ goal, run: null, runs: [], guidance: manual, proposed: false, startable: true, ...over });
const none = { start: null, stop: null, restart: null };

test("a design that begins on events starts by listening; once the goal listens, a run by hand is Run now at its start by hand", () => {
  // Not listening yet: the start arms the design's start events.
  assert.deepEqual(runVerbs(args({ listens: true, manualEntry: "by-hand" })).start, { label: "Start listening…", queues: false, adopt: false, listen: true });
  assert.deepEqual(runVerbs(args({ listens: true, manualEntry: null })).start, { label: "Start listening…", queues: false, adopt: false, listen: true }, "an event-only design listens too");
  // Listening: a run by hand at its start by hand — queued behind a live run — or none when only events begin it.
  const listening = { ...goal, listening: { since: 5 } };
  assert.deepEqual(runVerbs(args({ goal: listening, listens: true, manualEntry: "by-hand" })).start, { label: "Run now…", queues: false, adopt: false, at: "by-hand" });
  assert.deepEqual(runVerbs(args({ goal: listening, listens: true, manualEntry: "by-hand", run: running, runs: [s("1", "running")] })).start, { label: "Run now…", queues: true, adopt: false, at: "by-hand" });
  assert.equal(runVerbs(args({ goal: listening, listens: true, manualEntry: null })).start, null, "only events begin it: nothing to run by hand");
  // A proposal still adopts first; a design by hand is unchanged.
  assert.equal(runVerbs(args({ proposed: true, listens: true })).start.adopt, true);
  assert.deepEqual(runVerbs(args()).start, { label: "Start run…", queues: false, adopt: false });
});

test("a listening goal's line offers Stop listening, and Listen again once a failure paused it", () => {
  assert.equal(listenVerb(goal), null, "a goal that does not listen");
  assert.deepEqual(listenVerb({ ...goal, listening: { since: 1 } }), { id: "stop", label: "Stop listening" });
  assert.deepEqual(listenVerb({ ...goal, listening: { since: 1, paused: { reason: { reason: "run_failed", run: "01R" }, at: 2 } } }), { id: "again", label: "Listen again" });
  assert.equal(listenVerb({ ...goal, listening: { since: 1 }, closed: { reason: "abandoned" } }), null, "a closed goal listens to nothing");
  assert.equal(listenVerb(null), null);
});

test("a run is live once started and until it has an outcome or is cancelled; queued until it starts", () => {
  assert.equal(runIsLive(running), true);
  assert.equal(runIsLive(queued), false, "a queued run is not live");
  assert.equal(runIsQueued(queued), true);
  assert.equal(runIsQueued(running), false);
  assert.equal(runIsQueued(withdrawn), false, "withdrawn is over, not queued");
  for (const r of [done, failed, stopped, withdrawn, null]) assert.equal(runIsLive(r), false);
  assert.equal(summaryIsLive({ status: "running" }), true);
  assert.equal(summaryIsLive({ status: "waiting" }), true);
  assert.equal(summaryIsLive({ status: "queued" }), false, "queued is not live");
  assert.equal(summaryIsQueued({ status: "queued" }), true);
  for (const st of ["done", "failed", "cancelled"]) assert.equal(summaryIsLive({ status: st }), false, st);
  assert.equal(anyRunLive(done, [s("1", "done"), s("2", "waiting")]), true, "the list is the safety net");
  assert.equal(anyRunLive(done, [s("1", "done"), s("2", "queued")]), false, "a queue alone is not live");
  assert.equal(liveRun(done, [s("1", "done"), s("2", "waiting")]), "2");
  assert.equal(liveRun(running, []), "01R");
  assert.equal(liveRun(done, [s("1", "done")]), null);
});

test("the queue is read in start order and a run's number is its place from the oldest", () => {
  const runs = [s("3", "queued", { position: 2 }), s("2", "queued", { position: 1 }), s("1", "waiting")];
  assert.deepEqual(queuedRuns(runs).map((r) => r.id), ["2", "3"]);
  assert.equal(runIndex(runs, "1"), 1);
  assert.equal(runIndex(runs, "3"), 3);
  assert.equal(runIndex(runs, "nope"), null);
  assert.deepEqual(runRows(runs).map((r) => [r.id, r.index, r.withdraw]), [["3", 3, true], ["2", 2, true], ["1", 1, false]], "newest first; withdraw on the queued rows alone");
  assert.equal(runRows(runs)[0].words.word, "queued · 2nd in line");
  assert.deepEqual(runRows(runs).map((r) => r.live), [true, true, true], "a row that is going or waiting its turn is never folded away by a list's bound");
  assert.deepEqual(runRows([s("2", "done"), s("1", "cancelled")]).map((r) => r.live), [false, false]);
});

test("the verb matrix: draft, live, queued, finished, closed, designing, adopt, stalled", () => {
  // A draft with a workflow: Start run…, nothing to stop or restart.
  assert.deepEqual(runVerbs(args()), { start: { label: "Start run…", queues: false, adopt: false }, stop: null, restart: null });
  // Live: a new run queues, the goal can stop and restart.
  assert.deepEqual(runVerbs(args({ run: running, runs: [s("1", "running")] })), {
    start: { label: "New run…", queues: true, adopt: false },
    stop: { label: "Stop", live: true, queued: 0, sessions: 0 },
    restart: { label: "Restart" },
  });
  // Live with a queue: the stop counts the queue.
  assert.deepEqual(runVerbs(args({ run: running, runs: [s("2", "queued", { position: 1 }), s("1", "running")] })).stop, { label: "Stop", live: true, queued: 1, sessions: 0 });
  // Only a queue, nothing live (the moment between a run's end and the next start): a stop withdraws it; a new run starts now.
  assert.deepEqual(runVerbs(args({ run: done, runs: [s("2", "queued", { position: 1 }), s("1", "done")] })), {
    start: { label: "New run…", queues: false, adopt: false },
    stop: { label: "Stop", live: false, queued: 1, sessions: 0 },
    restart: { label: "Restart" },
  });
  // Finished: New run… and Restart, no stop.
  for (const r of [done, failed, stopped]) {
    assert.deepEqual(runVerbs(args({ run: r, runs: [s("1", r.outcome ?? "cancelled")] })), {
      start: { label: "New run…", queues: false, adopt: false },
      stop: null,
      restart: { label: "Restart" },
    });
  }
  // A proposal: Adopt and start…, never a restart (nothing ran).
  assert.deepEqual(runVerbs(args({ proposed: true })), { start: { label: "Adopt and start…", queues: false, adopt: true }, stop: null, restart: null });
  // Closed, or no workflow: nothing, or nothing to start.
  assert.deepEqual(runVerbs(args({ goal: { ...goal, closed: { reason: "abandoned" } }, run: running })), none);
  assert.deepEqual(runVerbs(args({ startable: false, run: done })), { start: null, stop: null, restart: null });
  assert.deepEqual(runVerbs(args({ startable: false, run: running, runs: [s("1", "running")] })).stop, { label: "Stop", live: true, queued: 0, sessions: 0 }, "a stop needs no workflow");
  // A session working on the goal with no run going — a design wake, a turn in its thread — is a stop too.
  assert.deepEqual(runVerbs(args({ liveSessions: 1 })).stop, { label: "Stop", live: false, queued: 0, sessions: 1 }, "a wake or a turn alone offers a stop");
  const rows = [
    { goal: goal.id, state: { state: "thinking" } },
    { goal: goal.id, state: { state: "idle" } },
    { goal: "other", state: { state: "running" } },
    { goal: goal.id, state: { state: "aborted" } },
  ];
  assert.equal(liveSessionsOf(rows, goal.id), 1, "running or waiting counts; idle and ended do not");
  assert.deepEqual([...sessionsByGoal(rows).entries()], [[goal.id, 1], ["other", 1]]);
  const spawned = [
    { id: "p", origin: { origin: "captured" } },
    { id: "c1", status: "running", origin: { origin: "spawned", parent: "p" } },
    { id: "c2", status: "closed", origin: { origin: "spawned", parent: "p" } },
    { id: "g1", status: "draft", origin: { origin: "spawned", parent: "c1" } },
    { id: "x", status: "running", origin: { origin: "spawned", parent: "nobody" } },
  ];
  assert.equal(spawnedOpen(spawned, "p"), 2, "the open child and its open child; a closed child is not counted");
  assert.equal(spawnedOpen(spawned, "c2"), 0);
  // The Workflow Agent at work blocks a start and a restart, never a stop.
  const guided = { ...goal, mode: "guided" };
  const designing = { mode: "guided", design_enabled: true, phase: "design", design: { phase: "design", status: "working", since: 1, detail: null, session: null, live: true }, open_questions: [] };
  assert.deepEqual(runVerbs(args({ goal: guided, guidance: designing })), none, "designing");
  const repairing = { ...designing, phase: "repair", design: { ...designing.design, phase: "repair" } };
  assert.deepEqual(runVerbs(args({ goal: guided, guidance: repairing, run: failed, runs: [s("1", "failed")] })), none, "a failed run under repair is not restarted over the agent's head");
  const stalled = { ...designing, design: { ...designing.design, status: "stalled", live: false } };
  assert.deepEqual(runVerbs(args({ goal: guided, guidance: stalled, run: failed, runs: [s("1", "failed")] })), {
    start: { label: "New run…", queues: false, adopt: false },
    stop: null,
    restart: { label: "Restart" },
  }, "once the agent stopped, a person may");
});

test("the words: a run's status, a cancel's cause, a stop's and a restart's consequences", () => {
  assert.deepEqual(runWords(s("1", "queued", { position: 1 })), { word: "queued · next in line", tone: "quiet", at: 1, atWord: "queued" });
  assert.equal(runWords(s("3", "queued", { position: 3 })).word, "queued · 3rd in line");
  assert.deepEqual(runWords(s("1", "running", { started_at: 5 })), { word: "running", tone: "accent", at: 5, atWord: "started" });
  assert.equal(runWords(s("1", "waiting", { started_at: 5 })).tone, "warn");
  assert.deepEqual(runWords(s("1", "done", { started_at: 5, finished_at: 9 })), { word: "done", tone: "ok", at: 9, atWord: "finished" });
  assert.equal(runWords(s("1", "failed", { finished_at: 9 })).tone, "danger");
  assert.deepEqual(runWords(s("1", "cancelled", { finished_at: 9, cause: { cause: "stopped", rationale: "enough" } })), { word: "stopped", tone: "quiet", at: 9, atWord: "ended" });
  assert.equal(runWords(s("1", "cancelled", { cause: { cause: "withdrawn" } })).word, "withdrawn");
  assert.equal(runWords(s("1", "cancelled", { cause: { cause: "restarted" } })).word, "restarted");
  assert.equal(runWords(s("1", "cancelled", { cause: { cause: "closed", reason: { reason: "abandoned" } } })).word, "closed");
  assert.equal(runWords(s("1", "cancelled", { cause: { cause: "retired" } })).word, "retired", "a run of the workspace whose workflow was archived or deleted while it went");
  assert.equal(cancelWords(null), "cancelled");
  // A place's ending is the language's rule, chosen in the message (`ORDINAL`) — no English suffix is built in code.
  assert.deepEqual(
    [2, 3, 4, 11, 12, 13, 21, 22, 101].map((position) => runWords(s("9", "queued", { position })).word),
    ["2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st"].map((place) => `queued · ${place} in line`),
  );
  assert.ok(!readFileSync(new URL("./runControl.mjs", import.meta.url), "utf8").includes('"th"'), "the ending is the catalog's");

  assert.equal(stopWords({ live: true, queued: 0, liveSteps: 0 }), "The live run is cancelled. The goal stays open, ready for a new run.");
  assert.equal(stopWords({ live: true, queued: 2, liveSteps: 1 }), "The live run is cancelled — 1 step is live and its work stops. 2 queued runs are withdrawn. The goal stays open, ready for a new run.");
  assert.equal(stopWords({ live: false, queued: 1 }), "1 queued run is withdrawn. The goal stays open, ready for a new run.");
  // No run, a session: the Workflow Agent's wake or a thread's turn ends with the goal — and so do the goals it spawned.
  assert.equal(stopWords({ live: false, queued: 0, sessions: 1 }), "The 1 session working on it ends. The goal stays open, ready for a new run.");
  assert.equal(stopWords({ live: true, queued: 0, liveSteps: 0, sessions: 2, children: 1 }), "The live run is cancelled. The 1 goal it spawned is stopped with it. The goal stays open, ready for a new run.");
  assert.match(restartWords({ live: true, queued: 0, children: 2 }), /The 2 goals it spawned are stopped with it\.$/);
  assert.equal(restartWords({ live: false, queued: 0 }), null, "nothing live: no confirm");
  assert.equal(restartWords({ live: true, queued: 0 }), "The live run is cancelled and a new run of the same workflow starts at once with the same inputs.");
  assert.match(restartWords({ live: true, queued: 2 }), /the 2 queued runs keep their place behind it/);
  assert.match(restartWords({ live: true, queued: 1 }), /the 1 queued run keeps its place/);
});

test("the right panel is frozen exactly while a run is live — a queue freezes nothing", () => {
  assert.equal(panelFrozen(running, []), true);
  assert.equal(panelFrozen(done, [s("1", "done"), s("2", "waiting")]), true, "a live run in the list, whatever the pointer says");
  assert.equal(panelFrozen(done, [s("1", "done"), s("2", "queued")]), false, "a queue alone freezes nothing");
  assert.equal(panelFrozen(done, [s("1", "done")]), false);
  assert.equal(panelFrozen(failed, [s("1", "failed")]), false, "a failed run is over: the panel opens again");
  assert.equal(panelFrozen(stopped, [s("1", "cancelled")]), false);
  assert.equal(panelFrozen(null, []), false);
  assert.match(FROZEN_HINT, /read-only/);
  // The title and the tags can still change while a run goes: the note says what waits and what does not, never "the details" whole.
  assert.match(FROZEN_HINT, /statement/);
  assert.match(FROZEN_HINT, /title and tags can still change/);
  assert.match(FROZEN_HINT, /workflow/, "the workflow is frozen with the rest");
  assert.doesNotMatch(FROZEN_HINT, /Amend/, "no door into a running workflow is offered");
});

test("a run's status is the core's projection: running while any step runs, waiting while every live step waits", () => {
  // The rule restated (`WorkflowRun::status`), held to the source.
  const core = readFileSync(new URL("../../../../crates/bisa-core/src/run.rs", import.meta.url), "utf8");
  const rule = core.match(/pub fn status\(&self\) -> RunStatus \{([\s\S]*?)\n {4}\}/);
  assert.ok(rule, "WorkflowRun::status in run.rs");
  const said = rule[1].replace(/\s+/g, " ");
  assert.ok(said.includes("if self.cancelled.is_some() { return RunStatus::Cancelled; }"), "a cancel outranks an outcome");
  assert.ok(said.includes("None if self.started_at.is_none() => RunStatus::Queued"));
  assert.ok(said.includes("any(|r| r.state == StepState::Running) { RunStatus::Running } else { RunStatus::Waiting }"));

  const live = (steps) => ({ ...running, steps });
  assert.equal(runStatus(live({ a: { state: { state: "done" } }, b: { state: { state: "running" } } })), "running");
  assert.equal(runStatus(live({ a: { state: { state: "done" } }, b: { state: { state: "waiting" } } })), "waiting", "its one live step waits on a person: the run waits");
  assert.equal(runStatus(live({ a: { state: { state: "waiting" } }, b: { state: { state: "running" } } })), "running", "one step still runs");
  assert.equal(runStatus(live({})), "waiting", "nothing runs: between two events the run waits");
  assert.equal(runStatus(queued), "queued");
  assert.equal(runStatus(done), "done");
  assert.equal(runStatus(failed), "failed");
  assert.equal(runStatus(stopped), "cancelled");
  assert.equal(runStatus({ ...done, cancelled: { cause: "retired" } }), "cancelled", "a cancel outranks an outcome");
  assert.equal(runStatus(null), null);
});

// added by the coverage pass: runControl.test.mjs
test("a run status this build has no word for is said as the node said it", () => {
  const words = runWords({ status: "weird", queued_at: 7 });
  assert.equal(words.word, "weird");
  assert.equal(words.tone, "quiet");
  assert.equal(words.at, 7);
  assert.equal(runWords({}).word, "unknown");
});

test("a stop's words name each thing it ends — the live run and its work, the queue, the sessions, the children — and that the goal stays open", () => {
  const whole = stopWords({ live: true, queued: 2, liveSteps: 3, sessions: 1, children: 1 });
  for (const part of ["3", "2", "1"]) assert.ok(whole.includes(part), `${part} in: ${whole}`);
  const bare = stopWords({ live: false, queued: 0 });
  assert.ok(bare.length > 0 && !bare.includes("cancelled"), "nothing live: only that the goal stays open");
  const sessions = stopWords({ live: false, queued: 0, sessions: 2 });
  assert.ok(sessions.length > bare.length, "sessions working on the goal with no run are named");
  assert.equal(stopWords({ live: true, queued: 0, liveSteps: 0, sessions: 2 }).includes(sessions), false, "a live run says it already");
});

test("a restart confirms only when a run is live, counting the queue and the children", () => {
  assert.equal(restartWords({ live: false, queued: 3, children: 2 }), null, "a finished goal only starts a run");
  const said = restartWords({ live: true, queued: 1 });
  assert.ok(said && said.includes("1"));
  const alone = restartWords({ live: true, queued: 0 });
  const withChildren = restartWords({ live: true, queued: 0, children: 2 });
  assert.ok(withChildren.length > alone.length, "the children are named beside it");
});

test("the open goals a goal spawned are counted through every generation, never twice, and closed ones are left out", () => {
  const spawned = (id, parent, extra = {}) => ({ id, origin: { origin: "spawned", parent }, ...extra });
  const goals = [
    { id: "root" },
    spawned("c1", "root"),
    spawned("c2", "root", { status: "closed" }),
    spawned("g1", "c1"),
    spawned("g2", "c1", { closed: { at: 1 } }),
    spawned("other", "elsewhere"),
    { id: "captured", origin: { origin: "captured" } },
  ];
  assert.equal(spawnedOpen(goals, "root"), 2, "c1 and its g1");
  assert.equal(spawnedOpen(goals, "c1"), 1);
  assert.equal(spawnedOpen(goals, "nobody"), 0);
  assert.equal(spawnedOpen(null, "root"), 0);
  const loop = [spawned("a", "b"), spawned("b", "a")];
  assert.equal(spawnedOpen(loop, "a"), 2, "a cycle ends");
});

test("the runs as rows: newest first, numbered from the oldest, Withdraw for a queued one alone, live while going or queued", () => {
  const runs = [
    { id: "r1", number: 1, status: "done", queued_at: 10 },
    { id: "r2", number: 2, status: "running", queued_at: 20 },
    { id: "r3", number: 3, status: "queued", queued_at: 30 },
  ];
  const rows = runRows(runs);
  assert.deepEqual(rows.map((r) => r.id), ["r3", "r2", "r1"]);
  assert.deepEqual(rows.map((r) => r.index), [3, 2, 1]);
  assert.deepEqual(rows.map((r) => r.withdraw), [true, false, false]);
  assert.deepEqual(rows.map((r) => r.live), [true, true, false]);
  assert.ok(rows.every((r) => typeof r.words.word === "string" && r.words.word.length > 0));
  assert.deepEqual(runRows(null), []);
  assert.deepEqual(runRows([{ id: "x", status: "done" }, { id: "y", status: "done" }]).map((r) => r.index), [2, 1], "numbered among themselves when the node did not");
});

test("a start offered now is a start by listening when the verb says so, or when a proposal still to adopt begins on events", () => {
  assert.equal(listenOffer({ listen: true }, false, false), true);
  assert.equal(listenOffer({ listen: false }, true, true), true);
  assert.equal(listenOffer({ listen: false }, true, false), false, "a proposal by hand runs");
  assert.equal(listenOffer(null, false, true), false, "listens but nothing to adopt and no verb");
  assert.equal(listenOffer(undefined, true, true), true);
});

test("an auto goal after a done run offers New run and Restart, like the card", () => {
  const auto = { id: "01G", mode: "auto", closed: null };
  // Nobody owes it a design: the node's phase is the goal's status.
  const between = { mode: "auto", design_enabled: true, phase: "done", design: null, open_questions: [] };
  const v = runVerbs(args({ goal: auto, run: done, runs: [s("01R", "done")], guidance: between }));
  assert.equal(v.start?.label.length > 0, true, "a new run is offered");
  assert.ok(v.restart, "and a restart");
  // Captured with a workflow and not started: a start, no restart yet.
  const unstarted = { ...between, phase: "draft" };
  const first = runVerbs(args({ goal: auto, guidance: unstarted }));
  assert.ok(first.start && !first.restart);
  // While a design is owed and no fact has landed, neither is offered.
  const owed = { ...between, phase: "design" };
  assert.deepEqual(runVerbs(args({ goal: auto, guidance: owed })), none);
});

test("who acts next on a failed run is one answer, said in one sentence wherever the failure is read", () => {
  const on = { design_enabled: true };
  assert.equal(afterFailure("auto", on), "agent");
  assert.equal(afterFailure("guided", on), "either");
  assert.equal(afterFailure("manual", on), "you");
  // Designing switched off on this node: nobody repairs, whatever the mode says.
  assert.equal(afterFailure("auto", { design_enabled: false }), "you");
  assert.equal(afterFailure("guided", null), "you");
  assert.equal(afterFailureWords("auto", on), "The Workflow Agent repairs it and the platform starts again.");
  assert.equal(afterFailureWords("guided", on), "Restart it, start a new run, or wait for the Workflow Agent's repair.");
  assert.equal(afterFailureWords("manual", on), "Restart it, or start a new run.");
  // The three places read the one sentence.
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  assert.ok(read("./ProgressTab.tsx").includes("afterFailureWords(modeOf(goal), view.guidance)"));
  assert.ok(read("../_workflow/GoalWorkflowTab.tsx").includes("afterFailureWords(mode, guidance)"));
});

test("the start is the page's one solid button only while nothing of the goal runs: a start that queues steps back", () => {
  assert.equal(startVariant({ label: "Start run…", queues: false }), "primary");
  assert.equal(startVariant({ label: "New run…", queues: true }), "default");
  assert.equal(startVariant(null), "primary");
});
