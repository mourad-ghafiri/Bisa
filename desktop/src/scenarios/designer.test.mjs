/**
 * The workflow designer as a person edits one (03-workflows §The designer):
 * a stored workflow opens clean, an added step and a connection are one edit
 * each on the graph the canvas draws, the save is due after the quiet delay
 * and never later than the max wait, the save sends the base's revision and
 * moves with the answer, undo never lies about what is saved, our own echo
 * on the bus is not a reload, a conflict is a choice, and every status line
 * is the person's words. No DOM: the canvas renders nothing here.
 *
 * Run with `node --test desktop/src/scenarios/designer.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { MAX_QUIET_MULTIPLE, canRedoEdit, canUndoEdit, conflict, dirty, edit, keepMine, open, present, redoEdit, remoteDecision, saveDue, saveRequest, saveStarted, saveSucceeded, statusLine, takeTheirs, undoEdit } from "../views/_workflow/designerSession.mjs";
import { addStep, connect, removeStep, renameStep, setPositions, toGraph } from "../views/_workflow/workflowGraph.mjs";
import { GRID, NODE_HEIGHT, layout, nudgeFree, snapTo, tidy, withPositions } from "../views/_workflow/workflowLayout.mjs";
import { paneForSelection, panelTabs, pressPane } from "../views/_workflow/designerPanelModel.mjs";

const stored = (revision, name = "Ship it") => ({
  id: "01WF",
  name,
  description: "",
  inputs: [],
  steps: [{ id: "a", name: "A", kind: "approval", prompt: "?" }],
  origin: { origin: "workspace" },
  author: "ab".repeat(32),
  tags: [],
  revision,
  created_at: 0,
});
const DELAY = 800;

test("open, add a step, connect it, save — the graph, the due save, the revision and the status at every step", () => {
  let s = open(stored(1));
  assert.equal(dirty(s), false);
  assert.equal(statusLine(s), "Saved");
  assert.equal(saveDue(s, 1000, DELAY), null, "clean: nothing is due");
  assert.deepEqual(toGraph(present(s)).nodes.map((n) => n.id), ["a"]);

  // Add an agent step: one edit, one new node, no edge yet.
  const added = addStep(present(s), "agent");
  assert.equal(added.id, "agent");
  s = edit(s, added.wf, 1000);
  assert.equal(dirty(s), true);
  assert.equal(statusLine(s), "Unsaved edits");
  assert.deepEqual(toGraph(present(s)).nodes.map((n) => n.id), ["a", "agent"]);
  assert.deepEqual(toGraph(present(s)).edges, []);
  assert.equal(saveDue(s, 1000, DELAY), DELAY, "the quiet delay from the edit");
  assert.equal(saveDue(s, 1500, DELAY), 300, "measured from the edit, not from now");

  // Connect a → agent: legal; a → a and a flow out of nothing are refused with the reason the canvas says.
  const wired = connect(present(s), "a", "agent");
  assert.equal(wired.ok, true);
  assert.equal(connect(present(s), "a", "a").reason, "a step cannot flow into itself");
  assert.equal(connect(present(s), "a", "nope").reason, "both ends must be steps");
  s = edit(s, wired.wf, 1200);
  assert.deepEqual(toGraph(present(s)).edges.map((e) => [e.from, e.to, e.loop]), [["a", "agent", false]]);
  assert.equal(connect(present(s), "a", "agent").reason, "that flow already exists");
  // Typing keeps the save quiet, but never past the max wait.
  assert.equal(saveDue(s, 1200, DELAY), DELAY, "the quiet delay restarts from the last edit");
  assert.equal(saveDue(s, 1000 + MAX_QUIET_MULTIPLE * DELAY + 1, DELAY), 0, "ten delays after the first edit it goes now");

  // The save carries the base's revision; in flight nothing more is due; the answer moves the base.
  const req = saveRequest(s);
  assert.equal(req.kind, "update");
  assert.equal(req.revision, 1);
  assert.deepEqual(req.body.steps.map((x) => x.id), ["a", "agent"]);
  s = saveStarted(s, req.body);
  assert.equal(statusLine(s), "Saving…");
  assert.equal(saveDue(s, 5000, DELAY), null, "in flight: nothing more is due");
  s = saveSucceeded(s, { ...stored(2), ...req.body });
  assert.equal(s.base.revision, 2);
  assert.equal(dirty(s), false);
  assert.equal(statusLine(s), "Saved");
  // Our own echo is not a reload; a stranger's revision is worth a look.
  assert.equal(remoteDecision(s, 2), "ignore");
  assert.equal(remoteDecision(s, 3), "reload");
});

test("undo never lies: undoing past a save is dirty again against the saved base, redo lands back on it, and a rename rewrites every reference", () => {
  let s = open(stored(1));
  const added = addStep(present(s), "agent");
  s = edit(s, connect(added.wf, "a", "agent").wf, 1000);
  const req = saveRequest(s);
  s = saveSucceeded(saveStarted(s, req.body), { ...stored(2), ...req.body });
  assert.equal(canUndoEdit(s), true);
  s = undoEdit(s);
  assert.deepEqual(toGraph(present(s)).nodes.map((n) => n.id), ["a"], "back before the step");
  assert.equal(dirty(s), true, "what is on screen is not what is saved");
  assert.equal(saveRequest(s).revision, 2, "against the saved base, not the body's age");
  assert.equal(canRedoEdit(s), true);
  s = redoEdit(s);
  assert.equal(dirty(s), false, "redo lands on what was saved");
  // A rename moves the id and every flow that named it.
  const renamed = renameStep(present(s), "agent", "build");
  assert.ok(renamed.ok !== false, "a free name is taken");
  const wf = renamed.wf ?? renamed;
  assert.deepEqual(toGraph(wf).edges.map((e) => e.to), ["build"]);
  // Removing the step takes its flows with it.
  const removed = removeStep(wf, "build");
  const left = removed.wf ?? removed;
  assert.deepEqual(toGraph(left).nodes.map((n) => n.id), ["a"]);
  assert.deepEqual(toGraph(left).edges, []);
});

test("a conflict is a choice: keep mine sends again over the new base, take theirs drops the edit and is clean", () => {
  let s = open(stored(1));
  s = edit(s, { ...present(s), name: "Mine" }, 1000);
  const req = saveRequest(s);
  s = saveStarted(s, req.body);
  // The node refused: somebody saved revision 2 meanwhile.
  const theirs = stored(2, "Theirs");
  s = conflict(s, theirs);
  assert.match(statusLine(s), /conflict|changed|else/i);
  const mine = keepMine(s);
  assert.equal(present(mine).name, "Mine");
  assert.equal(saveRequest(mine).revision, 2, "sent again over the new base");
  const taken = takeTheirs(s);
  assert.equal(present(taken).name, "Theirs");
  assert.equal(dirty(taken), false);
  assert.equal(statusLine(taken), "Saved");
});

test("the picture is the person's: a drop lands where it was released and stays after a connect; the first edit writes every place; tidy is one edit", () => {
  // A stored workflow nobody placed: the canvas draws the layered picture.
  let s = open({ ...stored(1), steps: [{ id: "a", name: "A", kind: "approval", prompt: "?", then: [{ to: "b" }] }, { id: "b", name: "B", kind: "end" }] });
  let drawn = layout(present(s)).positions;
  assert.equal(present(s).steps.some((st) => st.position), false, "nothing written yet");
  assert.equal(drawn.get("b").y, drawn.get("a").y + NODE_HEIGHT + 72, "b under a, the layered way");

  // A palette drop, the way the canvas commits it: the step is added where
  // it was released, and every derived position is written with it.
  const at = nudgeFree(drawn, null, "agent", snapTo({ x: 500, y: 13 }, GRID));
  const added = addStep(present(s), "agent", undefined, at);
  s = edit(s, withPositions(added.wf, drawn), 1000);
  const body = present(s);
  assert.deepEqual(body.steps.find((st) => st.id === "agent").position, { x: 504, y: 16 }, "on the grid, where it was dropped");
  assert.deepEqual(body.steps.find((st) => st.id === "a").position, drawn.get("a"), "the first canvas edit writes the derived places too");
  assert.deepEqual(body.steps.find((st) => st.id === "b").position, drawn.get("b"));

  // Connecting a → agent moves nothing.
  const before = layout(present(s)).positions;
  const wired = connect(present(s), "a", "agent");
  assert.equal(wired.ok, true);
  s = edit(s, withPositions(wired.wf, before), 1100);
  const after = layout(present(s)).positions;
  assert.deepEqual([...after.entries()], [...before.entries()], "a flow changes no card's place");

  // A move is one edit; undo is one step back to the previous picture.
  s = edit(s, setPositions(present(s), new Map([["b", { x: 800, y: 800 }]])), 1200);
  assert.deepEqual(layout(present(s)).positions.get("b"), { x: 800, y: 800 });
  s = undoEdit(s);
  assert.deepEqual(layout(present(s)).positions.get("b"), before.get("b"), "one undo, the card is back");
  s = redoEdit(s);

  // Tidy: one edit, every card placed again, the list in reading order; undo brings the person's picture back.
  const tidied = tidy(present(s));
  assert.deepEqual(tidied.steps.map((st) => st.id), ["a", "b", "agent"], "steps read top to bottom, rank-mates in their order");
  assert.ok(tidied.steps.every((st) => st.position));
  s = edit(s, tidied, 1300);
  assert.notDeepEqual(layout(present(s)).positions.get("b"), { x: 800, y: 800 });
  s = undoEdit(s);
  assert.deepEqual(layout(present(s)).positions.get("b"), { x: 800, y: 800 }, "undo after tidy is the person's picture");
  assert.equal(canRedoEdit(s), true);
});

test("the right panel: a workflow exists from its first second, so Agent is never muted; a step picked while chatting shows its properties, and the Agent tab closes the column on a second press", () => {
  // *New workflow* created the workflow on the node before the designer
  // opened: the Agent pane is there to press at once.
  let panel = { open: true, tab: "agent" };
  const tabs = panelTabs({ open: panel.open, tab: panel.tab });
  assert.deepEqual(tabs.map((t) => [t.id, t.showing]), [["properties", false], ["agent", true], ["runs", false]]);
  assert.ok(tabs.every((t) => !("muted" in t)), "no tab is ever muted");
  const library = readFileSync(new URL("../views/Workflows.tsx", import.meta.url), "utf8");
  assert.ok(library.includes("api.createWorkflow(definitionBody(blankWorkflow()))") && !library.includes("workflow_new"), "the library creates, then opens the id");
  const designer = readFileSync(new URL("../views/WorkflowDesigner.tsx", import.meta.url), "utf8");
  assert.ok(!designer.includes("openDraft") && !designer.includes("draftHandoff") && designer.includes("id: string }"), "the designer opens a stored workflow only");
  // A step clicked on the canvas while the conversation shows: Properties.
  panel = paneForSelection(panel, "build");
  assert.deepEqual(panel, { open: true, tab: "properties" });
  // The Agent tab pressed: the conversation again; pressed once more: the column closes, the canvas has the room.
  panel = pressPane(panel, "agent");
  assert.deepEqual(panel, { open: true, tab: "agent" });
  panel = pressPane(panel, "agent");
  assert.deepEqual(panel, { open: false, tab: "agent" });
  assert.deepEqual(panelTabs(panel).map((t) => t.showing), [false, false, false], "a closed column marks no tab");
  // A step picked with the column closed opens it on Properties.
  assert.deepEqual(paneForSelection(panel, "ship"), { open: true, tab: "properties" });
  // The Runs tab: the workflow's runs of the workspace, beside the other two;
  // a second press closes the column like any tab.
  panel = pressPane({ open: true, tab: "properties" }, "runs");
  assert.deepEqual(panel, { open: true, tab: "runs" });
  assert.deepEqual(panelTabs(panel).map((t) => [t.id, t.showing]), [["properties", false], ["agent", false], ["runs", true]]);
  assert.deepEqual(pressPane(panel, "runs"), { open: false, tab: "runs" });
  assert.ok(designer.includes("<WorkflowRunsPane"), "the designer draws the Runs pane");
});

test("the designer's doors are on its surface: Run… on the header with why when it cannot, the problem count a door to the list, a first step said on a bare canvas", () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const designer = read("../views/WorkflowDesigner.tsx");
  // Run…: the row's own verb, on the header whatever the panel shows; disabled, it says why.
  assert.ok(designer.includes('const runDoor = runVerbs.items.find((item) => item.verb === "run");'));
  assert.ok(designer.includes("<Button size=\"sm\" disabled={!runDoor} disabledReason={runBlocked(data) ?? undefined} onClick={runDoor?.onSelect} data-run-door>"));
  // So the Runs pane holds no second one: it says whose runs it lists and where one starts.
  const pane = read("../views/_workflow/WorkflowRunsPane.tsx");
  assert.ok(!pane.includes("useWorkflowVerbs") && !pane.includes('variant="primary"') && pane.includes("const startable = workflowVerbs(row).run !== null;"));
  assert.ok(pane.includes('<EmptyState icon={ICON.run} title={t("workflow-runs-pane-no-runs-title")} hint={startable ? t("workflow-runs-pane-no-runs-yet") : undefined} action={null} />'));
  // The problem count opens the list: nothing picked, Properties shown, the list brought into view.
  assert.ok(designer.includes('<button type="button" className="rounded-full" data-problems-door onClick={showProblems}>'));
  assert.ok(designer.includes("setSelected(null);\n    showDesignerPane(\"properties\");\n    setProblemsAsked((n) => n + 1);") && designer.includes('querySelector("[data-problems]")?.scrollIntoView({ block: "nearest" })'));
  const inspector = read("../views/_workflow/Inspector.tsx");
  assert.ok(inspector.includes("{view.sections.map(block)}") && inspector.includes('<section key="problems" data-problems className="flex flex-col gap-2">'), "the workflow's page stacks its sections in the model's order");
  const list = read("../views/_workflow/ProblemsList.tsx");
  assert.ok(list.includes("rows: readonly ProblemRow[];") && !list.includes("PROBLEM_KIND_LABEL"), "the list draws the model's rows");
  // A bare canvas says the next act, with the door to the agent that can draft the flow; a frozen one never does.
  assert.ok(designer.includes("const firstStep = !frozen && onlyItsStart(body);") && designer.includes("{firstStep && (") && designer.includes('<Button size="sm" onClick={() => showDesignerPane("agent")}>'));
  // Keys are said in the platform's glyphs, never as "Mod+Z".
  const canvas = read("../views/_workflow/Designer.tsx");
  assert.ok(canvas.includes('chordLabel(t("workflow-designer-undo"), "Mod+Z")') && canvas.includes('chordLabel(t("workflow-designer-redo"), "Mod+Shift+Z")') && designer.includes("tooltip: chordLabel(tab.label, chord),"));
  const words = read("../../../locales/en/desktop/workflow.ftl");
  assert.ok(!words.includes("(Mod+"), "no chord is spelled in the catalog");
  // A run that is gone has its own page too.
  const run = read("../views/WorkflowRun.tsx");
  assert.ok(run.includes('if (read.standing === "gone") {') && run.includes('t("screens-workflow-run-not-here")') && run.includes('if (read.standing === "failed") {'));
});

test("the band over a frozen designer says what the panel's note says, in one wording, for one goal and for several", async () => {
  const { t } = await import("../i18n/l10n.mjs");
  const { readOnlyReason } = await import("../views/_workflow/inspectorModel.mjs");
  for (const n of [1, 3]) {
    const band = t("screens-workflow-designer-running-in-goals-read-only", { n });
    const note = readOnlyReason(true, { runningIn: n }).reason;
    const tail = note.slice(note.indexOf("Read-only"));
    assert.ok(band.endsWith(tail), `${band} | ${note}`);
    assert.ok(band.startsWith(`<lead>${note.slice(0, note.indexOf("."))}</lead>`), band);
  }
});

test("the canvas is named, walked and read: a name for every step and flow, one tab stop for the palette, the rail before its panel, kit tips, lines that keep their weight", () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  // Every step and flow has an accessible name from the catalog, handed through the kit canvas to the library.
  const canvas = read("../views/_workflow/Designer.tsx");
  assert.ok(canvas.includes('ariaLabel: stepAria(n.step, run ? stepStateWord(run.steps[n.id]?.state?.state ?? "pending") : null),') && canvas.includes("ariaLabel: flowAria(names, e, label),"));
  const kit = read("../ui/FlowCanvas.tsx");
  assert.ok(kit.includes("ariaLabel: n.ariaLabel,") && kit.includes("ariaLabel: e.ariaLabel,"));
  // The palette: one tab stop, the arrows walk it; disabled, it says why at the kit's one disabled weight.
  const palette = read("../views/_workflow/Palette.tsx");
  assert.ok(palette.includes("tabIndex={!disabled && stop ? 0 : -1}") && palette.includes("onKeyDown={onArrowKeys}") && palette.includes("nextRailIndex(e.key, items.indexOf(document.activeElement as HTMLElement), items.length)"));
  assert.ok(palette.includes("paletteTip(k, { compact, reason: disabled ? reason : null })") && palette.includes("opacity-45") && !palette.includes("opacity-50"));
  const designer = read("../views/WorkflowDesigner.tsx");
  assert.ok(designer.includes("disabledReason={readOnlyReason(frozen, { runningIn: running })?.reason}"));
  // The rail's tabs come before the panel they switch, and are drawn after it.
  const rail = designer.indexOf('<IconRail className="order-last"');
  assert.ok(rail > 0 && rail < designer.indexOf("{panel.open && ("), "the rail precedes its panel in the document");
  // A step card explains itself in the kit's tip, never a native title.
  const card = read("../views/_workflow/StepNode.tsx");
  assert.ok(!/\btitle=\{/.test(card) && card.includes("<Tooltip label={step.name || step.id}>"));
  // The legend is the model's, the accent's entry among it.
  assert.ok(read("../views/_workflow/RunOverlay.tsx").includes("{legendEntries().map((entry) => {"));
  // A flow keeps its weight at any zoom.
  assert.match(read("../theme/flow.css"), /\.bisa-flow \.react-flow__edge-path,\n\.bisa-flow \.react-flow__connection-path \{\n  vector-effect: non-scaling-stroke;\n\}/);
});

test("the inspector reads as a person does, and a run's page shows what its canvas means", () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const forms = (name) => read(`../views/_workflow/forms/${name}`);
  // A step's name first, at the pane's width; the id it is named by in flows under it.
  const common = forms("StepCommonForm.tsx");
  const name = common.indexOf('<Field label={t("workflow-inspector-name")}');
  assert.ok(name > 0 && name < common.indexOf('<Field label={t("workflow-step-common-form-id")}'), "the name before the id");
  // An option: what the person reads before the id their answer comes back as.
  const human = forms("HumanStepForm.tsx");
  assert.ok(human.indexOf('aria-label={t("workflow-human-step-form-option-label")}') < human.indexOf('aria-label={t("workflow-condition-editor-option-id")}') && human.includes("grid-cols-[2fr_1fr_auto]"));
  // Placeholders: each field only says it takes them; the grammar is the page's, once.
  for (const file of ["AgentStepForm.tsx", "ApprovalStepForm.tsx", "BoundaryEventsEditor.tsx", "CheckStepForm.tsx", "ConnectorStepForm.tsx", "EmitStepForm.tsx", "ForEachStepForm.tsx", "HumanStepForm.tsx", "JudgeStepForm.tsx", "NotifyStepForm.tsx", "SpawnStepForm.tsx", "SwitchStepForm.tsx", "WaitStepForm.tsx"]) {
    const text = forms(file);
    assert.ok(text.includes("TEMPLATE_MARK") && !text.includes("TEMPLATE_HINT"), `${file}: the mark, never the grammar`);
  }
  const inspector = read("../views/_workflow/Inspector.tsx");
  assert.ok(inspector.includes('case "placeholders":') && inspector.includes('<p key="placeholders" className="max-w-measure text-2xs leading-relaxed text-text-dim">'));
  // "required" is a fact about a field, never a caution.
  for (const file of ["SpawnStepForm.tsx", "ConnectorParts.tsx", "StartStepForm.tsx"]) assert.ok(!forms(file).includes('<Chip tone="warn">'), `${file}: no warn chip for a required field`);
  // The two dialogs open on their first field, as a goal's start dialog does.
  for (const file of ["RunWorkflowDialog.tsx", "TurnOnDialog.tsx"]) {
    const text = read(`../views/_workflow/${file}`);
    assert.ok(text.includes("const focus = useFirstField(form, verb);") && text.includes("initialFocus={focus}") && text.includes("<Button ref={verb} variant=\"primary\""), file);
  }
  // The strip above a run's canvas counts as the header does.
  const strip = read("../views/_workflow/RunOverlay.tsx");
  assert.ok(strip.includes('<span className="tnum text-text-dim">{facts.count}</span>') && !strip.includes("percent("), "one count, no second number");
  assert.ok(strip.includes("aria-valuenow={facts.reached} aria-valuemin={0} aria-valuemax={facts.total} aria-valuetext={facts.count}"));
  assert.ok(strip.includes("export function RunLegend("));
  // A workspace run's page: the legend over its canvas, the picked step's page beside it, and a Stop that looks like what it is.
  const page = read("../views/WorkflowRun.tsx");
  assert.ok(page.includes("<RunLegend />"));
  assert.ok(page.includes("{selected !== null && (") && page.includes("why={RUN_COPY}") && page.includes("run={run}\n                    closes\n                    onChanged={reload}"));
  // There the pane shows a pick and nothing else: the door at its head closes it and says so; in the designer it leads up to the workflow.
  const inspector2 = read("../views/_workflow/Inspector.tsx");
  assert.ok(inspector2.includes('{t("ui-dialog-close")}') && inspector2.split("<BackToWorkflow onSelect={onSelect} closes={closes} />").length === 4);
  assert.ok(page.includes('<Button size="sm" variant="danger" disabled={busy} onClick={() => setStopping(run.id)}>'));
});
