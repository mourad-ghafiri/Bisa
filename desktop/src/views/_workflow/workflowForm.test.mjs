/**
 * The start form, tested where it lives.
 *
 * Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { test } from "node:test";

import { readFileSync } from "node:fs";

import { INPUT_KINDS, accountChoices, accountFieldNote, firstRefused, idProblem, idProblemWords, initialValues, inputHint, inputKindWords, nextInputName, optionsFrom, optionsText, toRequest, validateInputs } from "./workflowForm.mjs";

const inputs = [
  { name: "who", label: "Who", kind: "text", required: true },
  { name: "n", label: "N", kind: "number", default: 3 },
  { name: "ok", label: "Ok", kind: "bool" },
  { name: "env", label: "Env", kind: "choice", options: ["prod", "staging"], default: "staging" },
  { name: "owner", label: "Owner", kind: "assignee" },
  { name: "proj", label: "Project", kind: "project" },
];

test("initial values are the defaults, else the kind's empty", () => {
  assert.deepEqual(initialValues(inputs), { who: "", n: 3, ok: false, env: "staging", owner: "", proj: "" });
  assert.deepEqual(initialValues(null), {});
});

test("a required input left blank is the one error a blank produces", () => {
  const errors = validateInputs(inputs, initialValues(inputs));
  assert.deepEqual(errors, { who: "Fill this in first." });
  // What is wrong says what to do about it — typed or picked — and is never the hint's own word said twice.
  const blank = { who: "", n: "", ok: false, env: "", owner: "", proj: "" };
  assert.deepEqual(validateInputs(inputs.map((i) => ({ ...i, required: true })), blank), { who: "Fill this in first.", n: "Fill this in first.", env: "Pick one first.", owner: "Pick one first.", proj: "Pick one first." });
});

test("each kind refuses what it cannot hold", () => {
  const errors = validateInputs(inputs, {
    who: "me",
    n: "three",
    ok: "yes",
    env: "dev",
    owner: "bob",
    proj: "not-a-ulid",
  });
  assert.equal(errors.n, "A number.");
  assert.equal(errors.ok, "Yes or no.");
  assert.equal(errors.env, "One of the options.");
  assert.match(errors.owner, /agent:<id>/);
  assert.equal(errors.proj, "A project id.");
  assert.deepEqual(
    validateInputs(inputs, {
      who: "me",
      n: "4",
      ok: true,
      env: "prod",
      owner: "agent:developer",
      proj: "01J0000000000000000000000A",
    }),
    {},
  );
});

test("the request types every value by kind and drops blanks", () => {
  assert.deepEqual(toRequest(inputs, { who: " me ", n: "4", ok: true, env: "prod", owner: "", proj: null }), {
    who: "me",
    n: 4,
    ok: true,
    env: "prod",
  });
});

test("a new input takes the first free name", () => {
  assert.equal(nextInputName([]), "input");
  assert.equal(nextInputName([{ name: "input" }]), "input-2");
  assert.equal(nextInputName([{ name: "input" }, { name: "input-2" }]), "input-3");
  assert.equal(nextInputName([{ name: "topic" }]), "input");
  assert.equal(nextInputName(null), "input");
});

test("an account is one of the connector's accounts by its id, and travels as the word it is", () => {
  const who = [{ name: "who", label: "Account", kind: "account", connector: "slack", required: true }];
  assert.deepEqual(validateInputs(who, { who: "01ARZ3NDEKTSV4RRFFQ69G5FAV" }), {});
  assert.deepEqual(validateInputs(who, { who: "work" }), { who: "One of the connector's accounts." });
  assert.deepEqual(validateInputs(who, { who: "" }), { who: "Pick one first." });
  assert.deepEqual(validateInputs([{ ...who[0], required: false }], { who: "" }), {}, "left blank, the connector's default account is the node's to choose");
  assert.deepEqual(toRequest(who, { who: " 01ARZ3NDEKTSV4RRFFQ69G5FAV " }), { who: "01ARZ3NDEKTSV4RRFFQ69G5FAV" });
  assert.deepEqual(initialValues(who), { who: "" });
});

test("an account input offers this machine's accounts of its connector, the default first, each by its label", () => {
  const accounts = [
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA1", label: "Support", default: false },
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA2", label: "Work", default: true },
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA3", label: "" },
  ];
  assert.deepEqual(accountChoices(accounts), [
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA2", label: "Work", isDefault: true },
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA1", label: "Support", isDefault: false },
    { id: "01ARZ3NDEKTSV4RRFFQ69G5FA3", label: "01ARZ3NDEKTSV4RRFFQ69G5FA3", isDefault: false },
  ]);
  assert.equal(accounts[0].label, "Support", "the list handed over is left as it was");
  for (const none of [null, undefined, []]) assert.deepEqual(accountChoices(none), []);
});

test("the line under a field says whether it must be given and what picking a project does — what is wrong is the field's error, not a word of the hint", () => {
  assert.equal(inputHint({ kind: "text", required: true }, "goal"), "Required.");
  assert.equal(inputHint({ kind: "text" }, "goal"), "Optional.");
  assert.equal(inputHint({ kind: "number", required: true }, "workspace"), "Required.");
  // A project given to a goal's work is attached to the goal by the start; a run in the workspace attaches nothing.
  assert.equal(inputHint({ kind: "project", required: true }, "goal"), "Required. Picking one attaches it to the goal when the run starts: you say where the work is done.");
  assert.equal(inputHint({ kind: "project" }, "workspace"), "Optional. The steps that read it work there. A run in the workspace attaches nothing.");
  assert.equal(inputHint(undefined, "goal"), "Optional.");
});

test("a refused form names the first field that is wrong, in the order the fields are drawn", () => {
  assert.equal(firstRefused(inputs, { proj: "A project id.", n: "A number." }), "n");
  assert.equal(firstRefused(inputs, { who: "Fill this in first." }), "who");
  assert.equal(firstRefused(inputs, {}), null);
  assert.equal(firstRefused(inputs, { gone: "x" }), null, "an error for no field of the form moves nothing");
  for (const none of [null, undefined]) {
    assert.equal(firstRefused(none, { who: "x" }), null);
    assert.equal(firstRefused(inputs, none), null);
  }
});

test("the form is paint: the hint, the accounts and the home are the model's, and every dialog says whom its run is for", () => {
  const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const form = read("./InputsForm.tsx");
  assert.ok(form.includes("const hint = inputHint(def, home);") && form.includes("accountChoices(detail.data?.accounts)"));
  // A refusal is said where the value was typed — the kit field's own error, in the danger ink and announced —
  // and the first field refused takes the focus; what must be given says so to a screen reader too.
  assert.ok(form.includes("error={errors[i.name]}") && form.split("error={error}").length - 1 === 7, "every kind of field carries its error");
  assert.ok(form.includes("firstRefused(defs.current, errors)") && form.includes("field.querySelector<HTMLElement>(FOCUSABLE)?.focus();"), "the first refused field is focused");
  assert.ok(form.split("aria-required={required}").length - 1 >= 5, "required is said to assistive technology, not by the hint alone");
  assert.ok(form.includes("<Labelled") , "the assignee picker is a group, not one control under a label");
  const kit = read("../../ui/Field.tsx");
  assert.ok(kit.includes('role="alert"') && /export function Checkbox\(\{[^}]*\berror\b/.test(kit), "a checkbox says what is wrong with it as a field does");
  assert.ok(!form.includes('"Required."') && !/\? "[A-Z][a-z]+\."/.test(form), "no sentence is written in the component");
  assert.ok(form.includes('case "account":'), "an account has its own field: no id is typed by hand");
  assert.ok(form.includes("ws.projects.map("), "a project input offers every project of the workspace");
  for (const [dialog, home] of [["./StartRunDialog.tsx", "goal"], ["../_studio/PendingAsk.tsx", "goal"], ["./RunWorkflowDialog.tsx", "workspace"], ["./TurnOnDialog.tsx", "workspace"]]) {
    assert.ok(read(dialog).includes(`home="${home}"`), `${dialog} is for a run of the ${home}`);
  }
});

test("an input's kind is said in words, never its wire slug", () => {
  assert.deepEqual(INPUT_KINDS.map(inputKindWords), ["Text", "Number", "Yes or no", "Choice", "Assignee", "Project", "Connector account"]);
  assert.equal(inputKindWords("teleport"), "teleport", "a kind from a newer node keeps its own word");
  const editor = readFileSync(new URL("./forms/InputDefsEditor.tsx", import.meta.url), "utf8");
  assert.ok(editor.includes("inputKindWords(k)") && !editor.includes("{k}</option>"), "the editor's options are the model's words");
});

test("a refused id or name says why where it was typed, and that the old one was kept", () => {
  const taken = (n) => n === "build";
  assert.equal(idProblem("ship", "design", taken), null);
  assert.equal(idProblem("design", "design", taken), null, "the current value is never taken by itself");
  assert.equal(idProblem("Build it", "design", taken), "grammar");
  assert.equal(idProblem("", "design", taken), "grammar");
  assert.equal(idProblem("build", "design", taken), "taken");
  assert.equal(idProblemWords(null, "step"), null);
  assert.match(idProblemWords("taken", "step"), /Another step/);
  assert.match(idProblemWords("taken", "input"), /Another input/);
  assert.match(idProblemWords("grammar", "input", "design"), /Kept “design”/);
  for (const form of ["./forms/StepCommonForm.tsx", "./forms/InputDefsEditor.tsx"]) {
    const text = readFileSync(new URL(form, import.meta.url), "utf8");
    assert.ok(text.includes("idProblem(") && text.includes("idProblemWords("), `${form} asks the model`);
    assert.ok(!/const (ID|NAME)_RE =/.test(text), `${form} keeps no grammar of its own`);
  }
});

test("a choice's options are typed as a draft — commas and all — and read on commit", () => {
  assert.equal(optionsText(["prod", "staging"]), "prod, staging");
  assert.equal(optionsText(undefined), "");
  assert.deepEqual(optionsFrom("prod, staging,, prod ,qa"), ["prod", "staging", "qa"]);
  assert.deepEqual(optionsFrom(""), []);
});

// added by the connectors quality programme

test("an account input's picker says a read that failed as such, no account yet when the machine holds none, and nothing while reading or when it found some", () => {
  assert.equal(accountFieldNote({ connector: null, loading: false, error: null, count: 0 }), null, "no connector named: nothing to read");
  assert.equal(accountFieldNote({ connector: "slack", loading: true, error: null, count: 0 }), null, "on its way");
  assert.deepEqual(accountFieldNote({ connector: "slack", loading: false, error: "the node is away", count: 0 }), { tone: "danger", text: "The accounts could not be read: the node is away" });
  assert.deepEqual(accountFieldNote({ connector: "slack", loading: false, error: null, count: 0 }), { tone: "quiet", text: "This machine holds no account of slack yet — add one under Settings › Capabilities › Connectors." });
  assert.equal(accountFieldNote({ connector: "slack", loading: false, error: null, count: 2 }), null);
});


import { strayAccountChoice } from "./workflowForm.mjs";

test("an account a run's input holds and this machine does not is named in the picker — never *pick one* over a value still set", () => {
  const accounts = [{ id: "01ARZ3NDEKTSV4RRFFQ69G5FAV", label: "work" }];
  assert.equal(strayAccountChoice("", accounts), null);
  assert.equal(strayAccountChoice("01ARZ3NDEKTSV4RRFFQ69G5FAV", accounts), null);
  assert.equal(strayAccountChoice("01BX5ZZKBKACTAV9WEVGEMMVRZ", accounts), "01BX5ZZKBKACTAV9WEVGEMMVRZ — not an account on this machine");
  assert.equal(strayAccountChoice("01BX5ZZKBKACTAV9WEVGEMMVRZ", null), null, "nothing is called lost before the accounts are read");
});
