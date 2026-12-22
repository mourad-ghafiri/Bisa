/**
 * What a typed setting commits, decided where `node --test` can reach it.
 *
 * A registry row writes to the node, and a write per keystroke is a write of
 * every half-typed value: "h", "ht", "htt"… for a URL, "1" before "12" for a
 * number, and a field that greys out under its own write loses the caret
 * between letters. So a text, number or secret setting keeps a draft — the
 * string in the box — and commits it on blur or Enter; this is the one rule
 * that turns the draft into the value written, or into nothing at all.
 *
 * Integers are the kit's `NumberInput` (`ui/numberInputModel.mjs`); this
 * covers the decimals and the text a `NumberInput` cannot.
 */

/** How long the quiet *Saved* beside a row stays after a write lands. */
export const SAVED_NOTE_MS = 2000;

/** The box's text for a value: blank for none, the value's own spelling otherwise. */
export function draftOf(value) {
  return value === null || value === undefined ? "" : String(value);
}

/**
 * The value a draft commits, or `undefined` when it commits nothing — the
 * draft says what is already there, or a number box holds no number (a blank
 * or a word put the value back rather than writing 0). A number is held to
 * the kind's `[min, max]`; an integer kind drops a decimal, never rounds it.
 *
 * @param {{ type: string, min?: number, max?: number }} kind
 * @param {string} draft
 * @param {unknown} current
 */
export function committedValue(kind, draft, current) {
  const text = String(draft ?? "");
  if (kind.type === "integer" || kind.type === "number") {
    const trimmed = text.trim();
    if (trimmed === "") return undefined;
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return undefined;
    const whole = kind.type === "integer" ? Math.trunc(n) : n;
    const held = Math.max(kind.min ?? -Infinity, Math.min(kind.max ?? Infinity, whole));
    return held === current ? undefined : held;
  }
  return text === draftOf(current) ? undefined : text;
}

// ---------------------------------------------------------------------------
// JSON in a box (a structured setting: `keymap.overrides`, `lsp.servers`)
// ---------------------------------------------------------------------------

/** The value as the JSON two writers agree on: the comparison a write hangs on. */
function canonical(value) {
  return JSON.stringify(value ?? {});
}

/** The box's text for a structured value: its JSON, indented; an empty object for none. */
export function structuredDraftOf(value) {
  return JSON.stringify(value ?? {}, null, 2);
}

/** What a text parses to, or `undefined` when it is not JSON. */
function parsed(text) {
  try {
    return { value: JSON.parse(text) };
  } catch {
    return undefined;
  }
}

/**
 * The box after its value moved. A box nobody typed in (`text === seed`) is
 * the value's, and follows it — a chord recorded in the Keymap's table, a
 * row's own Reset, another window's write. So is one whose text already says
 * the new value: the write it made has landed, and the next writer is
 * followed again. A draft in progress is never taken away.
 * @param {string} text what the box holds
 * @param {string} seed the text the box was last given from its value
 * @param {unknown} value the value now
 * @returns {{ text: string, seed: string }}
 */
export function structuredFollow(text, seed, value) {
  const fresh = structuredDraftOf(value);
  if (text === seed) return { text: fresh, seed: fresh };
  const typed = parsed(text);
  if (typed && canonical(typed.value) === canonical(value)) return { text: fresh, seed: fresh };
  return { text, seed };
}

/**
 * What leaving the box commits. Nothing when nobody typed in it — a blur is
 * not an edit, and its text may be older than the value: written back, it
 * would undo whatever moved the value. Nothing when what was typed is what
 * is there. Refused in place when it does not parse.
 * @param {string} text
 * @param {string} seed
 * @param {unknown} value
 * @returns {{ kind: "none" } | { kind: "bad" } | { kind: "write", value: unknown }}
 */
export function structuredCommit(text, seed, value) {
  if (text === seed) return { kind: "none" };
  const typed = parsed(text);
  if (!typed) return { kind: "bad" };
  if (canonical(typed.value) === canonical(value)) return { kind: "none" };
  return { kind: "write", value: typed.value };
}
