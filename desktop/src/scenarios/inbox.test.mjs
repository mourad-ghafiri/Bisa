/**
 * The Inbox as a person lives in it, stepped through the models the screen
 * and the sidebar read — the list arrives, frames patch it in place, a frame
 * that says more than a row can show asks for the list, reading a row moves
 * the badge, a filter narrows without losing the selection, a harness's wait
 * comes and goes. No DOM.
 *
 * Run with `node --test desktop/src/scenarios/inbox.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { t } from "../i18n/l10n.mjs";

import { readFileSync } from "node:fs";

import { FIRST_CONN, connAfter } from "../busModel.mjs";
import { reloadOnReconnect } from "../shell/workspaceLoadModel.mjs";
import { askTitle, actionTarget, allRead, askFocus, markAt, moveTarget, readsItself, keyAction, applyDelta, counts, doorLabel, doorOf, emptyWords, filterOf, groupRows, isHandled, isNewestRead, markBatches, needsReload, nextSelection, rowState, sourceIdOf, summarize, unreadKeys, visibleRows, wantsList, withReadMark } from "../views/_studio/inboxModel.mjs";
import { inboxBadge } from "../shell/sidebarModel.mjs";
import { decideBody } from "../askModel.mjs";
import { trayReport } from "../shell/trayModel.mjs";
import { badgeText } from "../ui/badgeModel.mjs";

/** The source the node gives a row of each kind — a conversation's is its origin's, `messages` here for one about nothing in particular. */
const SOURCE = { goal: "goals", channel: "messages", dm: "messages", conversation: "messages", workstream: "projects", project: "projects", workflow: "workflows", people: "people", session: "projects" };
const row = (over = {}) => ({ key: "K", kind: "goal", source: SOURCE[over.kind ?? "goal"], title: "t", latest_at: 100, unread_count: 0, read: true, handled: false, mentioned: false, needs_action: [], notices: [], unread_notices: 0, ...over });
const ask = { gate_id: "G1", gate_kind: "escalation", question: "Which database?", subject: "step:R/ask", opened_at: 90 };
const frame = (over = {}) => ({ key: "K", kind: "goal", unread_count: 0, needs_action_count: 0, latest_at: 100, read: true, handled: false, notice_count: 0, unread_notices: 0, listed: true, ...over });

/** What the screen does with one bus frame: patch in place, and say whether the list is wanted. */
function hear(rows, busFrame) {
  if (busFrame.stream === "inbox") return { rows: applyDelta(rows, busFrame.payload), reload: needsReload(rows, busFrame.payload) };
  return { rows, reload: wantsList(busFrame) };
}

test("a morning in the Inbox: what is owed first, read as you go, the badge following, the selection staying put", () => {
  // The list arrives: one goal asking, one channel unread, one goal long read.
  let rows = [row({ key: "asking", needs_action: [ask], read: false, unread_count: 2 }), row({ key: "lounge", kind: "channel", read: false, unread_count: 5 }), row({ key: "done", read: true })];
  assert.deepEqual(
    groupRows(visibleRows(rows, "all", "any")).map((g) => [g.id, g.rows.map((r) => r.key)]),
    [
      ["waiting", ["asking"]],
      ["new", ["lounge"]],
      ["kept", ["done"]],
    ],
  );
  let badge = inboxBadge(rows);
  // Two counts, never one sum: the owed one in the accent, the unread one beside it, neutral.
  assert.deepEqual([badge.needs, badge.unread, badgeText(badge.needs, "sm")], [1, 1, "1"]);

  // The person opens the first row: selected, and it stays selected under every filter that still holds it.
  let selected = nextSelection(visibleRows(rows, "all", "any"), rows, null, false);
  assert.equal(selected, "asking");
  selected = nextSelection(visibleRows(rows, "needs_you", "any"), rows, selected, false);
  assert.equal(selected, "asking");
  selected = nextSelection(visibleRows(rows, "unread", "messages"), rows, selected, false);
  assert.equal(selected, "asking", "a filter that hides the open row does not close it");

  // The channel is read elsewhere: its frame patches the row where it sits — no list, no new order under the reader.
  let heard = hear(rows, { stream: "inbox", payload: frame({ key: "lounge", kind: "channel", read: true, unread_count: 0 }) });
  assert.equal(heard.reload, false);
  assert.equal(heard.rows[1].key, "lounge");
  assert.equal(rowState(heard.rows[1]), "read");
  assert.strictEqual(heard.rows[0], rows[0], "the rows a frame does not name are the same objects");
  rows = heard.rows;
  badge = inboxBadge(rows);
  assert.deepEqual([badge.needs, badge.unread, badge.title], [1, 0, "1 needs you"]);

  // The question is answered: the count clears the ask, the row is handled, the badge is gone.
  heard = hear(rows, { stream: "inbox", payload: frame({ key: "asking", needs_action_count: 0, handled: true, read: true }) });
  rows = heard.rows;
  assert.equal(heard.reload, false);
  assert.equal(rowState(rows[0]), "read", "nothing is owed any more");
  assert.ok(isHandled(rows[0]), "and the row says it was decided — beside its state, not as one");
  assert.deepEqual([inboxBadge(rows).needs, inboxBadge(rows).unread], [0, 0]);
  assert.equal(badgeText(inboxBadge(rows).needs), null, "nothing owed draws nothing");
  assert.deepEqual(unreadKeys(visibleRows(rows, "all", "any")), []);
});

test("a frame that says more than the row can show asks for the list; one that says less never invents", () => {
  const rows = [row({ key: "asking", needs_action: [ask] })];
  // A second question on the same goal: the frame counts two, the row holds one.
  assert.equal(hear(rows, { stream: "inbox", payload: frame({ key: "asking", needs_action_count: 2 }) }).reload, true);
  // A notice the row does not hold.
  assert.equal(hear(rows, { stream: "inbox", payload: frame({ key: "asking", needs_action_count: 1, notice_count: 1, unread_notices: 1 }) }).reload, true);
  // A row nobody holds: a new goal, a new conversation.
  assert.equal(hear(rows, { stream: "inbox", payload: frame({ key: "new-goal" }) }).reload, true);
  // Patched meanwhile, the question the row holds keeps its words.
  const patched = hear(rows, { stream: "inbox", payload: frame({ key: "asking", needs_action_count: 2 }) }).rows;
  assert.equal(patched[0].needs_action.length, 1);
  assert.equal(patched[0].needs_action[0].question, "Which database?");
});

test("a harness waiting in its terminal is a row while it waits and gone when it does not", () => {
  let rows = [row({ key: "done" })];
  const waiting = { stream: "inbox", payload: frame({ key: "S1", kind: "session", needs_action_count: 1, waiting: true }) };
  assert.equal(hear(rows, waiting).reload, true, "a wait nobody holds is a row to fetch");
  rows = [...rows, row({ key: "S1", kind: "session", waiting: { session: "S1", harness: "claude-code", words: "approval" } })];
  assert.equal(inboxBadge(rows).needs, 1);
  const over = hear(rows, { stream: "inbox", payload: frame({ key: "S1", kind: "session", waiting: false }) });
  assert.deepEqual(over.rows.map((r) => r.key), ["done"], "the wait ended: the row left, without a reload");
  assert.equal(over.reload, false);
  // A wait that ended before its row was ever shown moves nothing.
  assert.equal(hear([row({ key: "done" })], { stream: "inbox", payload: frame({ key: "S2", kind: "session", waiting: false }) }).reload, false);
});

test("the rest of the bus: a run that ended wants the list, an agent's tokens do not, a frame nobody can read is nothing", () => {
  const rows = [row()];
  assert.equal(hear(rows, { stream: "engine", payload: { payload: { type: "run_finished" } } }).reload, true);
  assert.equal(hear(rows, { stream: "engine", payload: { payload: { type: "invite_changed" } } }).reload, true, "somebody asked to join");
  assert.equal(hear(rows, { stream: "engine", payload: { payload: { type: "agent_streamed" } } }).reload, false);
  assert.equal(hear(rows, { stream: "conversation", payload: { scope: "K", snippet: "hello" } }).reload, false);
  assert.equal(hear(rows, { stream: "conversation", payload: { scope: "K", snapshot: true } }).reload, true);
  assert.equal(hear(rows, { stream: "engine", payload: null }).reload, false);
  assert.strictEqual(hear(rows, { stream: "engine", payload: null }).rows, rows);
});

test("a full Inbox marked read: a few at a time, shown before the node says so, and the list read whatever landed", () => {
  let rows = Array.from({ length: 19 }, (_, i) => row({ key: `c${i}`, kind: "channel", read: false, unread_count: 1, latest_at: 100 - i }));
  rows.push(row({ key: "asking", needs_action: [ask], read: false }));
  const visible = visibleRows(rows, filterOf("unread"), sourceIdOf(undefined));
  const keys = unreadKeys(visible);
  assert.equal(keys.length, 20);
  const batches = markBatches(keys);
  assert.ok(batches.every((b) => b.length <= 8) && batches.flat().length === 20, "never twenty requests at once");
  // Each mark is drawn as it is made: read clears what was new and never what is owed.
  for (const key of batches.flat()) rows = withReadMark(rows, key, true);
  assert.equal(counts(rows, "all").buckets.unread, 0);
  assert.equal(counts(rows, "all").buckets.needs_you, 1, "reading a question does not answer it");
  assert.deepEqual([inboxBadge(rows).needs, inboxBadge(rows).unread], [1, 0], "what is owed stays; nothing unread is left");
  assert.deepEqual([summarize(rows.at(-1)).text, summarize(rows.at(-1)).tone], ["Approve: Which database?", "accent"], "the ask is still the row's line, in its own words");
  // Nothing new is left under Unread, and the screen says so.
  assert.deepEqual(visibleRows(rows, "unread", "any"), []);
  assert.equal(emptyWords("unread", "any").title, "Nothing new");
});

test("two reads of the list are out at once: the newer one's answer is the list, whichever lands last", () => {
  // The screen numbers its reads; a frame asks for one, then *Mark all read* for another.
  let newest = 0;
  const ask1 = ++newest;
  const ask2 = ++newest;
  let rows = [row({ key: "a", read: false })];
  const land = (asked, answer) => {
    if (isNewestRead(asked, newest)) rows = answer;
  };
  land(ask2, [row({ key: "a", read: true })]);
  land(ask1, [row({ key: "a", read: false })]);
  assert.equal(rows[0].read, true, "the older answer put nothing back");
});

test("the node restarts while the Inbox is open: what it forgot and withdrew is read when it is back, and the badge and the icon follow", () => {
  let conn = FIRST_CONN;
  const watchers = new Set();
  const happen = (event) => {
    const next = connAfter(conn, event);
    if (next === conn) return;
    conn = next;
    for (const w of watchers) w(conn);
  };
  const watch = (cb) => {
    watchers.add(cb);
    cb(conn);
    return () => watchers.delete(cb);
  };
  // A publish gate is open and a harness waits in its terminal.
  let rows = [row({ key: "G", needs_action: [{ ...ask, gate_kind: "publish", subject: "push fix/total" }], read: false }), row({ key: "S1", kind: "session", waiting: { session: "S1", harness: "claude-code", words: "permission: Bash", workstream: "W1" } })];
  assert.equal(trayReport({ conn: "open", everOpen: true, inbox: rows }).needs, 2);
  let reads = 0;
  // The node at boot withdrew the question nobody can answer and ended the session: no frame said so.
  const afterRestart = [row({ key: "G", read: false, notices: [], needs_action: [] })];
  reloadOnReconnect(watch, () => {
    reads++;
    rows = afterRestart;
  });
  happen("attempt");
  happen("opened");
  happen("ended");
  assert.equal(trayReport({ conn, everOpen: true, inbox: rows }).state, "trouble");
  assert.equal(trayReport({ conn, everOpen: true, inbox: rows }).needs, 2, "what was owed is still said while the node is away");
  happen("attempt");
  happen("opened");
  assert.equal(reads, 1);
  assert.deepEqual(rows.map((r) => r.key), ["G"], "the terminal's wait went with its session");
  assert.equal(inboxBadge(rows).needs, 0);
  assert.equal(trayReport({ conn, everOpen: true, inbox: rows }).state, "quiet");
  const screen = readFileSync(new URL("../views/Inbox.tsx", import.meta.url), "utf8");
  assert.ok(screen.includes("useReloadOnReconnect(() => void load())"), "the screen's own list reads again too");
});

test("every row opens somewhere, in words that say where", () => {
  const doors = [
    [row({ kind: "goal" }), "Open goal", "goal"],
    [row({ kind: "workflow" }), "Open workflow", "workflow"],
    [row({ kind: "workflow", needs_action: [{ ...ask, home: { home: "run", run: "R9" } }] }), "Open workflow", "run"],
    [row({ kind: "project" }), "Open in the IDE", "workbench"],
    [row({ kind: "people" }), "Open People", "settings"],
    [row({ kind: "conversation" }), "Open the conversation", "conversation"],
  ];
  for (const [r, words, route] of doors) {
    assert.equal(doorLabel(r.kind), words);
    assert.equal(doorOf(r).route.name, route);
  }
});

test("an afternoon at the keys: walking the list types nothing, Escape lets go, a row put back unread stays unread", () => {
  const rows = [
    row({ key: "asking", needs_action: [{ ...ask, expects: { kind: "answer" } }], read: false }),
    row({ key: "flow", kind: "workflow", read: false, unread_notices: 1, notices: [{ notice: "run_failed" }] }),
    row({ key: "done", read: true }),
  ];
  const all = visibleRows(rows, "all", "any");
  const ctx = { inInput: false, inAsk: false, modifier: false, hasSelection: true, onControl: false };

  // The screen opens with nothing picked: the first row, chosen for the person — and its ask takes no focus.
  let selected = nextSelection(all, rows, null, false);
  assert.equal(selected, "asking");
  assert.equal(askFocus("auto"), false);
  // j walks down: the next row, and still no card grabs the keyboard — the next j is a move, not a letter in an answer.
  assert.equal(keyAction("j", ctx), "next");
  selected = moveTarget(all, selected, 1);
  assert.equal(selected, "flow");
  assert.equal(askFocus("move"), false);
  // Under "Needs you" the open row is hidden; j starts that list rather than skipping its first row.
  const owed = visibleRows(rows, "needs_you", "any");
  assert.equal(moveTarget(owed, selected, 1), "asking");

  // The workflow's row reads itself after its beat; put back unread with u, it stays so while it is open.
  assert.equal(readsItself(rows[1], null), true);
  assert.equal(keyAction("u", ctx), "mark_unread");
  assert.equal(readsItself(withReadMark(rows, "flow", false)[1], "flow"), false);
  // Tab reaches another row without selecting it: e is about the row focus stands on.
  assert.equal(actionTarget("done", selected), "done");

  // a goes to the ask; Escape inside it comes back to the row, and a second Escape lets the selection go — for good.
  assert.equal(askFocus("ask_key"), true);
  assert.equal(keyAction("Escape", { ...ctx, inAsk: true, inInput: true }), "leave_ask");
  assert.equal(keyAction("Escape", ctx), "clear");
  assert.equal(nextSelection(all, rows, null, true), null, "nothing is picked again until the person picks");
});

test("a gate decided elsewhere, a thing renamed, a row gone: the open row is patched, re-read, or let go — never swapped under the reader", () => {
  let rows = [row({ key: "asking", needs_action: [ask], read: false }), row({ key: "other", read: true })];
  // Decided in another window: the frame clears what was owed and the row says it was handled, in place.
  const decided = hear(rows, { stream: "inbox", payload: frame({ key: "asking", handled: true, listed: true, notice_count: 0, unread_notices: 0 }) });
  assert.equal(decided.reload, false);
  assert.equal(rowState(decided.rows[0]), "read");
  assert.equal(isHandled(decided.rows[0]), true);
  rows = decided.rows;
  // The goal is renamed while its row is open: the frame names no title, so the list is read again.
  assert.equal(hear(rows, { stream: "engine", payload: { payload: { type: "goal_updated" } } }).reload, true);
  // The node stops listing a key nobody holds here — a channel read elsewhere: nothing to read again.
  assert.equal(hear(rows, { stream: "inbox", payload: frame({ key: "general", kind: "channel", listed: false }) }).reload, false);
  // The goal is deleted: the next list has no such row, and only then does the selection move on.
  assert.equal(nextSelection(rows, rows, "asking", false), "asking");
  const after = rows.filter((r) => r.key !== "asking");
  assert.equal(nextSelection(after, after, "asking", false), "other");
});

test("a read is up to what was shown, a project is one row, and a rebuilt card names its own question", () => {
  // Three unread; the person reads the row as it stood at 100. One more lands at 130 while the mark is on its way.
  let rows = [row({ key: "lounge", kind: "channel", read: false, unread_count: 3, latest_at: 100 })];
  assert.equal(markAt(rows, "lounge"), 100, "the mark names what was shown");
  rows = withReadMark(rows, "lounge", true);
  // The node counts from the mark: its frame restores the one that landed after it.
  rows = applyDelta(rows, frame({ key: "lounge", kind: "channel", read: false, unread_count: 1, latest_at: 130 }));
  assert.deepEqual([rows[0].read, rows[0].unread_count, markAt(rows, "lounge")], [false, 1, 130]);
  // Mark all read shows every row read at once, each mark naming its own row's clock.
  assert.equal(allRead(rows, unreadKeys(rows))[0].read, true);

  // A project and its primary checkout are one row, the project's: one key, one door, one read mark.
  const project = row({ key: "P", kind: "project", notices: [{ notice: "script_failed" }], unread_notices: 1, read: false });
  assert.deepEqual(doorOf(project).route, { name: "workbench", scope: "workstream", id: "P" });
  assert.equal(visibleRows([project], "all", "projects").length, 1);

  // After a restart an amendment's card has no gate id, and a step waits beside it: the card names its subject.
  const amend = { gate_id: null, step: null, durable: true, subject: "amend:R@W", expects: { kind: "decision" } };
  assert.deepEqual(decideBody(amend, { selected: [], text: "" }), { approve: true, subject: "amend:R@W" });
  const step = { gate_id: null, step: "ship", durable: true, subject: "approval:R/ship", expects: { kind: "decision" } };
  assert.deepEqual(decideBody(step, { selected: [], text: "" }), { approve: true, step: "ship" }, "a step is named by its step, as before");
});

test("the pane after the mediums: one Tab stop, named fields, an honest reply field, and marks that say what was decided", () => {
  const view = readFileSync(new URL("../views/Inbox.tsx", import.meta.url), "utf8");
  const card = readFileSync(new URL("../views/_studio/NeedsAction.tsx", import.meta.url), "utf8");
  const controls = readFileSync(new URL("../views/_studio/PendingAsk.tsx", import.meta.url), "utf8");
  const chat = readFileSync(new URL("../views/_studio/Chat.tsx", import.meta.url), "utf8");
  const composer = readFileSync(new URL("../ui/Composer.tsx", import.meta.url), "utf8");
  const menu = readFileSync(new URL("../ui/Menu.tsx", import.meta.url), "utf8");

  // The list is one Tab stop: the row Tab lands on, its menu with it; the keys walk the rest.
  assert.ok(view.includes("const stop = tabStop(visible, selected);") && view.includes("tabIndex={row.key === stop ? 0 : -1}") && view.includes("tabStop={row.key === stop}"));
  assert.ok(menu.includes("const tabIndex = tabStop ? undefined : -1;"), "a menu out of the order is still pressed");
  assert.ok(view.includes("inList,"), "the arrows are the list's only while it holds focus");
  // The row's menu is a 24px target, and the time steps aside whole while it shows.
  assert.ok(!view.includes('className="h-5 w-5 rounded-control bg-surface') && view.includes("group-focus-within:invisible group-hover:invisible"));
  // The strip is named, folds in turns, and the filter's neighbour keeps its place.
  assert.ok(view.includes('label={tr("screens-inbox-sources")}') && view.includes("fold: t.fold,"));
  assert.ok(view.includes('disabledReason={unreadInView === 0 ? tr("screens-inbox-nothing-unread-in-view") : undefined}') && !view.includes("{unreadInView > 0 && ("), "Mark all read is held with its reason, never gone");
  // An empty list's door: every source with the bucket kept, or the whole list — never both axes at once.
  assert.ok(view.includes('onClick={() => setSource("any")}') && view.includes('onClick={() => setFilter("all")}'));
  // The legend wraps between its pairs, never inside one, and a separator never begins a line: a key keeps its
  // verb by a no-break space, and each dot is tied to the pair before it.
  const legend = t("screens-inbox-keys-legend");
  assert.ok(!/ ·/.test(legend) && /\u00A0· </.test(legend) && /<\/kbd>\u00A0move/.test(legend), legend);
  // One group's count is the filter's own; the legend stands only over rows in view.
  assert.ok(view.includes("count={groups.length > 1 ? g.rows.length : undefined}") && view.includes("{visible.length > 0 && ("));
  // The pane: the waiting chip by its rule, a decline never green, no second *Open*, the reply field's own words.
  assert.ok(view.includes("waitingChip(current, held)") && view.includes('icon={said.tone === "ok" ? ICON.ok : ICON.close}') && view.includes("actionsFor(current, { door: false })") && view.includes("placeholder={replyWords(current)}"));
  // A first read that failed takes the screen and says what failed before the node's words.
  assert.ok(view.includes('setError(sayFailure("inbox", tr("screens-inbox-could-not-read-inbox"), e));') && view.includes("const lone = loaded ? visible.length === 0 && !current : error !== null;"));

  // The card's head: the step that asked and how long ago; the durable note is its tooltip.
  assert.ok(card.includes("askFrom(action, isQuestion)") && card.includes("<RelativeTime at={action.opened_at}") && card.includes('t("studio-needs-action-asked")'));
  // The question names the answer's field; the measure is held; the reason has a label a person can see.
  assert.ok(card.includes("labelledBy={question}") && card.includes('className="max-w-measure"'));
  assert.ok(controls.includes("aria-labelledby={labelledBy}") && controls.includes('<Field label={t("studio-pending-ask-reason-optional")} htmlFor={reason}>'));
  assert.ok(controls.includes('disabledReason={ready ? undefined : t("studio-ask-card-words-first")}'), "a held Send says what it waits for");
  assert.ok(!controls.includes('className="ml-auto"'), "*I'm not sure* stands beside the send, not a screen away");

  // A chip stands at the head of its card: its word begins with a capital, and a gate is worded as its row words it.
  assert.ok(card.includes('<span className="inline-block first-letter:uppercase">{askTitle(action, isQuestion)}</span>'));
  assert.equal(askTitle({ subject: "approval:01RUN/sign-off", gate_kind: "approval" }, false), "approval: step sign-off", "the card and the row say one thing");
  assert.equal(askTitle({ subject: "release:01RUN/hold", gate_kind: "approval" }, false), "release: step hold");

  // Kit, met on this screen: a two-line clamp is not undone by `block`; a strip's glyphs grow with its words; a cut
  // title can be read whole; Retry is a target a finger can hit.
  const agents = readFileSync(new URL("../views/Agents.tsx", import.meta.url), "utf8");
  const picker = readFileSync(new URL("../ui/AgentPicker.tsx", import.meta.url), "utf8");
  assert.ok(!agents.includes("line-clamp-2 block") && !picker.includes("line-clamp-2 block"));
  const tabs = readFileSync(new URL("../ui/Tabs.tsx", import.meta.url), "utf8");
  assert.ok(tabs.includes('<t.icon size="1.083em" aria-hidden className="shrink-0" />') && !tabs.includes("<t.icon size={13}"));
  const header = readFileSync(new URL("../ui/PageHeader.tsx", import.meta.url), "utf8");
  assert.ok(header.includes('title={typeof title === "string" ? title : undefined}'));
  const kitCard = readFileSync(new URL("../ui/Card.tsx", import.meta.url), "utf8");
  assert.ok(kitCard.includes('className="inline-flex min-h-6 shrink-0 items-center rounded-control px-1.5 underline underline-offset-2"'));

  // Under a pinned ask an empty thread says nothing of its own; the composer shows where focus is and is named by its words.
  assert.ok(chat.includes("conv.messages.length === 0 && !pinned"), "no *No messages yet* larger than the decision above it");
  assert.ok(composer.includes("has-[textarea:focus-visible]:border-accent") && composer.includes("aria-label={placeholder}"));
});
