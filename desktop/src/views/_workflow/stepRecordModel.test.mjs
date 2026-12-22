// What a step's output says, as a person reads it.
import test from "node:test";
import assert from "node:assert/strict";
import { outputView } from "./stepRecordModel.mjs";

test("a step's output is read as lines: a field a line, text as text, and the raw record kept behind them", () => {
  assert.equal(outputView(null), null);
  assert.equal(outputView(undefined), null);
  // Text is text, and a number or a yes/no is said as one.
  assert.deepEqual(outputView("Shipped to staging."), { text: "Shipped to staging.", lines: [], raw: null });
  assert.deepEqual(outputView(42), { text: "42", lines: [], raw: null });
  assert.deepEqual(outputView(false), { text: "false", lines: [], raw: null });
  // A record: each field a labelled line, in the order it was written; the whole of it stays one press away.
  const record = { status: "ok", attempts: 2, merged: true, note: null, files: ["a.rs", "b.rs"], meta: { by: "ci" } };
  const view = outputView(record);
  assert.deepEqual(view.lines, [
    { label: "status", value: "ok" },
    { label: "attempts", value: "2" },
    { label: "merged", value: "true" },
    { label: "note", value: "—" },
    { label: "files", value: '["a.rs","b.rs"]' },
    { label: "meta", value: '{"by":"ci"}' },
  ]);
  assert.equal(view.text, null);
  assert.equal(view.raw, JSON.stringify(record, null, 2));
  // A long nested value is cut where a line would stop being one; the raw record has it whole.
  const long = outputView({ rows: Array.from({ length: 80 }, (_, i) => i) });
  assert.equal(long.lines[0].value.length, 161);
  assert.ok(long.lines[0].value.endsWith("…"));
  assert.ok(long.raw.length > 161);
  // A list, or a record with no field, has no lines to draw: the raw text is what there is.
  assert.deepEqual(outputView([1, 2]), { text: null, lines: [], raw: "[\n  1,\n  2\n]" });
  assert.deepEqual(outputView({}), { text: null, lines: [], raw: "{}" });
});
