import { strict as assert } from "node:assert";
import { test } from "node:test";
import { holdsGatePolicy, isBlocked, usageTitle } from "./usageModel.mjs";

test("a delete something still points at is not asked as a question: the dialog says the record is in use", () => {
  const refs = [{ kind: "team", id: "delivery", label: "Delivery" }];
  assert.equal(isBlocked(refs), true);
  assert.equal(isBlocked([]), false);
  // Not answered yet, or the check failed: nothing is known to block.
  assert.equal(isBlocked(null), false);
  assert.equal(usageTitle("Delete Developer?", "Developer", refs), "Developer is in use");
  assert.equal(usageTitle("Delete Developer?", "Developer", []), "Delete Developer?");
  assert.equal(usageTitle("Delete Developer?", "Developer", null), "Delete Developer?");
});

test("the note about a gate policy is said only when a gate policy is among the holders", () => {
  assert.equal(holdsGatePolicy([{ kind: "team" }, { kind: "governance" }]), true);
  assert.equal(holdsGatePolicy([{ kind: "team" }]), false);
  assert.equal(holdsGatePolicy([]), false);
  assert.equal(holdsGatePolicy(null), false);
});
