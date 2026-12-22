/**
 * A workstream as a person works it, from the project it is born in to the
 * card it becomes (ide/07, ide/16): the project dialog sends the kind's own
 * keys and says the node's refusal where it can be read; the workstream
 * dialog sends what it shows; the rail's row, the panel's header and the
 * Board's card wear one title; a commit — whichever door made it — moves the
 * record, and the statuses, the workspace's index, the card's column and the
 * lifecycle's spine all follow from that record; a rename and a placement are
 * one body each; the centre's three modes go round; removing the project
 * takes its roots with it, and the IDE leaves a project archived or removed
 * under the person for the next home or the landing. Stepped through the
 * models the way the components do; no DOM.
 *
 * Run with `node --test --import ./src/i18n/preload.mjs src/scenarios/workstreams.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { reloadsWorkspace } from "../shell/workspaceLoadModel.mjs";
import { movesStatuses, movesWorkstream } from "../shell/workstreamFramesModel.mjs";
import { boardRows, canMoveTo, columnShown, optimisticMove, placeBody, placeIndex, statusIndex } from "../views/_board/boardModel.mjs";
import { terminationConsent, terminationCounts } from "../views/_work/closeWorkstreamModel.mjs";
import { STEPS, lifecycle } from "../views/_work/prLifecycleModel.mjs";
import { creationBody, publishCaveat, refusalPlace, slugFromName } from "../views/_work/projectForm.mjs";
import { attachChoice, attachableGoals, attachedWords } from "../views/_work/attachGoalModel.mjs";
import { projectRoots, rootsGo, standsOn } from "../views/_work/removeProjectModel.mjs";
import { reviewFacts } from "../views/_work/reviewStepModel.mjs";
import { cardChips, cardTitle, renameBody, renames } from "../views/_work/workstreamCardModel.mjs";
import { canOpenWorkstream, openBody, previewBranch } from "../views/_work/workstreamCreation.mjs";
import { homeAfterLeaving, homeRoot, homeRoute, leavesRoot } from "../views/_workbench/ideHomeModel.mjs";
import { availableModes, centreOf, modeFor, nextMode, rememberMode } from "../views/_workbench/ideModeModel.mjs";
import { collapseKey, groupNames, railRows, revealPlan, revealsLate } from "../views/_workbench/projectRailModel.mjs";
import { railDragOf } from "../views/_workbench/railDragModel.mjs";
import { HIDDEN_FOLD_KEY, eyeOf, eyeWords, foldedAtFirst, hiddenWords, hide, prune, renameGroup, settled, show } from "../views/_workbench/railHiddenModel.mjs";
import { rowTreatment } from "../views/_workbench/railStyleModel.mjs";
import { boardScope, selectionOf } from "../views/_workbench/railSelectionModel.mjs";
import { misfits } from "./schemaFit.mjs";

const SCHEMA = JSON.parse(readFileSync(new URL("../../api-schema.json", import.meta.url), "utf8"));
const fits = (name, body) => misfits(SCHEMA, name, body);

const project = (id, name, extra = {}) => ({
  project: { id, slug: slugFromName(name), name, tags: [], root: { type: "managed" }, vcs: { type: "git", default_branch: "main" }, publish: "auto", revision: 1, created_at: 0, origin: { origin: "workspace" }, ...extra },
  path: `/ws/projects/${slugFromName(name)}/tree`,
  exists: true,
  workstreams: 1,
  goals: [],
});
const ref = (workstream, project_name) => ({ workstream, project_name, path: `/ws/${workstream.id}`, exists: true });
const record = (id, pid, kind, state = "open", extra = {}) => ({ id, project: pid, name: null, note: null, pinned: false, kind, goal: null, work_item: null, agent: null, state: { state }, created_at: 100, board: { column: null, rank: null, due: null }, ...extra });
const status = (wid, pid, over = {}) => ({ workstream: wid, project: pid, name: null, exists: true, git: true, branch: "work/dark-mode-a3f9k2", base: "main", ahead_of_base: 0, behind_base: 0, upstream: null, ahead: 0, behind: 0, staged: 0, unstaged: 0, untracked: 0, conflicted: 0, clean: true, in_progress: null, pr: null, running_agents: 0, state: { state: "open" }, ...over });
const GITHUB = { draft_prs: true, reviewers: true, labels: true, merge_strategies: ["merge", "squash"], check_runs: true, review_comments: true, review_threads: true, delete_branch: true };
const spine = (w, s) => lifecycle({ isGit: true, state: w.state.state, aheadOfBase: s.ahead_of_base, upstream: s.upstream, ahead: s.ahead, base: s.base, pr: null, checks: null, review: reviewFacts({ reviews: [], viewer: "you", comments: [], caps: GITHUB }), caps: GITHUB });

test("a project is born: the body is the kind's own keys, and what the node refuses is said where the form can show it", () => {
  const body = creationBody({ provenance: "new", placement: "copy", slug: slugFromName("Web app"), name: " Web app ", publish: "auto", tags: ["frontend"], gitConfig: null, url: "typed and left behind", path: "/typed/and/left" });
  assert.deepEqual(body, { slug: "web-app", name: "Web app", publish: "auto", tags: ["frontend"], kind: "new" }, "a field of another way in does not ride along");
  assert.deepEqual(fits("NewProjectBody", body), []);
  // The node checks who a project is given to where it is made and where it is edited: its sentence, whole, on the form.
  assert.deepEqual(refusalPlace({ message: "agent not found: ghost", refusal: "error-engine-invalid-agent-not-found", status: 400 }, "new"), { form: "agent not found: ghost" });
  // A slug already taken is said beside the slug, by the refusal's id — whatever language its sentence is in.
  assert.deepEqual(refusalPlace({ message: "un projet nommé web-app existe déjà", refusal: "error-store-invalid-project-named-already-exists", status: 400 }, "new"), { slug: "un projet nommé web-app existe déjà" });
  // A refusal about a folder reaching a form that shows no folder field: said on the form, never lost.
  assert.deepEqual(Object.keys(refusalPlace({ message: "/ws/projects/web-app/tree already exists", refusal: "error-engine-invalid-already-exists-refusing-import-into-rather-than", status: 400 }, "new")), ["form"]);
});

test("a project is born with no goal asked: the body carries none, and attaching it afterwards is the one dialog's model — from About or the rail", () => {
  const body = creationBody({ provenance: "new", placement: "copy", slug: "web-app", name: "Web app", publish: "gated", tags: [], gitConfig: null, url: "", path: "" });
  assert.ok(!("goal" in body), "the route decides: POST /goals/{id}/projects when a door fixed a goal, POST /projects otherwise");
  assert.deepEqual(fits("NewProjectBody", body), []);
  // Gated with no goal: the one thing the form says about it, and where to go.
  assert.match(publishCaveat("gated", false), /About tab/);
  // Later, from About › Goals or the rail's menu: the goals the project is not on, the only one chosen for you, the toast naming both ends.
  const goals = [{ id: "g1", label: "Dark mode" }, { id: "g2", label: "Checkout" }];
  assert.deepEqual(attachableGoals(goals, ["g1"]).map((g) => g.id), ["g2"]);
  assert.equal(attachChoice(attachableGoals(goals, ["g1"])), "g2");
  assert.equal(attachChoice(attachableGoals(goals, [])), "", "two to choose from: the person picks");
  assert.equal(attachedWords("Web app", "Checkout"), "Web app is attached to Checkout.");
});

test("a workstream is opened: the guard, the branch previewed, and a body of what the dialog shows that the node takes", () => {
  assert.equal(canOpenWorkstream({ exists: true }, { git: true, exists: true, head: null }).reason, "unborn", "no commit yet: the primary is where work runs");
  assert.deepEqual(canOpenWorkstream({ exists: true }, { git: true, exists: true, head: "abc1234" }), { ok: true, mode: "branch" });
  assert.equal(previewBranch({ label: "Dark mode", project: "web-app" }).branch.startsWith("work/dark-mode-"), true);
  const asked = [
    openBody({ git: true, label: "Dark mode", fields: { kind: "new", name: "", start: "" }, base: "main", defaultBranch: "main" }),
    openBody({ git: true, label: "left from before", fields: { kind: "branch", branch: "topic" }, base: "release", defaultBranch: "main" }),
    openBody({ git: true, label: "", fields: { kind: "remote", remote: "origin", branch: "feature/x" }, base: "main", defaultBranch: "main" }),
    openBody({ git: true, label: "", fields: { kind: "tag", tag: "v1.2.0", branch: "" }, base: "", defaultBranch: "main" }),
    openBody({ git: true, label: "", fields: { kind: "tag", newTag: true, tagName: "v2", tagAt: "main" }, base: "main", defaultBranch: "main" }),
    openBody({ git: true, label: "", fields: { kind: "pr", pr: 12 }, base: "release", defaultBranch: "main" }),
    openBody({ git: false, label: "cart-total", fields: { kind: "new" }, base: "", defaultBranch: null }),
  ];
  for (const { body, problem } of asked) {
    assert.equal(problem, null);
    assert.deepEqual(fits("NewWorkstreamBody", body), [], JSON.stringify(body));
  }
  assert.deepEqual(asked[1].body, { source: { source: "local_branch", name: "topic" }, base: "release" }, "the label of a field no longer shown stays behind");
  assert.equal("base" in asked[5].body, false, "a pull request brings its own base");
});

test("one title everywhere: the rail's row, the panel's header and the Board's card read the same rule", () => {
  const shop = project("p1", "Shop");
  const primary = record("p1", "p1", { kind: "primary" });
  const branch = record("w1", "p1", { kind: "worktree", branch: "work/dark-mode-a3f9k2", base: "main" });
  const named = record("w2", "p1", { kind: "worktree", branch: "work/cart-7bq2xx", base: "main" }, "open", { name: "Cart total", created_at: 200 });
  const refs = [ref(primary, "Shop"), ref(branch, "Shop"), ref(named, "Shop")];
  const statuses = [status("p1", "p1", { branch: "main", base: null }), status("w1", "p1"), status("w2", "p1", { branch: "work/cart-7bq2xx" })];
  const rail = Object.fromEntries(railRows({ projects: [shop], workstreams: refs, statuses }).filter((r) => r.kind === "workstream").map((r) => [r.id, r.label]));
  const board = Object.fromEntries(Object.values(boardRows({ refs, statuses: statusIndex(statuses) }).columns).flat().map((r) => [r.id, r.title]));
  const panel = Object.fromEntries(refs.map((r, i) => [r.workstream.id, cardTitle(r.workstream, statuses[i])]));
  assert.deepEqual(rail, { p1: "main", w1: "work/dark-mode-a3f9k2", w2: "Cart total" });
  assert.deepEqual(board, rail);
  assert.deepEqual(panel, rail);
});

test("a commit moves the record whichever door made it, and the statuses, the index, the card and the lifecycle follow the record", () => {
  const before = record("w1", "p1", { kind: "worktree", branch: "work/dark-mode-a3f9k2", base: "main" });
  const refs = (w) => [ref(record("p1", "p1", { kind: "primary" }), "Shop"), ref(w, "Shop")];
  // Opened, nothing committed: Backlog, and the commit is the step in hand.
  assert.equal(columnShown(before), "backlog");
  assert.equal(spine(before, status("w1", "p1")).current, "commit");
  assert.deepEqual(cardChips(before, status("w1", "p1")).map((c) => c.id), ["no_upstream"]);

  // A commit from Git › Changes: the node says the two facts it says for the workstream's own commit.
  const facts = [
    { type: "workstream_changed", workstream: "w1", state: { state: "committed" } },
    { type: "workstream_committed", workstream: "w1", branch: "work/dark-mode-a3f9k2", commit: "abc1234def" },
  ];
  for (const fact of facts) {
    assert.equal(movesStatuses(fact.type), true, `${fact.type} re-reads every status`);
    assert.equal(movesWorkstream(fact, "w1", "p1"), true, `${fact.type} re-reads the checkout's panel`);
    assert.equal(movesWorkstream(fact, "w9", "p1"), false, "and no other checkout's");
  }
  assert.equal(reloadsWorkspace("workstream_changed"), true, "the index the rail and the Board draw from reads the record again");

  // The record as the node now holds it, and the status beside it.
  const after = { ...before, state: { state: "committed" } };
  const live = status("w1", "p1", { ahead_of_base: 1, state: { state: "committed" } });
  const board = boardRows({ refs: refs(after), statuses: statusIndex([live]) });
  assert.deepEqual(board.columns.doing.map((r) => r.id), ["w1"], "the card moved to Doing because the record did");
  assert.deepEqual(board.columns.backlog.map((r) => r.id), ["p1"]);
  assert.equal(cardChips(after, live)[0].text, "committed");
  const life = spine(after, live);
  assert.equal(Object.fromEntries(life.steps.map((s) => [s.id, s.status])).commit, "done");
  assert.equal(life.current, "push");
  assert.equal(life.steps.length, STEPS.length, "the spine never changes length");
  // The record alone is enough: a status not yet re-read still leaves the commit done.
  assert.equal(Object.fromEntries(spine(after, status("w1", "p1")).steps.map((s) => [s.id, s.status])).commit, "done");

  // A card a person placed stays where they put it: a commit does not pull it back.
  const placed = { ...after, board: { column: "todo", rank: 1024, due: null } };
  assert.equal(columnShown(placed), "todo");
  // A closed workstream is Archived whatever was chosen.
  assert.equal(columnShown({ ...placed, state: { state: "closed" } }), "archived");
});

test("a rename and a placement are one body each, and the node takes both", () => {
  assert.equal(renames(null, "  "), false, "nothing typed over no name writes nothing");
  assert.deepEqual(fits("PatchWorkstreamBody", renameBody(" Dark mode ")), []);
  assert.deepEqual(renameBody(""), { name: null });
  assert.deepEqual(fits("PatchWorkstreamBody", renameBody("")), []);
  assert.deepEqual(fits("PatchWorkstreamBody", { due: "2026-10-02" }), []);
  assert.deepEqual(fits("PatchWorkstreamBody", { pinned: true }), []);

  const refs = [
    ref(record("a", "p1", { kind: "worktree", branch: "a", base: "main" }, "committed", { board: { column: "doing", rank: 1024, due: null } }), "Shop"),
    ref(record("b", "p1", { kind: "worktree", branch: "b", base: "main" }, "open"), "Shop"),
    ref(record("c", "p2", { kind: "worktree", branch: "c", base: "main" }, "pushed", { board: { column: "doing", rank: 2048, due: null } }), "Blog"),
  ];
  const shown = boardRows({ refs, statuses: {}, projects: new Set(["p1"]) }).columns;
  // *Move to Doing* from the card's menu: last among what the column shows.
  const moved = optimisticMove(shown, "b", "doing", shown.doing.length);
  assert.deepEqual(moved.doing.map((r) => r.id), ["a", "b"]);
  const body = placeBody("doing", placeIndex({ refs, shown, id: "b", column: "doing", index: shown.doing.length }));
  assert.deepEqual(body, { column: "doing", index: 1 }, "right after a — before c, which the narrowed Board does not show");
  assert.deepEqual(fits("PlaceWorkstreamBody", body), []);
  assert.notDeepEqual(fits("PlaceWorkstreamBody", { column: "doing", index: Number.MAX_SAFE_INTEGER }), [], "the index the menu once sent is past what the wire takes");
  assert.equal(canMoveTo({ column: "doing", workstream: refs[0].workstream }, "doing"), false);
});

test("the rail's selection is the Board's scope, and the centre's three modes go round", () => {
  const shop = project("p1", "Shop");
  const rows = railRows({ projects: [shop], workstreams: [ref(record("p1", "p1", { kind: "primary" }), "Shop")], statuses: [] });
  const picked = selectionOf(rows.find((r) => r.kind === "workstream"));
  const scope = boardScope(picked, () => "Shop");
  assert.equal(scope.all, false);
  assert.deepEqual([...scope.projects], ["p1"], "a workstream's row selects the project it stands in");
  assert.equal(boardScope(null, () => undefined).all, true, "nothing picked: every workstream");

  const root = { scope: "workstream", hasProject: true };
  let memory = {};
  let mode = modeFor(memory["workstream:w1"], "project");
  const seen = [centreOf(mode, root)];
  for (let i = 0; i < 3; i += 1) {
    mode = nextMode(mode);
    memory = rememberMode(memory, "workstream:w1", mode);
    seen.push(centreOf(mode, root));
  }
  assert.deepEqual(seen, ["documents", "conversation", "board", "documents"]);
  // The Board switched off in Settings: two modes, and a root that remembered it opens in the default.
  assert.deepEqual(availableModes(false), ["project", "agent"]);
  assert.equal(modeFor("board", "agent", false), "agent");
  assert.equal(centreOf("board", { scope: "goal", hasProject: false }), "documents", "a goal's root has no Board");
});

test("a project and a group are hidden with one click and come back from the Hidden heading at the end of the list — nothing stopped, nothing lost", () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const shop = project("p1", "Shop", { group: "Clients" });
  const blog = project("p2", "Blog", { group: "Clients" });
  const lab = project("p3", "Lab");
  const refs = [shop, blog, lab].map((r) => ref(record(r.project.id, r.project.id, { kind: "primary" }), r.project.name));
  // The rail as the screen holds it: what is hidden, and the fold memory — where only the Hidden heading starts folded.
  let hidden = {};
  const folds = new Map();
  const isFolded = (key) => folds.get(key) ?? foldedAtFirst(key);
  const rows = () => railRows({ projects: [shop, blog, lab], workstreams: refs, statuses: [], collapsed: isFolded, hidden });
  const names = () => rows().map((r) => (r.kind === "project" ? r.project.name : r.kind === "workstream" ? null : r.label)).filter(Boolean);
  const click = (row) => {
    const eye = eyeOf(row);
    hidden = eye.act === "hide" ? hide(hidden, eye.target) : show(hidden, eye.target);
    return eye;
  };

  assert.deepEqual(names(), ["Clients", "Blog", "Shop", "Other projects", "Lab"]);
  assert.ok(!rows().some((r) => r.kind === "hidden"), "nothing hidden: no Hidden heading");

  // One click on Lab's eye: it leaves the list, the heading appears — folded — and says one thing is in it.
  const lab0 = rows().find((r) => r.kind === "project" && r.project.id === "p3");
  const hid = click(lab0);
  assert.equal(hid.act, "hide");
  assert.match(eyeWords(hid).label, /Hide Lab/);
  assert.match(hiddenWords("hide", "Lab"), /Lab is hidden/);
  assert.deepEqual(names(), ["Clients", "Blog", "Shop", "Hidden"], "Other projects holds nothing now: its heading goes with it");
  const heading = rows().at(-1);
  assert.deepEqual([heading.kind, heading.count, heading.collapsed, collapseKey(heading)], ["hidden", 1, true, HIDDEN_FOLD_KEY]);
  assert.equal(eyeOf(heading), null, "the heading only folds");

  // Undo on the toast is the same show the eye under Hidden does.
  hidden = show(hidden, hid.target);
  assert.deepEqual(names(), ["Clients", "Blog", "Shop", "Other projects", "Lab"], "back where it was");
  click(rows().find((r) => r.kind === "project" && r.project.id === "p3"));

  // The whole Clients group, by its heading's eye.
  click(rows().find((r) => r.kind === "group" && r.id === "Clients"));
  assert.deepEqual(hidden, { projects: ["p3"], sections: ["group:Clients"] });
  assert.deepEqual(names(), ["Hidden"], "everything is hidden: the heading stands, not the empty state");
  assert.equal(rows()[0].count, 2, "a group and a project: two hidden things");

  // Opened, the heading lists them dimmed: the hidden things wear the eye that shows them, what a group holds comes back with it.
  folds.set(HIDDEN_FOLD_KEY, false);
  const open = rows();
  assert.deepEqual(names(), ["Hidden", "Clients", "Blog", "Shop", "Lab"]);
  const under = open.filter((r) => r.hidden);
  assert.deepEqual(under.filter((r) => r.kind !== "workstream").map((r) => [r.kind, r.hidden, eyeOf(r)?.act ?? null]), [["group", "itself", "show"], ["project", "within", null], ["project", "within", null], ["project", "itself", "show"]]);
  assert.ok(under.every((r) => r.kind === "workstream" || rowTreatment({ kind: r.kind, hidden: r.hidden }).muted), "dimmed");
  assert.ok(under.every((r) => railDragOf(r) === null), "what is hidden is not dragged");
  assert.ok(open.some((r) => r.kind === "workstream" && r.id === "p3"), "a hidden project still opens to its workstreams");

  // The route still lands: a hidden project's plan opens the heading; one read late is revealed again.
  assert.equal(revealPlan(lab.project, hidden).expand[0], HIDDEN_FOLD_KEY);
  assert.equal(revealsLate(revealPlan(shop.project, hidden)), true);
  assert.equal(revealsLate(revealPlan(lab.project, {})), false);

  // A hidden group renamed stays hidden; one nobody has any more is let go at the next write.
  assert.deepEqual(renameGroup(hidden, "Clients", "Customers").sections, ["group:Customers"]);
  assert.deepEqual(prune(hidden, groupNames([shop, blog, lab])), hidden, "the group is there: kept");
  assert.deepEqual(prune(hidden, groupNames([lab])).sections, [], "its last project left it: a group made later under that name does not start hidden");

  // Shown again, each returns to its place — the order was never touched.
  click(open.find((r) => r.kind === "group" && r.hidden === "itself"));
  click(rows().find((r) => r.kind === "project" && r.hidden === "itself"));
  assert.deepEqual(hidden, { projects: [], sections: [] });
  assert.deepEqual(names(), ["Clients", "Blog", "Shop", "Other projects", "Lab"]);

  // The one writer holds what it wrote until the settings say the same — two quick hides lose nothing.
  const first = hide({}, hid.target);
  const stale = {};
  assert.equal(settled({ value: first, since: null }, stale), false);
  assert.equal(settled({ value: first, since: stale }, stale), false, "taken by the node, not read since");
  assert.equal(settled({ value: first, since: stale }, { projects: ["p3"] }), true);

  // What the screen is held to. One writer of the setting, made from what it last wrote:
  const writer = read("../views/_workbench/rail/useRailHidden.ts");
  assert.ok(writer.includes('api.setSettings("machine", { "rail.hidden": value })'), "the writer writes the machine's setting");
  assert.ok(writer.includes("const value = next(hiddenNow.current);") && writer.includes("hiddenNow.current = value;"), "each write is made from the one before it, not from a store that has not caught up");
  assert.ok(writer.includes("settled(held, storedNow.current)"), "and is let go by the model's rule");
  const rail = read("../views/_workbench/ProjectRail.tsx");
  assert.ok(!rail.includes('"rail.hidden"'), "the rail never writes or reads the key itself");
  assert.ok(rail.includes("const { hidden, change: changeHidden } = useRailHidden(resolved, reloadSettings);"));
  assert.match(writer, /const taken: WrittenHidden = \{ value, since: storedNow\.current \};\s*inHand\.current = taken;\s*setWritten\(taken\);\s*reload\(\);/, "once the node took it the settings are read again: the hold ends on a read that left after the write");
  assert.ok(rail.includes("collapsed: isFolded,") && rail.includes("hidden,\n      }),"), "the rows are made with the folds and what is hidden");
  // One click, said, and a hide taken back from the toast:
  assert.match(rail, /changeHidden\(\s*\(now\) => prune\(verb === "hide" \? hide\(now, target\) : show\(now, target\), groups\),\s*\(\) => toast\.info\(hiddenWords\(verb, target\.label\), undo\),\s*\);/, "the list answers at once; the words wait for the node's answer");
  assert.ok(rail.includes('verb === "hide" ? { action: { label: UNDO_WORD, onClick: () => changeHidden((now) => show(now, target)) } } : undefined'), "Undo shows it again");
  assert.match(writer, /\(\) => \{\s*onWritten\?\.\(\);/, "what is said is said once the node took the write — whichever write is in hand by then");
  assert.ok(writer.includes('toast.error(failureText("workbench", "project-rail-failed", e));'), "a refusal is said as the failure it is");
  assert.ok(rail.includes('listUnread(ws.degraded, ws.offline, "projects") ? null : groupNames([...ws.projects, ...ws.archivedProjects])'), "groups are let go only by a list that was read, put-away projects counted");
  assert.ok(rail.includes("changeHidden((now) => renameGroupHidden(now, oldName, newName));"), "a rename re-keys it");
  // The folds: the Hidden heading alone starts folded, and one predicate, one toggle, one expand know it.
  assert.ok(rail.includes("useCollapsed(HIDDEN_FOLD_KEY, foldedAtFirst(HIDDEN_FOLD_KEY))") && rail.includes("toggleCollapsed(key, foldedAtFirst(key))") && rail.includes("expandAll(keys, foldedAtFirst)"));
  assert.ok(read("../ui/collapsedStore.ts").includes("if (isCollapsed(id, initial(id))) {"), "a fold that starts folded is opened by a reveal though nothing was stored for it");
  // The reveal: with what is hidden, once per routed row and once more when the settings come late.
  assert.ok(rail.includes("revealPlan(currentProject.project, hidden)") && rail.includes("if (late && !revealsLate(plan)) return;"));
  assert.ok(rail.includes("}, [current?.scope, current?.id, currentProject?.project.id, hiddenRead]);"), "hiding the project you are in does not open the heading: what is hidden is not followed");
  // The eye on both row kinds: among the hover verbs to hide, drawn all the time to show.
  const actions = read("../views/_workbench/rail/RailActions.tsx");
  assert.ok(actions.includes('const Glyph = eye.act === "show" ? ICON.eye : ICON.eyeOff;') && actions.includes("label={eyeWords(eye).label}"));
  for (const file of ["RailProjectRow.tsx", "RailHeadingRow.tsx"]) {
    const src = read(`../views/_workbench/rail/${file}`);
    assert.ok(src.includes('{eye?.act === "hide" && <RailEyeAction eye={eye} onClick={onEye} />}'), `${file}: hide is a hover verb, first`);
    assert.match(src, /\{eye\?\.act === "show" && \(\s*<RailActions always>\s*<RailEyeAction eye=\{eye\} onClick=\{onEye\} \/>\s*<\/RailActions>\s*\)\}/, `${file}: show is always drawn`);
    assert.ok(src.includes("hidden: row.hidden"), `${file}: the row is dimmed by the model's word`);
  }
  assert.ok(rail.includes("...eyeItems(row, true),") && rail.includes("menu.push(...eyeItems(row, menu.length > 0));"), "and in both rows' menus, for the keyboard");
  // The hide eye takes no room until the row shows its verbs: a name nobody points at keeps its width.
  assert.ok(actions.includes('late={eye.act === "hide"}') && actions.includes('late && "row-action-late"'));
  const css = read("../styles.css");
  assert.match(css, /\.row-actions \.row-action-late \{\s*width: 0;/, "no room at rest");
  assert.match(css, /\.group:hover \.row-actions \.row-action-late,\s*\.group:focus-within \.row-actions \.row-action-late,\s*\.group\[data-selected\] \.row-actions \.row-action-late \{\s*width: 1\.5rem;/, "the square's width when the row shows its verbs (the rail's 24 px target) — focus included, so the keyboard reaches it");
  assert.ok(read("../views/_workbench/rail/RailProjectRow.tsx").includes("{!p.archived && !row.hidden && ("), "under Hidden a project's verb is the eye: no + beside it");
  // A dimmed row keeps its verbs at full strength.
  assert.ok(actions.includes("<span data-rail-verbs "));
  assert.ok(read("../views/_workbench/rail/RailRow.tsx").includes('const MUTED = "[&>*:not([data-rail-verbs])]:opacity-60";'));
  // The toast's one button is the kit's: every earlier call is unchanged.
  const toastKit = read("../ui/Toast.tsx");
  assert.ok(toastKit.includes("info: (text: string, opts?: ToastOptions) => void;") && toastKit.includes("actionButton: ACTION,"));
  assert.ok(toastKit.includes("if (!action) return { duration: ms };"), "a toast without a button is shown for its own time");
});

test("a project removed takes its roots with it, and a close says what ends — after the node has answered", () => {
  const refs = [ref(record("p1", "p1", { kind: "primary" }), "Shop"), ref(record("w1", "p1", { kind: "worktree", branch: "x", base: "main" }), "Shop"), ref(record("p2", "p2", { kind: "primary" }), "Blog")];
  const roots = projectRoots(refs, "p1");
  assert.deepEqual(roots, ["p1", "w1"]);
  assert.equal(rootsGo("delete") && rootsGo("forget") && !rootsGo("archive"), true);
  assert.equal(standsOn({ scope: "workstream", id: "w1" }, roots), true, "standing in a checkout of it");
  assert.equal(standsOn({ scope: "workstream", id: "p2" }, roots), false);
  const tab = (id, harness) => ({ scope: "workstream", id, harness, liveness: { status: "live", code: null } });
  const counts = terminationCounts([{ workstream: "w1", kind: "worker", state: { state: "running" } }], [tab("w1", "claude-code"), tab("w1", null)], "w1");
  assert.deepEqual(counts, { harnesses: 1, shells: 1, agents: 1 });
  assert.equal(terminationConsent(counts), "Closing it ends what stands in it: 1 harness terminated, 1 shell closed and 1 agent session aborted.");
});

test("the IDE leaves a project archived or removed under the person: the first project's primary, else the landing — the same moment, whoever did it", () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const shop = project("p1", "Shop");
  const blog = project("p2", "Blog");
  const refs = [ref(record("p1", "p1", { kind: "primary" }), "Shop"), ref(record("w1", "p1", { kind: "worktree", branch: "x", base: "main" }), "Shop"), ref(record("p2", "p2", { kind: "primary" }), "Blog")];

  // Standing on Shop's checkout, the rail archives Shop. The lists in hand
  // still list Shop and its checkout, the remembered root is that checkout:
  // the home is Blog's primary all the same — a route the rail takes by replace.
  const roots = projectRoots(refs, "p1");
  const home = homeAfterLeaving("p1", "w1", [shop, blog], refs);
  assert.deepEqual(home, { scope: "workstream", id: "p2" });
  assert.equal(standsOn({ scope: "workstream", id: "w1" }, roots), true);
  assert.deepEqual(homeRoute(home), { name: "workbench", scope: "workstream", id: "p2" });
  // Standing on Blog while Shop goes: nobody moves, and the remembered root stands.
  assert.equal(standsOn({ scope: "workstream", id: "p2" }, roots), false);
  assert.deepEqual(homeAfterLeaving("p1", "p2", [shop, blog], refs), { scope: "workstream", id: "p2" });
  // Blog, the last project, deleted from About: no home — the landing with its one door.
  assert.equal(homeAfterLeaving("p2", "p2", [blog], [refs[2]]), null);
  assert.deepEqual(homeRoute(null), { name: "projects" });
  // `#/projects` afterwards, with the lists read again: an archived Shop's checkouts are listed and are nobody's home.
  assert.equal(homeRoot("w1", [], refs), null, "only an archived project left: the landing, never its hidden root");
  assert.deepEqual(homeRoot("w1", [blog], refs), { scope: "workstream", id: "p2" }, "a live project left: its primary");

  // The same act from the command line or another window: the workbench
  // hears the fact and leaves for the same home; an unarchive leaves nobody.
  assert.equal(leavesRoot({ type: "project_archived", project: "p1", archived: true }, { scope: "workstream", id: "w1" }, refs), "p1");
  assert.equal(leavesRoot({ type: "project_deleted", project: "p1" }, { scope: "workstream", id: "p1" }, refs), "p1");
  assert.equal(leavesRoot({ type: "project_archived", project: "p1", archived: false }, { scope: "workstream", id: "w1" }, refs), null);
  assert.equal(leavesRoot({ type: "project_deleted", project: "p1" }, { scope: "workstream", id: "p2" }, refs), null);
  assert.ok(reloadsWorkspace("project_archived") && reloadsWorkspace("project_deleted"), "and the lists the rail and the home read follow the same facts");

  // The wiring: the workbench hears through the one rule and reads a missing
  // root as every detail screen does; About leaves on an archive too.
  const workbench = read("../views/Workbench.tsx");
  assert.ok(workbench.includes("const leaving = leavesRoot(e.payload, { scope, id }, ws.workstreams);"), "the workbench hears the bus");
  assert.ok(workbench.includes("if (leaving) replace(homeRoute(homeAfterLeaving(leaving, lastRoot(), ws.projects, ws.workstreams)));"), "and leaves by replace, from the facts in hand");
  assert.ok(workbench.includes('useGonePlace(missing, { name: "workbench", scope, id });'), "a checkout that answers not-found is left like any place that is gone");
  assert.ok(workbench.includes("const home = homeRoot(lastRoot(), ws.projects, ws.workstreams);"), "`#/projects` picks its home by the one rule");
  const detail = read("../views/_work/ProjectDetail.tsx");
  assert.ok(detail.includes("onLeft?.(home);") && !detail.includes("onDeleted"), "About hands the home up for every act");
  const panel = read("../views/_workbench/RightPanel.tsx");
  assert.ok(panel.includes("<ProjectDetail pid={pid} goals={goals} onLeft={onLeft} />"), "through the panel");
});
