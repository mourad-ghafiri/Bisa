/**
 * A link that wraps in a terminal is one door. Run with
 * `node --test desktop/src/terminal/terminalLinksModel.test.mjs`.
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";

import { MAX_JOINED_ROWS, MAX_LONGER, linksAt, logicalLine } from "./terminalLinksModel.mjs";

const COLS = 20;
/** A buffer of rows as xterm hands them: full width, padded with spaces; `wrapped` where xterm folded a line. */
const buffer = (rows) => {
  const padded = rows.map((r) => (typeof r === "string" ? { text: r, wrapped: false } : r)).map((r) => ({ ...r, text: r.text.padEnd(COLS, " ") }));
  return (i) => padded[i] ?? null;
};
/** A shell's long line, folded by xterm at `COLS`. */
const softWrap = (line) => {
  const out = [];
  for (let i = 0; i < line.length; i += COLS) out.push({ text: line.slice(i, i + COLS), wrapped: i > 0 });
  return out;
};

test("a path soft-wrapped across two rows is one link with a two-row range and its line", () => {
  const rowAt = buffer(["$ cargo build", ...softWrap("error: src/views/_wb/Center.tsx:301 boom"), ""]);
  const on1 = linksAt(rowAt, 1, COLS);
  assert.equal(on1.length, 1);
  const [link] = on1;
  assert.equal(link.text, "src/views/_wb/Center.tsx:301");
  assert.deepEqual(link.hit, { kind: "path", path: "src/views/_wb/Center.tsx", line: 301, col: null, raw: "src/views/_wb/Center.tsx:301" });
  // "error: " is 7 cells: the link starts at column 8 of row 2 (1-based) and ends on row 3.
  assert.deepEqual(link.range.start, { x: 8, y: 2 });
  assert.equal(link.range.end.y, 3);
  assert.equal(link.range.end.x, "src/views/_wb/Center.tsx:301".length - (COLS - 7), "the last cell of the link on its second row");
  assert.deepEqual(linksAt(rowAt, 2, COLS), on1, "the continuation row answers the same link");
  assert.deepEqual(linksAt(rowAt, 0, COLS), [], "the row before is its own line");
});

test("a URL wrapped the same way is one link, and the same scanner finds it", () => {
  const rowAt = buffer(softWrap("Open https://example.com/a/very/long/sign-in/path to continue"));
  const links = linksAt(rowAt, 0, COLS);
  assert.equal(links.length, 1);
  assert.deepEqual(links[0].hit, { kind: "url", url: "https://example.com/a/very/long/sign-in/path" });
  assert.deepEqual(links[0].range.start, { x: 6, y: 1 });
  assert.equal(links[0].range.end.y, 3);
});

test("a hard-wrapped row — full to its last column, the next starting with a non-space — is joined; a line break someone meant is not", () => {
  // A harness TUI broke the path at the edge with a real newline: no `wrapped` mark.
  const rowAt = buffer(["see crates/bisa-core", "/src/set.rs:12", " next"]);
  const [link] = linksAt(rowAt, 0, COLS);
  assert.equal(link.text, "crates/bisa-core/src/set.rs:12");
  assert.deepEqual(link.hit.path, "crates/bisa-core/src/set.rs");
  assert.deepEqual([link.range.start, link.range.end], [{ x: 5, y: 1 }, { x: 14, y: 2 }]);
  assert.equal(logicalLine(rowAt, 1, COLS).first, 0);
  // The row ends short: a newline the writer meant.
  const short = buffer(["see crates/bisa-cor", "e/src/set.rs", "x"]);
  assert.equal(logicalLine(short, 0, COLS).text.trimEnd(), "see crates/bisa-cor");
  // The row is full but the next starts with a space: two lines.
  const spaced = buffer(["see crates/bisa-core", " /src/set.rs"]);
  assert.equal(logicalLine(spaced, 0, COLS).first, 0);
  assert.equal(logicalLine(spaced, 1, COLS).first, 1);
  // The row is full but ends in a space (a word boundary at the edge): two lines.
  const edgeSpace = buffer(["see crates/bisa-cor ", "e/src/set.rs"]);
  assert.equal(logicalLine(edgeSpace, 1, COLS).first, 1);
});

test("a link on one row keeps a one-row range with 1-based columns, and padding invents nothing", () => {
  const rowAt = buffer(["at src/main.rs:42", "", "https://x.io ok"]);
  const [path] = linksAt(rowAt, 0, COLS);
  assert.deepEqual(path.range, { start: { x: 4, y: 1 }, end: { x: 17, y: 1 } });
  assert.deepEqual(linksAt(rowAt, 1, COLS), []);
  const [url] = linksAt(rowAt, 2, COLS);
  assert.deepEqual(url.range, { start: { x: 1, y: 3 }, end: { x: 12, y: 3 } });
  assert.equal(url.hit.kind, "url");
});

test("a link that begins on a later row of a logical line maps to that row; the walk stops at the cap", () => {
  const rowAt = buffer(softWrap("x".repeat(COLS) + "see src/lib.rs:7"));
  const [link] = linksAt(rowAt, 0, COLS);
  assert.deepEqual(link.range, { start: { x: 5, y: 2 }, end: { x: 16, y: 2 } });
  const long = buffer(softWrap("y".repeat(COLS * (MAX_JOINED_ROWS + 4))));
  const line = logicalLine(long, 0, COLS);
  assert.equal(line.offsets.length, MAX_JOINED_ROWS + 1, "the walk down is bounded");
  const fromEnd = logicalLine(long, MAX_JOINED_ROWS + 3, COLS);
  assert.equal(fromEnd.first, 3, "and so is the walk up");
  assert.deepEqual(logicalLine(buffer([]), 0, COLS), { first: 0, text: "", offsets: [0] }, "no row, no line");
});

// ---- A path a frame broke onto an indented row (ide/17 §The terminal) --------

const reading = (path, line = null, col = null, raw = path) => ({ path, line, col, raw });

test("a path a frame broke onto an indented row keeps its printed hit and carries the whole path as a longer reading — from either row", () => {
  // A harness's frame: the row full to its edge, the rest under a margin. Not one line: the next row starts with a space.
  const rowAt = buffer(["  Read /opt/notes/de", "  ep/a-file.txt", ""]);
  assert.equal(logicalLine(rowAt, 1, COLS).first, 1, "two lines, as before");
  const [first] = linksAt(rowAt, 0, COLS);
  assert.equal(first.text, "/opt/notes/de", "the link drawn is the one printed on the row");
  assert.deepEqual(first.range, { start: { x: 8, y: 1 }, end: { x: 20, y: 1 } });
  assert.deepEqual(first.hit, { kind: "path", path: "/opt/notes/de", line: null, col: null, raw: "/opt/notes/de", longer: [reading("/opt/notes/deep/a-file.txt")] });
  const [second] = linksAt(rowAt, 1, COLS);
  assert.equal(second.hit.path, "ep/a-file.txt");
  assert.deepEqual(second.hit.longer, [reading("/opt/notes/deep/a-file.txt")], "the row it goes on with reads back to where it began");
  // Cut after a slash: the row alone names a folder — the reading that names the file rides along.
  const cut = buffer(["  Read /opt/notes/d/", "  a-file.txt"]);
  assert.deepEqual(linksAt(cut, 0, COLS)[0].hit.longer, [reading("/opt/notes/d/a-file.txt")]);
  assert.deepEqual(linksAt(cut, 1, COLS)[0].hit.longer, [reading("/opt/notes/d/a-file.txt")]);
});

test("a longer reading keeps the address the path ends with, and what a sentence appends is left out", () => {
  const rowAt = buffer(["  error at src/views", "    /_wb/Center.tsx:301:7.", ""]);
  const [link] = linksAt(rowAt, 0, COLS);
  assert.equal(link.hit.path, "src/views");
  assert.deepEqual(link.hit.longer, [reading("src/views/_wb/Center.tsx", 301, 7, "src/views/_wb/Center.tsx:301:7")]);
  // A word cut before its slash is no link alone; the row below reads back to it.
  const word = buffer(["the file is under src", "  /lib/set.rs today"]);
  assert.deepEqual(linksAt(word, 0, COLS), [], "`src` alone is a word");
  assert.deepEqual(linksAt(word, 1, COLS)[0].hit.longer, [reading("src/lib/set.rs")]);
});

test("a path over three rows reads whole first, then by its nearer halves; a click on the middle row holds them all", () => {
  const rowAt = buffer(["  Read /opt/notes/de", "  ep/and/deeper/stil", "  l/x.md", "next"]);
  const [mid] = linksAt(rowAt, 1, COLS);
  assert.equal(mid.hit.path, "ep/and/deeper/stil");
  assert.deepEqual(
    mid.hit.longer.map((r) => r.path),
    ["/opt/notes/deep/and/deeper/still/x.md", "/opt/notes/deep/and/deeper/stil", "ep/and/deeper/still/x.md"],
    "the longest first",
  );
  assert.deepEqual(linksAt(rowAt, 0, COLS)[0].hit.longer.map((r) => r.path), ["/opt/notes/deep/and/deeper/still/x.md", "/opt/notes/deep/and/deeper/stil"]);
  assert.deepEqual(linksAt(rowAt, 2, COLS)[0].hit.longer.map((r) => r.path), ["/opt/notes/deep/and/deeper/still/x.md", "ep/and/deeper/still/x.md"]);
  assert.equal(linksAt(rowAt, 3, COLS).length, 0);
});

test("a line break someone meant makes no longer reading: a short row, a row that ends a sentence, a next row that starts another thing", () => {
  const none = (rows, y = 0) => assert.equal(linksAt(buffer(rows), y, COLS)[0].hit.longer, undefined, JSON.stringify(rows));
  // A list of paths, each on its own short row.
  none(["src/a.rs", "src/b.rs"]);
  none([" src/a.rs", " src/b.rs"], 1);
  // The row ends short of half the width: nobody's frame broke it there.
  none(["see src/a", "  b.rs"]);
  // The path is not what the row ends on.
  none(["open src/set.rs now ", "  and/then.rs"]);
  none(["  --> src/main.rs:42", "   |"]);
  // A path in the middle of a paragraph: the rows around it are full and go on, and it is none of their business.
  const prose = ["  the build wrote it", "  to src/set.rs and", "  then ran the test"];
  none(prose, 1);
  const counted = (read) => {
    let asked = 0;
    const rowAt = buffer(prose);
    read((i) => ((asked += 1), rowAt(i)));
    return asked;
  };
  assert.equal(
    counted((rowAt) => linksAt(rowAt, 1, COLS)),
    counted((rowAt) => logicalLine(rowAt, 1, COLS)),
    "a path mid-row reads its own line and not one row more",
  );
  // Nothing below, nothing above.
  none(["  Read /opt/notes/de"]);
  // The row below is empty.
  none(["  Read /opt/notes/de", "", "  ep/a-file.txt"]);
  // A URL is never read longer: nothing on this machine can say whether it is there.
  const url = linksAt(buffer(["at https://x.io/docs", "  /more/of/it"]), 0, COLS)[0];
  assert.deepEqual(url.hit, { kind: "url", url: "https://x.io/docs" });
});

test("a longer reading is a guess the click judges: an unrelated row below still leaves the printed path the hit, and the guesses are bounded", () => {
  // Full to the edge, then an indented word that only looks like more of it.
  const rowAt = buffer(["wrote src/lib/set.rs", "  and then it ran"]);
  const [link] = linksAt(rowAt, 0, COLS);
  assert.equal(link.hit.path, "src/lib/set.rs", "what was printed is what the hit names");
  assert.deepEqual(link.hit.longer, [reading("src/lib/set.rsand")], "the guess rides along for whoever can say whether it is there");
  // A soft-wrapped path that a frame also broke: the logical line is the unit.
  const folded = buffer([...softWrap("x".repeat(COLS) + "  Read /opt/notes/de"), "  ep/a-file.txt"]);
  assert.deepEqual(linksAt(folded, 1, COLS)[0].hit.longer, [reading("/opt/notes/deep/a-file.txt")]);
  assert.deepEqual(linksAt(folded, 0, COLS), linksAt(folded, 1, COLS), "either row of the folded line answers the same");
  // Many rows: never more than the cap.
  const rows = ["  Read /opt/notes/aa"];
  for (let i = 0; i < 12; i += 1) rows.push(`  ${String.fromCharCode(98 + i).repeat(17)}/`);
  rows.push("  z.md");
  const many = linksAt(buffer(rows), 6, COLS)[0].hit.longer;
  assert.ok(many.length <= MAX_LONGER && many.length > 0);
  assert.equal(new Set(many.map((r) => r.path)).size, many.length, "each reading once");
  assert.ok(many.every((r, i) => i === 0 || r.raw.length <= many[i - 1].raw.length), "the longest first");
});

test("the walk goes past a neighbour only when it is one unbroken token: the paragraph around a broken path is never read", () => {
  // A broken path in the middle of a framed paragraph: full rows above and below that each could, by their edges alone, go on.
  const rows = ["  alpha beta gamma d", "  elta epsilon zeta", "  Read /opt/notes/de", "  ep/a-file.txt", "  and then the build", "  ran the tests and", "  wrote it all down", "  for the next step"];
  const read = new Set();
  const rowAt = buffer(rows);
  const [link] = linksAt((i) => (read.add(i), rowAt(i)), 3, COLS);
  assert.equal(link.hit.path, "ep/a-file.txt");
  assert.ok(link.hit.longer.some((r) => r.path === "/opt/notes/deep/a-file.txt"), "the row above began it");
  // Row 2 holds other words before the path and row 4 other words after: neither is passed through.
  assert.deepEqual([Math.min(...read), Math.max(...read)], [1, 5], "one line each way and the row beside each, read for its wrap");
  assert.ok(link.hit.longer.every((r) => !r.path.includes("alpha") && !r.path.includes("ran")), "no reading reaches into the paragraph");
});
