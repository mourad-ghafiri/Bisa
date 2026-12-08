/**
 * The three counts the pet stands by and an addon is told, tested where the
 * rule lives. No DOM.
 *
 * Run with `npm test` from `desktop/`.
 */
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { workSummary } from "./workSummaryModel.mjs";
import { standingState } from "../pet/petModel.mjs";

const row = (...kinds) => ({ needs_action: kinds.map((gate_kind) => ({ gate_kind })) });
/** A roster row: a worker on a step, in the state named. */
const session = (id, state, over = {}) => ({ id, kind: "worker", revision: 1, state: { state }, origin: { origin: "step", resumed: false }, children: [], ...over });

test("what waits, what is open for review and what is worked on are counted from the shell's lists and the roster's rows", () => {
  const ws = { inbox: [row("approval"), row("question"), row("approval", "question"), row()], waiting: 2, working: { c1: ["scout"], c2: [], c3: ["ada", "scout"] } };
  const roster = [session("s1", "running"), session("s2", "thinking"), session("s3", "starting"), session("s4", "waiting"), session("s5", "idle")];
  assert.deepEqual(workSummary(ws, roster), { waiting: 2, review: 2, working: 5, busyScope: "c1" }, "three workers at work and two conversations mid-turn");
  assert.deepEqual(workSummary({ inbox: [], waiting: 0, working: {} }, []), { waiting: 0, review: 0, working: 0, busyScope: null });
  assert.equal(workSummary({ inbox: [{ needs_action: null }, {}], waiting: 0, working: { c2: [] } }, []).working, 0, "a conversation nobody is mid-turn in is no work");
});

test("a wait is counted once: the Inbox is the ledger, and a harness at its prompt is already a row of it", () => {
  // The roster says one session waits; the Inbox holds its row. One wait, not two.
  assert.equal(workSummary({ inbox: [], waiting: 1, working: {} }, [session("s1", "waiting")]).waiting, 1);
  // The roster's row alone — a frame the Inbox has not drawn yet — is not a count the pet jumps to.
  assert.equal(workSummary({ inbox: [], waiting: 0, working: {} }, [session("s1", "waiting")]).waiting, 0);
});

test("the pet and an addon's summary read the one rule: they never say two things about one moment", () => {
  const busy = workSummary({ inbox: [], waiting: 0, working: { c9: ["scout"] } }, []);
  assert.equal(standingState(busy), "running");
  // A turn mid-thought and the hint its frame left are one count, not two.
  const turn = session("s1", "running", { kind: "conversation", conversation: "c9", origin: { origin: "turn", scope: "c9" } });
  assert.equal(workSummary({ inbox: [], waiting: 0, working: { c9: ["scout"] } }, [turn]).working, 1, "the row and its scope's hint are one turn");
  assert.equal(workSummary({ inbox: [], waiting: 0, working: { c9: ["scout"] } }, [turn, session("s2", "running")]).working, 2, "a worker on a step beside it is a second");
  assert.equal(standingState(workSummary({ inbox: [row("approval")], waiting: 0, working: { c9: ["scout"] } }, [])), "review", "a gate open outranks an agent working");
  assert.equal(standingState(workSummary({ inbox: [row("approval")], waiting: 1, working: {} }, [session("s1", "waiting")])), "waiting", "a session waiting on the person — its Inbox row — outranks both");
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  for (const reader of ["../pet/PetCompanion.tsx", "../addons/AddonLayer.tsx"]) {
    const text = src(reader);
    assert.ok(text.includes("workSummary(ws, sessions)"), `${reader} asks the model, the roster's rows to hand`);
    assert.ok(!text.includes('gate_kind === "approval"'), `${reader} restates no part of the rule`);
  }
});
