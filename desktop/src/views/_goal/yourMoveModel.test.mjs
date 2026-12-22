// How the Your-move band stands: open where the tab under it can spare the
// height, folded to its head elsewhere, and a person's word over both.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bandFolded, bandHead, bandTall, heldSteps } from "./yourMoveModel.mjs";

const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");

test("the band stands open over a tab that reads downward, folded elsewhere and where it would take half the height — and a person's word wins", () => {
  assert.equal(bandFolded({ said: null, roomy: true, tall: false }), false, "Progress, with room: the asks are open");
  assert.equal(bandFolded({ said: null, roomy: false, tall: false }), true, "over the map or the thread, the head alone");
  assert.equal(bandFolded({ said: null, roomy: true, tall: true }), true, "in a small window the steps keep their half");
  assert.equal(bandFolded({ said: false, roomy: false, tall: true }), false, "opened by hand: open");
  assert.equal(bandFolded({ said: true, roomy: true, tall: false }), true, "folded by hand: folded");
});

test("the band is tall when its asks take more than half of the scrollport under the header", () => {
  assert.equal(bandTall(293, 461), true, "1024 × 768: 293 px of 461");
  assert.equal(bandTall(276, 686), false, "1440 × 900: 276 px of 686");
  assert.equal(bandTall(230, 460), false, "half is not more than half");
  assert.equal(bandTall(120, 0), false, "a scrollport not laid out yet says nothing");
  assert.equal(bandTall(0, 400), false);
});

test("the folded head says how many things wait and what the first one asks, in its own words", () => {
  const question = { gate_id: "g1", expects: { kind: "answer" }, question: "## Is order 1042 paid?\nCheck the ledger." };
  const approval = { gate_id: "g2", expects: { kind: "decision" }, gate_kind: "escalation", subject: "approval:ship", question: "Release 1.4.2 is ready. Ship it?" };
  assert.deepEqual(bandHead([question]), { count: "one thing waits on you", line: "Is order 1042 paid?", counted: true });
  assert.deepEqual(bandHead([approval, question]), { count: "2 things wait on you", line: "Approve: Release 1.4.2 is ready. Ship it?", counted: true });
  assert.equal(bandHead([question], true).counted, false, "folded over one thing, the line is the whole of it: the count would only take its room");
  assert.equal(bandHead([approval, question], true).counted, true, "folded over more, the count says the line is not all");
  assert.equal(bandHead([]), null, "nothing owed, no band");
  assert.equal(bandHead(null), null);
});

test("the band draws the model: a head that is always there, the asks kept mounted while folded, the fold by measure never undone on its own", () => {
  const band = src("./YourMoveBand.tsx");
  assert.ok(band.includes("const folded = bandFolded({ said, roomy, tall });") && band.includes("const head = bandHead(actions, folded);"), "one rule");
  assert.ok(band.includes("{head.counted && <span"), "the count only where the model says it is said");
  assert.ok(band.includes("<div ref={cards} hidden={folded} className=\"flex flex-col gap-2\">"), "folded, the cards stay mounted: a typed answer is not lost to a fold");
  assert.ok(band.includes("setTall((was) => was || bandTall(el.scrollHeight, port.clientHeight));"), "the band whole, past its own cap — and a latch: folding makes it short, and that must not open it again");
  assert.ok(band.includes("aria-expanded={!folded}") && band.includes("onClick={() => setSaid(!folded)}"), "the head's button says and sets how the band stands");
  assert.ok(band.includes('{folded ? t("goal-your-move-band-answer") : t("goal-your-move-band-fold")}'), "Answer opens it in place; Fold puts it away");
  assert.ok(!band.includes("useCollapsed"), "no fold kept across goals: how it stands is this page's");
  // Both pages that mount the band say whether the tab under it can spare the height.
  assert.ok(src("../GoalDetail.tsx").includes('roomy={tab === "progress"}'));
  assert.ok(src("../WorkflowRun.tsx").includes('roomy={tab === "progress"}'));
});

test("the band holds a step's ask: the row of that step points up rather than asking the same thing again", () => {
  const actions = [
    { gate_id: "g1", run: "r1", step: "ask" },
    { gate_id: "g2", run: "r1", step: "sign" },
    { gate_id: "g3", run: null, step: null },
    { gate_id: "g4", run: "r0", step: "old" },
  ];
  assert.deepEqual([...heldSteps(actions, "r1")], ["ask", "sign"]);
  assert.deepEqual([...heldSteps(actions, "r0")], ["old"]);
  // An ask that names no run is this page's: a step's id is enough.
  assert.deepEqual([...heldSteps([{ step: "ask" }], "r1")], ["ask"]);
  assert.deepEqual([...heldSteps(null, "r1")], []);
  assert.deepEqual([...heldSteps(actions, null)], [], "a plan not started holds nothing");
});
