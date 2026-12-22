/**
 * What stands beside a number setting's box (`settingMeasureModel.mjs`).
 *
 * Run with `node --test desktop/src/views/_settings/settingMeasureModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { settingMeasure, settingUnit } from "./settingMeasureModel.mjs";

const int = (key, min, max) => ({ key, kind: { type: "integer", min, max } });

test("a key that ends in a unit says its unit; a key that does not says none", () => {
  assert.equal(settingUnit("editor.autosave.delay_ms"), "ms");
  assert.equal(settingUnit("lsp.idle_ttl_secs"), "secs");
  assert.equal(settingUnit("collab.invite_ttl_hours"), "hours");
  assert.equal(settingUnit("workstreams.board.due_soon_days"), "days");
  assert.equal(settingUnit("terminal.scrollback_lines"), "lines");
  assert.equal(settingUnit("budget.default.max_tokens"), "tokens");
  assert.equal(settingUnit("editor.font_size"), null, "a size is not a unit the key names");
  assert.equal(settingUnit("editor.forms"), null, "the suffix is a whole word after an underscore, never the tail of another");
  assert.equal(settingUnit("cache.programs"), null);
  assert.equal(settingUnit(""), null);
});

test("beside the box: the unit, then the range the registry holds the value to", () => {
  assert.equal(settingMeasure(int("editor.autosave.delay_ms", 100, 10000)), "ms · 100 to 10,000");
  assert.equal(settingMeasure(int("lsp.idle_ttl_secs", 30, 3600)), "seconds · 30 to 3,600");
  assert.equal(settingMeasure(int("collab.invite_ttl_hours", 1, 720)), "hours · 1 to 720");
  assert.equal(settingMeasure(int("workstreams.board.due_soon_days", 1, 30)), "days · 1 to 30");
  assert.equal(settingMeasure(int("terminal.scrollback_lines", 100, 100000)), "lines · 100 to 100,000");
  assert.equal(settingMeasure(int("budget.default.max_tokens", 0, 9007199254740991)), "tokens · 0 or more", "a ceiling no person meets is not a range");
  assert.equal(settingMeasure(int("editor.tab_size", 1, 8)), "1 to 8", "no unit in the key: the range alone");
  assert.equal(settingMeasure({ key: "x.ratio", kind: { type: "number", min: 0, max: 1 } }), "0 to 1");
  assert.equal(settingMeasure({ key: "x.ratio", kind: { type: "number", max: 5 } }), "up to 5");
  assert.equal(settingMeasure({ key: "x.wait_secs", kind: { type: "number" } }), "seconds", "the unit alone when nothing clamps");
  assert.equal(settingMeasure({ key: "x.count", kind: { type: "integer" } }), null);
});

test("only a number has a measure: a text or a choice that happens to end in a unit word has none", () => {
  assert.equal(settingMeasure({ key: "x.label_ms", kind: { type: "text" } }), null);
  assert.equal(settingMeasure({ key: "x.every_days", kind: { type: "choice", choices: [] } }), null);
  assert.equal(settingMeasure({ key: "x.on_secs", kind: { type: "bool" } }), null);
});

test("the registry's control draws the measure beside a number box, and hands the row's hint on to the box itself", () => {
  const control = readFileSync(new URL("./SettingControl.tsx", import.meta.url), "utf8");
  assert.match(control, /const measure = settingMeasure\(def\);/);
  assert.equal(control.split("<Measured words={measure}>").length - 1, 2, "the integer box and the decimal box");
  assert.match(control, /"aria-describedby": describedBy,/, "what Field hands its child reaches the input, not a wrapper that drops it");
});
