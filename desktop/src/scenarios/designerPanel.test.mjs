/**
 * The workflow panel — the designer's Properties pane and the goal's
 * Workflow tab column — stable and clear (03-workflows §The designer).
 * Source guards on what the components must keep doing, and pure journeys
 * over the models they draw from. Run with
 * `node --test --import ./src/i18n/preload.mjs desktop/src/scenarios/designerPanel.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COALESCE_MS, canUndo, create, push, undo } from "../views/_workflow/history.mjs";
import { flowRef, keptSelection, selectionAfterDelete, stepSelection } from "../views/_workflow/selectionModel.mjs";
import { addStep, removeFlow, removeStep, replaceStep } from "../views/_workflow/workflowGraph.mjs";
import { inspectorView } from "../views/_workflow/inspectorModel.mjs";

const src = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));

test("the panel draws one model's view, in its order, through the kit's own pieces, and every edit writes the positions down first", () => {
  const inspector = src("views/_workflow/Inspector.tsx");
  assert.ok(inspector.includes("inspectorView({ selection: selected, workflow: value, problems, unreadable, edit: { readOnly: !!readOnly, editable: editable ?? null }, why, run })"), "the view is the model's, from the facts the host hands in");
  assert.ok(inspector.includes("{view.sections.map(section)}"), "a step's sections stack in the model's order");
  for (const name of ['case "run":', 'case "identity":', 'case "kind":', 'case "flow":', 'case "problems":', 'case "danger":']) assert.ok(inspector.includes(name), `${name} is drawn`);
  assert.ok(inspector.includes('const FLOW_FOLD = "workflow:inspector:flow";') && inspector.includes("useCollapsed(FLOW_FOLD, true)"), "Flow and failure is a kit fold, closed at first, kept as the person left it");
  assert.ok(inspector.includes("const commit = (next: D | ((body: D) => D), token: string | null = null) =>") && inspector.includes("onChange(typeof next === \"function\" ? (body: D) => withPositions(next(body), laid.positions) : withPositions(next, laid.positions), token);"), "one door for every edit: the derived positions written down, the token for the history");
  assert.ok(!/onChange\(replaceStep|onChange\(renameStep|onChange\(removeStep|onChange\(\{ \.\.\.value/.test(inspector), "no edit leaves by another door");
  assert.ok(inspector.includes("<SectionHeader flush") && inspector.includes("<Note") && inspector.includes("<ReadOnlyNote") && !inspector.includes("rounded-control border border-border bg-surface-2 px-2"), "sections and notes are the kit's, not hand-built boxes");
  assert.ok(inspector.includes('<Chip tone="danger" icon={ICON.warn}>') && inspector.includes("view.problems.count > 0"), "a step with problems wears their count beside its name");
  assert.ok(inspector.includes("onRenamed?.(step.id, to)") && inspector.includes("onSelect(stepSelection(to))"), "a rename keeps the page and tells the host");
  assert.ok(inspector.includes('if (view.kind === "flow")') && inspector.includes("removeFlow(value, ref)") && inspector.includes("flowRefAfterRelabel(ref, from.id, was, now)"), "a flow has a page: its ends, its branch to rename, Remove");
  assert.ok(inspector.includes('if (view.kind === "many")') && inspector.includes("<StepDoor"), "several picked is a word and a door to each");
  assert.ok(inspector.includes("<RunSection") && inspector.includes('fold={OUTPUT_FOLD}') && inspector.includes("<StepActions run={run.id} step={view.step}"), "a step in a run reads its record under This run, the output folded");
  assert.ok(!inspector.includes("header?:") && !inspector.includes("{header}"), "the unused header slot is gone");
});

test("the canvas reports every pick through xyflow's own listener, marks selected edges, and leaves the keymap's chord alone", () => {
  const canvas = src("ui/FlowCanvas.tsx");
  assert.ok(canvas.includes("onSelectionChange={handleSelection}") && !canvas.includes("onNodeClick") && !canvas.includes("onPaneClick"), "one source for the selection: the listener, never a node click alone");
  assert.ok(canvas.includes("if (!ready.current) return;") && canvas.includes("if (samePick(pick, pickRef.current)) return;"), "the mount's call and the echo of the props are no pick");
  // A mount React replays (StrictMode, in development) makes xyflow's mount call again: `ready` left standing took it for the person
  // clearing the selection, and a designer opened on a remembered step chased its own echo until React gave up.
  assert.match(canvas, /ready\.current = true;\s*return \(\) => \{\s*ready\.current = false;\s*\};\s*\}, \[\]\);/, "the canvas forgets it is ready when its effects are torn down, so a replayed mount's call is no pick either");
  assert.ok(canvas.includes("selected: e.selected,"), "an edge carries its selection to the mirror");
  assert.ok(canvas.includes('mod && !e.shiftKey && e.key.toLowerCase() === "d"'), "Mod+Shift+D is a keymap chord, not a duplicate");
  const escape = canvas.slice(canvas.indexOf('if (e.key === "Escape") {'), canvas.indexOf("if (readOnly) return;"));
  assert.ok(escape.includes("e.stopPropagation();") && escape.includes("onSelect?.({ nodes: [], edges: [] })") && escape.includes("liveNodes.some((n) => n.selected) || liveEdges.some((x) => x.selected)"), "Escape belongs to the selection first — cleared through the same door and stopped there, so the shell never closes the pane on that press — and precedes the read-only gate, since a pick is not an edit");
  const designer = src("views/_workflow/Designer.tsx");
  assert.ok(designer.includes("onSelect(selectionOf(pick))") && designer.includes("selectionAfterDelete(selected, gone.nodes, gone.edges)") && designer.includes("ref: flowRefOf(e)"), "the designer turns a pick into the shared value, and a delete leaves what remains picked");
  assert.ok(designer.includes("marked.nodes.includes(n.id)") && designer.includes("marked.edges.includes(e.id)"), "nodes and edges are marked from the one value");
  assert.ok(designer.includes("yourMove(n.step, run.steps[n.id])") && !designer.includes("YOUR_ACTS"), "whose move a step is comes from runView");
  assert.ok(src("views/_workflow/StepActions.tsx").includes("const mine = yours(step, record);"), "and StepActions wears the accent only then");
});

test("the hosts share the selection, coalesce a typed burst, land undo where the person was, and say why nothing may be edited", () => {
  const screen = src("views/WorkflowDesigner.tsx");
  assert.ok(screen.includes("useState<Selection>(() => stepSelection(memory.selected))") && screen.includes("rememberSelectedStep(id, storedSelection(selected))"), "the designer seeds from its memory and keeps a step as the bare id it always wrote");
  assert.ok(screen.includes("edit(s, typeof next === \"function\" ? next(present(s)) : next, Date.now(), { selection: selected, token })") && screen.includes("const landed = session ? landedSelection(session) : null;") && screen.includes("if (landed != null) setSelected(landed as Selection);"), "every edit is stamped and lands on the body as it stands; undo and redo land the selection from the session they left");
  assert.ok(between(screen, "const change = (next: NewWorkflowBody | ((body: NewWorkflowBody) => NewWorkflowBody), token: string | null = null) => {", "};").includes("toast.error(readOnlyReason(true, { runningIn: running })?.reason"), "a frozen designer says why instead of dropping the edit");
  assert.ok(screen.includes("data-scroll-keep={propertiesScrollName(selected)}") && screen.includes("onRenamed={(from, to) => moveKeptScroll(place, propertiesScrollName(stepSelection(from)), propertiesScrollName(stepSelection(to)))}"), "each page keeps its scroll, and a rename moves it");
  assert.ok(screen.includes("<ResizeHandle side=\"left\" size={fit.right ?? panelWidth}"), "the handle drags from the width drawn now");
  assert.ok(screen.includes("why={{ runningIn: running, saidAbove: frozen && !theirs }}"), "the designer hands its one reason in — and that its own band already says it, so the panel does not say it twice");
  assert.ok(screen.includes("{frozen && !theirs && ("), "the band stands exactly while the panel is told it does");
  const tab = src("views/_workflow/GoalWorkflowTab.tsx");
  const insp = src("views/_workflow/Inspector.tsx");
  // Undo and redo are functional updates in both hosts: a key landing while a save settles never puts a stale session back.
  assert.ok(!/setSession\(next\)/.test(screen) && !/setDraft\(next\)/.test(tab), "no host writes a session or a draft read at render time");
  assert.ok(between(screen, "const step = (dir: \"undo\" | \"redo\") => {", "};").includes("setSession((s) => {") && between(tab, "const step = (dir: \"undo\" | \"redo\") => {", "};").includes("setDraft((h) => {"), "undo and redo move the state as it stands");
  // A form's patch and a rename land on the body as it stands, never the one the form was rendered with.
  assert.ok(insp.includes("commit((body) => replaceStepIfPresent(body, step.id, next), token)") && insp.includes("commit((body) => renameStepIfPresent(body, step.id, to))"), "a field's commit on its way out resurrects nothing");
  assert.ok(tab.includes("push(h, typeof next === \"function\" ? next(h.present) : next,"), "the tab's edits land on the drawing as it stands");
  // A frozen designer saves nothing, and still counts an unsaved edit as unsaved; a designer left in conflict parks the person's head for the next visit.
  assert.ok(screen.includes("frozen: running > 0,") && screen.includes("registerDirtySource(`workflow:${id}`, {") && !screen.includes("frozen ? undefined : registerDirtySource"), "frozen is the autosave's to honour, not a reason to forget unsaved work");
  assert.ok(screen.includes("openWithMine(data.workflow, data.problems, takeParkedDesign(id))") && screen.includes("const body = parked(sessionRef.current);") && screen.includes("if (body) parkDesign(id, body);"), "a head left in conflict comes back as a conflict to settle");
  // The tab saves once at a time, keeps what was drawn during the save, says a dropped drawing, and picks one workflow at a time.
  assert.ok(tab.includes("if (!draft || saving) return;") && tab.includes("setDraft((h) => afterSaved(h, sent));") && tab.includes("const saveable = canSave({ draft, problems: draftProblems, validating: live.validating, error: live.error, saving });"), "the save's state is the model's");
  assert.ok(tab.includes('toast.info(t("workflow-goal-workflow-tab-drawing-dropped-run-started"));'), "a drawing dropped by a run is said");
  assert.ok(tab.includes("if (picking.current) return;") && src("views/_goal/DesigningCard.tsx").includes("if (!id || picking.current) return;"), "the pickers' writes go one at a time");
  assert.ok(tab.includes("warned: warned.current }") && tab.includes("warned.current = \"revision\" in e.payload"), "the moved-elsewhere word is said once per revision");
  // One right pane on the goal screen: the tab's inspector is the Details pane's Properties panel, filled through the slot the panel publishes.
  assert.ok(!tab.includes('role="complementary"') && !tab.includes("bisa.goal.workflow.inspector.width") && !tab.includes("useStoredSize(") && !tab.includes("<ResizeHandle"), "the tab draws no column of its own and keeps no width");
  assert.equal((tab.match(/<PropertiesPortal>/g) ?? []).length, 3, "the Properties panel is filled in every state the tab draws — never an empty fifth tab");
  assert.ok(tab.includes("<div ref={propsRoot} className=\"flex min-h-0 flex-1 flex-col\">") && tab.includes("data-scroll-keep={propertiesScrollName(selected)}") && tab.includes("useViewScroll(propsRoot, `${place}#workflow:inspector:${slot ? \"shown\" : \"closed\"}:${propertiesScrollName(selected)}`, place)"), "the tab owns the Properties scroll, each step's page its own, restored when the slot appears");
  assert.ok(tab.includes("propertiesReveal({ kind: aux.kind, panel: insp }, selected)") && tab.includes("setSearch(patch, { replace: true })") && tab.includes("if (sameSelection(revealed.current, selected)) return;"), "a pick shows Properties — replaced, never pushed — and the pick remembered at mount is no new pick");
  assert.ok(tab.includes("onRenamed={(from, to) => moveKeptScroll(place, propertiesScrollName(stepSelection(from)), propertiesScrollName(stepSelection(to)))}"), "a rename carries the kept scroll");
  assert.ok(!tab.includes("<ProblemsList") && !tab.includes("JSON.stringify(record.output") && !tab.includes("<StepActions"), "no second Problems block, no raw output strip, no actions above the step's own page: the Inspector draws them");
  const pane = src("views/_work/GoalInspector.tsx");
  const propertiesBody = pane.slice(pane.indexOf('{panel === "properties" ? ('), pane.indexOf(") : (", pane.indexOf('{panel === "properties" ? (')));
  assert.ok(propertiesBody.includes("<div ref={publishPropertiesSlot} className=\"flex min-h-0 flex-1 flex-col\" />") && !propertiesBody.includes("FROZEN_HINT") && !propertiesBody.includes("px-4"), "the Properties panel is the slot alone: no pane padding, no frozen hint over the Inspector's own note");
  assert.equal((pane.match(/publishPropertiesSlot/g) ?? []).length, 2, "the ref is the module's function itself, once — an inline arrow would remount the inspector every render");
  assert.ok(pane.includes("panelsFor({ properties })") && pane.includes("panelOf(param, offered)") && pane.includes("panelTabs(offered, { work: work_items.length })"), "the pane offers Properties when told, and its tabs are the model's");
  assert.ok(src("views/GoalDetail.tsx").includes('properties={tab === "workflow"}'), "Properties is offered while the Workflow tab shows");
  const slot = src("views/_goal/propertiesSlot.ts");
  assert.ok(slot.includes("createSlot<HTMLElement>()") && slot.includes("useSyncExternalStore(slot.subscribe, slot.current, () => null)"), "the slot is a published fact, read as the Details pane's own is");
  assert.ok(src("views/_goal/PropertiesPortal.tsx").includes("createPortal(children, slot)"), "and the tab fills it through a portal");
  const canvas = src("ui/FlowCanvas.tsx");
  assert.ok(canvas.includes("picked.current = liveNodes.find((n) => n.selected)?.id ?? null;") && canvas.includes("timer = setTimeout(() => centreOn(id), 60);") && canvas.includes("if (next === width) return;"), "a picked node stays in view when the canvas's room changes — the pane opening on a pick — at the person's zoom; nothing picked, nothing moves");
  const nothingYet = tab.slice(tab.indexOf('{designs(mode) ? ('), tab.indexOf("</PropertiesPortal>", tab.indexOf('{designs(mode) ? (')));
  assert.ok(nothingYet.includes('t("workflow-goal-workflow-tab-draw-steps")') && nothingYet.includes("closed ? null :"), "the empty Properties page offers the door its sentence names on a manual goal, none on a closed one");
  assert.ok(tab.includes("{ selection: selected, at: Date.now(), token })") && tab.includes("const landed = draft?.landed ?? null;") && tab.includes("if (landed != null) select(landed as Selection);"), "the draft's history is stamped and undo lands, from the drawing it left");
  assert.ok(tab.includes("why={why}") && tab.includes("runFinished: !!activeRun && !runLive") && tab.includes("onOpenDesigner={workflow && workflow.origin.origin !== \"goal\" ? () => navigate({ name: \"workflow\", id: workflow.id }) : undefined}"), "every read-only state has its reason, a library workflow its door to the designer");
  assert.ok(tab.includes("const kept = storedSelection(sel);") && tab.includes("setTransient(kept === null ? sel : null);"), "a step is the memory's; a flow or a box is the tab's for the moment");
});

test("a fit never magnifies: the canvas opens and refits within one set of bounds, a step drawn at most at its own size", () => {
  const canvas = src("ui/FlowCanvas.tsx");
  // A lone Start was fitted at 2× — a 440px card, its name larger than the page's title — and three steps at 1.7×.
  assert.ok(canvas.includes("const FIT = { padding: 0.2, maxZoom: 1 } as const;"), "one set of bounds");
  assert.ok(canvas.includes("fitViewOptions={FIT}") && canvas.includes("flow.fitView({ ...FIT, duration: 200 })"), "the opening fit and every refit use it");
  assert.ok(canvas.includes("minZoom={0.25}") && canvas.includes("maxZoom={2}"), "the person's own zoom keeps its range");
});

test("a canvas opens where its steps can be read: whole when that is readable, else on the step a run stands on, and Fit stays the whole picture", () => {
  const canvas = src("ui/FlowCanvas.tsx");
  const designer = src("views/_workflow/Designer.tsx");
  // Nine steps opened at 0.40–0.49 of their size — names at 6px — because the opening was the whole picture whatever its scale.
  assert.ok(canvas.includes('import { openingView } from "./flowFitModel.mjs";') && canvas.includes("const view = openingView({"), "where it opens is the model's");
  assert.ok(canvas.includes("if (view.whole) void flow.fitView({ ...FIT, duration: 200 });") && canvas.includes("else void flow.setViewport({ x: view.x, y: view.y, zoom: view.zoom }, { duration: 200 });"), "the library's own fit when the whole can be read, the model's place when it cannot");
  assert.ok(canvas.includes("const measured = useNodesInitialized();") && canvas.includes("if (opened.current || !measured) return;"), "once, from measured sizes");
  assert.ok(canvas.includes("const opened = useRef(opening !== null || nodes.length === 0);"), "a remembered place stays, and an empty canvas has nothing to open on");
  assert.ok(canvas.includes("if (fitKey === answeredFit.current) return;"), "Fit and Tidy are the person's ask: the whole picture, only when the key moves");
  assert.ok(designer.includes("openOn={openingStep(run)}"), "a run's canvas opens on the step it stands on or failed at");
});

test("every blur-commit field lands its draft on the way out, lists are keyed by place, groups are Labelled, icon buttons are named", () => {
  const forms = (name) => src(`views/_workflow/forms/${name}`);
  for (const [file, count] of [["JsonField.tsx", 1], ["TemplateField.tsx", 1], ["StepCommonForm.tsx", 1], ["BoundaryEventsEditor.tsx", 1], ["BranchName.tsx", 1], ["ExactFieldsEditor.tsx", 1], ["InputDefsEditor.tsx", 3], ["AgentStepForm.tsx", 1]]) {
    assert.equal((forms(file).match(/useCommitOnUnmount\(/g) ?? []).length, count, `${file} commits on unmount`);
  }
  assert.ok(src("ui/Field.tsx").includes("useCommitOnUnmount(draft !== String(value) ? draft : null"), "the kit's NumberInput too");
  assert.ok(forms("StepCommonForm.tsx").includes("const sent = useRef<string | null>(null);") && forms("StepCommonForm.tsx").includes("useCommitOnUnmount(problem === null && id !== step.id ? id : null, rename);"), "a rename is sent once, never twice");
  for (const [file, key] of [["DecideStepForm.tsx", "<div key={i} className=\"rounded-control"], ["SwitchStepForm.tsx", "<div key={i} className=\"flex flex-wrap"], ["JudgeStepForm.tsx", "<div key={i} className=\"flex flex-col"], ["BoundaryEventsEditor.tsx", "<BoundaryRow key={i}"], ["ExactFieldsEditor.tsx", "<div key={i} className=\"flex items-start"]]) {
    assert.ok(forms(file).includes(key), `${file}: rows keyed by place, so a renamed row keeps its focus`);
  }
  for (const [file, id] of [["HumanStepForm.tsx", "workflow-human-step-form-options"], ["BoundaryEventsEditor.tsx", "workflow-boundary-events-editor-boundary-events"], ["DecideStepForm.tsx", "workflow-decide-step-form-rules"], ["JudgeStepForm.tsx", "workflow-human-step-form-options"], ["MessageFilterFields.tsx", "workflow-message-filter-fields-from"], ["ScheduleFields.tsx", "workflow-wait-step-form-seconds"], ["ScheduleFields.tsx", "workflow-wait-step-form-cron"], ["SwitchStepForm.tsx", "workflow-switch-step-form-cases"], ["WaitStepForm.tsx", "workflow-wait-step-form-seconds"], ["WaitStepForm.tsx", "workflow-wait-step-form-cron"], ["SignalFilterFields.tsx", "workflow-wait-step-form-fields"], ["SignalFilterFields.tsx", "workflow-wait-step-form-topic"], ["ProjectFilterFields.tsx", "workflow-project-filter-fields-change"], ["MessageFilterFields.tsx", "workflow-message-filter-fields-kind"], ["RunFilterFields.tsx", "workflow-run-filter-fields-change"], ["GoalFilterFields.tsx", "workflow-goal-filter-fields-change"], ["WorkflowFilterFields.tsx", "workflow-workflow-filter-fields-change"], ["AgentFilterFields.tsx", "workflow-agent-filter-fields-change"]]) {
    const text = forms(file);
    assert.ok(text.includes(`<Labelled label={t("${id}")`) && !text.includes(`<Field label={t("${id}")`), `${file}: a group of controls is Labelled, never a <label>`);
  }
  const human = forms("HumanStepForm.tsx");
  assert.ok(human.includes('aria-label={t("workflow-human-step-form-recommend-option")} aria-pressed={o.recommended}') && human.includes('aria-label={t("workflow-human-step-form-remove-option")}'), "the two icon buttons are named, the toggle pressed");
  assert.ok(forms("ConditionEditor.tsx").includes('t("workflow-condition-editor-nth", { n: i + 1 })'), "a group's member is a word, not a machine's");
  assert.ok(forms("JsonField.tsx").includes('error={problem ? t("workflow-json-field-not-json", { problem }) : undefined}'), "a JSON refusal is the field's error, under the control");
  assert.ok(!/grid gap-3 @xs:grid-cols-2/.test(forms("AgentStepForm.tsx") + forms("StartStepForm.tsx") + forms("WaitStepForm.tsx") + forms("ScheduleFields.tsx") + forms("ConnectorStepForm.tsx")), "field pairs go two columns from @sm, as the common form's do");
  assert.ok(src("ui/Labelled.tsx").includes('role="alert"'), "Labelled carries an error of its own");
});

test("journeys: three keystrokes then a drag are two undos; a deleted step comes back selected; an edge-only delete keeps the step", () => {
  const wf = { name: "W", steps: [{ id: "start", name: "Start", kind: "start", on: { event: "manual" }, then: [{ to: "draft" }] }, { id: "draft", name: "Draft", kind: "agent", instructions: "", then: [] }] };
  const draft = stepSelection("draft");
  let h = create(wf);
  const typed = (body, text, at) => push(h, replaceStep(body, "draft", { ...body.steps[1], name: text }), { selection: draft, at, token: "step:draft" });
  h = typed(h.present, "D", 1000);
  h = typed(h.present, "Dr", 1200);
  h = typed(h.present, "Dra", 1400);
  const moved = { ...h.present, steps: h.present.steps.map((s) => (s.id === "draft" ? { ...s, position: { x: 100, y: 200 } } : s)) };
  h = push(h, moved, { selection: draft, at: 1400 + COALESCE_MS - 1 });
  assert.equal(h.past.length, 2, "the word is one entry, the drag another, within the window");
  h = undo(h, draft);
  assert.deepEqual([h.present.steps[1].name, h.present.steps[1].position, h.landed], ["Dra", undefined, draft]);
  h = undo(h, draft);
  assert.deepEqual([h.present.steps[1].name, h.landed], ["Draft", draft]);

  // Delete the step, undo: it is back, and selected again.
  h = create(wf);
  h = push(h, removeStep(h.present, "draft"), { selection: draft, at: 5000 });
  let selected = selectionAfterDelete(draft, ["draft"], []);
  assert.equal(selected, null);
  h = undo(h, selected);
  selected = keptSelection(h.landed, h.present);
  assert.deepEqual([h.present.steps.length, selected], [2, draft]);
  assert.equal(canUndo(h), false);

  // Delete only the flow into the step: the step stays picked, the flow's page is gone.
  const flow = flowRef("start", "draft");
  const many = { kind: "many", steps: ["draft"], flows: [flow] };
  const cut = removeFlow(wf, flow);
  assert.deepEqual(cut.steps[0].then, []);
  assert.deepEqual(selectionAfterDelete(many, [], ["start->draft"]), draft);
  assert.equal(keptSelection(flow, cut), null);
  // The panel over the cut workflow: the step's own page, no Remove while frozen, the flow's page says it is gone.
  assert.equal(inspectorView({ selection: draft, workflow: cut }).kind, "step");
  assert.equal(inspectorView({ selection: flow, workflow: cut }).flow.exists, false);
  // An added step is the selection the next entry is stamped with, and undoing the add lands on what was picked before it.
  let g = create(wf);
  const { wf: added, id } = addStep(g.present, "human");
  g = push(g, added, { selection: null, at: 1 });
  assert.equal(keptSelection(stepSelection(id), g.present)?.id, id);
  g = undo(g, stepSelection(id));
  assert.equal(keptSelection(g.landed, g.present), null, "the add undone, the new step's pick goes with it");
});

test("the canvas removes and duplicates through the graph's doors, the forms through their models, and the designer's clocks are named in one model", () => {
  const designer = src("views/_workflow/Designer.tsx");
  assert.ok(designer.includes("removeMany(value, { nodes: nodeIds, edges }, (id) => mayEdit(gate, id))") && designer.includes("duplicateFrom(value, id, positions)"), "one door each, past the gate");
  assert.ok(!designer.includes("let refused = 0") && !designer.includes("duplicateStep(base, id)"), "no counting or placing by hand");
  assert.ok(src("views/_workflow/forms/HumanStepForm.tsx").includes("set({ options: pickRecommended(options, i) })"), "the recommended mark is the model's rule");
  assert.ok(src("views/_workflow/forms/NotifyWhereFields.tsx").includes("scopeListed(") && src("views/_workflow/forms/NotifyWhereFields.tsx").includes("scopeOptions({"), "whether a scope is listed, and what the select offers, is the model's");
  assert.ok(src("views/_workflow/forms/NotifyStepForm.tsx").includes("<NotifyScopeSelect") && src("views/_workflow/forms/BoundaryEventsEditor.tsx").includes("<NotifyScopeSelect"), "a notify step and a boundary's post share the one place-and-author piece");
  const wait = src("views/_workflow/forms/WaitStepForm.tsx");
  assert.ok(!wait.includes("3600") && !wait.includes('"0 9 * * 1-5"') && wait.includes("DEFAULT_DELAY_SECS") && wait.includes("DEFAULT_CRON"), "a wait's defaults are the blank step's");
  assert.ok(src("views/_workflow/useDesignerSettings.ts").includes("designerSettingsOf(") && !src("views/_workflow/useLiveValidation.ts").includes("const VALIDATE_DELAY_MS"), "the settings and the validator's delay are the model's");
  assert.ok(src("views/_workflow/StartRunDialog.tsx").includes("toast.ok(startedWords({ adopt: !!adopt, listen, queued: did.queued }));"), "the start's closing word is the model's");
  const tab = src("views/_workflow/GoalWorkflowTab.tsx");
  assert.ok(tab.includes("listenOffer(offer, !!proposed, listens)") && src("views/_goal/RunVerbDialogs.tsx").includes("listenOffer(verbs.start, proposed, listens)"), "one listen rule for the tab and the dialogs");
  assert.ok(tab.includes("runIsQueued(activeRun)") && !tab.includes("started_at == null && !activeRun.cancelled"), "queued is run control's word");
});
