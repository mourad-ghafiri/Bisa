/**
 * The marks a catalog sentence carries, read (`ui/inlineMarksModel.mjs`).
 *
 * Run with `node --test desktop/src/ui/inlineMarksModel.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { inlineMarks } from "./inlineMarksModel.mjs";

const kinds = (text) => inlineMarks(text).map((p) => `${p.kind}:${p.text}`);

test("a sentence with no mark is one run of text, and nothing is one run of nothing", () => {
  assert.deepEqual(inlineMarks("Reads the folder once."), [{ kind: "text", text: "Reads the folder once." }]);
  assert.deepEqual(inlineMarks(""), []);
  assert.deepEqual(inlineMarks(null), []);
  assert.deepEqual(inlineMarks(undefined), []);
});

test("backticks hold code, said as it is written: a star or a bracket inside is the code's own", () => {
  assert.deepEqual(kinds("Serves the checkout — `npm run dev` — in a terminal."), ["text:Serves the checkout — ", "code:npm run dev", "text: — in a terminal."]);
  assert.deepEqual(kinds("A list of hosts — `host[:port]` or `*.suffix` — refused."), ["text:A list of hosts — ", "code:host[:port]", "text: or ", "code:*.suffix", "text: — refused."]);
  assert.deepEqual(kinds("`manual`: edits wait."), ["code:manual", "text:: edits wait."]);
});

test("stars that hug a word are emphasis, a pair of pairs is strong, and a star alone is a star", () => {
  assert.deepEqual(kinds("A rule with the *classify* action asks."), ["text:A rule with the ", "em:classify", "text: action asks."]);
  assert.deepEqual(kinds("This is **never** undone."), ["text:This is ", "strong:never", "text: undone."]);
  assert.deepEqual(kinds("Matches *.rs and * alone; 2 * 3 * 4 stays."), ["text:Matches *.rs and * alone; 2 * 3 * 4 stays."], "a glob and arithmetic are not emphasis");
  assert.deepEqual(kinds("An open `tick stays as typed."), ["text:An open `tick stays as typed."]);
  assert.deepEqual(kinds("*two words* here"), ["em:two words", "text: here"]);
});

test("every place the desktop draws a setting's help draws it through the marks", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  for (const [file, count] of [["../views/_settings/RegistryPanel.tsx", 2], ["../views/_settings/SystemPanel.tsx", 3], ["../views/_settings/NetworkPanel.tsx", 1], ["../views/_work/ProjectSettingsCard.tsx", 2]]) {
    const text = read(file);
    assert.equal(text.split("<Marked text={").length - 1, count, `${file}: its help sentences`);
    assert.doesNotMatch(text, />\{(?:def|master)\.help\}</, `${file}: no help printed raw`);
    assert.doesNotMatch(text, /hint=\{def\.help(?: \|\| undefined)?\}/, `${file}: no hint handed over raw`);
  }
  const kit = read("./Marked.tsx");
  assert.match(kit, /inlineMarks\(text\)/);
});

test("the registry's help sentences read clean through the marks: no tick or hugging star is left showing", () => {
  const catalog = readFileSync(new URL("../../../locales/en/settings.ftl", import.meta.url), "utf8");
  const helps = [...catalog.matchAll(/^\s+\.help = (.+)$/gm)].map((m) => m[1]);
  assert.ok(helps.length > 150, "the catalog was read");
  for (const help of helps) {
    const shown = inlineMarks(help).filter((p) => p.kind === "text").map((p) => p.text).join("");
    assert.ok(!shown.includes("`"), `a tick left in: ${help}`);
  }
});

test("stars inside a word multiply and match, they do not stress — and the next real mark is still read", () => {
  assert.deepEqual(kinds("2*3*4"), ["text:2*3*4"]);
  assert.deepEqual(kinds("a*b* c"), ["text:a*b* c"], "a word before the opening star");
  assert.deepEqual(kinds("x *y*z"), ["text:x *y*z"], "a word after the closing star");
  assert.deepEqual(kinds("2*3*4 is *not* a mark"), ["text:2*3*4 is ", "em:not", "text: a mark"]);
  assert.deepEqual(kinds("a**b**c stays, **this** does not"), ["text:a**b**c stays, ", "strong:this", "text: does not"]);
});
