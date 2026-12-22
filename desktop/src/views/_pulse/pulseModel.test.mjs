/**
 * The Pulse's rules. Run with `node --test desktop/src/views/_pulse/pulseModel.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { thingNames, CONCEPTS, END_SAID_FROM, HEADING_EVERY, HELD_MAX, MAX_PAGES, PAGE, PAGE_AHEAD, arrivedCount, bandStands, conceptWords, foldWords, headNote, refreshedWords, rowStep, withTail, cursorOf, depthOf, heldFeed, itemOf, joinHead, linkOf, mergePage, nudgeOf, parseConcept, parseDepth, sameCursor, wantsDepth, wantsMore, wantsNudge, withDividers } from "./pulseModel.mjs";

const here = dirname(fileURLToPath(import.meta.url));

test("the concepts are All and the core's seven, in the core's order, each with a word, a real glyph and an empty state", () => {
  const rust = readFileSync(join(here, "../../../../crates/bisa-core/src/activity.rs"), "utf8");
  const table = rust.match(/pub fn as_str\(self\) -> &'static str \{\s*match self \{([\s\S]*?)\}\s*\}/)[1];
  const names = [...table.matchAll(/ActivityConcept::[A-Z][a-z]+ => "([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...CONCEPTS], ["all", ...names]);
  const icons = readFileSync(join(here, "../../ui/icons.ts"), "utf8");
  for (const c of CONCEPTS) {
    const w = conceptWords(c);
    assert.ok(w.label && w.empty && w.hint, c);
    assert.match(icons, new RegExp(`^  ${w.icon}: `, "m"), `${c} wears a glyph that exists`);
  }
  assert.deepEqual([...CONCEPTS], ["all", "workspace", "goals", "workflows", "projects", "channels", "agents", "node"], "seven concepts: an event's facts are filed under its workflow or its goal");
  assert.equal(parseConcept("workflows"), "workflows");
  assert.equal(parseConcept("everything"), "all", "an unknown word in the URL is All");
  assert.equal(parseConcept(null), "all");
});

test("a frame nudges the tab it belongs to and All; a page is asked for near the end and only once", () => {
  assert.ok(wantsNudge("all", "projects"));
  assert.ok(wantsNudge("projects", "projects"));
  assert.ok(!wantsNudge("projects", "goals"));
  assert.ok(wantsNudge("projects", null), "a frame that names no concept is everybody's");
  const next = { at: 100, seq: 9 };
  assert.ok(wantsMore({ last: 100 - PAGE_AHEAD, total: 100, next, inFlight: false }));
  assert.ok(!wantsMore({ last: 10, total: 100, next, inFlight: false }), "far from the end, nothing is asked");
  assert.ok(!wantsMore({ last: 99, total: 100, next: null, inFlight: false }), "the last page has no next");
  assert.ok(!wantsMore({ last: 99, total: 100, next, inFlight: true }), "one page in flight at a time");
  assert.ok(wantsMore({ last: 0, total: 0, next, inFlight: false }), "no row drawn and a page still to ask for: the feed goes on behind rows nobody can draw");
  assert.ok(!wantsMore({ last: 0, total: 0, next: null, inFlight: false }), "an empty feed at its end asks for nothing");
  assert.ok(!wantsMore({ last: 0, total: 0, next, inFlight: true }));
  assert.ok(PAGE > PAGE_AHEAD);
  assert.deepEqual(cursorOf({ next }), next);
  assert.equal(cursorOf({}), null);
});

test("a page joins what is shown by seq — the head replaces its overlap, an older page appends — newest first", () => {
  const row = (seq, at) => ({ seq, at });
  const shown = [row(5, 50), row(4, 40), row(3, 30)];
  const head = mergePage(shown, [row(7, 70), row(6, 60), row(5, 50)], "head");
  assert.deepEqual(head.map((r) => r.seq), [7, 6, 5, 4, 3], "the overlap is one row, not two");
  const older = mergePage(head, [row(2, 20), row(1, 20)], "older");
  assert.deepEqual(older.map((r) => r.seq), [7, 6, 5, 4, 3, 2, 1], "two rows in one second keep their order by seq");
  assert.deepEqual(mergePage([], [row(1, 1)], "older").map((r) => r.seq), [1]);
});

test("dividers fall between local days and a heading opens each run of rows on one thing", () => {
  const day = 86_400;
  const items = [
    { key: "a", at: 3 * day + 100, title: "ship it" },
    { key: "b", at: 3 * day + 50, title: "ship it" },
    { key: "c", at: 3 * day + 10, title: "watercooler" },
    { key: "d", at: 1 * day + 10, title: "watercooler" },
    { key: "e", at: 1 * day + 5 },
  ];
  const slots = withDividers(items);
  assert.deepEqual(
    slots.map((s) => (s.slot === "day" ? "—" : `${s.item.key}${s.heading ? `:${s.heading}` : ""}`)),
    ["—", "a:ship it", "b", "c:watercooler", "—", "d:watercooler", "e"],
  );
  assert.deepEqual(withDividers([]), []);
});

test("a row's door follows what it is about, and a thing with no screen has none", () => {
  const kinds = { C1: "channel", D1: "dm" };
  const kindOf = (id) => kinds[id] ?? null;
  assert.deepEqual(linkOf({ kind: "goal", id: "G1" }, kindOf), { name: "goal", id: "G1" });
  assert.deepEqual(linkOf({ kind: "channel", id: "C1" }, kindOf), { name: "channel", id: "C1" });
  assert.deepEqual(linkOf({ kind: "channel", id: "D1" }, kindOf), { name: "dm", id: "D1" });
  assert.equal(linkOf({ kind: "channel", id: "gone" }, kindOf), null, "a channel the workspace no longer lists opens nothing");
  assert.deepEqual(linkOf({ kind: "conversation", id: "C9" }, kindOf), { name: "conversation", id: "C9" }, "a conversation opens on its own screen");
  assert.deepEqual(linkOf({ kind: "workstream", id: "W1" }, kindOf), { name: "workbench", scope: "workstream", id: "W1" });
  assert.deepEqual(linkOf({ kind: "project", id: "P1" }, kindOf), { name: "workbench", scope: "workstream", id: "P1" }, "a project opens as its primary, whose id is the project's");
  assert.deepEqual(linkOf({ kind: "workflow", id: "F1" }, kindOf), { name: "workflow", id: "F1" });
  assert.deepEqual(linkOf({ kind: "agent", id: "dev" }, kindOf), { name: "agent", id: "dev" }, "an agent's row opens the agent, not the list");
  // A thing that is gone has no door, whatever it was.
  for (const kind of ["goal", "workflow", "project", "conversation"]) assert.equal(linkOf({ kind, id: "X1" }, kindOf, true), null, kind);
  assert.deepEqual(linkOf({ kind: "goal", id: "G1" }, kindOf, false), { name: "goal", id: "G1" });
  assert.equal(linkOf({ kind: "node", id: "" }, kindOf), null);
  assert.equal(linkOf({ kind: "workspace", id: "" }, kindOf), null);
  assert.equal(linkOf(null, kindOf), null);
});

const feedRow = (seq, at = 1000) => ({ seq, at });
const span = (from, to, at = 1000) => Array.from({ length: from - to + 1 }, (_, i) => feedRow(from - i, at));

test("a fresh head joins what is shown when it reaches it, and the tail stays where the last older page left it", () => {
  const shown = span(50, 41);
  const joined = joinHead({ shown, page: span(53, 44), next: { at: 1000, seq: 44 }, tail: { at: 1000, seq: 41 } });
  assert.deepEqual(joined.items.map((r) => r.seq), span(53, 41).map((r) => r.seq), "every seq once, newest first");
  assert.deepEqual(joined.next, { at: 1000, seq: 41 }, "the head's cursor is not the tail's");
  assert.equal(joined.restarted, false);
  const ended = joinHead({ shown, page: span(53, 44), next: { at: 1000, seq: 44 }, tail: null });
  assert.equal(ended.next, null, "a feed read to its end is not read again from its head");
});

test("nothing shown: the page is the feed and its cursor the tail; a page with no cursor is the whole feed", () => {
  const first = joinHead({ shown: [], page: span(9, 1), next: null, tail: null });
  assert.deepEqual([first.items.length, first.next, first.restarted], [9, null, false]);
  const full = joinHead({ shown: [], page: span(20, 11), next: { at: 1000, seq: 11 }, tail: null });
  assert.deepEqual(full.next, { at: 1000, seq: 11 });
  // The node says there is nothing after this page: it is what is held.
  const whole = joinHead({ shown: span(3, 1), page: span(5, 1), next: null, tail: { at: 1000, seq: 1 } });
  assert.deepEqual(whole.items.map((r) => r.seq), [5, 4, 3, 2, 1]);
  assert.deepEqual([whole.next, whole.restarted], [null, false], "the feed is at its end");
});

test("a short page with a cursor is not the whole feed", () => {
  // The node counted ten records and could type three: the page is short,
  // and the feed goes on behind it. Taken for the whole feed, it joined rows
  // that had a gap between them, and nothing ever read the gap.
  const shown = span(50, 41);
  const short = joinHead({ shown, page: span(200, 198), next: { at: 1000, seq: 191 }, tail: null });
  assert.equal(short.restarted, true, "it reaches nothing shown: the feed starts over");
  assert.deepEqual(short.items.map((r) => r.seq), [200, 199, 198]);
  assert.deepEqual(short.next, { at: 1000, seq: 191 }, "and reads on from the node's own cursor");
  // No row at all, and a cursor: the same — never an empty feed that stays empty.
  const none = joinHead({ shown, page: [], next: { at: 1000, seq: 191 }, tail: null });
  assert.deepEqual([none.items.length, none.next, none.restarted], [0, { at: 1000, seq: 191 }, true]);
  assert.ok(wantsMore({ last: 0, total: 0, next: none.next, inFlight: false }), "which pages on by itself");
});

test("a head page drops a held row it no longer carries, and leaves what is below it", () => {
  // Rows 50…41 are held; row 47 was a message since retracted. The head
  // page covers 53…44 and has no 47: it is gone from the screen. Rows 43…41
  // are below the page and stand.
  const shown = span(50, 41);
  const page = span(53, 44).filter((r) => r.seq !== 47);
  const joined = joinHead({ shown, page, next: { at: 1000, seq: 44 }, tail: { at: 1000, seq: 41 } });
  assert.deepEqual(joined.items.map((r) => r.seq), [53, 52, 51, 50, 49, 48, 46, 45, 44, 43, 42, 41]);
  assert.equal(joined.restarted, false);
  // The span is by moment, then by row: a held row of an older second stays
  // though its seq is higher than the page's last — a peer's late fact.
  const late = joinHead({ shown: [feedRow(9, 30), feedRow(99, 10)], page: [feedRow(10, 40), feedRow(9, 30)], next: { at: 30, seq: 9 }, tail: null });
  assert.deepEqual(late.items.map((r) => r.seq), [10, 9, 99]);
});

test("more landed than a page holds: the feed starts over from the head, never a hole nothing fills", () => {
  const shown = span(50, 41);
  const joined = joinHead({ shown, page: span(200, 191), next: { at: 1000, seq: 191 }, tail: null });
  assert.equal(joined.restarted, true);
  assert.deepEqual(joined.items.map((r) => r.seq), span(200, 191).map((r) => r.seq), "what was shown is let go: rows 190…51 were never read");
  assert.deepEqual(joined.next, { at: 1000, seq: 191 }, "and older rows are paged in again from here");
  // Walked back down, the feed is whole again.
  const older = mergePage(joined.items, span(190, 181), "older");
  assert.deepEqual(older.map((r) => r.seq), span(200, 181).map((r) => r.seq));
});

test("a page that lands after a restart is dropped: it is appended only where it was asked from", () => {
  const asked = { at: 1000, seq: 41 };
  assert.ok(sameCursor(asked, { at: 1000, seq: 41 }), "the tail stands where the page was asked from");
  assert.ok(!sameCursor(asked, { at: 1000, seq: 191 }), "the feed started over meanwhile: the page is of a feed that is gone");
  assert.ok(!sameCursor(asked, { at: 999, seq: 41 }));
  assert.ok(!sameCursor(asked, null), "the feed was read to its end meanwhile");
  assert.ok(sameCursor(null, null) && sameCursor(undefined, null));
});

test("a frame nudges its concept and a null one every tab", () => {
  const shown = span(PAGE + 20, 1, 1000).map((r, i) => ({ ...r, at: 5000 - i }));
  const at = (n) => ({ concept: "goals", at: n, seq: 1, kind: "note" });
  // A row of this tab's concept, or any row on All: the head is read again.
  assert.equal(nudgeOf("goals", at(6000), shown), "head");
  assert.equal(nudgeOf("all", at(6000), shown), "head");
  assert.equal(nudgeOf("projects", at(6000), shown), "none", "another concept's row moves nothing here");
  // A run of the workspace's step is filed under Workflows — the frame says so.
  assert.equal(nudgeOf("workflows", { concept: "workflows", at: 6000, kind: "step_changed" }, shown), "head");
  assert.equal(nudgeOf("goals", { concept: "workflows", at: 6000, kind: "step_changed" }, shown), "none");
  // The feed moved as no one row tells: every tab starts over.
  for (const tab of CONCEPTS) assert.equal(nudgeOf(tab, { concept: null }, shown), "restart", tab);
  assert.equal(nudgeOf("goals", null, shown), "restart");
  assert.equal(nudgeOf("goals", undefined, []), "restart");
  // A row older than the head page reaches — a peer's fact, synced late —
  // would never be read by reading the head: the feed starts over.
  const edge = shown[PAGE - 1].at;
  assert.equal(nudgeOf("goals", at(edge - 1), shown), "restart");
  assert.equal(nudgeOf("goals", at(edge), shown), "head", "inside the head page's span the head read finds it");
  assert.equal(nudgeOf("goals", at(1), shown.slice(0, PAGE - 1)), "head", "less than a page is held: the head page is the whole of it");
  assert.equal(nudgeOf("goals", { concept: "goals" }, shown), "head", "a frame with no moment is read at the head");
  const screen = readFileSync(join(here, "../Pulse.tsx"), "utf8");
  assert.ok(screen.includes("nudgeOf(concept, frame, held.current.items)"), "the screen asks the model about every frame of the feed");
  assert.ok(!screen.includes("useEngineEvents") && !screen.includes("useConversationEvents"), "and guesses nothing from an engine's or a conversation's frame");
});

test("an echo is not a row on screen", () => {
  const day = 86_400;
  const rows = [
    { key: "a", at: day + 30, title: "ship it", echo: true },
    { key: "b", at: day + 30, title: "ship it" },
    { key: "c", at: day + 10, title: "ship it", echo: true },
  ];
  const slots = withDividers(rows);
  assert.deepEqual(slots.filter((s) => s.slot === "row").map((s) => s.item.key), ["b"], "the journal's row says the happening");
  assert.equal(slots.filter((s) => s.slot === "day").length, 1);
  assert.deepEqual(withDividers([{ key: "a", at: day, echo: true }]), [], "a feed of echoes alone draws nothing, and no day");
});

test("a second shared across a page edge: the older page joins without a row twice or a row lost", () => {
  // Five rows in second 1000; the first page ended in the middle of it.
  const head = [feedRow(9, 1001), feedRow(8, 1000), feedRow(7, 1000)];
  const next = [feedRow(6, 1000), feedRow(5, 1000), feedRow(4, 1000), feedRow(3, 999)];
  const merged = mergePage(head, next, "older");
  assert.deepEqual(merged.map((r) => r.seq), [9, 8, 7, 6, 5, 4, 3]);
  // The same page twice — a retry after a timeout that had in fact landed.
  assert.deepEqual(mergePage(merged, next, "older").map((r) => r.seq), [9, 8, 7, 6, 5, 4, 3]);
  assert.ok(wantsMore({ last: merged.length - 1, total: merged.length, next: { at: 999, seq: 3 }, inFlight: false }));
  assert.ok(!wantsMore({ last: merged.length - 1, total: merged.length, next: null, inFlight: false }), "the end is the end");
});

test("an item is the line's words beside the row's facts — one builder for the Pulse and an Inbox row's notices", () => {
  const row = { seq: 7, at: 120, concept: "goals", source: { kind: "goal", id: "K" }, kind: "run_finished", event: { type: "run_finished" } };
  const line = { key: "k7", text: "the run failed", tone: "fail", title: "build the thing", extra: "never carried" };
  assert.deepEqual(itemOf({ ...row, title: "build the thing" }, line), { key: "k7", seq: 7, at: 120, text: "the run failed", tone: "fail", concept: "goals", source: { kind: "goal", id: "K" }, author: undefined, title: "build the thing", icon: undefined, detail: undefined, echo: false, gone: false });
  // The node's own word that a row only repeats another, and that what it is about is gone.
  assert.equal(itemOf({ ...row, title: "t", echo_of: 6 }, line).echo, true);
  assert.equal(itemOf({ ...row, title: "t", echo_of: null }, line).echo, false);
  assert.equal(itemOf(row, line).gone, true, "a goal always has a name: one the node could not title is one it no longer holds");
  for (const kind of ["workflow", "project"]) assert.equal(itemOf({ ...row, source: { kind, id: "X" }, title: null }, line).gone, true, kind);
  for (const kind of ["conversation", "workstream", "channel", "agent", "node", "workspace"]) assert.equal(itemOf({ ...row, source: { kind, id: "X" } }, line).gone, false, `${kind} may have no title and be there`);
  for (const view of ["../Pulse.tsx", "../Inbox.tsx"]) {
    const text = readFileSync(join(dirname(fileURLToPath(import.meta.url)), view), "utf8");
    assert.ok(text.includes("itemOf(") && !text.includes("detail: line.detail"), `${view} builds no item of its own`);
  }
});


test("how far a feed is read is kept in rows, held to ten pages, and nothing for a feed no deeper than its head", () => {
  assert.equal(MAX_PAGES, 10);
  assert.equal(depthOf(0), 0);
  assert.equal(depthOf(PAGE), 0, "the head page is read on every visit: no memory of it");
  assert.equal(depthOf(PAGE + 1), PAGE + 1);
  assert.equal(depthOf(3 * PAGE), 3 * PAGE);
  assert.equal(depthOf(40 * PAGE), MAX_PAGES * PAGE, "further than ten pages, a person scrolls again");
  assert.equal(depthOf(25, 10), 25);
  assert.equal(depthOf(2.5 * PAGE + 0.5), 0, "a count that is no count keeps nothing");
});

test("a depth reads back the same, held to ten pages, and what is no depth is nothing", () => {
  assert.equal(parseDepth(JSON.parse(JSON.stringify(depthOf(3 * PAGE)))), 3 * PAGE);
  assert.equal(parseDepth(0), 0);
  assert.equal(parseDepth(1_000_000), MAX_PAGES * PAGE, "a memory written by hand reads no deeper");
  for (const bad of [null, undefined, "240", -1, 2.5, Number.NaN, Infinity, [], {}]) assert.equal(parseDepth(bad), undefined, JSON.stringify(bad));
});

test("a feed read back asks for its next page until it is as deep as it was left, or at its end", () => {
  const next = { at: 100, seq: 9 };
  assert.ok(wantsDepth({ loaded: PAGE, wanted: 3 * PAGE, next, inFlight: false }));
  assert.ok(wantsDepth({ loaded: 2 * PAGE, wanted: 3 * PAGE, next, inFlight: false }));
  assert.ok(!wantsDepth({ loaded: 3 * PAGE, wanted: 3 * PAGE, next, inFlight: false }), "as deep as it was");
  assert.ok(!wantsDepth({ loaded: PAGE, wanted: 3 * PAGE, next: null, inFlight: false }), "the feed ended sooner than it did");
  assert.ok(!wantsDepth({ loaded: PAGE, wanted: 3 * PAGE, next, inFlight: true }), "one page in flight at a time");
  assert.ok(!wantsDepth({ loaded: 0, wanted: 3 * PAGE, next, inFlight: false }), "the head page is the screen's own read");
  assert.ok(!wantsDepth({ loaded: PAGE, wanted: 0, next, inFlight: false }), "nothing kept asks for nothing");
  // Ten pages at most, whatever the memory says.
  let asked = 0;
  for (let loaded = PAGE; wantsDepth({ loaded, wanted: parseDepth(99 * PAGE), next, inFlight: false }); loaded += PAGE) asked += 1;
  assert.equal(asked, MAX_PAGES - 1, "the head page and nine more");
});

test("a Pulse left open holds ten pages at most below what the window draws, and pages the rest in again from where it was cut", () => {
  const rows = (n, from = 100_000) => Array.from({ length: n }, (_, i) => ({ seq: from - i, at: from - i }));
  assert.equal(HELD_MAX, PAGE * MAX_PAGES);
  const small = { items: rows(HELD_MAX), next: null };
  assert.strictEqual(heldFeed(small), small, "within the bound the feed is the same object — its end still its end");
  const grown = heldFeed({ items: rows(HELD_MAX + 37), next: null });
  assert.equal(grown.items.length, HELD_MAX);
  assert.deepEqual(grown.next, { at: grown.items.at(-1).at, seq: grown.items.at(-1).seq }, "the cursor is the last row kept: the page after it is what was let go");
  assert.equal(grown.items[0].seq, 100_000, "the head is what is kept");
  // The reader is far down: nothing is cut under their eyes.
  const deep = { items: rows(2000), next: { at: 1, seq: 1 } };
  assert.strictEqual(heldFeed(deep, 1990), deep, "the window draws row 1990: a page below it is kept");
  const lower = heldFeed(deep, 1200);
  assert.equal(lower.items.length, 1200 + PAGE);
  assert.deepEqual(lower.next, { at: lower.items.at(-1).at, seq: lower.items.at(-1).seq });
  for (const odd of [Number.NaN, -5, 1.5, undefined]) assert.equal(heldFeed({ items: rows(HELD_MAX + 1), next: null }, odd).items.length, HELD_MAX, `${odd} is no row`);
  // A day of nudges: the head joins page after page and the feed never grows past the bound.
  let feed = { items: rows(PAGE, 80), next: { at: 1, seq: 1 } };
  // Each head page reaches the one before it by a row, as a nudge's read does.
  for (let head = 80 + 79; head <= 80 * 40; head += 79) {
    const joined = joinHead({ shown: feed.items, page: rows(PAGE, head), next: { at: head - 79, seq: head - 79 }, tail: feed.next });
    assert.equal(joined.restarted, false);
    feed = heldFeed({ items: joined.items, next: joined.next });
    assert.ok(feed.items.length <= HELD_MAX);
  }
  assert.equal(feed.items.length, HELD_MAX);
  assert.equal(new Set(feed.items.map((r) => r.seq)).size, HELD_MAX, "every fact once");
  // Scrolling down asks for the page after the cut: what was let go comes back, and nothing twice.
  const older = rows(PAGE, feed.next.seq - 1);
  const again = mergePage(feed.items, older, "older");
  assert.equal(again.length, HELD_MAX + PAGE);
  assert.equal(again[HELD_MAX].seq, feed.next.seq - 1, "no hole at the cut");
  const screen = readFileSync(join(here, "../Pulse.tsx"), "utf8");
  assert.ok(screen.includes("hold(heldFeed({ items: joined.items, next: joined.next }, range.current[1]))"), "the screen holds what the model says");
});

test("the screen asks the workspace's one rule which kind a channel id is", () => {
  const screen = readFileSync(join(here, "../Pulse.tsx"), "utf8");
  assert.ok(screen.includes("scopeKindOf(id, ws.channels, ws.dms)") && !screen.includes("ws.dms.some("));
});

test("a run longer than a screen says its subject again: the heading comes back every twelfth row of a run, and a new day or a new subject starts the count over", () => {
  const day = 86_400;
  assert.equal(HEADING_EVERY, 12, "shorter than the shortest window's list, so some row in view always names the subject");
  const run = (n, title, from, start = 0) => Array.from({ length: n }, (_, i) => ({ key: `${title}${start + i}`, at: from - (start + i), title }));
  const headed = (items) =>
    withDividers(items)
      .filter((s) => s.slot === "row")
      .map((s, i) => (s.heading ? i : null))
      .filter((i) => i !== null);
  // Thirty rows about one goal, one day: said on the first, the thirteenth and the twenty-fifth.
  assert.deepEqual(headed(run(30, "ship it", 3 * day + 500)), [0, 12, 24]);
  assert.deepEqual(headed(run(12, "ship it", 3 * day + 500)), [0], "a run of twelve says it once");
  assert.deepEqual(headed(run(13, "ship it", 3 * day + 500)), [0, 12]);
  // A new subject starts the count over; so does a new day, whose first row always names it.
  assert.deepEqual(headed([...run(5, "ship it", 3 * day + 500), ...run(14, "watercooler", 3 * day + 400)]), [0, 5, 17]);
  assert.deepEqual(headed([...run(5, "ship it", 3 * day + 500), ...run(14, "ship it", 1 * day + 400)]), [0, 5, 17]);
  // An echo is not drawn, so it is not counted; a row about nothing has no subject to say again.
  const withEcho = run(13, "ship it", 3 * day + 500).map((r, i) => (i === 3 ? { ...r, echo: true } : r));
  assert.deepEqual(headed(withEcho), [0], "twelve drawn rows: the echo took no line");
  assert.deepEqual(headed(Array.from({ length: 30 }, (_, i) => ({ key: `n${i}`, at: 3 * day + 500 - i }))), []);
  // The heading said again is the same title, on the row's own slot.
  const slots = withDividers(run(13, "ship it", 3 * day + 500)).filter((s) => s.slot === "row");
  assert.equal(slots[12].heading, "ship it");
  assert.equal(slots[11].heading, undefined);
});

test("a run of rows keeps one subject column: said on the first row, blank where the run goes on, and none for a row about nothing named", () => {
  const day = 1_700_000_000;
  const items = [
    { key: "a", at: day, title: "ship it" },
    { key: "b", at: day - 1, title: "ship it" },
    { key: "c", at: day - 2 },
    { key: "d", at: day - 3, title: "ship it" },
  ];
  const rows = withDividers(items).filter((s) => s.slot === "row");
  assert.deepEqual(
    rows.map((s) => [s.item.key, s.heading ?? null, s.continues]),
    [
      ["a", "ship it", false],
      ["b", null, true],
      ["c", null, false],
      ["d", "ship it", false],
    ],
    "a row about nothing breaks the run: the subject is said again after it",
  );
  assert.deepEqual(rows.map((s) => s.subject ?? null), ["ship it", "ship it", null, "ship it"], "a row where the column is blank still knows its subject, for a reader who cannot see the column");
});

test("a row about a thing that is gone says so where its name stood, and two gone things are two runs", () => {
  const day = 1_700_000_000;
  const gone = (key, at, kind, id) => ({ key, at, gone: true, source: { kind, id } });
  const rows = withDividers([gone("a", day, "goal", "G1"), gone("b", day - 1, "goal", "G1"), gone("c", day - 2, "goal", "G2"), gone("d", day - 3, "workflow", "W1"), gone("e", day - 4, "project", "P1")]).filter((s) => s.slot === "row");
  assert.deepEqual(
    rows.map((s) => [s.heading ?? null, s.continues]),
    [
      ["A deleted goal", false],
      [null, true],
      ["A deleted goal", false],
      ["A deleted workflow", false],
      ["A deleted project", false],
    ],
  );
});

test("what landed since the person last looked stands above one line; a feed with nothing new, or nothing seen yet, draws none", () => {
  const day = 86_400;
  const items = [
    { key: "a", at: 3 * day + 300, title: "ship it" },
    { key: "b", at: 3 * day + 200, title: "ship it" },
    { key: "c", at: 3 * day + 100, title: "ship it" },
  ];
  const shape = (slots) => slots.map((s) => (s.slot === "row" ? `${s.item.key}${s.heading ? "*" : ""}` : s.slot));
  assert.deepEqual(shape(withDividers(items, { since: 3 * day + 150 })), ["day", "a*", "b", "new", "c*"], "the line breaks the run: the row under it names its subject again");
  assert.deepEqual(shape(withDividers(items, { since: 3 * day + 200 })), ["day", "a*", "new", "b*", "c"], "a row as old as what was seen is seen");
  assert.deepEqual(shape(withDividers(items, { since: 3 * day + 300 })), ["day", "a*", "b", "c"], "nothing newer than what was seen");
  assert.deepEqual(shape(withDividers(items, { since: 3 * day })), ["day", "a*", "b", "c"], "everything held is new: the line is further down, in a page not read yet");
  assert.deepEqual(shape(withDividers(items)), ["day", "a*", "b", "c"]);
  assert.deepEqual(shape(withDividers(items, { since: undefined })), ["day", "a*", "b", "c"], "a first visit has seen nothing");
  // Where the line falls on a day's edge it stands above that day's divider: what is new is above both.
  const twoDays = [{ key: "a", at: 3 * day + 300 }, { key: "b", at: 2 * day + 300 }];
  assert.deepEqual(shape(withDividers(twoDays, { since: 2 * day + 300 })), ["day", "a", "new", "day", "b"]);
  // An echo is never drawn, so it is never what is new.
  assert.deepEqual(shape(withDividers([{ key: "a", at: 3 * day + 300, echo: true }, { key: "b", at: 3 * day + 100 }], { since: 3 * day + 200 })), ["day", "b"]);
});

test("the feed's tail: an older page on its way, the one that failed said where the reader is, and the beginning said once the feed is long", () => {
  const day = 1_700_000_000;
  const slots = (n) => withDividers(Array.from({ length: n }, (_, i) => ({ key: `r${i}`, at: day - i })));
  const next = { at: 1, seq: 1 };
  const tail = (s) => (s.at(-1)?.slot === "tail" ? s.at(-1).kind : null);
  assert.equal(tail(withTail(slots(5), { next, failedOlder: false })), "reading");
  assert.equal(tail(withTail(slots(5), { next, failedOlder: true })), "failed", "the note stands at the list's end, where the page was asked for");
  assert.equal(tail(withTail(slots(END_SAID_FROM), { next: null, failedOlder: false })), "end");
  assert.equal(tail(withTail(slots(END_SAID_FROM - 1), { next: null, failedOlder: false })), null, "a feed shorter than a window ends where the eye already is");
  const none = slots(0);
  assert.equal(withTail(none, { next, failedOlder: true }), none, "nothing drawn: the screen's own states say it");
  const short = slots(3);
  assert.equal(withTail(short, { next: null, failedOlder: false }), short);
  assert.equal(withTail(slots(5), { next, failedOlder: false }).at(-1).key, "tail");
});

test("the tabs yield their words one at a time — the two the sidebar teaches first, All last — and wear glyphs the sidebar does not give to something else", () => {
  const turns = CONCEPTS.map((c) => conceptWords(c).fold);
  assert.equal(new Set(turns).size, CONCEPTS.length, "one tab a turn, so a strip a little too tight folds one word and not eight");
  const order = [...CONCEPTS].sort((a, b) => conceptWords(a).fold - conceptWords(b).fold);
  assert.deepEqual(order.slice(0, 2), ["goals", "workflows"]);
  assert.equal(order.at(-1), "all");
  assert.equal(conceptWords("channels").icon, "channel", "the hash the sidebar's channels wear, never the direct message's bubble");
  assert.equal(conceptWords("workspace").icon, "organization", "the workspace's own glyph (the notes' and drawings' scope), never the two people Teams wears");
});

test("a feed that could not be read says so once: in danger over nothing, as a plain line over what is held", () => {
  assert.equal(headNote({ offline: null, failure: null, held: true }), null);
  assert.equal(headNote({ offline: null, failure: null, held: false }), null);
  assert.deepEqual(headNote({ offline: "connection refused", failure: null, held: true }), { tone: "neutral", words: "The node is unreachable; what follows is the last read." });
  assert.deepEqual(headNote({ offline: "connection refused", failure: "anything", held: false }), { tone: "danger", words: "The node is unreachable." }, "the cause is known: the frame's one sentence, never the transport's");
  assert.deepEqual(headNote({ offline: null, failure: "The Pulse could not be read. The index is being rebuilt.", held: false }), { tone: "danger", words: "The Pulse could not be read. The index is being rebuilt." });
  assert.deepEqual(headNote({ offline: null, failure: "The Pulse could not be read. The index is being rebuilt.", held: true }), { tone: "neutral", words: "The Pulse could not be read. The index is being rebuilt. What follows is the last read." });
});

test("Refresh says what it found, the fold says whose detail it opens, the band stands only over something to filter, and the arrows walk the rows", () => {
  assert.equal(arrivedCount([{ seq: 1 }], [{ seq: 3 }, { seq: 2 }, { seq: 1 }]), 2);
  assert.equal(arrivedCount([{ seq: 1 }], [{ seq: 1 }]), 0);
  assert.equal(arrivedCount([], []), 0);
  assert.equal(refreshedWords(0), "The Pulse was read again: nothing new.");
  assert.equal(refreshedWords(1), "The Pulse was read again: 1 new row.");
  assert.equal(refreshedWords(4), "The Pulse was read again: 4 new rows.");
  assert.equal(foldWords("step build failed", false), "Show detail: step build failed");
  assert.equal(foldWords("step build failed", true), "Hide detail: step build failed");
  assert.equal(bandStands("all", 0), false, "an empty workspace's Pulse has nothing to filter");
  assert.equal(bandStands("all", 3), true);
  assert.equal(bandStands("goals", 0), true, "a narrowed feed that is empty keeps the way back");
  assert.equal(rowStep("ArrowDown"), 1);
  assert.equal(rowStep("ArrowUp"), -1);
  assert.equal(rowStep("Enter"), 0);
  assert.equal(rowStep("ArrowDown", true), 0, "a chord is somebody else's");
});

test("the workspace's lists name a goal and a project for a row: the title, else the statement's first line cut short, and nothing for one no list holds", () => {
  const names = thingNames({
    goals: [
      { id: "g1", title: "Hand over order 1042", statement: "…" },
      { id: "g2", title: "  ", statement: "Ship the checkout button\nand tell support" },
      { id: "g3", title: null, statement: `${"A very long first line ".repeat(6)}that goes on` },
      { id: "g4", title: null, statement: "" },
    ],
    projects: [{ project: { id: "p1", name: "Storefront" } }, { project: { id: "p2", name: "" } }],
  });
  assert.equal(names("goal", "g1"), "Hand over order 1042");
  assert.equal(names("goal", "g2"), "Ship the checkout button", "the board's own rule for a goal nobody titled");
  assert.equal(names("goal", "g3").length, 48);
  assert.ok(names("goal", "g3").endsWith("…"));
  assert.equal(names("goal", "g4"), undefined, "a goal with no word of its own is said by its id");
  assert.equal(names("project", "p1"), "Storefront");
  assert.equal(names("project", "p2"), undefined);
  assert.equal(names("project", "g1"), undefined, "a goal's id names no project");
  assert.equal(names("goal", "nope"), undefined);
  assert.equal(thingNames({})("goal", "g1"), undefined, "lists not read yet name nothing, and never throw");
});

test("the Pulse and an Inbox row's notices word their rows with the workspace's names, read from the one hook", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const hook = read("./useThingNames.ts");
  assert.match(hook, /thingNames\(\{ goals: \[\.\.\.ws\.goals, \.\.\.ws\.archivedGoals\], projects: \[\.\.\.ws\.projects, \.\.\.ws\.archivedProjects\] \}\)/, "what is put away is still named");
  const pulse = read("../Pulse.tsx");
  assert.match(pulse, /const names = useThingNames\(\);/);
  assert.match(pulse, /rows\.map\(\(row\) => itemOf\(row, pulseLine\(row, names\)\)\)/, "worded when drawn, so a list that lands after the feed still names its rows");
  assert.doesNotMatch(pulse, /pulseLine\(row\)\)/, "no row is worded without the names");
  const inbox = read("../Inbox.tsx");
  assert.match(inbox, /itemOf\(n, pulseLine\(n, names\)\)/);
});
