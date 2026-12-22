/**
 * A person's afternoon with the agents in the Project IDE, as the models see
 * it (13 — Conversations): opening a checkout with no conversation, sending —
 * which starts one — watching the turn on the panel and not on the rail,
 * naming it, starting a second, coming back, searching, reading the memory
 * words, archiving, and what a restart brings back — and the Workflow
 * Designer's Agent pane coming back to its conversation. A scenario steps the
 * models the way the components do and asserts the facts a screen would
 * show after each step — no DOM.
 *
 * Run with `node --test desktop/src/scenarios/conversations.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

import { addressee } from "../views/_workbench/agentRailModel.mjs";
import { currentConversation, handOffTarget, handOffWords, parseRemembered, remember, sessionsOf, turnSummary } from "../views/_workbench/conversationPaneModel.mjs";
import { projectConversations, routeOf, sortConversations, titleOf } from "../views/_studio/conversationsModel.mjs";
import { PICK_KEY, listQuery, ownerKey, parsePicks, pickedId, rememberPick, selectedOf, surfaceWords } from "../views/_studio/conversationSurfaceModel.mjs";
import { claimedSessions, isDrawn, workstreamSessionRows } from "../views/_workbench/workstreamSessionsModel.mjs";
import { footerSessions } from "../shell/footerSessionsModel.mjs";
import { rootKey } from "../views/_workbench/workbenchModel.mjs";

const WID = "01JSCENARIOWORKSTREAM000000";
const PID = "01JSCENARIOPROJECT00000000";
const ROOT = rootKey("workstream", WID);
/** The IDE's surface: the project's list, New conversation about the checkout. */
const IDE = { owner: { kind: "workstream", id: WID, project: PID }, project: PID };

const conv = (id, extra = {}) => ({
  id,
  origin: { kind: "workstream", id: WID, project: PID },
  project: PID,
  title: null,
  first_line: null,
  author: "me",
  created_at: 100,
  last_message_at: null,
  message_count: 0,
  archived: false,
  agents: [],
  ...extra,
});
const turn = (id, conversation, state) => ({
  id,
  kind: "conversation",
  state,
  since: 5,
  started: 5,
  harness: "claude-code",
  model: "claude-opus-5",
  agent: "general-agent",
  work_item: null,
  goal: null,
  workstream: WID,
  project: PID,
  conversation,
  cost: { input_tokens: 10, output_tokens: 5, usd_cents: 0 },
  children: [],
  last_activity: 5,
});
const worker = (id) => ({ ...turn(id, null, { state: "running", tool: "Bash", args: "cargo test" }), kind: "worker", agent: null });

test("a checkout opens with no conversation; the first hand-off starts one about the checkout and the panel lands on it", () => {
  // Nothing listed yet: the door says so, and a hand-off starts a conversation rather than naming a session.
  let rows = [];
  let memory = parseRemembered(null);
  assert.equal(currentConversation(rows, WID, PID, memory[ROOT]), null);
  assert.equal(surfaceWords(IDE, { count: rows.length }).hint, "No conversation about this project yet — start one");
  assert.deepEqual(handOffTarget(null, WID, PID), { start: { kind: "workstream", id: WID, project: PID } });
  // The node made one; the store remembers it for this root.
  const first = conv("c1", { first_line: "make the header blue", message_count: 1, last_message_at: 101 });
  rows = [first];
  memory = remember(memory, ROOT, "c1");
  assert.equal(currentConversation(rows, WID, PID, memory[ROOT]).id, "c1");
  assert.equal(titleOf(first), "make the header blue", "its first line names it until a person does");
  assert.equal(handOffWords("General Agent", true), "Sent to General Agent in a new conversation.");
  assert.deepEqual(handOffTarget(first, WID, PID), { conversation: "c1" }, "the next hand-off goes to it");
});

test("the agent's turn shows on the panel — its state line, its Stop — and never as a row of the checkout on the rail or in the footer", () => {
  const roster = [turn("t1", "c1", { state: "running", tool: "Edit", args: "www/index.html" }), worker("w1")];
  const terminals = [{ key: "term-1", scope: "workstream", id: WID, harness: null, running: null, liveness: { status: "live", code: 0 }, openedAt: 1, exitedAt: null }];
  // The panel: the conversation's turn, and what it says.
  const panelRows = sessionsOf(roster, "c1");
  assert.deepEqual(panelRows.map((r) => r.id), ["t1"]);
  const summary = turnSummary(panelRows);
  assert.equal(summary.words, "1 working");
  assert.equal(summary.activity, "general-agent — running Edit · www/index.html");
  assert.equal(summary.stoppable.id, "t1", "Stop is the panel's, on the turn");
  // The rail: harnesses and terminals only.
  const claimed = claimedSessions(roster, terminals);
  assert.equal(isDrawn(roster[0], claimed), false, "a conversation's turn is never a row of the checkout");
  assert.deepEqual(
    workstreamSessionRows(roster, terminals, WID).map((r) => [r.kind, r.id]),
    [
      ["terminal", "term-1"],
      ["agent", "w1"],
    ],
    "the shell and the worker; the turn is reached through the Agent panel",
  );
  // The footer's harness rows follow the same rule.
  const footer = footerSessions(terminals, roster);
  assert.ok(!footer.harnesses.some((h) => h.id === "t1"), "the footer never lists a conversation's turn as a running harness");
  assert.ok(footer.harnesses.some((h) => h.id === "w1"));
});

test("the addressee follows the conversation's origin: a checkout's never reaches the Workflow Agent, a goal's may", () => {
  const agents = [
    { id: "general-agent", name: "General Agent", enabled: true },
    { id: "workflow-agent", name: "Workflow Agent", enabled: true },
    { id: "reviewer", name: "Reviewer", enabled: true },
  ];
  assert.equal(addressee(agents, "workflow-agent", "general-agent", "workstream").id, "general-agent");
  assert.equal(addressee(agents, "reviewer", "general-agent", "workstream").id, "reviewer");
  assert.equal(addressee(agents, "workflow-agent", "general-agent", "goal").id, "workflow-agent");
  // A conversation about a workflow is the Workflow Agent's own, whatever the setting names.
  assert.equal(addressee(agents, "reviewer", "general-agent", "workflow").id, "workflow-agent");
  assert.equal(addressee(agents, "reviewer", "general-agent", "workspace").id, "reviewer");
});

test("a conversation about a workflow reaches the Workflow Agent unnamed: the thread's pill reads the owner before the workspace setting, the picker offers it there, and the designer's pane says so", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const thread = src("../views/_studio/ConversationThread.tsx");
  assert.ok(thread.includes("useResolvedSettings(null)") && thread.includes('settingOf(resolved ?? [], "agents.default", GENERAL_AGENT)'), "the pill reads the workspace layer's agents.default, as its header promises");
  assert.ok(thread.includes("GENERAL_AGENT, row.origin.kind)") && thread.includes("originKind={row.origin.kind}"), "and hands the conversation's origin to the frame");
  const rail = src("../views/_workbench/agentRailModel.mjs");
  assert.ok(rail.includes("usable(defaultAddresseeIn(originKind)) ?? usable(defaultId) ?? usable(generalId)"), "the owner first, then the setting, then the General Agent — the engine's own order");
  const participants = src("../views/_studio/participants.ts");
  assert.ok(participants.includes("suggest: agents.includes(a) || suggestedIn(a, originKind)"), "the picker offers the room's own agent, hidden elsewhere");
  assert.ok(participants.includes("reachableIn(a, originKind ?? kind)"), "reachability reads what the conversation is about");
  const chat = src("../views/_studio/Chat.tsx");
  assert.ok(chat.includes("useParticipants(hosted ? null : channel, kind, originKind)") && chat.includes("reachableIn(a, originKind ?? kind)"), "the chat threads the origin through");
  assert.ok(src("../views/_studio/Conversation.tsx").includes("originKind={originKind}"), "the frame hands it down");
  assert.ok(src("../views/_workbench/useConversationPane.tsx").includes("originKind: current.origin.kind"), "the IDE's pane hands its conversation's origin too");
  const pane = src("../views/_workflow/WorkflowAgentPane.tsx");
  // One hint, the model's: what the agent does here — or, while a goal runs the workflow, that the designer is read-only.
  assert.ok(pane.includes("hint={agentPaneHint(frozen)}") && src("../views/WorkflowDesigner.tsx").includes("<WorkflowAgentPane workflow={base} frozen={frozen} />"), "the pane's hint is the model's, told whether the designer is frozen");
  const ftl = readFileSync(new URL("../../../locales/en/desktop/workflow.ftl", import.meta.url), "utf8");
  const hint = ftl.split("\n").find((line) => line.startsWith("workflow-workflow-agent-pane-hint = "));
  assert.ok(hint && hint.includes("Workflow Agent") && !hint.includes("Mention @") && !hint.includes("runs"), `the hint asks for no mention, and names flows, not runs: ${hint}`);
});

test("naming, a second conversation, coming back, searching, archiving — and what a restart brings back", () => {
  let memory = parseRemembered({ [ROOT]: "c1" });
  const first = conv("c1", { title: "Header colour", first_line: "make the header blue", message_count: 6, last_message_at: 110, agents: ["general-agent"] });
  const second = conv("c2", { first_line: "add a footer", message_count: 2, last_message_at: 200, agents: ["reviewer"] });
  const rows = sortConversations([first, second]);
  assert.deepEqual(rows.map((r) => r.id), ["c2", "c1"], "the list is newest activity first");
  // A person starts the second: it is the pick now — the surface shows the pick's own record, whatever the list does.
  memory = remember(memory, ROOT, "c2");
  assert.equal(pickedId(null, memory[ROOT]), "c2");
  assert.equal(selectedOf(rows, pickedId(null, memory[ROOT])).id, "c2");
  assert.equal(surfaceWords(IDE, { count: rows.length }).door, "Conversations");
  // Coming back to the first is a choice too.
  memory = remember(memory, ROOT, "c1");
  assert.equal(selectedOf(rows, pickedId(null, memory[ROOT])).id, "c1");
  // Searching is the node's: the pane asks `?q=` with the words typed, trimmed — the list narrows, the pick stands.
  assert.equal(listQuery(IDE, { q: " header " }).q, "header");
  assert.equal(listQuery(IDE, { q: "" }).q, undefined, "no words, no search");
  // Archiving the first hides it from the live list; a hand-off from the checkout lands on the other.
  const afterArchive = rows.map((r) => (r.id === "c1" ? { ...r, archived: true } : r));
  assert.equal(currentConversation(afterArchive, WID, PID, memory[ROOT]).id, "c2", "an archived choice is no choice for a hand-off");
  assert.deepEqual(projectConversations(afterArchive, PID, true).map((r) => r.id), ["c1"], "the panel's Archived switch still lists it");
  assert.deepEqual(projectConversations(afterArchive, PID).map((r) => r.id), ["c2"], "and the live list no longer does");
  // A sibling checkout's conversation is the project's: listed here, opened on a click — but a hand-off from this checkout never lands in it.
  const sibling = conv("c4", { origin: { kind: "workstream", id: "01JSCENARIOSIBLING000000000", project: PID }, last_message_at: 300 });
  const withSibling = sortConversations([...afterArchive, sibling]);
  assert.deepEqual(projectConversations(withSibling, PID).map((r) => r.id), ["c4", "c2"], "the project's list has the sibling's, newest first");
  assert.equal(currentConversation(withSibling, WID, PID, null).id, "c2", "the checkout lands on its own, not on the sibling's though it moved last");
  assert.equal(currentConversation(withSibling, WID, PID, "c4").id, "c4", "picked, the sibling's holds");
  assert.deepEqual(handOffTarget(sibling, WID, PID), { start: { kind: "workstream", id: WID, project: PID } }, "a hand-off from here starts one about this checkout instead");
  // A restart reads the memory back from storage, as JSON.
  const restored = parsePicks(JSON.parse(JSON.stringify(memory)));
  assert.equal(restored[ROOT], "c1");
  assert.equal(selectedOf(rows, pickedId(null, restored[ROOT])).id, "c1", "the pick survives a restart");
  // A row about the checkout opens in the IDE on its panel; one about a goal opens on the goal's Conversation tab.
  assert.deepEqual(routeOf(second), { route: { name: "workbench", scope: "workstream", id: WID }, search: { conversation: "c2", panel: "agents" } });
  assert.deepEqual(routeOf(conv("c3", { origin: { kind: "goal", id: "G1" } })), { route: { name: "goal", id: "G1" }, search: { tab: "conversation", conversation: "c3" } });
  // One about a workflow opens the designer with its Agent pane showing, on it.
  assert.deepEqual(routeOf(conv("c4", { origin: { kind: "workflow", id: "W1" } })), { route: { name: "workflow", id: "W1" }, search: { panel: "agent", conversation: "c4" } });
});

test("no screen lists every conversation: each owner lists its own", () => {
  // A conversation is reached where it is about — the sidebar draws no
  // conversations section, there is no `#/conversations` list, and the
  // goal's page, the workflow's designer and the IDE's panel each list theirs.
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  assert.equal(existsSync(new URL("../views/Conversations.tsx", import.meta.url)), false, "the global screen is gone");
  assert.ok(!src("../shell/Sidebar.tsx").includes("useConversations"), "the sidebar lists channels and direct messages, never conversations");
  assert.ok(!src("../routeModel.mjs").includes('"/conversations", "conversations"'), "no index route");
  assert.ok(src("../routeModel.mjs").includes('"/conversations/:id", "conversation"'), "the door a link goes through stays");
  assert.ok(src("../views/_goal/GoalConversationPane.tsx").includes("<ConversationSurface") && src("../views/_goal/GoalConversationPane.tsx").includes("fallback={{"), "a goal lists its own, its thread standing while nothing is picked");
  assert.ok(src("../views/GoalDetail.tsx").includes("<GoalConversationPane"), "the goal's Conversation tab draws the pane");
  assert.ok(src("../views/_workflow/WorkflowAgentPane.tsx").includes("useConversationSurface"), "a workflow lists its own — in the designer's Agent pane");
  assert.ok(src("../views/WorkflowDesigner.tsx").includes("<WorkflowAgentPane"), "the designer's Agent pane is the right panel's");
  assert.ok(src("../views/_workbench/AgentPane.tsx").includes("<ConversationSurface"), "the IDE lists its project's on the same surface");
  assert.ok(src("../views/_workbench/useConversationPane.tsx").includes("project: pid"), "the IDE's one read is by project");
});

test("the IDE's Agent pane has one door and one view at a time, and nothing about compaction, sessions or standing alone", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const pane = src("../views/_workbench/AgentPane.tsx");
  const centre = src("../views/_workbench/AgentModeCenter.tsx");
  const hook = src("../views/_workbench/useConversationPane.tsx");
  for (const [name, text] of [["AgentPane", pane], ["AgentModeCenter", centre], ["useConversationPane", hook]]) {
    assert.ok(!text.includes("AgentSessions") && !text.includes("SessionsDoor"), `${name}: the sessions list is gone — the bar's chip, the composer's Stop and the pet keep the roster's facts`);
    assert.ok(!/\bCompact\b/.test(text) && !text.includes("compactConversation"), `${name}: no Compact verb — the harness compacts its own context`);
    assert.ok(!text.includes("standalone"), `${name}: nothing says standalone`);
  }
  assert.equal(existsSync(new URL("../views/_workbench/AgentSessions.tsx", import.meta.url)), false, "the sessions list's file is gone");
  assert.ok(src("../views/_studio/useConversationSurface.ts").includes("surfaceView("), "the pane shows one view at a time, by the surface's rule");
  const selection = src("../views/_studio/conversationSelection.ts");
  assert.ok(selection.includes('case "root"') && selection.includes("useFold(owner)"), "the list view is remembered per root");
  assert.ok(!src("../api.ts").includes("compactConversation") && src("../api.ts").includes("conversationLive"), "the client reads the live turns and compacts nothing");
  assert.ok(!/\bCompact\b/.test(src("../views/_studio/ConversationThread.tsx")), "the thread's header has no Compact either");
  assert.ok(!src("../views/_settings/settingsLink.mjs").includes('"conversations"'), "Settings has no Conversations tab");
  assert.ok(!src("../views/_workbench/contextChips.mjs").includes("standalone"), "the frame never says standalone");
});

test("a reply streams into the timeline paced and parsed block by block, one row re-rendering, waiting for its message; the thinking is auto, shown or hidden", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const chat = src("../views/_studio/Chat.tsx");
  assert.ok(chat.includes("useLiveTurnAgents(") && chat.includes("useLiveTurn(") && chat.includes("LiveTurnRow"), "the timeline lists the agents; each row reads its own turn");
  assert.ok(!chat.includes("liveLength") && !chat.includes("useLiveTurns("), "no frame re-renders the timeline");
  assert.ok(chat.includes("ResizeObserver") && chat.includes("ref={content}"), "the foot is followed by the content's size");
  assert.ok(chat.includes("useStreamPacer(") && chat.includes("<StreamedMarkdown"), "the words are paced and parsed block by block");
  assert.ok(chat.includes("retireLandedTurns(") && chat.includes("turn.working"), "a landed row waits for its message; a tool running is one line");
  assert.ok(chat.includes("primeLiveTurns"), "a reader that joins mid-turn is primed from the node");
  assert.ok(chat.includes("ThinkingBlock") && chat.includes("message.thinking"), "a landed reply keeps its thinking above its words");
  assert.ok(chat.includes("<ThinkingPicker") && chat.includes("setThinkingMode") && !chat.includes("toggleThinkingMode"), "the footer's control picks auto, shown or hidden");
  assert.ok(src("../views/_studio/ThinkingPicker.tsx").includes("<ChoiceMenu"), "the control is the kit's choice menu");
  const block = src("../ui/ThinkingBlock.tsx");
  assert.ok(block.includes("glimpse(") && block.includes("<StreamedMarkdown") && block.includes("since"), "a folded live thinking shows its tail moving; open, it parses block by block and counts the seconds");
  const streamed = src("../ui/StreamedMarkdown.tsx");
  assert.ok(streamed.includes("settledBlocks(") && streamed.includes("memo("), "a settled block is parsed once");
  const pacer = src("../views/_studio/useStreamPacer.ts");
  assert.ok(pacer.includes("requestAnimationFrame") && pacer.includes("prefersReducedMotion"), "paced by animation frame, still under reduced motion");
  assert.ok(src("../shell/motion.ts").includes("prefers-reduced-motion") && src("../pet/PetSprite.tsx").includes('from "../shell/motion"'), "one home for the reduced-motion question");
  const types = src("../types.hand.ts");
  assert.ok(types.includes('type: "agent_streamed"; scope: string; agent: string; text: string; thinking: string; working: string | null'), "the frame carries the tool line");
  assert.ok(types.includes('type: "agent_replied"; scope: string; agent: string; posted: boolean; message: string | null'), "the reply names its message");
  const store = src("../views/_studio/liveTurnsStore.ts");
  assert.ok(store.includes('"agent_streamed"') && store.includes("settleTurn(") && store.includes("retireLanded("), "frames add up to the turn; the landed reply settles it until its message is drawn");
  assert.ok(src("../views/_studio/thinkingStore.ts").includes('"bisa.chat.thinking"'), "the choice is remembered");
  const hook = src("../views/_studio/useScopeMessages.ts");
  assert.ok(hook.includes("nudgeRead(frame, host != null)") && hook.includes("api.message(id, ctrl.signal)"), "a frame that names its message reads that one message, not the page (`threadCacheModel.nudgeRead`)");
  assert.ok(store.includes("landedOf(p), watching.has(p.scope)"), "the turn waits for the message the frame says landed — none when nothing was posted — and only where a timeline reads");
});

test("the Workflow Designer is one screen with a right panel — Properties and Agent on a rail, no modes anywhere — and no button that asks in a direct message", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  assert.equal(existsSync(new URL("../views/_workflow/AskWorkflowAgent.tsx", import.meta.url)), false, "the Ask button is gone");
  for (const gone of ["../views/_workflow/WorkflowAgentCenter.tsx", "../views/_workflow/designerModeModel.mjs", "../views/_workflow/designerModeStore.ts"]) {
    assert.equal(existsSync(new URL(gone, import.meta.url)), false, `${gone}: the mode vocabulary is gone`);
  }
  const screen = src("../views/WorkflowDesigner.tsx");
  const tab = src("../views/_workflow/GoalWorkflowTab.tsx");
  const card = src("../views/_goal/DesigningCard.tsx");
  for (const [name, text] of [["WorkflowDesigner", screen], ["GoalWorkflowTab", tab], ["DesigningCard", card]]) {
    assert.ok(!text.includes("AskWorkflowAgent") && !text.includes("openDm"), `${name}: nothing asks the agent through a button or a direct message`);
    assert.ok(!text.includes("SegmentedControl") && !text.includes("DesignerMode") && !text.includes('mode: "agent"'), `${name}: no mode switch, no mode`);
  }
  assert.ok(screen.includes("<IconRail") && screen.includes("useDesignerPanel") && screen.includes("data-designer-screen"), "the screen's rail, the panel's store, the keymap scope live");
  assert.ok(screen.includes("<WorkflowAgentPane") && screen.includes("<Inspector") && screen.includes("pressDesignerPane"), "the column shows the Agent pane or the Inspector; a rail press is the store's rule");
  assert.ok(screen.includes("back={{") && !screen.includes("screens-settings-library"), "the header's arrow is the door back to Workflows; the Catalog (then *Library*) button is gone");
  assert.ok(!tab.includes("data-designer-screen") && !tab.includes("GoalConversationPane"), "the goal's tab is the canvas; its thread is the Conversation tab");
  assert.ok(src("../views/GoalDetail.tsx").includes("<GoalConversationPane"), "the goal's Conversation tab draws the pane");
  assert.ok(card.includes('tab: "conversation"'), "the Designing card's door lands on the goal's Conversation tab");
  assert.ok(!screen.includes("AuxPortal") && !screen.includes('aux.open("thread"'), "the Details pane no longer holds the conversations");
  // One hook, one painter, every owner.
  const hook = src("../views/_studio/useConversationSurface.ts");
  assert.ok(hook.includes("useConversations(") && hook.includes("startConversation(source.owner)") && hook.includes("useConversationSelection(selection, ownerKey(source.owner))"), "the hook reads the list, starts one untitled in one click, and follows a selection strategy");
  assert.ok(hook.includes("useConversation(pickId)") && hook.includes("belongsTo(found, source)"), "the pick's record is read by id and held to the owner");
  assert.ok(src("../views/_studio/conversationSelection.ts").includes('useSearchValue("conversation")'), "a screen's selection is the address");
  const painter = src("../views/_studio/ConversationSurface.tsx");
  assert.ok(!painter.includes("PromptDialog") && painter.includes("onNew={c.start}"), "no name is asked before a conversation starts");
  for (const file of ["../views/_workflow/WorkflowAgentPane.tsx", "../views/_studio/ConversationDrawer.tsx", "../views/_goal/GoalConversationPane.tsx"]) {
    assert.ok(src(file).includes("<ConversationSurface") && !src(file).includes("PromptDialog"), `${file}: paints the one surface`);
  }
  assert.ok(src("../views/_workflow/WorkflowAgentPane.tsx").includes('useConversationSurface({ owner: { kind: "workflow", id: workflow.id } }, "remembered")'), "the designer's pane keeps its pick in the address, and remembers it");
  assert.ok(!painter.includes("useConversations("), "the painter paints; the hook reads");
  assert.equal(existsSync(new URL("../views/_studio/OwnedConversations.tsx", import.meta.url)), false, "the goal's own painter is gone: one surface");
});

test("the designer's Agent pane comes back to the conversation left open, whatever door leads back, and forgets it on Back", () => {
  const W1 = { kind: "workflow", id: "01JSCENARIOWORKFLOW0000000" };
  const W2 = { kind: "workflow", id: "01JSCENARIOWORKFLOW0000001" };
  const owner = ownerKey(W1);
  const rows = sortConversations([conv("c1", { origin: W1, project: null, last_message_at: 110 }), conv("c2", { origin: W1, project: null, last_message_at: 120 })]);
  // Nothing picked yet: a bare `#/workflows/<id>` names no conversation — no guess; the list shows.
  let memory = parsePicks(null);
  assert.equal(pickedId(null, memory[owner]), null);
  // The person picks c1: the address names it, and the memory keeps it.
  memory = rememberPick(memory, owner, "c1");
  assert.equal(selectedOf(rows, pickedId("c1", memory[owner])).id, "c1");
  // Off to the Inbox; the designer unmounts. Back by the library's card, the
  // Inbox row or the Pulse — a bare address — after a remount that reads the
  // memory back from storage, as JSON: the same conversation.
  const stored = JSON.stringify(memory);
  const remounted = parsePicks(JSON.parse(stored));
  assert.equal(selectedOf(rows, pickedId(null, remounted[owner])).id, "c1", "the bare address comes back to it");
  // A link that names the other one wins, and is copied into the memory.
  memory = rememberPick(remounted, owner, "c2");
  assert.equal(pickedId("c2", memory[owner]), "c2");
  assert.equal(pickedId(null, memory[owner]), "c2", "the next bare visit lands on the linked one");
  // Another workflow's pane keeps its own.
  assert.equal(pickedId(null, memory[ownerKey(W2)]), null);
  // The conversation no longer listed — searched away, or beyond the page — is still the pick: its record is read by id.
  assert.equal(pickedId(null, memory[owner]), "c2");
  assert.equal(selectedOf(rows.filter((r) => r.id !== "c2"), "c2"), null, "not among the rows: the hook reads the record, and drops the pick only on the node's not-found");
  // The pane's Back forgets the pick: the next visit starts from the list.
  memory = rememberPick(memory, owner, null);
  assert.equal(pickedId(null, memory[owner]), null);
  // Where it lives — one memory for every owner — and that the desktop page says so.
  assert.equal(PICK_KEY, "bisa.conversations.pick");
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  assert.ok(src("../../../docs/architecture/crates/desktop.md").includes("`bisa.conversations.pick`"), "the key is listed");
  const store = src("../views/_studio/conversationPickStore.ts");
  assert.ok(store.includes("PICK_KEY") && store.includes("readPref(") && store.includes("writePref("), "kept through the one storage door, which never throws");
  const selection = src("../views/_studio/conversationSelection.ts");
  assert.ok(selection.includes('"remembered"') && selection.includes("useRememberedPick(owner)"), "the remembered strategy reads the memory");
  const hook = src("../views/_studio/useConversationSurface.ts");
  assert.ok(hook.includes("pickedId(sel.wanted, sel.remembered)") && hook.includes("keep(wanted)"), "the pane shows the pick — the address's or the memory's — and copies a linked pick in");
});

test("the designer comes back on the step it had picked and where its canvas looked, and Back never loops on ?panel=", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const screen = src("../views/WorkflowDesigner.tsx");
  assert.ok(screen.includes("designerMemoryOf(id)") && screen.includes("rememberSelectedStep(id, storedSelection(selected))") && screen.includes("rememberCanvasViewport(id, v)"), "the screen reads its memory once and writes it as the person picks and pans");
  assert.ok(screen.includes("startViewport={memory.viewport}"), "the canvas opens where it was left");
  assert.ok(screen.includes("setSearch({ [PANEL_PARAM]: null }, { replace: true })"), "a link's ?panel= is taken off the address without a history entry");
  const canvas = src("../ui/FlowCanvas.tsx");
  assert.ok(canvas.includes("defaultViewport={opening ?? undefined}") && canvas.includes("fitView={!opening}") && canvas.includes("onMoveEnd="), "the canvas opens on a place or fits, and reports where it settles");
  // The step and the viewport are kept through the view memory, under the workflow's place — so they outlive
  // the window — and quietly: the screen holds what it shows, and nothing on it follows the memory.
  const memory = src("../views/_workflow/designerMemoryStore.ts");
  assert.ok(memory.includes('placeOf({ name: "workflow", id: workflow })') && memory.includes("viewState.read(place, STEP)") && memory.includes("viewState.keepQuietly(designerPlace(workflow), STEP, keptStep(step))") && memory.includes("viewState.keepQuietly(place, VIEWPORT, next)"), "read from the view memory and kept through it, quietly");
  assert.ok(!memory.includes("viewState.keep(") && !memory.includes("localStorage") && !memory.includes("writePref") && !memory.includes("readPref"), "never by a storage call of its own");
});

test("a held page is asked about in the conversation as a content ask: the source, the reason, an excerpt, and Allow this site", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const card = src("../views/_studio/AskCard.tsx");
  assert.ok(card.includes('subject.kind === "content"') && card.includes('subject.kind === "question"') && card.includes('subject.kind === "auth"'), "the card switches on the subject's kind — content, a question, a sign-in");
  assert.ok(card.includes("reasonWords(") && card.includes("subjectWords(") && card.includes("scopeLabel(scope, ask)"), "the words are the model's");
  assert.ok(card.includes("content.excerpt") && card.includes("<FoldedText"), "the excerpt is shown, folded");
  assert.ok(!card.includes("<a ") && !card.includes("href="), "a URL is text, never navigated");
  assert.ok(src("../types.hand.ts").includes('type: "content_screened"'), "the screen's frame is typed");
  const settings = src("../views/Settings.tsx");
  assert.ok(settings.includes('"security.content.screen"') && settings.includes('"security.content.on_harmful"'), "the two keys are drawn on the Security panel");
  assert.ok(/def!\(\s*"security\.content\.screen",\s*Bool,\s*json!\(true\)/.test(src("../../../crates/bisa-core/src/settings.rs")), "the screen is on by default");
});

test("a thread is worked by keyboard and heard: one tab stop per message with 24px verbs, a bar that stays under its own menu, a Send that says why and how, a failed send said by the box, a person's post announced", () => {
  const src = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  const chat = src("views/_studio/Chat.tsx");
  const composer = src("ui/Composer.tsx");
  const css = src("styles.css");
  // The hover bar is a toolbar: one stop, the arrows between its verbs, each a 24px square.
  assert.ok(chat.includes('role="toolbar"') && chat.includes("useToolbarKeys<HTMLDivElement>()") && chat.includes('aria-label={tr("studio-chat-actions-on", { name })}'), "the bar is a named toolbar with one tab stop");
  assert.equal((chat.match(/flex h-6 w-6 items-center justify-center rounded-control text-text-dim hover:bg-surface-2 hover:text-text/g) ?? []).length, 4, "react, reply, copy and more: 24px each (WCAG 2.5.8)");
  assert.ok(!chat.includes("flex h-5 w-5 items-center justify-center"), "no 20px verb is left");
  assert.ok(chat.includes("inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-2xs"), "a reaction is 24px high");
  const hook = src("ui/useToolbarKeys.ts");
  assert.ok(hook.includes("nextStripIndex(") && hook.includes("tabIndex = i === at ? 0 : -1"), "the strip's own key rule, and one stop kept on the controls themselves");
  // A bar whose own menu or popover is open stays drawn: the panel never hangs from a bar that faded.
  assert.match(css, /\.row-actions:has\(\[data-state="open"\]\) \{\s*opacity: 1;/, "the row's verbs stay under their open menu");
  // Send: the kit's held reason, the rule for Enter on its tip and in the field's description.
  assert.ok(composer.includes("disabledReason={button.enabled ? undefined : button.hint || undefined}") && composer.includes("<Tooltip label={button.hint} active={button.enabled}>"), "Send says why it is off to every reader, and how it sends while it is on");
  assert.ok(composer.includes("aria-describedby={ruleId}") && composer.includes('<span id={ruleId} className="sr-only">{tr("ui-composer-button-send-enter-enter")}</span>'), "the field carries the Enter rule for whoever cannot hover");
  assert.ok(!/\btitle=\{/.test(composer), "nothing of the composer is said by a native title alone");
  // A failed act says the kit's sentence; a failed send says it by the box, with the words kept.
  assert.ok(chat.includes('sayFailure("conversation", fallback, e)') && !chat.includes("e instanceof Error ? e.message"), "no raw exception reaches a toast");
  assert.ok(chat.includes('tr("studio-chat-not-sent-kept", { why:') && chat.includes('<Note tone="warn"'), "a send that did not land is a note above the box until the next one does");
  // The door back down counts what landed; the reply banner cuts nothing by hand.
  assert.ok(chat.includes("jumpWords(arrivedSince(conv.messages, newestSeen.current))"), "the door says how many are new");
  assert.ok(!chat.includes(".slice(0, 60)"), "the quote is cut by the line, with its ellipsis");
  // The thread is a named log; arrivals are said in the status region, never by a live list that would read an older page aloud.
  assert.ok(chat.includes('role="log" aria-live="off" aria-label={tr("studio-chat-messages")}'), "the list is a log by name, quiet by itself");
  assert.ok(chat.includes("arrivalOf(conv.messages, foot.current,") && chat.includes("{heard}"), "a person's post is said once, where the turn's words are said");
});

test("a conversation's frame keeps its promises: an archived thread takes no message and says so with the way back, a room the node could not be asked about says the frame's sentence and what was kept, and the box grows with what is written", () => {
  const src = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  const chat = src("views/_studio/Chat.tsx");
  const frame = src("views/_studio/Conversation.tsx");
  const rows = src("views/_studio/ConversationRows.tsx");
  const thread = src("views/_studio/ConversationThread.tsx");
  const pane = src("views/_workbench/useConversationPane.tsx");
  const composer = src("ui/Composer.tsx");
  // Archived: the toast and the docs say a message will not go into it; the box is closed, the reason above it, the way back beside the reason.
  assert.ok(chat.includes("{closed ? (\n          <ClosedFoot closed={closed} />\n        ) : (") && chat.includes("<Note door={closed.door}>{closed.note}</Note>"), "a closed thread draws no box, no tray and no reply line: the reason stands where they stood, with its door");
  assert.ok(!chat.includes("disabled={closed !== null}"), "never a dead box under a placeholder that still invites a question");
  assert.ok(frame.includes("closed={closed}"), "the frame hands the closed state to the thread");
  assert.ok(rows.includes("export function useArchivedDoor(") && rows.includes("api.patchConversation(row.id, { archived: false })"), "one rule for the archived door, and its door takes the conversation back out");
  assert.ok(thread.includes("const closed = useArchivedDoor(row, onChanged);") && thread.includes("closed={closed}"), "the conversation's screen closes an archived thread");
  assert.ok(pane.includes("const closed = useArchivedDoor(current, surface.reload);"), "and so do the IDE's pane and the Agent mode, through their one props object");
  assert.ok(!thread.includes("row.archived ? t("), "archived is never said by a placeholder that leaves with the first key");
  // The header's words are the model's, its mark the kit's, its menu the kit's.
  assert.ok(thread.includes("subtitle={threadSubtitle(row)}") && !thread.includes('"messages"'), "the count is the catalog's plural, never English built in code");
  assert.ok(thread.includes("<WorkingDot title={t(\"studio-chat-writing-3\"") && !thread.includes('<Chip tone="ok">'), "an agent at work is the working dot with who it is, not a green chip");
  assert.ok(thread.includes("<MoreMenu label={t(\"studio-conversation-rows-conversation-actions\")}"), "the header's menu is the kit's");
  assert.ok(thread.includes('<Tooltip label={t("studio-conversation-thread-open", { words })}>') && !thread.includes('title={t("studio-conversation-thread-open"'), "that the origin chip is a door is a tip the keyboard shows, never a native title");
  assert.ok(rows.includes("<Tooltip label={`${w.title} — ${originWords(row.origin, names)}`}>") && !rows.includes("title={`${w.title}") && !rows.includes("title={w.count}"), "a row cut short says its whole name in the kit's tip");
  assert.ok(rows.includes('{busy && <WorkingDot title={t("studio-conversation-rows-agent-writing-here")} />}'), "a row's agent at work is the kit's mark");
  // A room that could not be read.
  const unread = src("views/_studio/UnreadRoom.tsx");
  assert.ok(unread.includes("ws.offline ? nodeAwayWords() : error") && unread.includes("hasComposerDraft(scope)") && unread.includes('t("studio-unread-room-draft-kept")'), "the node's absence is the frame's sentence, and a kept draft is said");
  // The box grows with its lines, and gives them back.
  assert.ok(composer.includes("useAutoGrow(ref, text);"), "the message box is as tall as what is written");
  const grow = src("ui/useAutoGrow.ts");
  assert.ok(/el\.style\.height = "auto";\s*\n\s*el\.style\.height = `\$\{el\.scrollHeight\}px`;/.test(grow), "measured from nothing each time, so a deleted line is given back");
  assert.ok(composer.includes("max-h-40 min-h-[1.75rem] flex-1 resize-none bg-transparent py-1 text-xs"), "one line sits at the centre of the paperclip and Send; the ceiling is the box's own");
});

test("the channel and message lists read at one x: the time in its own column, one Clear while a filter empties the list, the topic and the roster each cut on their own", () => {
  const src = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
  for (const file of ["views/Channels.tsx", "views/Messages.tsx"]) {
    const text = src(file);
    assert.ok(text.includes('<span className="w-9 shrink-0 text-right">{latest && <RelativeTime at={latest.at} />}</span>'), `${file}: the time has a column of its own, kept when nothing was said`);
    assert.ok(!text.includes('className="tnum ml-auto shrink-0 text-2xs text-text-dim"'), `${file}: no time floats at the end of the name's line`);
    assert.ok(text.includes("{entries.length > 0 && <span className=\"tnum text-2xs text-text-dim\">"), `${file}: nothing is counted on an empty screen`);
  }
  const channels = src("views/Channels.tsx");
  assert.ok(channels.includes("{narrowed && shown.length > 0 && (") && channels.includes("hint={noMatchWords(search, filter.selected.length)}"), "one Clear filters while the list is empty, and the hint names what narrowed it");
  assert.ok(channels.includes('{channel?.topic && <span className="max-w-[60%] min-w-0 shrink-0 truncate">{channel.topic}</span>}') && channels.includes('{channel?.topic && <span aria-hidden className="shrink-0">·</span>}'), "the dot stands outside the topic's cut");
  // The dialogs: what the name's rule is, why Create waits, the short fields before the long lists.
  assert.ok(channels.includes('hint={t("screens-channels-name-hint")}') && channels.includes("disabledReason={createHeldWords(d, busy) ?? undefined}"), "New channel says the name's rule and why Create waits");
  const made = channels.slice(channels.indexOf("function NewChannelDialog"), channels.indexOf("function EditChannelDialog"));
  assert.ok(made.indexOf('label={t("screens-channels-tags")}') < made.indexOf('label={t("screens-channels-roster")}'), "Tags stand above the roster's long list, so a short window never hides them under it");
  assert.ok(src("views/Messages.tsx").includes("disabledReason={dmHeldWords(picked, busy) ?? undefined}"), "New message says why Message waits");
  // The picker: the cursor's wash only while the picker holds focus; the harness is a mark and a word, never one more tag.
  const picker = src("ui/AgentPicker.tsx");
  assert.ok(picker.includes('group-focus-within/picker:bg-selected') && picker.includes('"group/picker flex min-w-0 flex-col gap-1.5"'), "a row nobody is on wears no selection wash");
  assert.ok(picker.includes("<HarnessWord harness={c.harness} />") && !picker.includes('<Chip tone="quiet">{c.harness}</Chip>'), "the harness is not dressed as a tag");
});
