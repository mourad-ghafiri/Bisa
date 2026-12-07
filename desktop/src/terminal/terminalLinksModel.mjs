/**
 * The links a terminal row is part of (ide/17 §The terminal), with no
 * xterm in it: a URL or a path a shell or a harness prints is one door even
 * when the row edge cuts it in two. Two ways that happens, both joined here:
 *
 * - **Soft wrap** — a shell prints a long line, xterm folds it and marks the
 *   continuation rows `wrapped`.
 * - **Hard wrap** — a harness TUI draws its own frames row by row and breaks
 *   a long token at the column edge with a real newline: the row before is
 *   full to its last column with a non-space there, and the next row starts
 *   with a non-space. A row that ends short, or a next row that begins with a
 *   space, is a line break someone meant.
 *
 * The **logical line** a row belongs to is the rows joined by those rules,
 * a bounded walk each way; `findLinks` — the app's one scanner for URLs and
 * paths — reads the joined text, and every span is mapped back to the cells
 * it covers, so xterm underlines the whole link across its rows and a click
 * on either row opens the same door.
 *
 * A row's `text` is its full width (`translateToString(false)`): the padding
 * is what says a row ended short, and a wrapped row is exactly `cols` wide.
 *
 * **A third way, never joined: a frame with a margin.** A harness that draws
 * its text inside a margin breaks a long path at its own edge and goes on
 * under the margin — the next row starts with spaces, which the rule above
 * reads, rightly, as a line break. The row alone then names a folder, or
 * nothing. Such a path keeps the link printed on its row and its hit, and
 * carries the **longer readings** (`hit.longer`): the same token read on with
 * the rows around it, their margins dropped, the longest first. They are
 * guesses — an indented row may as well begin something else — so nothing
 * here chooses one: the link handler opens the longest reading that *is a
 * file* (`linkSettleModel`), and the printed path otherwise.
 */

import { findLinks } from "../ui/linkModel.mjs";

/** How many rows each way a logical line may reach — a runaway join is worse than a cut link. */
export const MAX_JOINED_ROWS = 8;

/** How many longer readings a path a frame broke carries: enough for a path over a few rows, bounded for a click. */
export const MAX_LONGER = 6;

/** A character a path is made of: what a token cut in two ends on, and goes on with. */
const PATH_CHAR = /[A-Za-z0-9_.@+~/-]/;

/** Whether `next` continues `prev` onto its own row. */
function continues(prev, next, cols) {
  if (!prev || !next) return false;
  if (next.wrapped) return true;
  if (prev.text.length < cols) return false;
  return !/\s/.test(prev.text[cols - 1]) && next.text.length > 0 && !/\s/.test(next.text[0]);
}

/**
 * The rows that make one line with row `y`: their joined text, the first
 * row's index, and where each row starts in the text.
 * @param {(i: number) => {text: string, wrapped: boolean} | null} rowAt
 * @param {number} y a buffer row index (0-based)
 * @param {number} cols the terminal's width
 * @returns {{first: number, text: string, offsets: number[]}}
 */
export function logicalLine(rowAt, y, cols) {
  const here = rowAt(y);
  if (!here) return { first: y, text: "", offsets: [0] };
  let first = y;
  for (let up = 0; up < MAX_JOINED_ROWS; up++) {
    const above = rowAt(first - 1);
    if (!continues(above, rowAt(first), cols)) break;
    first -= 1;
  }
  let last = y;
  for (let down = 0; down < MAX_JOINED_ROWS; down++) {
    const below = rowAt(last + 1);
    if (!continues(rowAt(last), below, cols)) break;
    last += 1;
  }
  const offsets = [];
  let text = "";
  for (let i = first; i <= last; i++) {
    offsets.push(text.length);
    text += rowAt(i)?.text ?? "";
  }
  return { first, text, offsets };
}

/**
 * A logical line as a frame printed it: its text without the padding
 * (`body`), how wide its margin is (`indent`), its last row, and how far the
 * text runs on that row (`tail`).
 */
function framed(line) {
  const body = line.text.trimEnd();
  const lastRow = line.offsets.length - 1;
  return { ...line, last: line.first + lastRow, body, indent: body.length - body.trimStart().length, tail: Math.max(0, body.length - line.offsets[lastRow]) };
}

/**
 * Whether `below` may go on with the token `above` ends on, the way a frame
 * with a margin breaks one: the row above runs at least half the width — a
 * frame fills its row before it breaks — and ends on a path character, and
 * the row below starts, after its margin, with one. A guess, never a join.
 */
function mayGoOn(above, below, cols) {
  if (!above.body || !below.body) return false;
  if (above.tail < cols / 2) return false;
  return PATH_CHAR.test(above.body[above.body.length - 1]) && PATH_CHAR.test(below.body[below.indent]);
}

/** Whether a line is one unbroken token after its margin: the only kind a broken path can pass through whole. */
function oneToken(line) {
  return !/\s/.test(line.body.slice(line.indent));
}

/**
 * The lines the path at `span` may have been broken over: its own line and
 * its neighbours while one may go on with the other — upward only when the
 * path starts at its line's margin, downward only when it is what the line
 * ends on, and past a neighbour only when that neighbour is one unbroken
 * token. A bounded walk; a path in the middle of a row walks nowhere. `at`
 * is where the path's own line stands among them.
 */
function brokenOver(rowAt, own, span, cols) {
  const lines = [own];
  let at = 0;
  if (span.start === own.indent) {
    for (let up = 0; up < MAX_JOINED_ROWS; up++) {
      const top = lines[0];
      const above = framed(logicalLine(rowAt, top.first - 1, cols));
      // A walk that stopped at its cap overlaps the line it stopped in: not a neighbour.
      if (above.last !== top.first - 1 || !mayGoOn(above, top, cols)) break;
      lines.unshift(above);
      at += 1;
      if (!oneToken(above)) break;
    }
  }
  if (span.end === own.body.length) {
    for (let down = 0; down < MAX_JOINED_ROWS; down++) {
      const bottom = lines[lines.length - 1];
      const below = framed(logicalLine(rowAt, bottom.last + 1, cols));
      if (below.first !== bottom.last + 1 || !mayGoOn(bottom, below, cols)) break;
      lines.push(below);
      if (!oneToken(below)) break;
    }
  }
  return { lines, at };
}

/**
 * The longer readings of the path at `span` on the line at `at`: over every
 * run of the lines that holds that line — the longest run first — the lines
 * are read end to end as the frame would have printed them on one row (each
 * but the first without its margin), and the app's scanner says which path
 * covers the token. One that reaches past the printed path is a reading.
 */
function longerReadings({ lines, at }, span) {
  const out = [];
  // The longest first, whichever run made it: the handler takes the first that is a file.
  const longestFirst = () => out.sort((a, b) => b.raw.length - a.raw.length);
  for (let size = lines.length; size >= 2; size--) {
    for (let from = Math.max(0, at - size + 1); from <= at && from + size <= lines.length; from++) {
      if (out.length >= MAX_LONGER) return longestFirst();
      let text = "";
      let token = 0;
      for (let i = from; i < from + size; i++) {
        const margin = i === from ? 0 : lines[i].indent;
        if (i === at) token = text.length + span.start - margin;
        text += lines[i].body.slice(margin);
      }
      const read = findLinks(text).find((s) => s.kind === "path" && s.start <= token && token < s.end);
      if (!read || read.raw.length <= span.raw.length || out.some((r) => r.path === read.path)) continue;
      out.push({ path: read.path, line: read.line, col: read.col, raw: read.raw });
    }
  }
  return longestFirst();
}

/** The row (0-based, among the joined rows) holding text offset `at`. */
function rowOf(offsets, at) {
  let row = 0;
  while (row + 1 < offsets.length && offsets[row + 1] <= at) row += 1;
  return row;
}

/**
 * Every link on the logical line row `y` belongs to, each with the cells it
 * covers — xterm's 1-based `{x, y}` range, the end the link's last cell —
 * and the hit the link handler takes. A path a frame's margin may have
 * broken carries its longer readings in the hit (`longer`); the range and
 * the path stay the printed ones.
 * @param {(i: number) => {text: string, wrapped: boolean} | null} rowAt
 * @param {number} y a buffer row index (0-based)
 * @param {number} cols
 * @returns {{range: {start: {x: number, y: number}, end: {x: number, y: number}}, text: string, hit: object}[]}
 */
export function linksAt(rowAt, y, cols) {
  const line = logicalLine(rowAt, y, cols);
  const own = framed(line);
  return findLinks(line.text).map((span) => {
    const startRow = rowOf(line.offsets, span.start);
    const endRow = rowOf(line.offsets, span.end - 1);
    const range = {
      start: { x: span.start - line.offsets[startRow] + 1, y: line.first + startRow + 1 },
      end: { x: span.end - line.offsets[endRow], y: line.first + endRow + 1 },
    };
    if (span.kind === "url") return { range, text: span.raw, hit: { kind: "url", url: span.url } };
    const hit = { kind: "path", path: span.path, line: span.line, col: span.col, raw: span.raw };
    // Only a path is read longer: whether it is there is something this machine can say.
    const over = brokenOver(rowAt, own, span, cols);
    const longer = over.lines.length > 1 ? longerReadings(over, span) : [];
    return { range, text: span.raw, hit: longer.length > 0 ? { ...hit, longer } : hit };
  });
}
