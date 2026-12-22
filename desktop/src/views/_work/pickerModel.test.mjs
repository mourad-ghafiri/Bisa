import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chipAfter, rowStep, searchName, searchWords } from "./pickerModel.mjs";

test("the picker's search is named for what it offers, and its name is the words a person sees", () => {
  assert.equal(searchWords(["agent", "human", "team"]), "Search agents, people and teams");
  assert.equal(searchWords(["agent", "human"]), "Search agents and people");
  assert.equal(searchWords(["agent", "team"]), "Search agents and teams");
  assert.equal(searchWords(["agent"]), "Search agents");
  // Order is not the caller's to get right.
  assert.equal(searchWords(["team", "agent"]), "Search agents and teams");
  // A mix nothing offers today is still never named for a kind it does not hold.
  assert.equal(searchWords(["human"]), "Search");
  assert.equal(searchWords([]), "Search");
  // A caller's own placeholder is the name, less its ellipsis; none given, the kinds say it.
  assert.equal(searchName(["agent", "human"], "Search agents and people…"), "Search agents and people");
  assert.equal(searchName(["agent", "human"], "Search who does the work..."), "Search who does the work");
  assert.equal(searchName(["agent"], undefined), "Search agents");
});

test("focus after a removal goes to the chip that took its place, and to the search when none is left", () => {
  const keys = ["agent:a", "agent:b", "human:c"];
  assert.equal(chipAfter(keys, "agent:a"), "agent:b");
  assert.equal(chipAfter(keys, "agent:b"), "human:c");
  // The last one: the one before it.
  assert.equal(chipAfter(keys, "human:c"), "agent:b");
  assert.equal(chipAfter(["agent:a"], "agent:a"), null);
  assert.equal(chipAfter(keys, "agent:gone"), null);
});

test("the arrows walk the rows: down stops at the last, up from the first goes back to the search", () => {
  assert.equal(rowStep(0, 1, 3), 1);
  assert.equal(rowStep(2, 1, 3), 2);
  assert.equal(rowStep(1, -1, 3), 0);
  assert.equal(rowStep(0, -1, 3), -1);
  // Focus is not on a row (it sat on the list's edge): down enters at the first.
  assert.equal(rowStep(-1, 1, 3), 0);
  assert.equal(rowStep(-1, -1, 3), -1);
  assert.equal(rowStep(0, 1, 0), -1);
});

test("the picker draws those rules: one Tab stop for the list, a chip's Remove a full target, focus never dropped", () => {
  const picker = readFileSync(new URL("./AssigneePicker.tsx", import.meta.url), "utf8");
  assert.ok(picker.includes("aria-label={searchName(kinds, placeholder)}"));
  assert.ok(picker.includes("placeholder={placeholder ?? `${searchWords(kinds)}…`}"));
  assert.ok(picker.includes("tabStop={o.key === first}"));
  assert.ok(picker.includes("after.current = chipAfter(value, key) ?? SEARCH;"));
  assert.ok(picker.includes('className="anim inline-flex h-5 w-5 items-center justify-center rounded-full text-text-dim hover:bg-surface hover:text-danger disabled:opacity-45"'));
  const row = readFileSync(new URL("../../ui/AgentPicker.tsx", import.meta.url), "utf8");
  assert.ok(row.includes("tabIndex={standalone && tabStop ? undefined : -1}"));
});
