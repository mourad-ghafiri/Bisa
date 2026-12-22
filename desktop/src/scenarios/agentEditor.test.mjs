/**
 * The agent editor (06 — Agents and teams): wide enough for what it holds,
 * its skills and servers picked from the shared libraries side by side — a
 * skill is written under Settings › Skills, never here. Source guards, no DOM.
 *
 * Run with `node --test desktop/src/scenarios/agentEditor.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { t } from "../i18n/l10n.mjs";

test("the agent editor is wide, picks skills and servers side by side, and writes no skill of its own", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const editor = src("../views/_work/AgentEditor.tsx");
  assert.ok(editor.includes('width="max-w-4xl"'), "room for the model plan's rows and two pickers");
  assert.ok(editor.includes('<div className="grid gap-3 md:grid-cols-2">'), "skills and servers side by side");
  assert.equal((editor.match(/<RefPicker/g) ?? []).length, 2, "two pickers: skills, servers");
  assert.ok(!editor.includes("InlineSkillWriter") && !editor.includes("SkillFields") && !editor.includes("api.createSkill"), "no skill is written here");
  assert.ok(!editor.includes('from "../_settings/SkillsPanel"'), "a view never imports another panel's form");
  assert.ok(editor.includes('settingsSearch("skills")') && editor.includes('t("work-agent-editor-open-settings-skills")'), "the door to where a skill is written");
  assert.ok(editor.includes('settingsSearch("mcp")'), "and to where a server is registered");
  assert.ok(editor.includes('t("work-agent-editor-library-empty-write-first-skill-under")'), "an empty library points at Settings");
  const panel = src("../views/_settings/SkillsPanel.tsx");
  assert.ok(panel.includes("api.createSkill("), "Settings › Skills writes one");
  for (const name of ["SkillFields", "emptySkillDraft", "skillDraftReady"]) {
    assert.ok(!new RegExp(`^export (function|const) ${name}\\b`, "m").test(panel), `${name} is the panel's own`);
  }
});

test("an editor left open for a while: its save keeps what happened meanwhile, and Escape does not cost a prompt", async () => {
  const { dirty, draftOf, mayClose, saveOf } = await import("../views/_work/agentDraftModel.mjs");
  const { switchOf } = await import("../views/rosterModel.mjs");
  // The editor opens on the scout as the roster read it.
  const scout = { id: "scout", name: "Scout", description: "looks ahead", system_prompt: "You look a site over.", harness: "claude-code", respond: "owner_only", skills: ["survey"], mcps: [], tags: [], enabled: true };
  const seeded = draftOf(scout);
  let draft = { ...seeded };

  // A long prompt is written. Escape, a click outside and the ✕ all ask first.
  draft = { ...draft, system_prompt: `${draft.system_prompt}\nWalk the perimeter before anything else.` };
  assert.equal(mayClose({ dirty: dirty(draft, seeded), busy: false }), "ask");

  // Meanwhile, in the pane behind it, a skill is attached and the agent is disabled from its card.
  const elsewhere = { ...scout, skills: ["survey", "brevity"], enabled: false };
  assert.deepEqual(switchOf("agent", scout).body, { enabled: false }, "the switch sent the one field");

  // Save: the body names the prompt alone, so the node — which changes what a body names on the record as it stands — keeps both.
  const save = saveOf(draft, scout, false, seeded);
  assert.deepEqual(Object.keys(save.body), ["system_prompt"]);
  const stands = { ...elsewhere, ...save.body };
  assert.deepEqual(stands.skills, ["survey", "brevity"], "the skill attached meanwhile is still attached");
  assert.equal(stands.enabled, false, "and the agent is still disabled");

  // While that save is out nothing closes the editor; once it is in, the dialog opens clean the next time.
  assert.equal(mayClose({ dirty: true, busy: true }), "stay");
  assert.equal(mayClose({ dirty: dirty(draftOf(stands), draftOf(stands)), busy: false }), "close");
});

test("the agent editor asks in the order an agent is made, and each row control of a model plan says which model", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const editor = src("../views/_work/AgentEditor.tsx");
  // What a save needs comes first — its name, what it is for, its prompt, what runs it and on which models —
  // then how it looks and files, then what it may do. A photo led the dialog, and the model plan sat under the tags.
  const order = [
    't("work-agent-editor-name")',
    't("work-agent-editor-description")',
    't("work-agent-editor-system-prompt")',
    't("work-agent-editor-harness")',
    't("work-agent-editor-model-plan")',
    't("work-agent-editor-photo")',
    't("work-agent-editor-who-may-instruct")',
    "<RefPicker",
  ].map((mark) => editor.indexOf(mark));
  assert.ok(order.every((at) => at >= 0), "every field is still there");
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  // The description has the room of the two: beside an equal Name it was cut mid-sentence.
  assert.ok(editor.includes('<div className="grid grid-cols-[1fr_2fr] gap-3">'));
  // With no harness picked the plan's box says what it waits for; it stood empty under its name.
  assert.ok(editor.includes('<p className="text-2xs text-text-dim">{t("work-agent-editor-model-plan-needs-harness")}</p>'));
  assert.equal(t("work-agent-editor-model-plan-needs-harness"), "Pick a harness first: a plan lists that harness's models.");
  // Disable, Enable and Remove stand once per model: each says which.
  const plan = src("../views/_work/ModelPlanEditor.tsx");
  assert.ok(plan.includes('aria-label={on ? tr("work-model-plan-editor-disable-named", { model: m.model }) : tr("work-model-plan-editor-enable-named", { model: m.model })}'));
  assert.ok(plan.includes('aria-label={tr("work-model-plan-editor-remove-named", { model: m.model })}'));
});
