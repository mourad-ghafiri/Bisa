/**
 * What the person hid from the project rail, as facts.
 * Run with `node --test desktop/src/views/_workbench/railHiddenModel.test.mjs`.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { HIDDEN_FOLD_KEY, MAX_HIDDEN, UNDO_WORD, anyHidden, eyeOf, eyeWords, foldedAtFirst, hiddenHeadingWords, hiddenProjects, hiddenSections, hiddenWords, hide, isHidden, prune, renameGroup, sameHidden, settled, show } from "./railHiddenModel.mjs";

const project = (id, label = id) => ({ kind: "project", id, label });
const section = (under, label = under) => ({ kind: "section", under, label });

test("the readers take whatever the setting holds and answer lists of words", () => {
  for (const raw of [undefined, null, 7, "x", [], {}, { projects: "p1", sections: { a: 1 } }]) {
    assert.deepEqual(hiddenProjects(raw), [], `no projects in ${JSON.stringify(raw)}`);
    assert.deepEqual(hiddenSections(raw), [], `no sections in ${JSON.stringify(raw)}`);
    assert.equal(anyHidden(raw), false);
  }
  const mixed = { projects: ["p1", 7, "", "p1", null, "p2"], sections: ["group:Shop", "ungrouped", "hidden", "goal:g1", "group:", 3, "workflow:w1", "group:Shop"] };
  assert.deepEqual(hiddenProjects(mixed), ["p1", "p2"], "words alone, each once, in the order hidden");
  assert.deepEqual(hiddenSections(mixed), ["group:Shop", "goal:g1", "workflow:w1"], "only a heading that names something: never Other projects, never a bare prefix");
  assert.equal(anyHidden(mixed), true);
});

test("hide adds a thing once and show takes it back; a no-op is the same object", () => {
  const start = { projects: ["p1"], other: "kept" };
  const next = hide(start, project("p2"));
  assert.deepEqual(next, { projects: ["p1", "p2"], other: "kept" }, "what the setting holds besides is kept");
  assert.equal(hide(next, project("p2")), next, "already hidden: the same object");
  assert.equal(isHidden(next, project("p2")), true);
  assert.equal(isHidden(next, project("p9")), false);

  const withGroup = hide(next, section("group:Shop"));
  assert.deepEqual(hiddenSections(withGroup), ["group:Shop"]);
  assert.deepEqual(hiddenProjects(withGroup), ["p1", "p2"], "the other list is untouched");
  assert.equal(isHidden(withGroup, section("group:Shop")), true);

  const back = show(withGroup, project("p1"));
  assert.deepEqual(hiddenProjects(back), ["p2"]);
  assert.equal(show(back, project("p1")), back, "not hidden: the same object");
  assert.deepEqual(hiddenSections(show(back, section("group:Shop"))), []);
  assert.equal(show(back, section("goal:none")), back);

  assert.deepEqual(hide(undefined, project("p1")), { projects: ["p1"] }, "from nothing");
  assert.deepEqual(hide("junk", section("goal:g1")), { sections: ["goal:g1"] }, "from a value that is no object");
});

test("only a project and a heading that names something can be hidden", () => {
  const start = {};
  assert.equal(hide(start, section("ungrouped")), start, "Other projects is never hidden");
  assert.equal(hide(start, section("hidden")), start, "nor the Hidden heading itself");
  assert.equal(hide(start, section("group:")), start, "nor a prefix that names nothing");
  assert.equal(hide(start, project("")), start);
  assert.equal(hide(start, null), start);
  assert.equal(hide(start, { kind: "workstream", id: "w1" }), start);
  assert.equal(show(start, null), start);
});

test("the lists are bounded: the oldest give way", () => {
  const full = { projects: Array.from({ length: MAX_HIDDEN }, (_, i) => `p${i}`) };
  const next = hide(full, project("new"));
  assert.equal(hiddenProjects(next).length, MAX_HIDDEN);
  assert.equal(hiddenProjects(next).at(-1), "new");
  assert.equal(hiddenProjects(next).includes("p0"), false, "the first one hidden gave way");
});

test("the eye a row carries: hide where it is listed, show where it is the hidden thing, nothing inside a hidden section", () => {
  const listed = { kind: "project", id: "ungrouped:p1", project: { id: "p1", name: "Atlas" }, under: "ungrouped" };
  assert.deepEqual(eyeOf(listed), { act: "hide", target: project("p1", "Atlas") });
  assert.deepEqual(eyeOf({ ...listed, hidden: "itself" }), { act: "show", target: project("p1", "Atlas") });
  assert.equal(eyeOf({ ...listed, hidden: "within" }), null, "a project inside a hidden group comes back with its group");

  const group = { kind: "group", id: "Shop", label: "Shop", under: "group:Shop" };
  assert.deepEqual(eyeOf(group), { act: "hide", target: section("group:Shop", "Shop") });
  assert.deepEqual(eyeOf({ ...group, hidden: "itself" }), { act: "show", target: section("group:Shop", "Shop") });
  assert.deepEqual(eyeOf({ kind: "goal", id: "g1", label: "Launch", under: "goal:g1" }), { act: "hide", target: section("goal:g1", "Launch") });
  assert.deepEqual(eyeOf({ kind: "group", id: "workflow:w1", label: "Release", under: "workflow:w1" }), { act: "hide", target: section("workflow:w1", "Release") });

  assert.equal(eyeOf({ kind: "group", id: "", label: "Other projects", under: "ungrouped" }), null);
  assert.equal(eyeOf({ kind: "hidden", id: "hidden", label: "Hidden", under: "hidden" }), null);
  assert.equal(eyeOf({ kind: "workstream", id: "w1" }), null);
  assert.equal(eyeOf(null), null);
});

test("a renamed group stays hidden under its new name", () => {
  const start = { sections: ["goal:g1", "group:Shop"], projects: ["p1"] };
  assert.deepEqual(renameGroup(start, "Shop", "Store"), { sections: ["goal:g1", "group:Store"], projects: ["p1"] });
  assert.equal(renameGroup(start, "Shop", "Shop"), start);
  assert.equal(renameGroup(start, "Admin", "Ops"), start, "a group that was not hidden");
  assert.deepEqual(hiddenSections(renameGroup({ sections: ["group:Shop", "group:Store"] }, "Shop", "Store")), ["group:Store"], "onto a name already hidden: once");
});

test("prune drops the groups nobody has any more and nothing else", () => {
  const start = { sections: ["group:Gone", "goal:removed", "group:Shop", "workflow:old"], projects: ["p-gone"] };
  assert.deepEqual(prune(start, ["Shop", "Admin"]), { sections: ["goal:removed", "group:Shop", "workflow:old"], projects: ["p-gone"] }, "a goal that is gone still heads its section; a project id is never reused");
  const clean = { sections: ["group:Shop"] };
  assert.equal(prune(clean, ["Shop"]), clean, "nothing to drop: the same object");
  assert.equal(prune(clean, null), clean, "no list of groups to judge by: nothing is dropped");
});

test("the fold key and the words", () => {
  assert.equal(HIDDEN_FOLD_KEY, "rail.hidden");
  assert.match(hiddenWords("hide", "Atlas"), /Atlas/);
  assert.match(hiddenWords("show", "Atlas"), /Atlas/);
  assert.notEqual(hiddenWords("hide", "Atlas"), hiddenWords("show", "Atlas"));
});

test("the eye names the thing on the row and the verb alone in the menu", () => {
  const hideEye = { act: "hide", target: project("p1", "Atlas") };
  const showEye = { act: "show", target: section("group:Shop", "Shop") };
  assert.match(eyeWords(hideEye).label, /Hide Atlas/);
  assert.match(eyeWords(showEye).label, /Show Shop/);
  assert.ok(!eyeWords(hideEye).menu.includes("Atlas"), "the menu is the row's: it does not name it again");
  assert.notEqual(eyeWords(hideEye).menu, eyeWords(showEye).menu);
  assert.ok(UNDO_WORD.length > 0);
  assert.match(hiddenHeadingWords(3).count, /3/);
  assert.ok(hiddenHeadingWords(1).tip.length > 0);
});

test("only the Hidden heading starts folded", () => {
  assert.equal(foldedAtFirst(HIDDEN_FOLD_KEY), true);
  for (const key of ["rail.group.Shop", "rail.goal.g1", "rail.project.p1.ungrouped", "rail.hidden.x", ""]) assert.equal(foldedAtFirst(key), false, key);
});

test("a write is held until the store says the same, or reads anything after the node took it", () => {
  const before = { projects: [] };
  const value = { projects: ["p1"] };
  assert.equal(settled(null, before), true, "nothing in hand");
  assert.equal(settled({ value, since: null }, before), false, "the store has not caught up: the written value is drawn");
  assert.equal(settled({ value, since: null }, { projects: ["p1"], sections: [] }), true, "the store says the same things");
  assert.equal(settled({ value, since: null }, { projects: ["p9"] }), false, "a read that answered while the write was out may have left before it landed: still ours");
  assert.equal(settled({ value, since: before }, before), false, "the node took it and the store has not read since");
  assert.equal(settled({ value, since: before }, { projects: [] }), true, "a read after the node took it is the node's word — the same words as before or not");
  assert.equal(settled({ value, since: before }, { projects: ["p9"] }), true, "another window's word wins over a stale one of ours");
  assert.equal(sameHidden({ projects: ["a", "b"] }, { projects: ["a", "b"], sections: [] }), true);
  assert.equal(sameHidden({ projects: ["a", "b"] }, { projects: ["b", "a"] }), false, "the order is part of it");
  assert.equal(sameHidden(undefined, {}), true);
});
