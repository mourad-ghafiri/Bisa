/**
 * A goal's life, as a person lives it: captured in each of the three modes,
 * designed or drawn, adopted with the project its work is done in, run and
 * run again until its list of runs needs a bound, closed with a word on why
 * or replaced by the goal that takes its place, then put away. No window is
 * opened and nothing is sent: the scenario steps the models the capture
 * dialog, the goal's page, its card on the list and the retirement dialog
 * step, and holds every body they build to the schema the node reads it by.
 *
 * Run with `node --test --import ./src/i18n/preload.mjs desktop/src/scenarios/goals.test.mjs`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { designView, kindWord } from "../views/_goal/designStatus.mjs";
import { GOAL_MODES, afterCapture, captureHint, captureToast, designs, modeSegments } from "../views/_goal/goalMode.mjs";
import { closeBody, closeWords, headerWords, pageFacts, replacements } from "../views/_goal/goalPageModel.mjs";
import { tabOf } from "../views/_goal/goalTabs.mjs";
import { finishedWords, liveSteps } from "../views/_goal/progressModel.mjs";
import { adoptAction, bandActions } from "../views/_goal/proposalRouting.mjs";
import { listenVerb, panelFrozen, runRows, runVerbs } from "../views/_goal/runControl.mjs";
import { cardMenu, listeningChip, queuedChip, rowVerbs, statusWord } from "../views/_goals/goalCardModel.mjs";
import { attachRefusedWords, canSubmit, goalBody } from "../views/_work/newGoalModel.mjs";
import { confirmWords, defaultChoices, deleteAvailable, destroys, planOf, retireSections, titleWords } from "../views/_work/retireModel.mjs";
import { RUNS_SHOWN, paneWindow } from "../views/_workflow/workflowRunsModel.mjs";
import { initialValues, inputHint, toRequest, validateInputs } from "../views/_workflow/workflowForm.mjs";
import { misfits } from "./schemaFit.mjs";
import { t } from "../i18n/l10n.mjs";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const SCHEMA = JSON.parse(read("../../api-schema.json"));
const fits = (name, body) => misfits(SCHEMA, name, body, {});

const ID = "01ARZ3NDEKTSV4RRFFQ69G5FAV";
const OTHER = "01ARZ3NDEKTSV4RRFFQ69G5FAW";
const PROJECT = "01ARZ3NDEKTSV4RRFFQ69G5FAX";
const guidanceOf = (mode, design = null) => ({ mode, design_enabled: true, phase: designs(mode) ? "design" : "manual", design, open_questions: [] });
const goalOf = (mode, over = {}) => ({ id: ID, mode, title: "Ship the report", statement: "Ship the quarterly report.", closed: null, workflow: null, run: null, listening: null, ...over });
const summary = (n, status, over = {}) => ({ id: `r${n}`, number: n, status, workflow: "01W", revision: 1, queued_at: n, ...over });

test("capture, in each of the three modes: what is sent, what is said, and where the person lands", () => {
  assert.deepEqual([...GOAL_MODES], ["auto", "guided", "manual"]);
  assert.deepEqual(modeSegments().map((s) => s.label), ["Auto", "Guided", "Manual"]);
  assert.equal(canSubmit({ statement: "  ", busy: false, uploading: false }), false, "a capture waits for a statement");
  const said = {};
  for (const mode of GOAL_MODES) {
    const body = goalBody({ statement: " Ship the quarterly report. ", mode, assignees: [], tags: [], documents: [] });
    assert.deepEqual(fits("NewGoalBody", body), [], `${mode}: the body is the node's shape`);
    assert.deepEqual(body, { statement: "Ship the quarterly report.", mode }, "only what was set travels");
    said[mode] = [captureHint(mode), captureToast(mode), afterCapture(mode)];
    // Before any run, the goal's page says who owes the workflow.
    const card = designView(guidanceOf(mode), goalOf(mode), { now: 10 });
    assert.equal(card.kind, designs(mode) ? "scheduled" : "manual");
    assert.equal(kindWord(card.kind), card.kind);
    assert.equal(card.offerPick, !designs(mode), "nobody picks a workflow over the Workflow Agent's head");
    assert.equal(runVerbs({ goal: goalOf(mode), run: null, runs: [], guidance: guidanceOf(mode), proposed: false, startable: false }).start, null, "and nothing starts with no workflow");
  }
  assert.equal(new Set(Object.values(said).map(([hint]) => hint)).size, 3, "each mode says what it will do");
  assert.equal(new Set(Object.values(said).map(([, toast]) => toast)).size, 3);
  assert.deepEqual([said.auto[2], said.guided[2], said.manual[2]], [null, null, { tab: "workflow", edit: "1" }], "a manual goal opens on its designer");
  assert.equal(tabOf(said.manual[2].tab), "workflow");
  assert.equal(tabOf("nowhere"), "progress", "a stale link never lands nowhere");
  // Who carries it — the agents and teams the dialog picked — travels in the wire's word: the Workflow Agent staffs from them alone.
  const forTeam = goalBody({ statement: "Ship", mode: "auto", assignees: ["team:01TEAM"], tags: ["ops"], documents: [] });
  assert.deepEqual(forTeam.assignees, ["team:01TEAM"]);
  assert.deepEqual(fits("NewGoalBody", forTeam), []);
  const carried = goalBody({ statement: "Ship", mode: "guided", assignees: ["agent:developer", "team:01TEAM"], tags: [], documents: [] });
  assert.deepEqual(carried.assignees, ["agent:developer", "team:01TEAM"]);
  assert.deepEqual(fits("NewGoalBody", carried), []);
  // Projects handed over with the capture are attached one by one: a refusal is said once, and the goal stands.
  assert.equal(attachRefusedWords([]), null);
  assert.equal(attachRefusedWords([{ project: PROJECT, reason: "the project is archived" }]), "The goal stands, but 1 project could not be attached to it: the project is archived");
});

test("a guided goal: the proposal is the landing, adopted with the project its work is done in — which the start attaches", () => {
  const goal = goalOf("guided", { workflow: "01W" });
  const gate = { id: "g1", gate: "approval", subject: "adopt:01W@1" };
  const proposal = { gate_id: "g1", gate_kind: "approval", subject: "adopt:01W@1", question: "Adopt?", proposal: { name: "Report", steps: [] }, home: { home: "goal", goal: ID } };
  const question = { gate_id: "g2", gate_kind: "escalation", subject: "guard:Bash", question: "Allow?", home: { home: "goal", goal: ID } };
  const design = { id: "01W", name: "Report", origin: { origin: "goal" }, inputs: [{ name: "project", label: "Project", kind: "project", required: true }, { name: "tone", label: "Tone", kind: "choice", options: ["plain", "warm"], default: "plain" }], steps: [] };
  const facts = pageFacts({ goal, run: null, pendingGates: [gate], startable: design });
  assert.deepEqual([facts.proposed, facts.adoptGate, facts.ownDesign?.id, facts.closed], [true, gate, "01W", false]);
  assert.equal(adoptAction([question, proposal]), proposal, "the Progress tab shows the plan");
  assert.deepEqual(bandActions([question, proposal]), [question], "and the band everything else — shown once, not twice");
  const verbs = runVerbs({ goal, run: null, runs: [], guidance: guidanceOf("guided", { phase: "design", status: "proposed", since: 1, detail: null, session: null, live: false }), proposed: facts.proposed, startable: true });
  assert.deepEqual(verbs, { start: { label: "Adopt and start…", queues: false, adopt: true }, stop: null, restart: null });

  // The run form: the project is asked for, and the line under it says what picking one does.
  let values = initialValues(design.inputs);
  assert.deepEqual(values, { project: "", tone: "plain" });
  assert.deepEqual(validateInputs(design.inputs, values), { project: "Pick one first." });
  values = { ...values, project: PROJECT };
  assert.deepEqual(validateInputs(design.inputs, values), {});
  assert.equal(inputHint(design.inputs[0], "goal"), "Required. Picking one attaches it to the goal when the run starts: you say where the work is done.");
  assert.deepEqual(toRequest(design.inputs, values), { project: PROJECT, tone: "plain" }, "typed by kind, as the node reads them");
});

test("a goal run again and again: the list keeps a bound, the runs still to end lead it, and the page and the card offer the same verbs", () => {
  const goal = goalOf("manual", { workflow: "01W", run: "r130" });
  const finished = Array.from({ length: 129 }, (_, i) => summary(i + 1, i % 9 === 0 ? "failed" : "done", { started_at: i + 1, finished_at: i + 2 }));
  const runs = [...finished, summary(130, "waiting", { started_at: 130 }), summary(131, "queued", { position: 1 }), summary(132, "queued", { position: 2 })];
  const rows = runRows(runs);
  assert.deepEqual(rows.slice(0, 3).map((r) => [r.index, r.words.word, r.live, r.withdraw]), [
    [132, "queued · 2nd in line", true, true],
    [131, "queued · next in line", true, true],
    [130, "waiting", true, false],
  ]);
  const first = paneWindow(rows);
  assert.deepEqual([first.rows.length, first.hidden, first.more], [RUNS_SHOWN, 82, RUNS_SHOWN], "a page, and what Show older brings");
  const older = paneWindow(rows, RUNS_SHOWN * 2);
  assert.deepEqual([older.rows.length, older.hidden, older.more], [100, 32, 32]);
  assert.equal(paneWindow(rows, RUNS_SHOWN * 3).hidden, 0);
  assert.ok(read("../views/_workflow/RunHistory.tsx").includes("paneWindow(all, shown)"), "the goal's list is the Runs pane's own rule");

  const run = { id: "r130", started_at: 130, outcome: null, cancelled: null, workflow: { steps: [{ id: "start" }, { id: "review" }] }, steps: { start: { state: { state: "done" } }, review: { state: { state: "waiting" } } } };
  const verbs = runVerbs({ goal, run, runs, guidance: guidanceOf("manual"), proposed: false, startable: true });
  assert.deepEqual(verbs, { start: { label: "New run…", queues: true, adopt: false }, stop: { label: "Stop", live: true, queued: 2, sessions: 0 }, restart: { label: "Restart" } });
  const row = { id: ID, status: "waiting", holder: "you", workflow: "01W", run: "r130", run_status: "waiting", queued: 2, mode: "manual" };
  assert.deepEqual(rowVerbs(row), verbs, "the card answers as the page does, from the row alone");
  assert.deepEqual([statusWord(row.status), queuedChip(row)], ["waiting", "queued 2"]);
  assert.equal(panelFrozen(run, runs), true, "a live run freezes the goal's details");
  assert.deepEqual(liveSteps(run).map((s) => s.id), ["review"], "what the card's Act acts on");
  assert.equal(finishedWords({ outcome: "done", steps: {} }), "The run finished.");
});

test("opening a goal: the header says the goal's words — the title over its sentence, or the sentence alone — never its id, and the arrow at its left returns to the Goals list", () => {
  // A goal captured with a title and one captured as a bare sentence, as the node answers them.
  assert.deepEqual(headerWords(goalOf("guided")), { title: "Ship the report", subtitle: "Ship the quarterly report." });
  assert.deepEqual(headerWords(goalOf("guided", { title: null })), { title: "Ship the quarterly report.", subtitle: null }, "a goal with no title is its sentence — never `Goal <id>`");
  assert.ok(!headerWords(goalOf("guided", { title: null })).title.includes(ID.slice(-6)));
  // The header draws those words and nothing of the id, and wears the door back to the list the workflow's header has.
  const header = read("../views/_goal/GoalHeader.tsx");
  assert.ok(header.includes("const words = headerWords(goal);") && header.includes("title={<span className=\"line-clamp-2 whitespace-normal\" title={words.title}>{words.title}</span>}"), "the title is the model's words, a long sentence folding to two lines and whole in the tooltip");
  assert.ok(header.includes("subtitle={words.subtitle ? <span className=\"line-clamp-2\" title={words.subtitle}>{words.subtitle}</span> : undefined}"), "the statement under a title alone, whole under the pointer where it is clamped");
  assert.ok(!header.includes("slice(-6)") && !header.includes("goal.id.slice"), "the id is drawn nowhere in the header");
  assert.ok(header.includes('back={{ label: t("goal-goal-header-back-to-goals"), onClick: () => navigate({ name: "goals" }) }}'), "the arrow at the header's left, to the Goals list — as the workflow's header returns to Workflows");
  assert.ok(read("../views/WorkflowDesigner.tsx").includes('back={{ label: t("screens-workflow-designer-back-to-workflows"), onClick: () => navigate({ name: "workflows" }) }}'), "the two doors are one shape of `PageHeader`");
  const catalog = read("../../../locales/en/desktop/goal.ftl");
  assert.ok(catalog.includes("goal-goal-header-back-to-goals = Back to Goals") && catalog.includes("goal-goal-header-untitled-goal = Untitled goal"));
  assert.ok(!/^goal-goal-header-[a-z-]+ = Goal \{ \$goal \}$/m.test(catalog), "no message says the goal by its id any more");
});

test("closing: a word on why is kept, a replacement is sent as `superseded_by`, and a closed goal offers nothing to run — its card still opens and can go", () => {
  const goals = [
    { id: ID, title: "Ship the report", statement: "Ship the quarterly report.", status: "running", archived: null },
    { id: OTHER, title: "Ship the annual report", statement: "…", status: "draft", archived: null },
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FAY", title: "An older try", statement: "…", status: "closed", archived: null },
  ];
  assert.deepEqual(replacements(goals, ID), [{ id: OTHER, label: "Ship the annual report" }], "a goal that still stands, and never itself");

  // Abandoned, with the person's word on why.
  let form = { rationale: " the client left ", replacedBy: null };
  assert.deepEqual(closeBody(form, ID), { rationale: "the client left" });
  assert.deepEqual(fits("CloseBody", closeBody(form, ID)), []);
  assert.equal(closeWords(form, goals, ID).records, "The goal is recorded as abandoned — it can be read, never resumed.");

  // Replaced: the supersession travels under the node's own key, alone.
  form = { ...form, replacedBy: OTHER };
  assert.deepEqual(closeBody(form, ID), { superseded_by: OTHER });
  assert.deepEqual(fits("CloseBody", closeBody(form, ID)), []);
  assert.deepEqual(closeWords(form, goals, ID), { records: "The goal is recorded as superseded by Ship the annual report — it can be read, never resumed.", closed: "Closed — superseded by Ship the annual report." });
  // The guard bites: the key the screen once could not send, misspelt, is refused.
  assert.deepEqual(fits("CloseBody", { supersededBy: OTHER }), ["$.supersededBy: a key `CloseBody` does not declare"]);

  // Nothing said sends nothing — never `""` where a goal's id is read.
  assert.deepEqual(closeBody({ rationale: "", replacedBy: "" }, ID), {});

  // Closed: no run verb, no listening verb, on the page and on the card.
  const closed = goalOf("manual", { workflow: "01W", run: "r1", closed: { reason: { reason: "superseded", by: OTHER }, at: 9 }, listening: { since: 1 } });
  assert.deepEqual(runVerbs({ goal: closed, run: null, runs: [], guidance: guidanceOf("manual"), proposed: false, startable: true }), { start: null, stop: null, restart: null });
  assert.equal(listenVerb(closed), null);
  assert.deepEqual(rowVerbs({ id: ID, status: "closed", workflow: "01W", run: "r1", run_status: "cancelled", queued: 0 }), { start: null, stop: null, restart: null });
  // The card's ⋮ keeps the two every card has: Open, and Delete… — the retirement dialog, the way out of a closed goal too.
  assert.deepEqual(cardMenu(rowVerbs({ id: ID, status: "closed", workflow: "01W", run: "r1", run_status: "cancelled", queued: 0 })).map((i) => i.id), ["open", "delete"]);
  assert.equal(pageFacts({ goal: closed, run: null, pendingGates: [], startable: null }).closed, true);
  assert.equal(listeningChip({ listening: null }), null);
});

test("putting it away: the preview is read first, the title and the button follow the choice, and the plan is the node's", () => {
  const preview = { agents: 0, harnesses: 0, run: null, runs: [], history: 0, refusal: null, designs: 1, used_by: [], projects_born: [{ id: "web", slug: "web", name: "web", adopted: false, workstreams: 1, workstream_ids: ["ws-web"], sessions: 0, archived: false }], projects_attached: [] };
  let choices = defaultChoices("delete", preview);
  assert.equal(deleteAvailable(preview), true);
  assert.equal(titleWords(choices.thing, "Ship the report"), "Delete Ship the report?");
  assert.equal(confirmWords("goal", choices, preview), "Delete goal, keep 1 project");
  assert.equal(destroys(choices), true);
  assert.deepEqual(fits("GoalPlan", planOf("goal", choices)), []);

  // The person thinks again inside the dialog: the title is no longer the door's.
  choices = { ...choices, thing: "archive", projects: "archive" };
  assert.equal(titleWords(choices.thing, "Ship the report"), "Archive Ship the report?");
  assert.equal(confirmWords("goal", choices, preview), "Archive goal and 1 project");
  assert.equal(destroys(choices), false);
  assert.deepEqual(planOf("goal", choices), { goal: "archive", projects: "archive", tree: false });
  assert.deepEqual(fits("GoalPlan", planOf("goal", choices)), []);
  assert.ok(retireSections("goal", preview, choices, { harnesses: 0, shells: 0, agents: 0 }).some((s) => s.id === "born"), "what it made is named before anything goes");

  // A goal whose design another goal still uses is archived, whatever door was pressed.
  const refused = { ...preview, refusal: "goal g cannot be deleted: its design d is still used by goal g2" };
  assert.equal(titleWords(defaultChoices("delete", refused).thing, "Ship the report"), "Archive Ship the report?");
});

test("an ask card and a step's verbs send once, the act popover reads the goal afresh when opened again, and the card's lines are the model's", () => {
  const read = (name) => readFileSync(new URL(`../views/${name}`, import.meta.url), "utf8");
  const ask = read("_studio/PendingAsk.tsx");
  assert.ok(ask.includes("if (busy || sent) return;") && ask.includes("setSent(true);") && !ask.includes('busy ? "…"'), "decided once, the busy word from the catalog");
  assert.ok(ask.includes('failureText("studio", "pending-ask-could-not-send-answer", e)') && !ask.includes("e.message"), "a refusal is said through the one helper");
  assert.equal((ask.match(/disabled=\{busy\}/g) ?? []).length, 0, "every control honours the sent latch");
  const verbs = read("_workflow/StepActions.tsx");
  assert.ok(verbs.includes("if (busy || sent) return;") && verbs.includes("setSent(true);") && !/disabled=\{busy\b(?! \|\| sent)/.test(verbs), "sent once, every button latched");
  const popover = read("_goals/GoalActPopover.tsx");
  assert.ok(popover.includes("setView(null);\n    setError(null);"), "opened again, nothing stale is acted on");
  const card = read("_goals/GoalCard.tsx");
  assert.ok(card.includes("assigneeTitle(people)") && card.includes("projectNames(attached)") && !card.includes('.join(", ")') && card.includes("compactChips(row.strip.steps, row.strip.current)"), "no words joined in glue, and the strip's bound named in the model");
  const dialog = read("_work/NewGoalDialog.tsx");
  assert.ok(dialog.includes("const handoff = projectsHandoff();") && dialog.includes("handoff.offer(ids);") && dialog.includes("const ids = handoff.take();") && !dialog.includes("let pendingProjects"), "the projects handed over are the model's slot");
  assert.ok(read("_workflow/Inspector.tsx").includes("{durationSuffix(row.duration)}"), "the run line joins through the model");
});

test("closing a goal asks in the danger confirm, by its verb: a close is never taken back", () => {
  const page = readFileSync(new URL("../views/GoalDetail.tsx", import.meta.url), "utf8");
  const dialog = page.slice(page.indexOf("open={confirmClose}"), page.indexOf("{retiring && ("));
  assert.match(dialog, /confirmLabel=\{tr\("screens-goal-detail-close"\)\}\s*\/\/[^\n]*\n\s*danger\n/, "the danger confirm");
  const catalog = readFileSync(new URL("../../../locales/en/desktop/screens.ftl", import.meta.url), "utf8");
  assert.ok(catalog.includes("\nscreens-goal-detail-close = Close goal\n"), "the button says what it does, not a bare Close beside Cancel");
});

test("a page header's words keep a floor: where the actions would leave them less, the actions drop to a row of their own", () => {
  const header = readFileSync(new URL("../ui/PageHeader.tsx", import.meta.url), "utf8");
  assert.ok(header.includes('"flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 py-3"'), "the header wraps, with a gap between its two rows");
  assert.ok(header.includes('className="flex min-w-0 flex-[1_1_16rem] items-start gap-2.5"'), "the words ask for sixteen rem before they share the row, and take what is left");
  assert.ok(header.includes('className="ml-auto flex shrink-0 items-center gap-2"'), "the actions keep the far edge on either row");
});

test("the Goals list after the mediums: what waits on the person is one press away, a row says whose move it is beside its name, and a row is a row of a list", () => {
  const card = read("../views/_goals/GoalCard.tsx");
  const list = read("../views/Goals.tsx");
  const strip = read("../views/_goals/StepChipStrip.tsx");
  const badge = read("../views/_goals/HolderBadge.tsx");
  // The badge follows the name, then the row's spacer: at 1920 it sat a screen away from what it describes.
  const title = card.indexOf("{label}\n        </a>");
  const holder = card.indexOf("<HolderBadge holder={row.holder}");
  const spacer = card.indexOf('<span className="min-w-0 flex-1" />');
  assert.ok(title > 0 && holder > title && spacer > holder);
  assert.ok(!card.includes('className="min-w-0 flex-1 truncate text-sm font-medium text-text"'), "the name no longer pushes the badge to the far edge");
  // The status glyph of a goal that waits on the person wears the accent with its badge, never the caution beside it.
  assert.ok(card.includes("const tone = statusTone(row.status, row.holder);"));
  // A draft nobody designs is the person's to design: every badge is told the goal's mode.
  assert.ok(card.includes('<HolderBadge holder={row.holder} strip={row.strip} closed={row.status === "closed"} mode={row.mode} />'));
  assert.ok(badge.includes("const chip = holderChip(holder, strip, closed, mode);"));
  // Where a failed goal failed is the kit's tooltip, not the platform's.
  assert.ok(badge.includes("<Tooltip label={why}>") && !badge.includes("title={chip.failed"));
  // Act opens the popover only where the row is answered in place; elsewhere the row offers the door itself.
  assert.ok(card.includes("{row.holder === \"you\" && (actsInline(row) ? ("));
  assert.ok(card.includes('<a href={href({ name: "goal", id: row.id })} aria-label={t("goals-goal-card-open-named", { label })}>{t("goals-goal-card-open")}</a>'));
  // The row washes under the pointer, and a plain press on its own ground opens it.
  assert.ok(card.includes("if (pressOpens({"));
  // The list is a list, each goal an item of it.
  assert.ok(list.includes('<ul className="flex flex-col">') && list.includes("<li key={r.id}>"));
  // What waits on the person, counted over every goal and one press from being the filter.
  assert.ok(list.includes("const waiting = waitsOnYou(rows);"));
  assert.ok(list.includes('{waiting > 0 && filters.holder !== "you" && ('));
  assert.ok(list.includes('onClick={() => setFilters({ ...filters, holder: "you" })}'));
  // The switch says what it does and how many it would add.
  assert.ok(read("../views/_goals/GoalsFilters.tsx").includes('label={t("goals-goals-filters-archived", { n: archived })}'));
  assert.equal(t("goals-goals-filters-archived", { n: 3 }), "Show archived (3)");
  assert.equal(t("screens-goals-wait-on-you", { n: 1 }), "waits on you");
  assert.equal(t("screens-goals-wait-on-you", { n: 4 }), "wait on you");
  // The strip's one Tab stop rests where the run stands, and its ring holds 3:1 in every family.
  assert.ok(strip.includes("tabIndex={i === stop ? 0 : -1}"));
  assert.ok(strip.includes("ring-2 ring-text/70 ring-offset-2 ring-offset-surface") && !strip.includes("ring-text/50"));
});

test("the goal page after the mediums: one place asks, a press that cannot be taken back asks first, and a row says no more than it has", () => {
  const view = (name) => read(`../views/${name}`);
  const chip = read("../ui/Chip.tsx");
  // States that are the absence of work are dim words, never a chip; a wait that is the person's wears the accent and says so.
  assert.ok(chip.includes('const PLAIN_STATES: ReadonlySet<StepState["state"]> = new Set(["pending", "cancelled", "skipped"]);'));
  assert.ok(chip.includes('if (yours && name === "waiting") return <Chip tone="accent" icon={STEP_STATE_ICON.waiting}>{tr("ui-chip-waiting")}</Chip>;'));
  assert.equal(t("ui-chip-waiting"), "waiting on you");
  const row = view("_goal/StepRow.tsx");
  assert.ok(row.includes("const opens = hasBody(row, made.length);"));
  assert.ok(row.includes("{opens ? (") && row.includes("{expanded && opens && ("), "a row with nothing under it is no button");
  assert.ok(row.includes('<StepStateChip state={row.state} yours={row.holder === "you"} />'));
  assert.ok(row.includes("{row.span !== null && ` · ${row.span}`}") && row.includes("whitespace-nowrap"), "the span is said with its word, on one line");
  assert.ok(row.includes("above={held}"));
  // A closed goal is read, never edited: its pane lists the documents and the assignees without the doors the node would refuse.
  const pane = view("_work/GoalInspector.tsx");
  assert.ok(pane.includes("const fixed = listedOnly(goal, frozen);"));
  assert.ok(pane.includes("<DocumentsCard goal={goal.id} readOnly={fixed}") && pane.includes("{fixed ? (\n                <AssigneeTags"));
  assert.ok(view("_work/DocumentsCard.tsx").includes('readOnly ? t("work-documents-card-none") : t("work-documents-card-none-brief-spec-screenshot-given-here")'));
  assert.equal(t("work-documents-card-none"), "None.");
  // The holder's words come from the model, in the row and in the canvas's inspector: "Your move" is not said beside a chip that says it.
  assert.ok(row.includes("const holder = holderBeside(row);") && !row.includes("HOLDER_LABEL"));
  assert.ok(view("_workflow/Inspector.tsx").includes("holderBeside(row)") && !view("_workflow/Inspector.tsx").includes("HOLDER_LABEL"));
  // One door to a step's work item — the row's own — and the step's verbs under it only where it has one.
  assert.ok(row.includes("const verbs = verbsHere(row);") && row.includes("{run && step && verbs.length > 0 && ("));
  assert.ok(!/<StepActions[^>]*onOpenItem/.test(row), "the row hands the step's verbs no second door to the item");
  assert.ok(view("_workflow/StepActions.tsx").includes("{openWords(record)}"));
  assert.ok(view("_goal/ProgressTab.tsx").includes('{!run && startOffered && <p className="px-3 py-1 text-2xs text-text-dim">{t("goal-progress-tab-not-started")}</p>}'));
  assert.equal(t("goal-progress-tab-not-started"), "Not started: these are the steps the run will take once you start it.");
  const steps = view("_goal/RunSteps.tsx");
  assert.ok(steps.includes("const result = resultStep(run);") && steps.includes("standsOpen(r, wasLive, failedStep, result)"));
  assert.ok(steps.includes("held={held?.has(r.id) ?? false}"));
  assert.ok(view("_goal/ProgressTab.tsx").includes("held={heldSteps(asked, run?.id)}"));
  assert.ok(view("WorkflowRun.tsx").includes("held={heldSteps(needs_actions, run.id)}"));
  // The step's own verbs: the form once — above, under Your move — and Done by hand asked in the danger confirm.
  const acts = view("_workflow/StepActions.tsx");
  assert.ok(acts.includes('{actions.includes("answer") && above && (') && acts.includes('{actions.includes("answer") && !above && ('));
  assert.ok(acts.includes("onClick={() => setConfirming(true)}") && !acts.includes('onClick={run(t("workflow-step-actions-marked-done"), () => api.markStepDone(runId, step.id))}'));
  assert.match(acts, /<ConfirmDialog\s+open=\{confirming\}[\s\S]*?danger[\s\S]*?\/>/);
  assert.equal(t("workflow-step-actions-approval-signed-decision-decide-gate-pinned"), "An approval is a signed decision: decide it above, under Your move.");
  assert.equal(t("workflow-step-actions-go-gate"), "Go to Your move");
  assert.equal(t("workflow-step-actions-answer-above"), "Answer it above, under Your move.");
  // The page's verbs.
  const page = view("GoalDetail.tsx");
  assert.ok(page.includes("variant={startVariant(verbs.start)}"));
  assert.ok(page.includes("if (missing) {") && page.includes('title={tr("screens-goal-detail-not-here")}'));
  assert.ok(page.includes('if (missing && aux.kind === "inspector") aux.close();'), "no empty pane beside a goal that is not there");
  assert.match(view("_goal/RunVerbDialogs.tsx"), /open=\{pending === "restart" && restartConfirm !== null\}[\s\S]*?danger\n/);
  const start = view("_workflow/StartRunDialog.tsx");
  assert.ok(start.includes("initialFocus={useFirstField(form, go)}") || start.includes("initialFocus={focus}"));
  assert.equal(t("workflow-start-run-dialog-queue", { name: "Order hand-over" }), "Queue a run of “Order hand-over”");
  // The Workflow tab's start is a plain door: the header's is the page's solid one.
  assert.ok(!view("_workflow/GoalWorkflowTab.tsx").includes('variant={draft ? "default" : "primary"}'));
  // What is live is said in a person's words, not in code.
  assert.ok(!view("_workflow/RunOverlay.tsx").includes('<code className="font-mono">{facts.live.join(", ")}</code>'));
  assert.ok(view("_workflow/Designer.tsx").includes("label: run ? labelBeside(run, n.id) : null,"));
  // Details: the run's bar is the kit's meter, and the long word on assignees folds to its first sentence.
  const insp = view("_work/GoalInspector.tsx");
  assert.ok(insp.includes('<Meter percent={pct} tone={run.outcome === "failed" ? "danger" : "quiet"} width="w-full"'));
  assert.ok(insp.includes('<FoldedText plain text={t("work-goal-inspector-names-agent-every-step")}'));
  // Small things: a 24 px back door, the tools of a file listing never pushed off its edge, the band's cards under the rows' cap.
  assert.ok(read("../ui/PageHeader.tsx").includes('className="anim mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-control text-text-dim hover:bg-surface-2 hover:text-text"'));
  assert.ok(read("../ui/FileTree.tsx").includes('<span className="flex shrink-0 items-center gap-1">{tools}</span>'));
  assert.ok(view("_goal/YourMoveBand.tsx").includes('<div className="max-w-4xl">'));
  assert.ok(view("_goal/GoalHeader.tsx").includes('<span className="line-clamp-2" title={words.subtitle}>'));
});
