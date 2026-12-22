/**
 * A person's afternoon in the workbench, as the models see it: glance, keep,
 * split, move, close, reopen, and what a restart brings back. A scenario
 * steps the reducers the way the components do and asserts the facts a
 * screen would show after each step — no DOM, per the desktop's rule that a
 * wrong pixel is visible and a wrong fact is not (ide/03 § Tabs).
 *
 * Run with `node --test desktop/src/scenarios/workbench.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { leaves, leafOfTab, parseTree } from "../shell/paneTreeModel.mjs";
import {
  closeDocPane,
  closeTab,
  emptyWorkbench,
  isPreview,
  keepTab,
  moveDocToPane,
  openTab,
  panesFor,
  previewIds,
  reopenLastClosed,
  rootKey,
  splitDocPane,
  tabId,
  tabsFor,
} from "../views/_workbench/workbenchModel.mjs";

const KEY = rootKey("workstream", "01JSCENARIO");
const file = (path) => ({ kind: "file", path });
const ids = (state) => tabsFor(state, KEY).map(tabId);
const paneTabs = (state) => leaves(panesFor(state, KEY)).map((l) => l.tabs);
const activeIn = (state, id) => leafOfTab(panesFor(state, KEY), id).active;

test("a click through files leaves one preview behind, a double-click keeps it, and an edit keeps the next", () => {
  let s = emptyWorkbench();
  // Single clicks in the explorer: each glance replaces the last.
  s = openTab(s, KEY, file("README.md"), { preview: true });
  s = openTab(s, KEY, file("src/lib.rs"), { preview: true });
  s = openTab(s, KEY, file("src/main.rs"), { preview: true });
  assert.deepEqual(ids(s), ["file:src/main.rs"], "three glances, one tab");
  assert.deepEqual(previewIds(s, KEY), ["file:src/main.rs"]);
  assert.equal(reopenLastClosed(s, KEY).tab, null, "a replaced glance was never closed, so nothing reopens");

  // A double-click on the row keeps what is there.
  s = openTab(s, KEY, file("src/main.rs"));
  assert.ok(!isPreview(s, KEY, "file:src/main.rs"));
  assert.deepEqual(previewIds(s, KEY), [], "the slot is free again");

  // The next glance sits beside it; typing into it keeps it.
  s = openTab(s, KEY, file("Cargo.toml"), { preview: true });
  assert.deepEqual(ids(s), ["file:src/main.rs", "file:Cargo.toml"]);
  s = keepTab(s, KEY, "file:Cargo.toml");
  assert.deepEqual(previewIds(s, KEY), []);
  assert.deepEqual(ids(s), ["file:src/main.rs", "file:Cargo.toml"], "keeping moves nothing");
});

test("split right takes the active document across, a move brings one back, closing the pane merges what is left", () => {
  let s = emptyWorkbench();
  for (const p of ["a.rs", "b.rs", "c.rs"]) s = openTab(s, KEY, file(p));
  assert.equal(paneTabs(s).length, 1);
  assert.equal(activeIn(s, "file:c.rs"), "file:c.rs", "the last opened is shown");

  const split = splitDocPane(s, KEY, "row");
  const [left, right] = paneTabs(split);
  assert.deepEqual(left, ["file:a.rs", "file:b.rs"], "the pane it left keeps the other two");
  assert.deepEqual(right, ["file:c.rs"], "the active document went across");
  assert.equal(ids(split).length, 3, "no document was duplicated or lost");

  const rightLeaf = leafOfTab(panesFor(split, KEY), "file:c.rs");
  const moved = moveDocToPane(split, KEY, "file:a.rs", rightLeaf.id);
  assert.deepEqual(paneTabs(moved), [["file:b.rs"], ["file:c.rs", "file:a.rs"]]);
  assert.equal(activeIn(moved, "file:a.rs"), "file:a.rs", "a moved document is shown where it lands");

  const merged = closeDocPane(moved, KEY, rightLeaf.id);
  assert.equal(paneTabs(merged).length, 1, "the only pane left");
  assert.deepEqual([...paneTabs(merged)[0]].sort(), ["file:a.rs", "file:b.rs", "file:c.rs"], "its documents moved next door");
  assert.equal(ids(merged).length, 3);
});

test("a split never leaves a pane showing one document beside an empty choice", () => {
  let s = openTab(emptyWorkbench(), KEY, file("only.rs"));
  assert.equal(splitDocPane(s, KEY, "row"), s, "one document: nothing to split");
  s = openTab(s, KEY, file("second.rs"));
  assert.equal(splitDocPane(s, KEY, "row"), s, "two documents: one would be alone on each side");
  s = openTab(s, KEY, file("third.rs"));
  assert.notEqual(splitDocPane(s, KEY, "row"), s, "three: the split has two to leave behind");
});

test("close, then reopen: the last closed comes back where it was, and a preview that travelled through a split is kept", () => {
  let s = emptyWorkbench();
  for (const p of ["a.rs", "b.rs"]) s = openTab(s, KEY, file(p));
  s = openTab(s, KEY, file("glance.rs"), { preview: true });
  s = splitDocPane(s, KEY, "row");
  assert.ok(!isPreview(s, KEY, "file:glance.rs"), "a split takes the active tab across on purpose, so it is kept");
  assert.deepEqual(previewIds(s, KEY), []);

  const closed = closeTab(s, KEY, "file:b.rs");
  assert.deepEqual(ids(closed), ["file:a.rs", "file:glance.rs"]);
  const back = reopenLastClosed(closed, KEY);
  assert.deepEqual(back.tab, file("b.rs"));
  assert.deepEqual([...ids(back.state)].sort(), ["file:a.rs", "file:b.rs", "file:glance.rs"]);
  assert.equal(closeTab(back.state, KEY, "file:nope.rs"), back.state, "closing a tab that is not there changes nothing");
});

test("a restart brings back what you meant to keep: the layout is composed from kept tabs, and a pane forgets a preview it held", () => {
  let s = emptyWorkbench();
  s = openTab(s, KEY, file("kept.rs"));
  s = openTab(s, KEY, file("also.rs"));
  s = openTab(s, KEY, file("glance.rs"), { preview: true });
  assert.deepEqual(ids(s), ["file:kept.rs", "file:also.rs", "file:glance.rs"]);

  // What the layout saves: the tabs that are not previews, and the pane tree
  // as JSON — a preview is in neither (ide/03: previews are never saved).
  const kept = tabsFor(s, KEY).filter((t) => !isPreview(s, KEY, tabId(t)));
  const saved = JSON.parse(JSON.stringify({ tabs: kept, panes: panesFor(s, KEY) }));
  assert.deepEqual(saved.tabs.map(tabId), ["file:kept.rs", "file:also.rs"]);

  // Restored: the tree is read against the tabs that exist; the preview's id
  // is not one of them and leaves every pane.
  const tree = parseTree(saved.panes, saved.tabs.map(tabId));
  assert.ok(tree, "the saved tree still reads");
  const restoredTabs = leaves(tree).flatMap((l) => l.tabs);
  assert.deepEqual(restoredTabs.sort(), ["file:also.rs", "file:kept.rs"]);
  assert.ok(!restoredTabs.includes("file:glance.rs"));

  // And a restart restores into a fresh state the same way the store does:
  // each kept tab opened kept, the panes as read.
  let again = emptyWorkbench();
  for (const t of saved.tabs) again = openTab(again, KEY, t);
  assert.deepEqual(ids(again), ["file:kept.rs", "file:also.rs"]);
  assert.deepEqual(previewIds(again, KEY), [], "nothing restored is a preview");
});

test("a projects read that failed is said as a failure, never as an empty workspace", () => {
  // With the node away or the projects read degraded, the rail's *No projects
  // yet* and the landing's *No project yet* would be false words:
  // both doors read the load's own verdict (`unreadWords`, which holds
  // `listUnread`) and show the error note with Retry instead — the node's
  // absence in the frame's one sentence, else the list's own.
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const rail = src("../views/_workbench/ProjectRail.tsx");
  assert.ok(rail.includes('const unread = unreadWords(ws.degraded, ws.offline, "projects", tr("workbench-project-rail-could-not-read"));'), "the rail asks the load's verdict, with its own sentence");
  // The failure comes first in the rail's empty slot. With a root open the rail wears the note and its Retry; with
  // none, the centre beside it already says why and wears the one Retry, so the rail says the fact once, dimly —
  // the same failure stated twice, with two Retry doors, was one place speaking over itself.
  assert.match(rail, /unread !== null \? \(/, "the rail's empty slot shows the failure first");
  assert.match(rail, /current === null \? \(\s*<p className="p-3 text-2xs text-text-dim">\{railUnreadWords\(ws\.offline\)\}<\/p>\s*\) : \(\s*<div className="p-3">\s*<ErrorNote error=\{unread\} retry=\{ws\.refresh\} \/>/, "said once where the centre says it too; the note and its Retry where the rail is the only place");
  const bench = src("../views/Workbench.tsx");
  assert.ok(bench.includes('const unread = unreadWords(ws.degraded, ws.offline, "projects", tr("screens-workbench-projects-could-not-read"));'), "the landing asks the load's verdict, with its own sentence");
  assert.match(bench, /unread !== null \? \(\s*<div className="p-6">\s*<ErrorNote error=\{unread\} retry=\{ws\.refresh\} \/>/, "the landing shows the failure first");
});

test("every centre of the IDE row yields its width: Agent Mode's column is min-w-0 like Project Mode's", () => {
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  assert.match(src("../views/_workbench/AgentModeCenter.tsx"), /<DropZone className="flex h-full min-h-0 min-w-0 flex-1 flex-col"/, "the Agent Mode centre yields");
});

test("a section header wraps its actions at a panel's narrowest instead of cutting them at the edge", () => {
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const header = src("../ui/SectionHeader.tsx");
  assert.match(header, /"group flex min-h-6 shrink-0 flex-wrap items-center gap-1\.5"/, "the row wraps and grows");
  assert.match(header, /cn\("ml-auto", alwaysAction \? "anim" : "row-actions anim"\)/, "the actions keep the right on a line of their own");
});

test("the tab strip is a tablist of closeable tabs with its shortcut named, a split's drag listeners leave with the drag, and the selection bar never steals the editor's selection", () => {
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const strip = src("../ui/TabStrip.tsx");
  assert.ok(strip.includes('role="tablist"') && strip.includes('role="tab"') && strip.includes("aria-selected={on}"), "the ARIA tabs pattern");
  assert.ok(strip.includes('aria-keyshortcuts={closes ? "Delete" : undefined}'), "the close chord is named only on a tab that closes");
  assert.ok(strip.includes('role="img" aria-label={tr("ui-file-tree-unsaved-changes")}'), "the unsaved dot is read out, not drawn alone");
  const split = src("../ui/SplitPane.tsx");
  for (const ev of ["pointermove", "pointerup"]) {
    assert.ok(split.includes(`window.addEventListener("${ev}"`) && split.includes(`window.removeEventListener("${ev}"`), `${ev} is hung for the drag and let go after`);
  }
  assert.ok(split.includes("aria-valuenow={size}") && split.includes("aria-valuemin={min}") && split.includes("aria-valuemax={max}"), "the divider says where it stands");
  const bar = src("../views/_workbench/SelectionAgentBar.tsx");
  assert.ok(bar.includes("onMouseDown={(e) => e.preventDefault()}"), "a press on the bar keeps the editor's selection");
  const doc = src("../views/_workbench/EditorDoc.tsx");
  assert.ok(!/setTimeout\([^)]*trigger\.current/.test(doc), "the find widget waits for the editor through the registry, never a timer");
  assert.ok(doc.includes("const action = takeAction(registryKey);"), "an action asked before the mount is run at the mount");
  const omnibox = src("../shell/Omnibox.tsx");
  assert.ok(!/setTimeout\([^)]*revealLine/.test(omnibox) && omnibox.includes("requestLine(editorKey("), "a symbol's line waits for the editor as a search hit's does");
});

test("a workstream id nothing answers to draws no root: one note with the door to Projects, the rail beside it, and no landing verbs", () => {
  // A followed link to a checkout that is not there used to be drawn as a real
  // one — "Workstream ZZZZZZ", *Open a file*, a folder that "is created the
  // first time something writes into it". The gone-place hook leaves a place
  // the person had been on; one they never were on keeps the screen's own
  // not-found note (`shell/useGonePlace.ts`), and this is it.
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const bench = src("../views/Workbench.tsx");
  const gate = bench.indexOf("if (missing) {");
  assert.notEqual(gate, -1, "the workbench reads the node's *not found* before it draws a root");
  const frame = bench.indexOf('<div className="flex h-full min-h-0 flex-col" onDragOver={onFileDragOver} onDrop={onFileDrop}>');
  assert.ok(gate < frame, "the note is returned before the IDE's own frame — header, landing and right panel");
  const gone = bench.slice(gate, frame);
  assert.match(gone, /<RailBeside>\s*<RootGone id=\{id\} \/>\s*<\/RailBeside>/, "the rail stays beside the note: every project is one click away");
  assert.ok(!gone.includes("CenterLanding") && !gone.includes("RightPanel"), "no landing verbs, no folder card");
  // The same frame the IDE stands in when nobody chose a root.
  assert.match(bench, /function RailBeside\(\{ children \}: \{ children: ReactNode \}\)/);
  assert.ok(bench.includes("<ProjectRail current={null} />") && bench.split("<ProjectRail current={null} />").length === 2, "one frame draws the rail with no root picked");

  const note = src("../views/_workbench/RootGone.tsx");
  assert.ok(note.includes('t("screens-workbench-workstream-not-here")'), "the note says what is not here");
  assert.ok(note.includes('rich("screens-workbench-nothing-answers-to-id", { id: <code className="font-mono">{id}</code> })'), "and names the id the link carried");
  assert.ok(note.includes('onClick={() => navigate({ name: "projects" })}'), "the door is Projects, whose home is a live root or the landing");
  assert.ok(!note.includes('variant="primary"'), "a way back is never the accent");
  // The door leads back to where the person was: an id nothing answers to is never remembered as the last root.
  assert.ok(bench.includes("if (scope === \"workstream\" && !detail.loading && !missing) rememberLastRoot(id);"), "a root is remembered once the node has answered for it");
});

test("the IDE says where a root stands and what each control is: the rail's empties, the landing's state, pressed toggles, refused controls that say why, a cursor ring the keyboard owns", () => {
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  // The rail: which empty it shows is its model's, and a tab that holds nothing has a door to where its projects are born.
  const rail = src("../views/_workbench/ProjectRail.tsx");
  assert.ok(rail.includes("const empty = railEmpty({ total: ws.projects.length, filter, tab });"));
  assert.ok(rail.includes("navigate({ name: empty.door!.to })"), "the tab's door leads to Goals or Workflows");
  // A workstream nobody is in wears the workstream's glyph, dimly — never a presence mark that says somebody idle is there.
  assert.ok(src("../views/_workbench/rail/RailWorkstreamRow.tsx").includes('{nobodyHere(row.activity) ? <ICON.workstream size={12} role="img" aria-label={marks} className="text-text-dim" />'));
  assert.ok(src("../views/_workbench/rail/RailProjectRow.tsx").includes("{!nobodyHere(row.activity) && <SessionMark"), "and a project's row draws no mark then, its column kept");
  // The landing of a workstream says its state and opens what changed: ghost doors, never a second primary.
  const bench = src("../views/Workbench.tsx");
  assert.ok(bench.includes('role="group" aria-label={tr("screens-workbench-landing-state")}'));
  assert.ok(bench.includes("{landingDoors(badges).map((door) => ("));
  assert.match(bench, /<Button key=\{door\.occupant\} size="sm" variant="ghost"[^>]*onClick=\{\(\) => showRightPanel\(door\.occupant, key\)\}>/);
  // The header's goal chip gives way like the branch chip beside it: a chip that could not shrink inside its shrunk link
  // was drawn across the centre's switch on a narrow window.
  assert.ok(bench.includes('<Chip icon={ICON.goal} className="anim min-w-0 max-w-full hover:bg-selected hover:text-text">'), "the chip shrinks with its link");
  assert.ok(bench.includes('<span className="min-w-0 max-w-40 truncate">{goals.find((g) => g.id === owner.data)?.label ?? tr("screens-workbench-goal-chip")}</span>'), "and its words end in an ellipsis");
  // The root's name is a heading once (the header's); each right panel has one of its own; a rendered document is named as one.
  const landing = src("../views/_workbench/CenterLanding.tsx");
  assert.ok(landing.includes('<p className="text-base font-semibold tracking-tight text-balance">{title}</p>') && !landing.includes("<h3 className=\"text-base font-semibold tracking-tight\">{title}</h3>"));
  assert.ok(src("../views/_workbench/RightPanel.tsx").includes('<h3 className="sr-only">{OCCUPANT_LABEL[tab]}</h3>'));
  const editor = src("../views/_workbench/EditorDoc.tsx");
  assert.match(editor, /data-rendered-doc[\s\S]{0,200}role="article"\s*aria-label=\{path\.split\("\/"\)\.pop\(\) \?\? path\}/);
  // The editor's verbs are one group at the toolbar's end: they wrap together, never one orphan under the path.
  assert.ok(editor.includes('<span className="ml-auto flex flex-wrap items-center justify-end gap-2">'));
  // A panel toggle keeps one name and says pressed or not; the kit draws pressed on the selected ground (the Neutral Here Rule), not the accent.
  assert.ok(src("../views/_workbench/PanelDoors.tsx").includes("aria-pressed={open} aria-label={words.name}"));
  const button = src("../ui/Button.tsx");
  assert.ok(button.includes("active:bg-selected aria-pressed:bg-selected\","), "a default button, pressed");
  assert.ok(button.includes("aria-pressed:bg-selected aria-pressed:text-text"), "a ghost button, pressed");
  assert.ok(!/aria-pressed:[a-z-]*accent/.test(button), "never the accent: where you stand asks for nothing");
  // A strip control is a 24 px target, and one that cannot act says why — reachable, named, inert.
  const strip = src("../ui/TabStrip.tsx");
  assert.ok(strip.includes("flex h-6 min-w-6 items-center justify-center"));
  assert.ok(strip.includes("const explained = disabled && Boolean(disabledReason);") && strip.includes('{explained && <span className="sr-only">{disabledReason}</span>}'));
  assert.ok(strip.includes('{t.preview && <span className="sr-only">{tr("ui-tab-strip-preview-word")}</span>}'), "a preview tab says so in words, not by its slant alone");
  // The active tab is brought into view by the strip's own scroll distance (`tabStripModel.revealShift`).
  assert.match(strip, /const shift = revealShift\(\{ start: at\.left - box\.left, end: at\.right - box\.left \}, box\.width\);\s*if \(shift !== 0\) port\.scrollLeft \+= shift;\s*\}, \[active, held\]\);/);
  assert.ok(strip.includes('<div ref={list} role="tablist"'));
  const docs = src("../views/_workbench/CenterDocuments.tsx");
  assert.ok(docs.includes("{held > 0 && (") && docs.includes('disabled={!canSplitDocs(held)} disabledReason={tr("workbench-center-documents-split-takes-three")}'), "Split is offered once a document is open, by the store's own rule, and says what it waits for");
  assert.ok(docs.includes("canSplit: canSplitDocs(leaf.tabs.length),"), "the tab's menu reads the same rule: no door offers a split the store refuses");
  const tray = src("../views/_workbench/ContextTray.tsx");
  assert.ok(tray.includes("active={Boolean(chosen)}") && tray.includes("disabledReason={chosen ? undefined : t("), "Send says why when nobody can be reached");
  assert.ok(src("../views/_workbench/rail/RailActions.tsx").includes("h-6 w-6"), "the rail's verbs are 24 px targets");
  // The cursor ring is the list's focus indicator: drawn only while the list holds the focus, the whole accent when the keyboard brought it in.
  const rings = src("../ui/rings.ts");
  assert.ok(rings.includes('export const CURSOR_RING = "in-focus:ring-1 in-focus:ring-inset in-focus:ring-text/25 in-focus-visible:ring-accent";'));
  assert.ok(src("../views/_workbench/rail/RailRow.tsx").includes("const CURSOR = CURSOR_RING;"), "the rail wears the kit's, not a copy");
  // Dim is an ink, never an opacity over a name; a field's focused edge is the whole accent.
  const tree = src("../ui/FileTree.tsx");
  assert.ok(tree.includes('(entry.ignored || cut) && "text-text-dim",') && !tree.includes('(entry.ignored || cut) && "opacity-60"'));
  assert.ok(!tree.includes("border-accent/60"));
});

test("the Board opens on a card, counts what Archived holds, and an empty column says what it is for", () => {
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const board = src("../views/_board/BoardCenter.tsx");
  // The count says where the rest are, and the switch is named by what it shows — the rail beside it has an Archived of its own.
  assert.ok(board.includes("{countWords(shownCount, laid.total, laid.away)}"));
  assert.ok(board.includes('<Switch checked={archived} onChange={setBoardArchived} label={tr("board-board-center-archived-column")} />'));
  // The first open comes to the first column holding a card; a place the person left is theirs.
  assert.ok(board.includes("const opensOn = firstHeld(columns, shownColumns);"));
  assert.match(board, /if \(opened\.current \|\| opensOn === null\) return;\s*opened\.current = true;\s*if \(keptScrollAt\(place, "board"\)\) return;/);
  assert.ok(board.includes("scroller.scrollLeft +=") && !board.includes(".scrollIntoView("), "the scrollport's own distance: no ancestor moves with it");
  const column = src("../views/_board/BoardColumnView.tsx");
  assert.ok(column.includes("data-column={column}"));
  assert.match(column, /rows\.length === 0 && \(\s*<p className="px-1 py-6 text-center text-2xs text-text-dim">\s*<span className="block font-medium">\{COLUMN_HINT\[column\]\}<\/span>\s*\{t\("board-board-column-view-drop-card-move-one"\)\}/);
});
