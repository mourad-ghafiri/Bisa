/**
 * What a step's output says, as a person reads it.
 *
 * A step's output is whatever its work wrote: a sentence, a number, or a
 * record of fields. Drawn as the journal holds it — indented JSON — it was
 * code to read. Here it becomes what the row draws: text as text, a record
 * as labelled lines in the order its fields were written, and the raw
 * record kept whole behind them for whoever wants it.
 *
 * Plain `.mjs` with a `.d.mts` beside it: what a person is shown of a
 * record is a fact, and `node --test` reaches it here.
 */

const SCALARS = new Set(["string", "number", "boolean"]);
/** How much of a nested value a line shows before it stops being a line. */
const LINE_MAX = 160;
/** A field that holds nothing. */
const NOTHING = "—";

/** A field's value on one line: a scalar as it reads, a nested value as compact JSON, cut where a line ends. */
function said(value) {
  if (value === null) return NOTHING;
  if (SCALARS.has(typeof value)) return String(value);
  const text = JSON.stringify(value);
  return text.length > LINE_MAX ? `${text.slice(0, LINE_MAX)}…` : text;
}

/**
 * The output as the row draws it, or `null` when the step produced none:
 * `text` for a sentence, a number or a yes/no; else `lines` — one per field
 * of a record, none for a list or an empty record — with `raw`, the whole
 * record as indented JSON.
 * @param {unknown} output
 */
export function outputView(output) {
  if (output === null || output === undefined) return null;
  if (SCALARS.has(typeof output)) return { text: String(output), lines: [], raw: null };
  const lines = Array.isArray(output) ? [] : Object.entries(output).map(([label, value]) => ({ label, value: said(value) }));
  return { text: null, lines, raw: JSON.stringify(output, null, 2) };
}
