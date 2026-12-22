/**
 * A skill's draft: what it still lacks before it can be sent (`skillDraftModel.mjs`).
 *
 * Run with `node --test desktop/src/views/_settings/skillDraftModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { skillDraftReady, skillMissing } from "./skillDraftModel.mjs";

const whole = { id: "incident-comms", name: "Incident comms", description: "Use when an incident needs a status page", tags: [], markdown: "# Steps" };

test("a skill needs its name, its id, its description and its procedure: what is blank is named, in the form's order", () => {
  assert.deepEqual(skillMissing(whole), []);
  assert.equal(skillDraftReady(whole), true);
  assert.deepEqual(skillMissing({ ...whole, description: "   " }), ["description"], "spaces are not a description: the node refuses a blank one");
  assert.deepEqual(skillMissing({ id: "", name: "", description: "", tags: [], markdown: "" }), ["name", "id", "description", "markdown"]);
  assert.equal(skillDraftReady({ ...whole, markdown: "\n" }), false);
  assert.deepEqual(skillMissing({ ...whole, tags: [] }), [], "tags are a person's to give or not");
});

test("New skill says why Create is shut: the fields still blank, by their own labels", () => {
  const panel = readFileSync(new URL("./SkillsPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("const missing = skillMissing(d);"), "the dialog asks the model");
  assert.ok(panel.includes('disabledReason={missing.length > 0 ? t("settings-connectors-panel-fill-required", { names: missing.map((field) => SKILL_FIELD_LABEL[field]()).join(", "), count: missing.length }) : undefined}'), "a shut primary carries its reason");
  assert.ok(!/const skillDraftReady = \(d: SkillDraft\)/.test(panel), "the rule is the model's, not a line in the panel");
});
