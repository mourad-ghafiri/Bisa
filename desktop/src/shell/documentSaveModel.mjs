/**
 * Where a document's save stands, for the two editors that save by
 * themselves — a note and a drawing.
 *
 * One small state, read three ways: the header says it in a word or two,
 * the Save button says why it cannot be pressed, and the sentence that
 * explains either is the banner's, under the header, where it has the
 * width. A sentence in the header took the title to nothing and could push
 * the window's own controls out of it.
 */

/**
 * The state, the heaviest first. A failure counts only while something is
 * unsaved: one that left nothing unsaved — a delete, a rename, a re-read —
 * is the banner's to say, and what was written is saved.
 * @param {{gone?: boolean, conflict?: boolean, error?: boolean, saving?: boolean, dirty?: boolean}} s
 * @returns {"gone" | "conflict" | "saving" | "failed" | "unsaved" | "saved"}
 */
export function saveState({ gone = false, conflict = false, error = false, saving = false, dirty = false }) {
  if (gone) return "gone";
  if (conflict) return "conflict";
  if (saving) return "saving";
  if (dirty) return error ? "failed" : "unsaved";
  return "saved";
}

/** The ink a state is said in: a conflict and a failed save are the two a person has to act on. @param {string} state */
export function saveStateTone(state) {
  return state === "conflict" || state === "failed" ? "danger" : "dim";
}

/**
 * Why Save cannot be pressed in a state — the state itself, for the words —
 * or null when a press would write something.
 * @param {"gone" | "conflict" | "saving" | "failed" | "unsaved" | "saved"} state
 * @returns {"gone" | "conflict" | "saving" | "saved" | null}
 */
export function saveHeld(state) {
  return state === "unsaved" || state === "failed" ? null : state;
}
