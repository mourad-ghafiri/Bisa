/**
 * A form that is read, not edited: how a text control stands in one, tested
 * where the rule lives — and the kit and the workflow inspector held to it.
 *
 * Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { textControlState } from "./readOnlyModel.mjs";

const src = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("outside a read-only scope a text control is as its caller set it", () => {
  assert.deepEqual(textControlState({ disabled: true }, false), { disabled: true, readOnly: false, silent: false });
  assert.deepEqual(textControlState({ readOnly: true }, false), { disabled: false, readOnly: true, silent: false });
  assert.deepEqual(textControlState({ disabled: true, readOnly: true }, false), { disabled: true, readOnly: true, silent: false }, "both set is the platform's to read: disabled");
  assert.deepEqual(textControlState({}, false), { disabled: false, readOnly: false, silent: false });
  assert.deepEqual(textControlState(), { disabled: false, readOnly: false, silent: false });
  assert.deepEqual(textControlState(null, false), { disabled: false, readOnly: false, silent: false });
});

test("inside one, a control its caller disabled is read instead: it takes the focus and a selection, is never dimmed, and wakes none of the caller's editing handlers", () => {
  assert.deepEqual(textControlState({ disabled: true }, true), { disabled: false, readOnly: true, silent: true });
  assert.deepEqual(textControlState({ disabled: true, readOnly: true }, true), { disabled: false, readOnly: true, silent: true });
  // What the caller left editable inside the scope stays so — an amendment's open step — and a read-only of the caller's own keeps its handlers.
  assert.deepEqual(textControlState({ disabled: false }, true), { disabled: false, readOnly: false, silent: false });
  assert.deepEqual(textControlState({ readOnly: true }, true), { disabled: false, readOnly: true, silent: false });
  assert.deepEqual(textControlState(undefined, true), { disabled: false, readOnly: false, silent: false });
});

test("the kit's text controls stand by the rule; a choice stays disabled", () => {
  const kit = src("./Field.tsx");
  // The four text controls read the scope through the one rule.
  assert.equal(kit.split("textControlState({ disabled, readOnly }, useReadOnlyScope())").length - 1, 3, "TextInput, TextArea, DateInput");
  assert.ok(kit.includes("textControlState({ disabled }, useReadOnlyScope())"), "NumberInput");
  assert.ok(kit.includes("const SILENT = { onChange: undefined, onBlur: undefined, onKeyDown: undefined, placeholder: undefined } as const;"), "no edit handler, and no placeholder inviting one");
  // Drawn by the attribute, never by `:read-only` — which every select and every disabled input matches too.
  assert.ok(kit.includes("[&[readonly]]:bg-surface-2") && kit.includes("[&[readonly]]:cursor-default") && !kit.includes(" read-only:"), "a read value sits on the recessed ground, at full ink");
  assert.ok(kit.includes("disabled:cursor-not-allowed disabled:opacity-60"), "a disabled control is still drawn disabled");
  const select = kit.slice(kit.indexOf("export function Select("), kit.indexOf("export function Checkbox("));
  assert.ok(!select.includes("useReadOnlyScope"), "a select has no read-only state of its own: it stays disabled");
  assert.ok(src("./index.ts").includes('export { ReadOnlyScope, useReadOnlyScope } from "./ReadOnlyScope";'));
});

test("a list of words that is read draws its words whole, with nothing to add or remove", () => {
  for (const path of ["./Tags.tsx", "../views/_workflow/forms/ManyFields.tsx"]) {
    const list = src(path);
    assert.ok(list.includes("if (disabled) {") && list.includes("<ReadWords"), `${path}: read, the words are text — not disabled buttons at part ink`);
    assert.ok(!list.includes("disabled:opacity-60"), `${path}: no dimmed chip`);
  }
  const words = src("./ReadWords.tsx");
  assert.ok(words.includes("text-text") && !words.includes("opacity"), "full ink");
  assert.ok(words.includes("<ul") && words.includes("<li"), "a list, read as one");
});

test("the workflow inspector's pages are read inside the scope while they are frozen", () => {
  const inspector = src("../views/_workflow/Inspector.tsx");
  assert.ok(inspector.includes("<ReadOnlyScope on={frozen}>"), "one page root carries the scope");
  assert.equal(inspector.split("<Page frozen={").length - 1, 3, "a step's page, a flow's and the workflow's own");
  assert.ok(inspector.includes("<Page frozen={frozen}>") && inspector.includes("<Page frozen={view.frozen}>"));
  // The run's own verbs — an answer typed for a waiting step — are acts on a frozen page, and stay editable.
  assert.ok(inspector.includes('<ReadOnlyScope key="run" on={false}>'), "the scope is the design's, not the run's");
});
