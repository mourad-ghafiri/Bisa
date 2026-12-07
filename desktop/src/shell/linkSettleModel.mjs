/**
 * Which reading of a clicked path is taken, and who is asked about it
 * (ide/17 §The handler) — the step between the resolver (`ui/linkModel`),
 * which says where a path points from what the desktop already holds, and
 * the card (`linkCardModel`), which offers only what will work.
 *
 * **Who vouches for what.** The index vouches for a path it lists. A path
 * under a root that the index does not list is the node's to confirm — the
 * listing of its folder, one GET — as it always was for a relative guess. A
 * path outside every root is the shell's to look at (`look_at_paths`): what
 * is there — a file, a folder, something else, nothing — and the absolute
 * path it names, `~` read from the person's home. One batched look for a
 * click, never a scan.
 *
 * **A path with longer readings** (`hit.longer` — a terminal's path a
 * frame's margin broke, `terminalLinksModel`) is settled the longest first:
 * the first reading that *is a file* is taken. Being there is the judge, so
 * a wrong join opens nothing; a reading nobody could judge is not taken on
 * faith. With none, the path as printed settles exactly as a path with one
 * reading does.
 *
 * The two doors are handed in (`look`, `confirm`), so this is facts and
 * order with no shell and no node of its own. Plain `.mjs`, so `node --test`
 * reads it.
 */

import { resolveLink } from "../ui/linkModel.mjs";

/** How many readings of one click are settled: the printed path and its longer ones — never more than the shell looks at in one call. */
export const MAX_READINGS = 8;

/** What the shell may say a path is. */
const SEEN = new Set(["file", "folder", "other", "missing"]);

/** One reading as the resolver takes it. */
function asReading(r) {
  return { path: r.path, line: r.line ?? null, col: r.col ?? null, raw: typeof r.raw === "string" ? r.raw : r.path };
}

/**
 * The readings of a hit: its longer ones as they came — the longest first —
 * then the path as printed, each once, at most `MAX_READINGS`.
 * @param {{path: string, line?: number | null, col?: number | null, raw?: string, longer?: unknown}} hit
 * @returns {{path: string, line: number | null, col: number | null, raw: string}[]}
 */
export function readingsOf(hit) {
  const printed = asReading(hit);
  const longer = [];
  for (const r of Array.isArray(hit.longer) ? hit.longer : []) {
    if (longer.length >= MAX_READINGS - 1) break;
    if (!r || typeof r.path !== "string" || r.path === printed.path || longer.some((l) => l.path === r.path)) continue;
    longer.push(asReading(r));
  }
  return [...longer, printed];
}

/** An `outside` answer with what the shell saw: the kind, and the absolute path it names. An answer that is none leaves it as it was. */
function seenOutside(res, looked) {
  if (!looked || typeof looked.path !== "string" || !SEEN.has(looked.kind)) return res;
  return { ...res, absolute: looked.path, seen: looked.kind };
}

/** Every `outside` answer looked at, in one call. A shell that is not there, or did not answer, leaves them as they were. */
async function lookedAt(resolved, look) {
  const outside = resolved.flatMap((res, i) => (res.kind === "outside" ? [i] : []));
  if (outside.length === 0) return resolved;
  let answers = null;
  try {
    answers = await look(outside.map((i) => resolved[i].absolute));
  } catch {
    answers = null;
  }
  if (!Array.isArray(answers)) return resolved;
  const out = [...resolved];
  outside.forEach((i, k) => {
    out[i] = seenOutside(resolved[i], answers[k]);
  });
  return out;
}

/** The node asked about a guess; one that does not answer vouches for nothing. */
async function asked(confirm, unlisted) {
  try {
    return await confirm(unlisted);
  } catch {
    return { kind: "unknown", raw: unlisted.raw };
  }
}

/** A document under a root as the guess the node is asked about. */
function asGuess(doc, raw) {
  return { kind: "unlisted", doc, raw };
}

/**
 * A longer reading's answer once somebody vouched for it: the index's word
 * stands; a guess, or a document the index does not list, is the node's.
 */
async function vouched(reading, res, confirm) {
  if (res.kind === "unlisted") return asked(confirm, res);
  if (res.kind === "doc" && !res.indexed) return asked(confirm, asGuess(res, reading.raw));
  return res;
}

/** Whether an answer is a file that will open: a document, a choice with one among it, a file outside the shell saw. */
function opensAsFile(res) {
  if (res.kind === "doc") return true;
  if (res.kind === "choice") return res.candidates.some((c) => c.kind === "doc");
  return res.kind === "outside" && res.seen === "file";
}

/**
 * The path as printed, settled: a guess is the node's to confirm; a document
 * under a root that the index does not list is asked about too — an absolute
 * path names its place, so only its kind is in question: a folder is said as
 * one, and anything else (the listing does not name it — a listing cut short
 * proves nothing — or the node did not answer) stays the document it was.
 */
async function printedAnswer(reading, res, confirm) {
  if (res.kind === "unlisted") return asked(confirm, res);
  if (res.kind === "doc" && !res.indexed) {
    const said = await asked(confirm, asGuess(res, reading.raw));
    return said.kind === "dir" ? said : res;
  }
  return res;
}

/**
 * Settle a clicked path: the reading taken, and where it points.
 * @param {{path: string, line?: number | null, col?: number | null, raw?: string, longer?: unknown}} hit
 * @param {readonly import("../ui/linkModel.d.mts").LinkRoot[]} roots
 * @param {{from?: string | null, look: (paths: string[]) => Promise<unknown>, confirm: (unlisted: import("../ui/linkModel.d.mts").UnlistedResolution) => Promise<import("../ui/linkModel.d.mts").LinkResolution>}} doors
 *   `from`: where the surface stands; `look`: the shell's look at absolute paths, answered in order (null with no shell); `confirm`: the node's word on a guess
 * @returns {Promise<{hit: {path: string, line: number | null, col: number | null, raw: string}, res: import("../ui/linkModel.d.mts").LinkResolution}>}
 */
export async function settleLink(hit, roots, { from = null, look, confirm }) {
  const readings = readingsOf(hit);
  const resolved = await lookedAt(
    readings.map((r) => resolveLink(r, roots, { from })),
    look,
  );
  const last = readings.length - 1;
  for (let i = 0; i < last; i += 1) {
    const res = await vouched(readings[i], resolved[i], confirm);
    if (opensAsFile(res)) return { hit: readings[i], res };
  }
  return { hit: readings[last], res: await printedAnswer(readings[last], resolved[last], confirm) };
}
