/**
 * Which reading of a clicked path is taken, and who is asked (ide/17 §The
 * handler). Run with
 * `node --test --import ./src/i18n/preload.mjs src/shell/linkSettleModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { MAX_READINGS, readingsOf, settleLink } from "./linkSettleModel.mjs";

const root = (id, path, paths, label = id) => ({ scope: "workstream", id, root: path, label, paths });
const APP = root("w1", "/Users/me/app", ["README.md", "src/a.rs", "src/lib/b.rs", "docs/guide/intro.md"], "App");
const SITE = root("w2", "/Users/me/site", ["README.md", "docs/index.md"], "Site");
const reading = (path, line = null, col = null, raw = path) => ({ path, line, col, raw });
const hit = (path, longer, line = null, col = null) => ({ kind: "path", path, line, col, raw: path, ...(longer ? { longer } : {}) });

/** A machine: what is at each absolute path, with `~` read from a home; every call kept. */
function machine(disk, home = "/Users/me") {
  const calls = [];
  const look = async (paths) => {
    calls.push(paths);
    return paths.map((given) => {
      const path = given === "~" ? home : given.startsWith("~/") ? `${home}/${given.slice(2)}` : given;
      return path.startsWith("/") ? { path, kind: disk[path] ?? "missing" } : { path: given, kind: "missing" };
    });
  };
  return { look, calls };
}
/** A node: the folders it can list, by `root:folder`; every guess it was asked about kept. */
function node(listings) {
  const asked = [];
  const confirm = async (unlisted) => {
    asked.push(`${unlisted.doc.id}:${unlisted.doc.path}`);
    const parent = unlisted.doc.path.includes("/") ? unlisted.doc.path.slice(0, unlisted.doc.path.lastIndexOf("/")) : "";
    const entries = listings[`${unlisted.doc.id}:${parent}`];
    if (!entries) return { kind: "unknown", raw: unlisted.raw };
    const entry = entries.find((e) => e.path === unlisted.doc.path);
    return entry ? { ...unlisted.doc, kind: entry.dir ? "dir" : "doc", indexed: false } : { kind: "unknown", raw: unlisted.raw };
  };
  return { confirm, asked };
}
const NOBODY = { look: async () => null, confirm: async (u) => ({ kind: "unknown", raw: u.raw }) };

test("the readings of a hit are its longer ones, the longest first, then the path as printed — bounded, and only what is a reading", () => {
  assert.deepEqual(readingsOf(hit("src/a.rs", undefined, 4, 2)), [reading("src/a.rs", 4, 2)]);
  assert.deepEqual(
    readingsOf(hit("/opt/notes/de", [reading("/opt/notes/deep/a.txt"), reading("/opt/notes/deep")])),
    [reading("/opt/notes/deep/a.txt"), reading("/opt/notes/deep"), reading("/opt/notes/de")],
  );
  // What is no reading is dropped: a thing with no path, the printed path again, the same reading twice.
  const odd = readingsOf(hit("a/b", [null, { path: 7 }, reading("a/b"), reading("a/b/c"), reading("a/b/c"), { path: "a/b/d" }]));
  assert.deepEqual(odd, [reading("a/b/c"), { path: "a/b/d", line: null, col: null, raw: "a/b/d" }, reading("a/b")]);
  const many = readingsOf(hit("p", Array.from({ length: 40 }, (_, i) => reading(`p/${i}`))));
  assert.equal(many.length, MAX_READINGS);
  assert.deepEqual(many.at(-1), reading("p"), "the printed path is always among them");
  assert.deepEqual(readingsOf({ path: "x.rs" }), [reading("x.rs")], "a hit with no address and no raw is still a reading");
  assert.deepEqual(readingsOf(hit("x.rs", "not a list")), [reading("x.rs")]);
});

test("a path with one reading settles as it always did: the index's word needs nobody, a guess is the node's to confirm", async () => {
  const n = node({ "w1:target": [{ path: "target/out.log", dir: false }, { path: "target/debug", dir: true }] });
  const m = machine({});
  const listed = await settleLink(hit("src/a.rs", undefined, 42, 7), [APP], { ...n, ...m });
  assert.deepEqual(listed.hit, reading("src/a.rs", 42, 7));
  assert.deepEqual([listed.res.kind, listed.res.path, listed.res.line, listed.res.indexed], ["doc", "src/a.rs", 42, true]);
  assert.deepEqual([n.asked, m.calls], [[], []], "nobody was asked");
  // An ignored file the index skips: the node's listing names it.
  const ignored = await settleLink(hit("target/out.log"), [APP], { ...n, ...m });
  assert.deepEqual([ignored.res.kind, ignored.res.path, ignored.res.indexed], ["doc", "target/out.log", false]);
  // A word that merely looks like a path: nothing the desktop can vouch for.
  const word = await settleLink(hit("and/or"), [APP], { ...n, ...m });
  assert.deepEqual(word.res, { kind: "unknown", raw: "and/or" });
  assert.deepEqual(n.asked, ["w1:target/out.log", "w1:and/or"]);
  // Where the shell stands is read first, as before.
  const stood = await settleLink(hit("b.rs"), [APP], { ...n, ...m, from: "/Users/me/app/src/lib" });
  assert.equal(stood.res.path, "src/lib/b.rs");
  // A folder of the checkout, the checkout itself, several checkouts: each as the resolver says.
  assert.equal((await settleLink(hit("docs/guide/"), [APP], { ...n, ...m })).res.kind, "dir");
  assert.deepEqual([(await settleLink(hit("/Users/me/app"), [APP], { ...n, ...m })).res.path], [""]);
  assert.equal((await settleLink(hit("README.md"), [APP, SITE], { ...n, ...m })).res.kind, "choice");
  assert.deepEqual(m.calls, [], "the shell is never asked about a path of a checkout");
});

test("a path outside every checkout is looked at by the shell: what it is, and the absolute path it names", async () => {
  const m = machine({ "/opt/notes/readme.txt": "file", "/opt/notes": "folder", "/Users/me/Documents/todo.md": "file", "/var/run/x.sock": "other" });
  const file = await settleLink(hit("/opt/notes/readme.txt", undefined, 3, 1), [APP], { ...NOBODY, ...m });
  assert.deepEqual(file.res, { kind: "outside", absolute: "/opt/notes/readme.txt", line: 3, col: 1, seen: "file" });
  assert.equal((await settleLink(hit("/opt/notes/"), [APP], { ...NOBODY, ...m })).res.seen, "folder");
  assert.equal((await settleLink(hit("/var/run/x.sock"), [APP], { ...NOBODY, ...m })).res.seen, "other");
  assert.deepEqual((await settleLink(hit("/opt/notes/gone.txt"), [APP], { ...NOBODY, ...m })).res, { kind: "outside", absolute: "/opt/notes/gone.txt", line: null, col: null, seen: "missing" });
  // `~` is the shell's to read: the answer names the absolute path, so an open and a reveal both work.
  const home = await settleLink(hit("~/Documents/todo.md"), [APP], { ...NOBODY, ...m });
  assert.deepEqual(home.res, { kind: "outside", absolute: "/Users/me/Documents/todo.md", line: null, col: null, seen: "file" });
  assert.deepEqual(home.hit, reading("~/Documents/todo.md"), "the hit stays the path as printed");
  // A relative path that says where it starts, read from where the shell stands, outside every root.
  const climbed = await settleLink(hit("../../../opt/notes/readme.txt"), [APP], { ...NOBODY, ...m, from: "/Users/me/x" });
  assert.deepEqual([climbed.res.absolute, climbed.res.seen], ["/opt/notes/readme.txt", "file"]);
  assert.ok(m.calls.every((paths) => paths.length === 1), "one path, one look");
});

test("with no shell to look — a browser, a shell that did not answer or answered nonsense — an outside path stays as it was offered before", async () => {
  const before = { kind: "outside", absolute: "/opt/notes/readme.txt", line: null, col: null };
  const asked = async (look) => (await settleLink(hit("/opt/notes/readme.txt"), [APP], { ...NOBODY, look })).res;
  assert.deepEqual(await asked(async () => null), before);
  assert.deepEqual(await asked(async () => { throw new Error("no shell"); }), before);
  assert.deepEqual(await asked(async () => "nonsense"), before);
  assert.deepEqual(await asked(async () => []), before, "an answer that is too short says nothing of this path");
  assert.deepEqual(await asked(async () => [{ path: "/opt/notes/readme.txt", kind: "symlink" }]), before, "a kind nobody defined is no answer");
  assert.deepEqual(await asked(async () => [{ kind: "file" }]), before);
  assert.deepEqual(await asked(async () => [null]), before);
});

test("a path a frame broke: the longest reading that is a file is taken — outside, by the shell's look, in one call", async () => {
  const m = machine({ "/opt/notes/deep": "folder", "/opt/notes/deep/a-file.txt": "file" });
  // The row alone names a folder; the reading that goes on names the file.
  const whole = await settleLink(hit("/opt/notes/deep/", [reading("/opt/notes/deep/a-file.txt")]), [APP], { ...NOBODY, ...m });
  assert.deepEqual(whole.hit, reading("/opt/notes/deep/a-file.txt"), "the card names the path it will open");
  assert.deepEqual(whole.res, { kind: "outside", absolute: "/opt/notes/deep/a-file.txt", line: null, col: null, seen: "file" });
  assert.deepEqual(m.calls, [["/opt/notes/deep/a-file.txt", "/opt/notes/deep"]], "every reading in one look");
  // The longer reading keeps its own address.
  const at = await settleLink(hit("/opt/notes/de", [reading("/opt/notes/deep/a-file.txt", 12, 3, "/opt/notes/deep/a-file.txt:12:3")]), [APP], { ...NOBODY, ...m });
  assert.deepEqual([at.res.line, at.res.col, at.hit.raw], [12, 3, "/opt/notes/deep/a-file.txt:12:3"]);
});

test("a longer reading is a guess: one that is not a file is never taken, and the printed path settles as if it were alone", async () => {
  const m = machine({ "/opt/notes": "folder", "/opt/notes/readme.txt": "file", "/opt/notes/readme.txtand": "folder" });
  // An unrelated row below: the guess names nothing.
  const kept = await settleLink(hit("/opt/notes/readme.txt", [reading("/opt/notes/readme.txtthen")]), [APP], { ...NOBODY, ...m });
  assert.deepEqual(kept.hit, reading("/opt/notes/readme.txt"));
  assert.equal(kept.res.seen, "file");
  // A guess that names a folder is not a file either.
  const folder = await settleLink(hit("/opt/notes/readme.txt", [reading("/opt/notes/readme.txtand")]), [APP], { ...NOBODY, ...m });
  assert.deepEqual([folder.hit.path, folder.res.seen], ["/opt/notes/readme.txt", "file"]);
  // Nothing is a file: the printed path is said as what it is.
  const none = await settleLink(hit("/opt/notes", [reading("/opt/notes/gone.txt")]), [APP], { ...NOBODY, ...m });
  assert.deepEqual([none.hit.path, none.res.seen], ["/opt/notes", "folder"]);
  // With no shell to judge it, a guess outside is not taken on faith.
  const blind = await settleLink(hit("/opt/notes", [reading("/opt/notes/readme.txt")]), [APP], NOBODY);
  assert.deepEqual(blind.res, { kind: "outside", absolute: "/opt/notes", line: null, col: null });
});

test("a broken path of the checkout: the index vouches for a longer reading, else the node's listing — and a document the index skips is asked before it is taken", async () => {
  const n = node({ "w1:target/debug": [{ path: "target/debug/out.log", dir: false }, { path: "target/debug/deps", dir: true }] });
  const m = machine({});
  // The index lists the whole path: nobody is asked.
  const indexed = await settleLink(hit("docs/guide/", [reading("docs/guide/intro.md")]), [APP], { ...n, ...m });
  assert.deepEqual([indexed.hit.path, indexed.res.kind, indexed.res.path], ["docs/guide/intro.md", "doc", "docs/guide/intro.md"]);
  assert.deepEqual(n.asked, []);
  // An ignored file, relative: the listing confirms the guess.
  const guess = await settleLink(hit("target/debug/", [reading("target/debug/out.log", 9)]), [APP], { ...n, ...m });
  assert.deepEqual([guess.hit.path, guess.res.kind, guess.res.path, guess.res.line], ["target/debug/out.log", "doc", "target/debug/out.log", 9]);
  // The same file by its absolute path: under the root, not in its index — asked, not assumed.
  n.asked.length = 0;
  const absolute = await settleLink(hit("/Users/me/app/target/debug/", [reading("/Users/me/app/target/debug/out.log")]), [APP], { ...n, ...m });
  assert.deepEqual([absolute.hit.path, absolute.res.kind, absolute.res.path, absolute.res.indexed], ["/Users/me/app/target/debug/out.log", "doc", "target/debug/out.log", false]);
  assert.deepEqual(n.asked, ["w1:target/debug/out.log"]);
  // A wrong join under the root would resolve as a document nobody lists: the node does not name it, so it is not taken.
  n.asked.length = 0;
  const wrong = await settleLink(hit("/Users/me/app/src/a.rs", [reading("/Users/me/app/src/a.rsand")]), [APP], { ...n, ...m });
  assert.deepEqual([wrong.hit.path, wrong.res.kind, wrong.res.path], ["/Users/me/app/src/a.rs", "doc", "src/a.rs"]);
  assert.deepEqual(n.asked, ["w1:src/a.rsand"]);
  // A longer reading that is a folder of the checkout is not a file.
  const dir = await settleLink(hit("target/de", [reading("target/debug/deps")]), [APP], { ...n, ...m });
  assert.deepEqual([dir.hit.path, dir.res.kind], ["target/de", "unknown"]);
  // Several checkouts hold the longer reading: a choice with a file among it is taken.
  const choice = await settleLink(hit("READ", [reading("README.md")]), [APP, SITE], { ...n, ...m });
  assert.deepEqual([choice.hit.path, choice.res.kind, choice.res.candidates.length], ["README.md", "choice", 2]);
  // …and a choice of folders is not.
  const folders = await settleLink(hit("do", [reading("docs")]), [APP, SITE], { ...n, ...m });
  assert.deepEqual([folders.hit.path, folders.res.kind], ["do", "unknown"]);
  assert.deepEqual(m.calls, [], "the shell is never asked about a path of a checkout");
});

test("the readings are tried the longest first, and the asking stops at the first that is a file", async () => {
  const n = node({ "w1:target": [{ path: "target/a", dir: true }], "w1:target/a": [{ path: "target/a/b.log", dir: false }, { path: "target/a/b.logx", dir: false }] });
  const longest = await settleLink(hit("target/", [reading("target/a/b.logx"), reading("target/a/b.log"), reading("target/a")]), [APP], { ...n, look: NOBODY.look });
  assert.equal(longest.hit.path, "target/a/b.logx");
  assert.deepEqual(n.asked, ["w1:target/a/b.logx"], "the shorter guesses were never asked about");
  n.asked.length = 0;
  const second = await settleLink(hit("target/", [reading("target/a/zzz"), reading("target/a/b.log"), reading("target/a")]), [APP], { ...n, look: NOBODY.look });
  assert.equal(second.hit.path, "target/a/b.log");
  assert.deepEqual(n.asked, ["w1:target/a/zzz", "w1:target/a/b.log"]);
});

test("the printed path under a root that its index does not list: the node says when it is a folder, and it stays the document it was otherwise", async () => {
  const n = node({ "w1:": [{ path: "target", dir: true }, { path: "notes.txt", dir: false }] });
  // An ignored folder by its absolute path: a folder, not a document that will not open.
  const folder = await settleLink(hit("/Users/me/app/target"), [APP], { ...n, look: NOBODY.look });
  assert.deepEqual([folder.res.kind, folder.res.path, folder.res.indexed], ["dir", "target", false]);
  // A file the index skips opens as before.
  const file = await settleLink(hit("/Users/me/app/notes.txt", undefined, 2), [APP], { ...n, look: NOBODY.look });
  assert.deepEqual([file.res.kind, file.res.path, file.res.line, file.res.indexed], ["doc", "notes.txt", 2, false]);
  // One the listing does not name — a listing cut short proves nothing — and a node that did not answer: as before.
  const unnamed = await settleLink(hit("/Users/me/app/made-later.txt"), [APP], { ...n, look: NOBODY.look });
  assert.deepEqual([unnamed.res.kind, unnamed.res.path], ["doc", "made-later.txt"]);
  const silent = await settleLink(hit("/Users/me/app/x/y.txt"), [APP], { confirm: async () => { throw new Error("node gone"); }, look: NOBODY.look });
  assert.deepEqual([silent.res.kind, silent.res.path], ["doc", "x/y.txt"]);
  // A relative guess the node cannot confirm is still nothing — and a node that throws vouches for nothing.
  const thrown = await settleLink(hit("x/y.txt"), [APP], { confirm: async () => { throw new Error("node gone"); }, look: NOBODY.look });
  assert.deepEqual(thrown.res, { kind: "unknown", raw: "x/y.txt" });
  const longer = await settleLink(hit("x/", [reading("x/y.txt")]), [APP], { confirm: async () => { throw new Error("node gone"); }, look: NOBODY.look });
  assert.deepEqual([longer.hit.path, longer.res.kind], ["x/", "unknown"]);
});

test("no root at all — a machine terminal with no checkout — still looks at an absolute path, and a relative one is nobody's", async () => {
  const m = machine({ "/etc/hosts": "file" });
  assert.equal((await settleLink(hit("/etc/hosts"), [], { ...NOBODY, ...m })).res.seen, "file");
  assert.deepEqual((await settleLink(hit("src/a.rs"), [], { ...NOBODY, ...m })).res, { kind: "unknown", raw: "src/a.rs" });
});
