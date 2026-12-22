import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { durationSuffix, failedAt, failureNote, finishedLine, finishedWords, hasBody, holderBeside, verbsHere, liveSteps, progressCount, progressRows, resultStep, rowOpen, rowPressed, standsOpen, stepHolder } from "./progressModel.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CORE = join(HERE, "../../../../crates/bisa-core/src");

function variantsOf(file, name) {
  const src = readFileSync(join(CORE, file), "utf8");
  const body = src.match(new RegExp(`pub enum ${name} \\{([\\s\\S]*?)\\n\\}`));
  assert.ok(body, `${name} in ${file}`);
  return [...body[1].matchAll(/^\s{4}([A-Z][A-Za-z]*)[ ,{(]/gm)].map((m) => m[1].replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase());
}

test("every core step kind has a holder when waiting, and the ladder matches waiting_holder", () => {
  for (const kind of variantsOf("workflow.rs", "StepKind")) {
    assert.ok(stepHolder(kind, "waiting") !== null, `${kind} waiting has a holder`);
    assert.equal(stepHolder(kind, "running"), "agents");
    assert.equal(stepHolder(kind, "done"), null);
  }
  assert.equal(stepHolder("human", "waiting"), "you");
  assert.equal(stepHolder("approval", "waiting"), "you");
  assert.equal(stepHolder("wait", "waiting", "release"), "you");
  assert.equal(stepHolder("wait", "waiting", "signal"), "world");
  assert.equal(stepHolder("spawn", "waiting"), "world");
});

test("every catch the world moves waits on the world; only a release waits on you", () => {
  for (const until of variantsOf("workflow.rs", "WaitFor")) {
    assert.equal(stepHolder("wait", "waiting", until), until === "release" ? "you" : "world", until);
  }
  assert.equal(stepHolder("approval", "diverted"), null, "a diverted step holds nobody");
  assert.equal(stepHolder("emit", "running"), "agents", "an emit runs in the engine");
});

// The wire shape: the kind word beside the kind's own fields, as serde flattens it.
const step = (id, kind, extra = {}) => ({ id, name: id.toUpperCase(), kind, ...extra, then: [], join: "all", on_fail: { on_fail: "fail" }, retries: 0, max_visits: 3 });

test("a start and a parallel are no rows of work: a run reads from its first step of work", () => {
  const routed = {
    workflow: { steps: [step("begin", "start", { on: { event: "schedule", every: 3600 } }), step("fan", "parallel"), step("draft", "agent"), step("review", "approval")] },
    steps: { begin: { state: { state: "done" } }, fan: { state: { state: "done" } }, draft: { state: { state: "running" }, started_at: 10 } },
  };
  assert.deepEqual(progressRows(routed, { steps: [], current: ["draft"], reached: 0, total: 2 }, 20).map((r) => r.id), ["draft", "review"]);
  const ghost = { steps: [{ id: "begin", name: "Begin", kind: "start", state: { state: "pending" } }, { id: "a", name: "A", kind: "agent", state: { state: "pending" } }], current: [], reached: 0, total: 1 };
  assert.deepEqual(progressRows(null, ghost).map((r) => r.id), ["a"], "a ghosted plan too");
});
const run = {
  workflow: { steps: [step("draft", "agent"), step("review", "human", { options: [] }), step("ship", "approval"), step("end", "end")] },
  steps: {
    draft: { state: { state: "done" }, started_at: 100, finished_at: 160, work_item: "W1", output: { ok: true } },
    review: { state: { state: "waiting" }, started_at: 200 },
  },
};
const strip = { steps: [], current: ["review"], reached: 2, total: 4 };

test("rows follow the frozen workflow in order and carry state, holder, timing, output and verbs", () => {
  const rows = progressRows(run, strip, 260);
  assert.deepEqual(rows.map((r) => r.id), ["draft", "review", "ship", "end"]);
  assert.equal(rows[0].state.state, "done");
  assert.equal(rows[0].durationSecs, 60);
  assert.equal(rows[0].workItem, "W1");
  assert.deepEqual(rows[0].output, { ok: true });
  assert.equal(rows[0].holder, null);
  assert.equal(rows[1].holder, "you");
  assert.equal(rows[1].durationSecs, 60, "a live step counts to now");
  assert.deepEqual(rows[1].actions, ["answer", "done"]);
  assert.ok(rows[1].current);
  assert.equal(rows[2].state.state, "pending");
  assert.equal(rows[2].durationSecs, null);
  assert.deepEqual(rows[2].actions, []);
});

test("without a run the strip's definition ghosts as pending rows", () => {
  const ghost = { steps: [{ id: "a", name: "A", kind: "agent", state: { state: "pending" } }], current: [], reached: 0, total: 1 };
  const rows = progressRows(null, ghost);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].state.state, "pending");
  assert.equal(rows[0].kind, "agent");
  assert.deepEqual(rows[0].actions, []);
});

test("a row names the connector its step calls — a run's row and a plan's ghost alike — and no other kind names one", () => {
  const steps = [step("ask", "human"), step("hand-over", "connector", { connector: "zapier", operation: "trigger" }), step("unchosen", "connector")];
  const run = { workflow: { steps }, steps: {} };
  assert.deepEqual(progressRows(run, { current: [], steps: [] }).map((r) => r.connector), [null, "zapier", null]);
  // Before a run the strip is all there is, and its rows say it too.
  const ghost = { current: [], steps: [{ id: "ask", name: "Ask", kind: "human", connector: null, state: { state: "pending" } }, { id: "hand-over", name: "Hand over", kind: "connector", connector: "zapier", state: { state: "pending" } }, { id: "unchosen", name: "Unchosen", kind: "connector", state: { state: "pending" } }] };
  assert.deepEqual(progressRows(null, ghost).map((r) => r.connector), [null, "zapier", null]);
  // A field of that name on another kind is not a connector the step calls.
  assert.equal(progressRows({ workflow: { steps: [step("odd", "agent", { connector: "zapier" })] }, steps: {} }, { current: [], steps: [] })[0].connector, null);
});

test("the quiet line is a run's that ended without failing; a failure is the note's", () => {
  // "Finished done" said one thing twice: a run that came to its end finished, and the word is enough.
  assert.equal(finishedWords({ outcome: "done", steps: {} }), "The run finished.");
  assert.equal(finishedWords(null), "The run finished.");
  assert.equal(finishedWords({ outcome: "partial" }), "The run finished partial.", "an outcome this window has no word for is still said");
});

test("a finished run says when it ended and how long it took, and its result is the row that stands open", () => {
  const run = {
    outcome: "done",
    started_at: 100,
    finished_at: 190,
    workflow: { steps: [{ id: "draft", name: "Draft", kind: "agent" }, { id: "check", name: "Check", kind: "check" }, { id: "end", name: "Done", kind: "end" }] },
    steps: {
      draft: { state: { state: "done" }, seq: 3, output: { summary: "ok" } },
      check: { state: { state: "done" }, seq: 5, work_item: "wi1" },
      end: { state: { state: "done" }, seq: 6 },
    },
  };
  assert.deepEqual(finishedLine(run), { words: "The run finished.", at: 190, took: "took 1m" });
  assert.deepEqual(finishedLine({ outcome: "done" }), { words: "The run finished.", at: null, took: null }, "a time the node did not give is not invented");
  assert.deepEqual(finishedLine({ outcome: "done", started_at: 5, finished_at: null }), { words: "The run finished.", at: null, took: null });
  assert.deepEqual(finishedLine({ outcome: "done", finished_at: 9 }), { words: "The run finished.", at: 9, took: null });
  // The result is the newest step that left something to read — an output, or the item an agent worked in.
  assert.equal(resultStep(run), "check");
  assert.equal(resultStep({ ...run, steps: { ...run.steps, check: { state: { state: "done" }, seq: 5 } } }), "draft");
  assert.equal(resultStep({ ...run, steps: { end: { state: { state: "done" }, seq: 6 } } }), null, "nothing was produced: no row is opened for it");
  assert.equal(resultStep({ ...run, outcome: "failed" }), null, "a failed run opens where it failed, not on a result");
  assert.equal(resultStep({ ...run, outcome: null }), null, "a run still going has no result yet");
  assert.equal(resultStep({ ...run, outcome: null, cancelled: { cause: "stopped" } }), null);
  assert.equal(resultStep(null), null);
  assert.equal(resultStep({ outcome: "done" }), null);
  // Records the journal gave no order to still answer: one of them, never a throw.
  assert.ok(["a", "b"].includes(resultStep({ outcome: "done", steps: { a: { state: { state: "done" }, output: 1 }, b: { state: { state: "done" }, output: 2 } } })));
  // It stands open as the failed step does, and a person's word still closes it.
  assert.equal(standsOpen({ id: "check", current: false }, new Set(), null, "check"), true);
  assert.equal(standsOpen({ id: "draft", current: false }, new Set(), null, "check"), false);
  assert.equal(standsOpen({ id: "draft", current: false }, new Set(), null), false);
});

test("a row with nothing under it is not a thing to open, and a step's time says which number is the span", () => {
  const strip = { current: ["ask"], steps: [] };
  const run = {
    workflow: { steps: [{ id: "plan", name: "Plan", kind: "agent" }, { id: "ask", name: "Ask", kind: "human" }, { id: "ship", name: "Ship", kind: "agent" }, { id: "note", name: "Note", kind: "check" }] },
    steps: {
      plan: { state: { state: "done" }, started_at: 100, finished_at: 160, work_item: "wi1" },
      ask: { state: { state: "waiting" }, started_at: 160 },
      note: { state: { state: "done" }, started_at: 10, finished_at: 12, answer: { selected: [], text: "fine", unsure: false } },
    },
  };
  const rows = progressRows(run, strip, 220);
  const [plan, ask, ship, note] = rows;
  assert.deepEqual([hasBody(plan), hasBody(ask), hasBody(ship), hasBody(note)], [true, true, false, true]);
  assert.equal(hasBody(ship, 1), true, "a project the step made is a thing to open it for");
  assert.equal(hasBody({ ...ship, error: "boom" }), true);
  assert.equal(hasBody({ ...ship, output: 0 }), true, "an output of nought is still an output");
  // A pending step of a plan not started has no record and no verb.
  assert.deepEqual(progressRows(null, { current: [], steps: [{ id: "a", name: "A", kind: "agent", state: { state: "pending" } }] }).map((r) => hasBody(r)), [false]);
  // The row draws the door to its work item itself, with the transcript: the verbs under it are the rest, so no door is drawn twice.
  assert.deepEqual([verbsHere(plan), verbsHere(ask), verbsHere(ship)], [[], ["answer", "done"], []]);
  // A step that waits on the person says so on its chip: the holder's words beside it are for the others.
  assert.deepEqual(
    [holderBeside({ holder: "you" }), holderBeside({ holder: "agents" }), holderBeside({ holder: "world" }), holderBeside({ holder: null }), holderBeside({ holder: "a newer node's" })],
    [null, "agents working", "waiting on the world", null, null],
  );
  // "59m · 59m" was two numbers and no word: the span says whether it is over.
  assert.deepEqual([plan.span, ask.span, ship.span], ["took 1m", "1m so far", null]);
});

test("the count and the duration read as a person would say them", () => {
  assert.equal(progressCount(strip).label, "2 of 4 steps");
  assert.equal(progressCount({ reached: 0, total: 0 }).label, "No steps yet");
  assert.equal(progressCount({ reached: 0, total: 0 }, true).label, "No steps", "on a closed goal nothing is still to come");
  assert.equal(progressCount(strip, true).label, "2 of 4 steps", "a closed goal that ran says how far");
  assert.deepEqual(progressCount(undefined), { reached: 0, total: 0, label: "No steps yet" });
  // A row says how long its step took in the platform's one way of saying a span (`i18n/format.duration`).
  const took = (secs) => progressRows({ workflow: { steps: [step("a", "agent")] }, steps: { a: { state: { state: "done" }, started_at: 100, finished_at: 100 + secs } } }, { steps: [], current: [] }, 9999)[0].duration;
  assert.deepEqual([5, 125, 7200].map(took), ["5s", "2m", "2h"]);
  assert.equal(took(5400), "1h 30m", "an hour and a half is never rounded to two hours");
  assert.equal(took(93600), "1d 2h");
  const rows = progressRows(run, strip, 260);
  assert.deepEqual(rows.map((r) => r.duration), ["1m", "1m", null, null], "a step that never started says nothing");
  assert.ok(!readFileSync(join(HERE, "progressModel.mjs"), "utf8").includes("}s`"), "no unit is spelt in the model");
});

test("a spent step's row reads as a failed step with its error, and asks nothing", () => {
  const ring = {
    outcome: "done",
    workflow: { steps: [step("draft", "agent", { on_fail: { on_fail: "skip" } }), step("review", "human", { options: [], on_fail: { on_fail: "skip" } })] },
    steps: {
      draft: { state: { state: "failed" }, spent: true, visits: 3, seq: 11, started_at: 100, finished_at: 130, error: "entered 3 times; max_visits is 3", work_item: "W9" },
      review: { state: { state: "failed" }, spent: true, visits: 3, seq: 12, error: "entered 3 times; max_visits is 3" },
    },
  };
  const rows = progressRows(ring, { steps: [], current: [] }, 200);
  assert.deepEqual(
    rows.map((r) => [r.id, r.state.state, r.error, r.holder, r.visits, r.actions, r.current]),
    [
      ["draft", "failed", "entered 3 times; max_visits is 3", null, 3, ["open"], false],
      ["review", "failed", "entered 3 times; max_visits is 3", null, 3, [], false],
    ],
  );
  assert.equal(rows[0].duration, "30s");
  assert.equal(finishedWords(ring), "The run finished.", "the ring passed over its failures: the run is done");
  assert.equal(failureNote(ring), null, "and no failure is said over its steps");
  assert.deepEqual(failureNote({ ...ring, outcome: "failed" }), { head: "The run failed at REVIEW.", reason: "entered 3 times; max_visits is 3" });
});

test("a live step's row stands open and a quiet one closed, until a person says otherwise", () => {
  const nothing = new Set();
  assert.equal(rowOpen(nothing, "build", true), true);
  assert.equal(rowOpen(nothing, "build", false), false);
  assert.equal(rowOpen(new Set(["build"]), "build", false), true, "opened by hand");
  assert.equal(rowOpen(new Set(["!build"]), "build", true), false, "closed by hand");
  assert.equal(rowOpen(new Set(["!build"]), "review", true), true, "a word about one step says nothing of another");
});

test("a row pressed changes how it stands, and keeps a word only where it says other than the row does on its own", () => {
  const nothing = new Set();
  // A live row closed by hand, then opened again: no word is left.
  const closed = rowPressed(nothing, "build", true);
  assert.deepEqual([...closed], ["!build"]);
  assert.equal(rowOpen(closed, "build", true), false);
  assert.deepEqual([...rowPressed(closed, "build", true)], []);
  // A quiet row opened by hand, then closed again: no word is left.
  const opened = rowPressed(nothing, "ship", false);
  assert.deepEqual([...opened], ["ship"]);
  assert.equal(rowOpen(opened, "ship", false), true);
  assert.deepEqual([...rowPressed(opened, "ship", false)], []);
  assert.equal(nothing.size, 0, "the set handed in is never written to");
});

test("a step that goes quiet closes by itself unless it was opened by hand, and one closed by hand stays closed when it goes live again", () => {
  assert.equal(rowOpen(new Set(), "build", false), false, "it was open only because it was live");
  const byHand = rowPressed(new Set(), "build", false);
  assert.equal(rowOpen(byHand, "build", true), true);
  assert.equal(rowOpen(byHand, "build", false), true, "opened by hand: it stays open through the run");
  // Opened by hand while quiet, pressed while live: closed, and said so.
  const pressed = rowPressed(byHand, "build", true);
  assert.deepEqual([...pressed], ["!build"]);
  assert.equal(rowOpen(pressed, "build", true), false);
  // The words survive the memory, which keeps them as a list.
  const kept = new Set(JSON.parse(JSON.stringify([...pressed])));
  assert.equal(rowOpen(kept, "build", true), false);
});

test("the live steps are the ones running or waiting, in definition order — what the list's popover acts on", () => {
  const run = {
    workflow: { steps: [{ id: "start" }, { id: "build" }, { id: "review" }, { id: "ship" }, { id: "tell" }] },
    steps: { start: { state: { state: "done" } }, build: { state: { state: "running" } }, review: { state: { state: "waiting" } }, ship: { state: { state: "pending" } } },
  };
  assert.deepEqual(liveSteps(run).map((s) => s.id), ["build", "review"]);
  for (const none of [null, undefined, {}, { workflow: { steps: [{ id: "a" }] } }]) assert.deepEqual(liveSteps(none), []);
  const popover = readFileSync(new URL("../_goals/GoalActPopover.tsx", import.meta.url), "utf8");
  assert.ok(popover.includes("const live = liveSteps(run);") && !popover.includes('=== "waiting"'), "the popover repeats no rule");
});

test("a duration joins the line after the start time, and nothing joins nothing", () => {
  assert.equal(durationSuffix("3 min"), " · 3 min");
  for (const none of [null, undefined, ""]) assert.equal(durationSuffix(none), "");
});

test("a row's transcript is its work item, live while running or waiting, and nothing for a row that became no item", async () => {
  const { transcriptOf } = await import("./progressModel.mjs");
  assert.deepEqual(transcriptOf({ workItem: "01ITEM", state: { state: "running" } }), { item: "01ITEM", live: true });
  assert.deepEqual(transcriptOf({ workItem: "01ITEM", state: { state: "waiting", until: null } }), { item: "01ITEM", live: true });
  assert.deepEqual(transcriptOf({ workItem: "01ITEM", state: { state: "done" } }), { item: "01ITEM", live: false });
  assert.deepEqual(transcriptOf({ workItem: "01ITEM", state: { state: "failed" } }), { item: "01ITEM", live: false });
  assert.equal(transcriptOf({ workItem: null, state: { state: "running" } }), null, "a wait or a gate wrote nothing");
  assert.equal(transcriptOf({ workItem: null, state: { state: "pending" } }), null);
  assert.equal(transcriptOf(null), null);
});

test("a failed run names the step it failed at and the reason, as two facts the page can rank", () => {
  const run = {
    outcome: "failed",
    workflow: { steps: [{ id: "build", name: "Build" }, { id: "review", name: "Review" }] },
    steps: {
      build: { state: { state: "failed" }, seq: 3, error: "old" },
      review: { state: { state: "failed" }, seq: 9, error: "no harness available: [claude-code: claude not found on PATH]" },
    },
  };
  assert.deepEqual(failedAt(run), { id: "review", name: "Review", error: "no harness available: [claude-code: claude not found on PATH]" }, "the newest failure is the one the outcome is about");
  assert.deepEqual(failureNote(run), { head: "The run failed at Review.", reason: "no harness available: [claude-code: claude not found on PATH]" });
  assert.deepEqual(failedAt({ outcome: "failed", workflow: { steps: [] }, steps: { x: { state: { state: "failed" }, seq: 1 } } }), { id: "x", name: "x", error: null }, "the id when nothing names it");
  assert.equal(failedAt({ outcome: "failed", steps: {} }), null, "a failed run with no failed step on record");
  assert.equal(failedAt({ outcome: "failed" }), null, "nor with no record at all");
  assert.deepEqual(failureNote({ outcome: "failed", steps: {} }), { head: "The run failed.", reason: null }, "that it failed, where no step says where");
  assert.equal(failedAt({ outcome: "done", steps: { x: { state: { state: "failed" }, seq: 1 } } }), null, "a run that passed over a failure did not fail");
  assert.equal(failedAt({ outcome: "failed", cancelled: { cause: "stopped" }, steps: { x: { state: { state: "failed" }, seq: 1 } } }), null, "a cancelled run was stopped, whatever failed in it");
  assert.equal(failedAt(null), null);
  assert.equal(failureNote(null), null, "no note where nothing failed");
  assert.equal(failureNote({ outcome: "done", steps: { x: { state: { state: "failed" }, seq: 1 } } }), null);
});

test("a row stands open on its own while its step is live — or was when the page opened — and where the run failed", () => {
  const wasLive = new Set(["draft"]);
  assert.equal(standsOpen({ id: "build", current: true }, wasLive, null), true);
  assert.equal(standsOpen({ id: "draft", current: false }, wasLive, null), true, "live when the page opened");
  assert.equal(standsOpen({ id: "review", current: false }, wasLive, "review"), true, "the reason is read where the run stopped");
  assert.equal(standsOpen({ id: "ship", current: false }, wasLive, "review"), false);
  assert.equal(standsOpen({ id: "ship", current: false }, new Set(), null), false);
});

test("the Progress tab says a failure above the steps, in the danger roles, and keeps the quiet line for a run that ended otherwise", () => {
  const tab = readFileSync(new URL("./ProgressTab.tsx", import.meta.url), "utf8");
  const note = tab.indexOf("<RunFailedNote");
  assert.ok(note > 0 && note < tab.indexOf("<RunSteps"), "the note is read before the rows");
  assert.ok(tab.includes("const failure = finished ? failureNote(run) : null;"), "one reading of the run");
  assert.ok(tab.includes("<RunFailedNote head={failure.head} reason={failure.reason} next={goal.closed ? null : afterFailureWords(modeOf(goal), view.guidance)}>"), "where, then why, then who acts next");
  assert.ok(tab.includes("const ended = finished && run && !failure ? finishedLine(run) : null;") && tab.includes("{ended && run && ("), "the after-rows line is a done or a cancelled run's, with when it ended and how long it took");
  const drawn = readFileSync(new URL("./RunFailedNote.tsx", import.meta.url), "utf8");
  assert.ok(drawn.includes('className="flex flex-col gap-2 rounded-control border border-border bg-danger-soft px-3 py-2"'), "the danger wash with the plain edge");
  assert.ok(drawn.includes("text-danger") && drawn.includes("<ICON.danger"), "the head in danger ink with its glyph");
  assert.ok(drawn.includes('className="text-2xs leading-relaxed break-words text-text"'), "the reason in the text ink, whole");
  assert.ok(!/\b(?:warn|ok|danger)(?:-soft)?\/\d/.test(drawn), "no status colour with alpha");
  const steps = readFileSync(new URL("./RunSteps.tsx", import.meta.url), "utf8");
  assert.ok(steps.includes("const failedStep = failedAt(run)?.id ?? null;") && steps.includes("const open = standsOpen(r, wasLive, failedStep, result);"), "the failed row stands open — and a finished run's result beside it");
  assert.ok(steps.includes("expanded={rowOpen(said, r.id, open)}") && steps.includes("rowPressed(prev, r.id, open)"), "and a person's word on it is kept as for a live row");
});
