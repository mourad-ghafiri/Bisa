/**
 * A file as a person works it in the Project IDE (ide/03, ide/11, ide/12,
 * ide/17): it is found by name as the index follows the disk, opened, typed
 * into and saved by compare-and-swap; two writers on it meet as a conflict
 * that loses nothing; a file over the bounds this machine set is refused or
 * read-only in the node's words and numbers; reads that answer out of order
 * leave the newest on screen; a path in any text is a door with the verbs
 * its card holds; a relative link in a rendered document stays inside the
 * root; a diagram's error points at the line in the person's file; nine
 * projects later, what was typed and not saved is still there. Stepped
 * through the models the way the components do; no DOM.
 *
 * Run with `node --test --import ./src/i18n/preload.mjs src/scenarios/files.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { looseRefusal, rawBytes } from "../apiModel.mjs";
import { createLatest } from "../shell/latestModel.mjs";
import { pathCard, urlCard } from "../shell/linkCardModel.mjs";
import { MAX_READINGS, settleLink } from "../shell/linkSettleModel.mjs";
import { patchIndex, rankPaths } from "../shell/quickOpenScore.mjs";
import { linksAt } from "../terminal/terminalLinksModel.mjs";
import { bytesFailure } from "../ui/artifact/fileBytesModel.mjs";
import { matchesOf, replaceAll } from "../ui/find/findModel.mjs";
import { findLinks, resolveLink } from "../ui/linkModel.mjs";
import { mermaidBlocks, offsetError } from "../ui/mermaidModel.mjs";
import { guardWords } from "../views/_workbench/closeGuardModel.mjs";
import { fragmentOf, resolveDocLink } from "../views/_workbench/docLink.mjs";
import { WITHIN } from "../shell/keyContextsModel.mjs";
import { withHeadingIds } from "../ui/headingAnchorsModel.mjs";
import { changedOnDisk, conflicted, edited, emptyBuffer, isUnsaved, keepMine, loadFailed, loadFailure, loaded, refusalWords, saveFailure, saved, sizeNote, unsavedKeys, crumbsOf } from "../views/_workbench/editorModel.mjs";
import { defaultMode, docKindOf, docModes, isRenderedDoc, isRenderedTab, tooLargeWords } from "../views/_workbench/fileDocModel.mjs";
import { nameResults, parseQuery } from "../views/_workbench/fileSearchModel.mjs";
import { MAX_ROOTS, closedTabs, emptyWorkbench, heldRoots, looseTabs, openTab, rootKey, tabId, tabsFor } from "../views/_workbench/workbenchModel.mjs";
import { misfits } from "./schemaFit.mjs";

const SCHEMA = JSON.parse(readFileSync(new URL("../../api-schema.json", import.meta.url), "utf8"));
const MIB = 1024 * 1024;
const refused = (status, message, body) => Object.assign(new Error(message), { status, body });
const onDisk = (text, extra = {}) => ({ text, hash: `sha(${text})`, editable: true, truncated: false, binary: false, size: text.length, ...extra });

test("found by name: the index follows the disk frame by frame, and quick open ranks what it holds", () => {
  let index = ["README.md", "src/main.rs", "src/lib.rs"];
  // An agent writes a file, a build fills `target/`, a commit moves git's own files, a folder is copied in.
  index = patchIndex(index, { kind: "created", path: "src/parser.rs", ignored: false, dir: false });
  const afterBuild = patchIndex(index, { kind: "created", path: "target/debug/app", ignored: true, dir: false });
  assert.equal(afterBuild, index, "what the ignore rules match adds no row");
  assert.equal(patchIndex(index, { kind: "created", path: ".git/index", ignored: false }), index);
  assert.equal(patchIndex(index, { kind: "created", path: "vendor", ignored: false, dir: true }), null, "a folder made whole is read again: its files were named by no frame");
  index = patchIndex(index, { kind: "renamed", from: "src", path: "core", dir: true });
  assert.deepEqual(index, ["README.md", "core/lib.rs", "core/main.rs", "core/parser.rs"]);
  assert.equal(rankPaths("parser", index)[0].path, "core/parser.rs");
  assert.deepEqual(nameResults(index, "lib"), ["core/lib.rs"]);
  assert.deepEqual(parseQuery("total in:src/** -in:*.lock"), { needle: "total", include: ["src/**"], exclude: ["*.lock"] });
});

test("how a file opens is decided from its path: the editor, the editor with a rendering, or a rendering alone", () => {
  assert.deepEqual([docKindOf("src/main.rs"), docModes("text"), defaultMode("text")], ["text", [], "source"]);
  assert.deepEqual([docKindOf("README.md"), defaultMode("markdown")], ["markdown", "rendered"]);
  assert.deepEqual([docKindOf("flow.mmd"), docModes("diagram")], ["diagram", ["rendered", "split", "source"]]);
  assert.equal(defaultMode(docKindOf("index.html")), "source", "a repository's page rarely carries its assets");
  assert.equal(isRenderedDoc(docKindOf("report.pdf")), true, "bytes drawn as they are: no editor behind them");
  assert.equal(isRenderedDoc(docKindOf("data.csv")), false, "a sheet by text stays the editor's");
});

test("typed, saved by compare-and-swap, and met by another writer: a conflict that loses nothing", () => {
  let b = loaded(emptyBuffer("src/main.rs"), onDisk("fn main() {}"));
  b = edited(b, "fn main() { run(); }", 1000);
  assert.equal(isUnsaved(b), true);
  // The body of the save names what was read; the node takes nothing else.
  assert.deepEqual(misfits(SCHEMA, "IdeWriteFile", { text: b.text, base_hash: b.savedHash }), []);
  assert.notDeepEqual(misfits(SCHEMA, "IdeWriteFile", { text: b.text, base_hash: b.savedHash, path: "src/main.rs" }), [], "a key the node does not declare is refused");
  b = saved(b, b.text, "sha(2)");
  assert.deepEqual([b.status, b.savedHash], ["clean", "sha(2)"]);
  // An agent writes the file while the person types again: the save meets a 409 that carries the current text.
  b = edited(b, "fn main() { run(); stop(); }", 2000);
  const met = saveFailure(refused(409, "src/main.rs changed since you read it", { current_hash: "sha(3)", current_text: "fn main() { start(); }" }));
  assert.deepEqual(met, { kind: "conflict", text: "fn main() { start(); }", hash: "sha(3)" });
  b = conflicted(b, met.text, met.hash);
  assert.equal(b.text, "fn main() { run(); stop(); }", "every character typed is still there");
  b = keepMine(b);
  assert.deepEqual([b.status, b.savedHash], ["dirty", "sha(3)"], "the next save is against what is on disk now");
  // The editor's own save, announced by the watcher, is no change at all.
  const own = saved(b, b.text, "sha(4)");
  assert.equal(changedOnDisk(own, onDisk(own.text, { hash: "sha(4)" })), own);
});

test("the editor's bounds are this machine's: read-only and refused are the node's words, with the node's numbers", () => {
  // `editor.large_file.editable_mib` lowered to 1: the node calls a 1.5 MiB file not editable.
  const lowered = loaded(emptyBuffer("big.log"), onDisk("…", { size: 1.5 * MIB, editable: false }));
  assert.equal(lowered.readOnly, true);
  assert.equal(edited(lowered, "typed", 1), lowered, "a read-only buffer takes no keystroke");
  assert.match(sizeNote(lowered), /above the editable size this machine set/);
  // Raised to 8: a 5 MiB file is typed into, drawn plain.
  const raised = loaded(emptyBuffer("big.log"), onDisk("…", { size: 5 * MIB, editable: true }));
  assert.deepEqual([raised.readOnly, raised.plain], [false, true]);
  // `editor.large_file.refuse_mib` set to 8: a 12 MiB file is refused with the limit in force.
  const refusal = loadFailure(refused(413, "big.log is 12582912 bytes; the editor stops at 8388608", { size: 12 * MIB, limit: 8 * MIB }));
  const shown = loadFailed(emptyBuffer("big.log"), refusal);
  assert.equal(shown.status, "error");
  assert.match(refusalWords(shown.refusal), /^12\.0 MB — the editor on this machine stops at 8\.0 MB/);
  // A save of a text that grew past the editable size says the same bound.
  assert.match(saveFailure(refused(413, "…", { size: 3 * MIB, limit: MIB })).message, /edits up to 1\.0 MB/);
  // A rendering of bytes: the limit the node said, never one kept here.
  const bytes = bytesFailure(refused(413, "…", { size: 300 * MIB, limit: 256 * MIB }));
  assert.match(tooLargeWords(bytes.size, bytes.limit), /^300\.0 MB — rendering stops at 256\.0 MB/);
});

test("reads that answer out of order leave the newest on screen, and a tab that closed is written by none", () => {
  const reads = createLatest();
  let b = emptyBuffer("notes.md");
  const land = (ticket, file) => {
    if (reads.lands(ticket)) b = b.status === "loading" ? loaded(b, file) : changedOnDisk(b, file);
  };
  const onMount = reads.begin();
  const afterWrite = reads.begin();
  land(afterWrite, onDisk("v2"));
  land(onMount, onDisk("v1"));
  assert.equal(b.text, "v2", "the read of the file as it was answered last, and did not land");
  // A re-read that fails under typed work leaves the screen to the editor.
  b = edited(b, "v2 and mine", 1);
  const failed = reads.begin();
  if (reads.lands(failed)) b = loadFailed(b, loadFailure(new Error("the node did not answer")));
  assert.deepEqual([b.status, b.text], ["dirty", "v2 and mine"]);
  // The tab closes while a read is out.
  const late = reads.begin();
  reads.close();
  assert.equal(reads.lands(late), false);
});

test("a path in any text is a door: found, resolved against the roots, and offered as a card's verbs", () => {
  const roots = [{ scope: "workstream", id: "w1", root: "/Users/me/app", label: "App", paths: ["src/main.rs", "README.md"] }];
  const text = "error[E0425] at src/main.rs:42:7 — see https://example.com/docs and «secret:token:ab12»/x.rs";
  const found = findLinks(text);
  assert.deepEqual(found.map((l) => l.kind), ["path", "url"], "a redacted secret is never a link, whatever follows it");
  const [path, url] = found;
  const card = pathCard(path, resolveLink(path, roots), { reveal: "Reveal in Finder" });
  assert.deepEqual(card.verbs.map((v) => v.id), ["open", "reveal", "copy"]);
  assert.equal(card.verbs[0].label, "Open src/main.rs:42:7 in the IDE");
  assert.deepEqual(urlCard(url.url, { embedded: false }).verbs.map((v) => v.id), ["open_machine", "copy"], "a URL asks before any browser opens");
  // The same words in a terminal, cut by the column edge, are one link across its rows.
  const rows = ["see /Users/me/app/src/ma", "in.rs:42 for the rest"];
  const rowAt = (y) => (rows[y] === undefined ? null : { text: rows[y], wrapped: y === 1 });
  const onFirst = linksAt(rowAt, 0, 24).find((l) => l.hit.kind === "path");
  assert.deepEqual([onFirst.hit.path, onFirst.hit.line], ["/Users/me/app/src/main.rs", 42]);
  assert.deepEqual([onFirst.range.start.y, onFirst.range.end.y], [1, 2], "underlined across both rows");
  assert.deepEqual(linksAt(rowAt, 1, 24).find((l) => l.hit.kind === "path").hit, onFirst.hit, "a ⌘-click on either row opens the same door");
  // A relative path the shell printed is read from where the shell stands — asked at the click — and reaches the same card.
  const printed = [{ scope: "workstream", id: "w1", root: "/Users/me/app", label: "App", paths: ["src/main.rs", "README.md", "crates/x/src/main.rs"] }];
  const [relative] = findLinks("error at src/main.rs:42:7").filter((l) => l.kind === "path");
  const fromCrate = resolveLink(relative, printed, { from: "/Users/me/app/crates/x" });
  assert.deepEqual([fromCrate.path, fromCrate.line, fromCrate.col], ["crates/x/src/main.rs", 42, 7], "the crate's own, where cargo ran");
  assert.deepEqual(pathCard(relative, fromCrate, { reveal: "Reveal in Finder" }).verbs.map((v) => v.id), ["open", "reveal", "copy"]);
  assert.equal(pathCard(relative, fromCrate, { reveal: "Reveal in Finder" }).verbs[1].absolute, "/Users/me/app/crates/x/src/main.rs");
  const [up] = findLinks("see ../../README.md").filter((l) => l.kind === "path");
  assert.equal(resolveLink(up, printed, { from: "/Users/me/app/crates/x" }).path, "README.md", "a climb from where the shell stands");
  assert.equal(resolveLink(relative, printed).path, "src/main.rs", "a shell that cannot say where it is reads from its root");
  const terminal = readFileSync(new URL("../terminal/Terminal.tsx", import.meta.url), "utf8");
  assert.ok(terminal.includes("live.session?.cwd()") && terminal.includes("onLink(hit, at, roots, { from, filesOnly: true })"), "the terminal asks the shell where it stands at the click and hands it with the hit — and says it opens files only");
  const session = readFileSync(new URL("../terminal/session.ts", import.meta.url), "utf8");
  assert.ok(session.includes('invoke<string>("terminal_cwd"'), "one command reads a path back; none hands one in");
});

test("a path ⌘-clicked in a terminal: a file opens, a folder is revealed, a `~` is read, a path a frame broke is read whole — and nothing is offered that will not work", async () => {
  const COLS = 40;
  const roots = [{ scope: "workstream", id: "w1", root: "/Users/me/app", label: "App", paths: ["src/main.rs", "README.md", "docs/guide/intro.md"] }];
  // This machine, as the shell sees it, and the node's listing of what the index skips.
  const disk = { "/opt/notes": "folder", "/opt/notes/readme.txt": "file", "/opt/notes/deep": "folder", "/opt/notes/deep/a-file-with-a-long-name.txt": "file", "/Users/me/Documents/todo.md": "file" };
  const looks = [];
  const look = async (paths) => {
    looks.push(paths);
    return paths.map((given) => {
      const path = given.startsWith("~/") ? `/Users/me/${given.slice(2)}` : given;
      return { path, kind: disk[path] ?? "missing" };
    });
  };
  const confirm = async (unlisted) => ({ kind: "unknown", raw: unlisted.raw });
  /** What the terminal does at a click: the link under the cell, settled, as the card a terminal draws. */
  const clicked = async (rows, y, has) => {
    const padded = rows.map((r) => r.padEnd(COLS, " "));
    const link = linksAt((i) => (padded[i] === undefined ? null : { text: padded[i], wrapped: false }), y, COLS).find((l) => l.hit.kind === "path" && l.text.includes(has));
    const settled = await settleLink(link.hit, roots, { from: "/Users/me/app", look, confirm });
    const card = pathCard(settled.hit, settled.res, { reveal: "Reveal in Finder", filesOnly: true });
    return { card, verbs: card.verbs.map((v) => v.id), res: settled.res };
  };

  // A file of the checkout opens at its line, as it always did.
  const inFile = await clicked(["error at src/main.rs:42:7"], 0, "main.rs");
  assert.deepEqual([inFile.verbs, inFile.card.verbs[0].label], [["open", "reveal", "copy"], "Open src/main.rs:42:7 in the IDE"]);
  // A folder of the checkout, and the checkout itself, go to the file manager — never to the IDE.
  const inFolder = await clicked(["see docs/guide/ for more"], 0, "docs");
  assert.deepEqual([inFolder.verbs, inFolder.card.verbs[0].absolute, inFolder.card.verbs[0].primary], [["reveal", "copy"], "/Users/me/app/docs/guide", true]);
  assert.deepEqual((await clicked(["cd /Users/me/app"], 0, "/Users")).verbs, ["reveal", "copy"]);
  // A file outside every checkout opens as a loose file the store takes.
  const outFile = await clicked(["wrote /opt/notes/readme.txt"], 0, "/opt");
  assert.deepEqual(outFile.verbs, ["open_loose", "reveal", "copy"]);
  assert.deepEqual(looseTabs([outFile.card.verbs[0].absolute]), { tabs: [{ kind: "loose", path: "/opt/notes/readme.txt" }], refused: [] });
  // A folder outside is revealed; a path that is not there is said so and copied.
  const outFolder = await clicked(["ls /opt/notes"], 0, "/opt");
  assert.deepEqual([outFolder.verbs, outFolder.card.subtitle], [["reveal", "copy"], "A folder outside every checkout the desktop knows"]);
  const gone = await clicked(["rm /opt/notes/gone.txt"], 0, "/opt");
  assert.deepEqual([gone.verbs, gone.card.subtitle], [["copy"], "Not found on this machine"]);
  // `~` is the shell's to read: both acts take the absolute path, and the tab store takes it.
  const home = await clicked(["see ~/Documents/todo.md"], 0, "todo");
  assert.deepEqual(home.verbs, ["open_loose", "reveal", "copy"]);
  assert.deepEqual(home.card.verbs.slice(0, 2).map((v) => v.absolute), ["/Users/me/Documents/todo.md", "/Users/me/Documents/todo.md"]);
  assert.equal(looseTabs([home.card.verbs[0].absolute]).refused.length, 0);
  assert.deepEqual(looseTabs(["~/Documents/todo.md"]).tabs, [], "the path as printed was never a tab: the door would have said so");

  // A harness's frame broke the path under its margin. The row alone names a folder; the card names the file.
  const frame = ["  Read /opt/notes/deep/", "  a-file-with-a-long-name.txt"];
  for (const [y, has] of [[0, "/opt"], [1, "a-file"]]) {
    const broken = await clicked(frame, y, has);
    assert.equal(broken.card.title, "/opt/notes/deep/a-file-with-a-long-name.txt", `from row ${y}: the card says what it will open`);
    assert.deepEqual(broken.verbs, ["open_loose", "reveal", "copy"]);
    assert.equal(broken.card.verbs[0].absolute, "/opt/notes/deep/a-file-with-a-long-name.txt");
  }
  assert.deepEqual(looks.slice(-2), [["/opt/notes/deep/a-file-with-a-long-name.txt", "/opt/notes/deep"], ["/opt/notes/deep/a-file-with-a-long-name.txt"]], "a click's readings in one look: from the first row the whole path and the folder printed; from the second the whole path alone — a bare name is the checkout's to answer");
  // The same frame over a path of the checkout: the index vouches for the whole path.
  const inFrame = await clicked(["  Update docs/guide/", "  intro.md"], 0, "docs");
  assert.deepEqual([inFrame.verbs, inFrame.card.verbs[0].label], [["open", "reveal", "copy"], "Open docs/guide/intro.md in the IDE"]);
  // A row that merely follows is no part of the path: what was printed is what opens.
  const follows = await clicked(["  wrote /opt/notes/readme.txt", "  and then it ran the tests"], 0, "/opt");
  assert.deepEqual([follows.card.title, follows.verbs], ["/opt/notes/readme.txt", ["open_loose", "reveal", "copy"]]);

  // One rule, one command: the handler settles through the model, the shell looks at no more than it says.
  const handler = readFileSync(new URL("../shell/linkHandler.tsx", import.meta.url), "utf8");
  assert.ok(handler.includes("settleLink(hit, known, { from: opts?.from ?? null, look: lookAtPaths, confirm: confirmUnlisted })"));
  assert.ok(readFileSync(new URL("../api.ts", import.meta.url), "utf8").includes('invoke<LookedPath[]>("look_at_paths", { paths })'));
  const shell = readFileSync(new URL("../../src-tauri/src/loose.rs", import.meta.url), "utf8");
  const most = Number(/pub const LOOK_AT_MOST: usize = (\d+);/.exec(shell)[1]);
  assert.ok(MAX_READINGS <= most, "every reading of a click fits in one look");
  assert.ok(readFileSync(new URL("../../src-tauri/src/main.rs", import.meta.url), "utf8").includes("loose::look_at_paths,"), "the command is registered");
});

test("a picture or a PDF outside every checkout, opened from a terminal, is drawn as itself: the shell's bytes, the node's bound, the seam the editor reads through", async () => {
  const roots = [{ scope: "workstream", id: "w1", root: "/Users/me/app", label: "App", paths: ["src/main.rs", "art/logo.png"] }];
  const disk = { "/tmp/shots": "folder", "/tmp/shots/after.png": "file", "/tmp/shots/report.pdf": "file", "/tmp/shots/notes.txt": "file" };
  const look = async (paths) => paths.map((path) => ({ path, kind: disk[path] ?? "missing" }));
  const confirm = async (unlisted) => ({ kind: "unknown", raw: unlisted.raw });
  /** The tab a terminal's ⌘-click on a printed path opens through its card's first verb. */
  const opened = async (path) => {
    const row = `saved ${path}`.padEnd(60, " ");
    const link = linksAt((i) => (i === 0 ? { text: row, wrapped: false } : null), 0, 60).find((l) => l.hit.kind === "path");
    const settled = await settleLink(link.hit, roots, { from: "/Users/me/app", look, confirm });
    const verb = pathCard(settled.hit, settled.res, { reveal: "Reveal in Finder", filesOnly: true }).verbs[0];
    return verb.id === "open_loose" ? looseTabs([verb.absolute]).tabs[0] : { kind: "file", path: verb.doc.path };
  };

  // Outside every checkout: a loose tab, and the renderer's — never the editor's "binary" notice.
  const picture = await opened("/tmp/shots/after.png");
  assert.deepEqual(picture, { kind: "loose", path: "/tmp/shots/after.png" });
  assert.ok(isRenderedTab(picture), "a picture is drawn");
  assert.ok(isRenderedTab(await opened("/tmp/shots/report.pdf")), "a PDF is drawn page by page");
  // Text outside stays the editor's, and a picture of the checkout is the node's, as it was.
  assert.ok(!isRenderedTab(await opened("/tmp/shots/notes.txt")));
  const inRoot = await opened("art/logo.png");
  assert.deepEqual([inRoot, isRenderedTab(inRoot)], [{ kind: "file", path: "art/logo.png" }, true]);

  // The shell's refusal reads as the node's own: a recording past the bound says its size and the bound, and a file that went away says so.
  const MIB = 1024 * 1024;
  const thrown = (refusal) => Object.assign(new Error(refusal.message), { status: refusal.status, body: refusal.body });
  const tooLarge = bytesFailure(thrown(looseRefusal({ kind: "too_large", message: "/tmp/shots/demo.mov is too large", size: 300 * MIB, limit: 256 * MIB }, "the shell refused")));
  assert.deepEqual(tooLarge, { state: "too_large", size: 300 * MIB, limit: 256 * MIB });
  assert.match(tooLargeWords(tooLarge.size, tooLarge.limit), /300.*256/, "both numbers are the shell's, said as the node's are");
  assert.deepEqual(bytesFailure(thrown(looseRefusal({ kind: "missing", message: "no such file: /tmp/shots/gone.png" }, "the shell refused"))), { state: "failed", error: "no such file: /tmp/shots/gone.png" });
  // What comes back is the bytes themselves, and what is no bytes is nothing.
  assert.deepEqual([...rawBytes(new Uint8Array([137, 80, 78, 71]).buffer)], [137, 80, 78, 71]);
  assert.equal(rawBytes(null), null);

  // One seam, two readers: the document names no door, the kit knows none, and the workbench asks the model before it asks the editor.
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const backend = read("../views/_workbench/docBackend.ts");
  assert.ok(backend.includes("raw: (signal) => api.ideRaw(scope, id, source.path, signal),"), "a root file's bytes are the node's");
  assert.ok(backend.includes("raw: () => looseRaw(source.path),"), "a loose file's are the shell's");
  const rendered = read("../views/_workbench/RenderedFileDoc.tsx");
  assert.ok(rendered.includes("useFileBytes(backend.raw, viewKey, mime, version)") && !rendered.includes('from "../../api"'), "the document reads through the seam");
  assert.ok(rendered.includes('if (!inRoot || p.type !== "file_changed" || p.scope !== scope || p.id !== id) return;'), "no frame speaks of a loose file");
  assert.ok(rendered.includes("if (inRoot) setVersion((v) => v + 1);"), "nor does the node coming back");
  // A read that failed: a root's is asked again by the watcher or the node; nothing asks again for a loose one — the person does.
  assert.ok(rendered.includes("<ErrorNote error={bytes.error} retry={inRoot ? undefined : () => setVersion((v) => v + 1)} />"), "a loose read that failed can be asked again");
  // The crumbs are the source's, in both documents: an absolute path reads as one, and a folder outside every root is path text — never a control that does nothing with its reason in a title.
  assert.deepEqual(crumbsOf({ kind: "loose", path: "/opt/shots/after.png" }).map((c) => c.label), ["/", "opt", "shots", "after.png"]);
  for (const [name, src] of [["RenderedFileDoc", rendered], ["EditorDoc", read("../views/_workbench/EditorDoc.tsx")]]) {
    assert.ok(src.includes("{crumbsOf(source).map((crumb, i) => (") && !src.includes("breadcrumbsOf("), `${name}: the crumbs are the source's`);
    assert.ok(!src.includes("disabled={crumb.dir"), `${name}: no crumb is a button that does nothing`);
  }
  assert.ok(rendered.includes("{crumb.dir && !inRoot ? (") && read("../views/_workbench/EditorDoc.tsx").includes(") : onDisk && crumb.dir ? ("), "a loose file's folders are said, not offered — in both documents");
  assert.ok(rendered.includes("onClick={() => (crumb.dir ? onRevealInFiles?.(crumb.path) : void copyText(path))}") && !rendered.includes("onReveal?.(path)}"), "the name copies the path whichever the source; Reveal stands in the toolbar");
  const hook = read("../ui/artifact/fileBytes.ts");
  assert.ok(!hook.includes('from "../../api"') && hook.includes("}, [key, mime, version]);"), "the kit knows no door, and a read is keyed on what the file is");
  const workbench = read("../views/Workbench.tsx");
  const asked = workbench.indexOf("if (isRenderedTab(tab)) {");
  assert.ok(asked > 0 && asked < workbench.indexOf('if (tab.kind === "untitled") {') && asked < workbench.indexOf("<EditorDoc"), "a rendered document is chosen before the editor is asked anything");
  const api = read("../api.ts");
  assert.ok(api.includes('invoke<unknown>("read_loose_raw_file", { path })') && api.includes("const bytes = rawBytes(answer);"));

  // The shell: its command registered, read off the main thread, and bounded by the node's own number for a rendering.
  const shell = read("../../src-tauri/src/loose.rs");
  assert.ok(read("../../src-tauri/src/main.rs").includes("loose::read_loose_raw_file,"), "the command is registered");
  assert.match(shell, /#\[tauri::command\(async\)\][^\n]*\npub fn read_loose_raw_file\(/, "a quarter of a gigabyte is never read on the main thread");
  const shellBound = /pub const RENDER_REFUSE_BYTES: u64 = (\d+) \* 1024 \* 1024;/.exec(shell);
  const nodeBound = /pub const RAW_REFUSE_BYTES: u64 = (\d+) \* 1024 \* 1024;/.exec(read("../../../crates/bisa-engine/src/ide/files.rs"));
  assert.ok(shellBound && nodeBound && shellBound[1] === nodeBound[1], "one bound for a rendering, whichever side reads the bytes");
});

test("a relative link in a rendered document stays inside the root, and a diagram's error names the line in the person's file", () => {
  assert.equal(resolveDocLink("docs/guide/intro.md", "./setup.md"), "docs/guide/setup.md");
  assert.equal(resolveDocLink("docs/guide/intro.md", "../api/index.md#L12"), "docs/api/index.md");
  assert.equal(resolveDocLink("README.md", "../outside.md"), null, "one that climbs out of the root is inert");
  assert.equal(resolveDocLink("README.md", "https://example.com"), null, "a URL is the link handler's");
  // A same-document link names a heading: its fragment is the anchor GitHub gives the heading — and the rendering's heading carries it.
  assert.equal(fragmentOf("#10-build-and-upload"), "10-build-and-upload");
  assert.equal(fragmentOf("./STUDIO.md#projects"), null, "a link to another document is resolveDocLink's");
  assert.ok(withHeadingIds("<h2>10. Build and upload</h2><p>…</p>").startsWith('<h2 id="10-build-and-upload">'), "the heading carries the anchor the link names");
  const editor = readFileSync(new URL("../views/_workbench/EditorDoc.tsx", import.meta.url), "utf8");
  const fileView = readFileSync(new URL("../ui/FileView.tsx", import.meta.url), "utf8");
  for (const [name, src] of [["EditorDoc", editor], ["FileView", fileView]]) {
    assert.ok(src.indexOf("fragmentOf(href)") < src.indexOf("resolveDocLink(path, href)"), `${name}: a heading is followed before a document is resolved`);
    assert.ok(src.includes("scrollToFragment(e.currentTarget, fragment)"), `${name}: the rendering scrolls; the window never navigates`);
  }
  const renderer = readFileSync(new URL("../ui/Markdown.tsx", import.meta.url), "utf8");
  assert.ok(renderer.includes("relativeLinks ? withHeadingIds(sanitized) : sanitized"), "headings carry anchors in a document alone; a message's HTML is as before");
  // Find reaches a rendering: a document's own root is the `document` scope, and a rendering shown takes the keyboard — never from a field, a shell or the Files tree.
  assert.equal(WITHIN.document, "[data-document]");
  const rendered = readFileSync(new URL("../views/_workbench/RenderedFileDoc.tsx", import.meta.url), "utf8");
  assert.equal(editor.split("data-document\n").length, 3, "both of the editor document's roots are documents");
  assert.ok(rendered.includes("data-document "), "a rendering of bytes is a document too");
  assert.ok(editor.includes("takeKeyboard(renderedShown())") && rendered.includes("takeKeyboard(bodyBox.current)"), "a rendering shown takes the keyboard, and takes it back when its find bar closes");
  const focus = readFileSync(new URL("../views/_workbench/docFocus.ts", import.meta.url), "utf8");
  assert.ok(focus.includes("isTypingTarget(held)") && focus.includes("held.closest(WITHIN.terminal)") && focus.includes("held.closest(WITHIN.files)"), "never from a field, a shell or the Files tree");
  const markdown = ["# Flow", "", "text", "", "```mermaid", "graph TD", "  A --> B", "```", ""].join("\n");
  const [block] = mermaidBlocks(markdown);
  assert.equal(block.startLine, 6, "the first line of the diagram, counted in the document");
  assert.deepEqual(offsetError("Parse error on line 2: expected an arrow", block.startLine), { line: 7, message: "Parse error on line 7: expected an arrow" });
});

test("find in a rendering replaces into the buffer, so the tab dirties like any edit", () => {
  let b = loaded(emptyBuffer("README.md"), onDisk("cart_total and cart_total again"));
  const find = { query: "cart_total", regex: false, caseSensitive: false, replacement: "basket_total" };
  assert.equal(matchesOf(b.text, find).length, 2);
  b = edited(b, replaceAll(b.text, find).text, 5);
  assert.deepEqual([b.text, b.status], ["basket_total and basket_total again", "dirty"]);
  assert.equal(matchesOf(b.text, { ...find, query: "(", regex: true }).length, 0, "an expression that does not compile finds nothing and throws nothing");
});

test("nine projects later, what was typed and not saved is still there — and closing it asks by name", () => {
  const root = (i) => rootKey("workstream", `w${i}`);
  const file = (path) => ({ kind: "file", path });
  const buffers = new Map([[`${root(0)}|file:notes.md`, edited(loaded(emptyBuffer("notes.md"), onDisk("")), "an idea", 1)]]);
  let state = openTab(emptyWorkbench(), root(0), file("notes.md"), { held: heldRoots(unsavedKeys(buffers)) });
  for (let i = 1; i <= MAX_ROOTS + 2; i += 1) {
    const before = state;
    state = openTab(state, root(i), file("main.rs"), { held: heldRoots(unsavedKeys(buffers)) });
    assert.ok(!closedTabs(before, state).some(([key, id]) => key === root(0) && id === "file:notes.md"), `opening the ${i}th root closed the unsaved document`);
  }
  assert.deepEqual(tabsFor(state, root(0)).map(tabId), ["file:notes.md"]);
  assert.ok(!state.roots.some((r) => r.key === root(1)), "a root with nothing unsaved went, coldest first");
  assert.equal(guardWords([{ label: "notes.md", untitled: false }]).title, "Save changes to notes.md?");
});

test("the file tree's rows say their depth to a reader, and the guides are drawn by the one formula the rail hands in", () => {
  const list = readFileSync(new URL("../ui/tree/TreeList.tsx", import.meta.url), "utf8");
  assert.ok(list.includes("aria-level={row.depth + 1}"), "a row's depth is read out, counted from one");
  assert.ok(list.includes("left: base + (d - 1) * indent + guideInset"), "a guide stands where its depth's indent is");
});
