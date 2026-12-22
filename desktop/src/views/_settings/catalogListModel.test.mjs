/**
 * A catalog kind's list: what it shows, what it counts, the word beside a
 * part of a plan and where an installed entry lives (`catalogListModel.mjs`).
 *
 * Run with `node --test --import ./src/i18n/preload.mjs desktop/src/views/_settings/catalogListModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { catalogList, homeOf, planParts, planWord } from "./catalogListModel.mjs";

const entry = (slug, installed) => ({ kind: "agent", slug, installed });

test("the list shows every entry the search left, or only what is not installed; the count follows the search", () => {
  const matched = [entry("a", true), entry("b", false), entry("c", false)];
  assert.deepEqual(catalogList(matched, "all"), { rows: matched, free: 2 });
  assert.deepEqual(catalogList(matched, "free"), { rows: [matched[1], matched[2]], free: 2 });
  assert.deepEqual(catalogList([entry("a", true)], "free"), { rows: [], free: 0 });
  assert.deepEqual(catalogList([], "all"), { rows: [], free: 0 });
});

test("an installed entry's row leads to what it installed: the object by its id where the app has a page for one, else the place that lists it", () => {
  assert.deepEqual(homeOf("agent", "architect"), { route: { name: "agent", id: "architect" }, search: null });
  assert.deepEqual(homeOf("channel", "engineering"), { route: { name: "channel", id: "engineering" }, search: null });
  assert.deepEqual(homeOf("team", "engineering"), { route: { name: "teams" }, search: { team: "engineering" } });
  assert.deepEqual(homeOf("workflow", "ship"), { route: { name: "workflows" }, search: null }, "a workflow's id is minted at the install: the library lists it");
  assert.deepEqual(homeOf("skill", "review"), { route: { name: "settings" }, search: { tab: "skills" } });
  assert.deepEqual(homeOf("connector", "asana"), { route: { name: "settings" }, search: { tab: "connectors" } });
  assert.deepEqual(homeOf("addon", "clock"), { route: { name: "settings" }, search: { tab: "addons" } });
  assert.equal(homeOf("toString", "x"), null, "a kind this build does not know has no door");
});

test("a plan's opened list is what the entry brings, never the entry itself; an installed entry speaks of what is, not of what an install would do", () => {
  const skill = { kind: "skill", slug: "s", installed: true };
  const other = { kind: "skill", slug: "o", installed: false };
  const agent = { kind: "agent", slug: "a", installed: false };
  assert.deepEqual(planParts({ entries: [skill, other, agent] }), [skill, other]);
  assert.deepEqual(planParts({ entries: [agent] }), []);
  assert.equal(planWord(agent, skill), "already here");
  assert.equal(planWord(agent, other), "will be created");
  const held = { ...agent, installed: true };
  assert.equal(planWord(held, skill), "here");
  assert.equal(planWord(held, other), "not installed");
});

test("the catalog panel draws it: one lead, the controls together, a quiet installed chip, a door on an installed row, no install plan under it", () => {
  const panel = readFileSync(new URL("./CatalogPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("const list = catalogList(matched, show);"), "the list asks the model");
  assert.ok(panel.includes('<SegmentedControl') && panel.includes('label={t("settings-catalog-panel-show-label")}'), "what is not installed can be shown alone");
  assert.ok(panel.includes('<Chip tone="quiet" icon={ICON.check}'), "installed is a quiet fact with its glyph, not the loudest thing in the list");
  assert.ok(!panel.includes('tone="ok"'), "no green chip in the catalog");
  assert.ok(panel.includes("const home = e.installed ? homeOf(e.kind, e.slug) : null;"), "an installed row has a door");
  assert.ok(panel.includes("{!e.installed && <PlanLine plan={plan} />}"), "an installed row no longer says what an install would bring");
  assert.ok(panel.includes("planParts(plan).map("), "the opened list leaves the entry itself out");
  const lead = panel.indexOf("{KIND_BLURB[kind]}{\" \"}");
  const search = panel.indexOf('placeholder={t("settings-catalog-panel-search", { kind: plural(kind) })}');
  const tags = panel.indexOf("<TagFilterBar");
  const first = panel.indexOf("<FirstRun entries={entries} />");
  assert.ok(lead > 0 && lead < search && search < tags && tags < first, "what the kind is opens the one lead; the search and its tags stand together, before the rows");
  assert.equal(panel.split("KIND_BLURB[kind]").length - 1, 1, "the blurb is said once");
  assert.ok(panel.includes('{ id: "free", label: t("settings-catalog-panel-show-free", { free: list.free }) }'), "the count of what is not installed rides its own segment, as a tag's count rides its chip");
  assert.ok(panel.includes('className="h-7 min-w-32 max-w-64 flex-1 py-0"'), "the search gives way before the row breaks: at 1024 the controls stay on one line");
});
