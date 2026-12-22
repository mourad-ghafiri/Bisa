// Run with `node --test desktop/src/shell/floatingPanelModel.test.mjs`.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { NARROW_WINDOW, WAIT_LOOKS, openingWidth, panelEscape, panelFocus, panelFocusWait } from "./floatingPanelModel.mjs";

test("a floating panel opens narrower in a narrow window, never under its floor", () => {
  // At 1024 the content column is about 745 px: Notes at 560 covered three quarters of it, Drawings at 720 all but 25 px.
  assert.equal(openingWidth(560, 360, 1024), 420);
  assert.equal(openingWidth(720, 480, 1024), 540);
  assert.equal(openingWidth(560, 360, NARROW_WINDOW), 560, "from the threshold up, the size it always had");
  assert.equal(openingWidth(560, 360, 1440), 560);
  assert.equal(openingWidth(560, 500, 1024), 500, "the floor holds");
  assert.equal(openingWidth(560, 360, 0), 560, "no window measured yet: the size it always had");
  assert.equal(openingWidth(720, 480, 1024) % 4, 0, "on the spacing grid");
});

test("both panels open at that width, and a double-click on the edge goes back to it", () => {
  for (const path of ["../notes/NoteOverlay.tsx", "../draw/DrawOverlay.tsx"]) {
    const text = readFileSync(new URL(path, import.meta.url), "utf8");
    assert.ok(text.includes("const openWidth = openingWidth(DEFAULT_WIDTH, MIN_WIDTH, window.innerWidth);"), path);
    assert.ok(text.includes("defaultSize={openWidth}"), `${path}: the edge's double-click`);
  }
});

// The keyboard's rules. What a person on the keyboard would notice: a panel that opens and
// leaves them where they were (it is drawn last in the document, dozens of Tab stops away),
// one that closes and drops them at the top of the page, one that takes the focus when nobody
// asked, and an Escape that does nothing — or closes the note they are writing.

test("opened by a person, the panel takes the focus; restored open at the first draw, it takes nothing", () => {
  assert.equal(panelFocus({ was: false, now: true, within: false, held: "elsewhere" }), "in");
  assert.equal(panelFocus({ was: false, now: true, within: false, held: "nowhere" }), "in");
  assert.equal(panelFocus({ was: null, now: true, within: false, held: "nowhere" }), null, "nobody asked for it");
  assert.equal(panelFocus({ was: null, now: false, within: false, held: "nowhere" }), null);
});

test("closed while the person was in it, the panel gives the focus back; closed from outside, nothing moves", () => {
  assert.equal(panelFocus({ was: true, now: false, within: true, held: "nowhere" }), "back", "what held the focus left with the panel");
  assert.equal(panelFocus({ was: true, now: false, within: true, held: "layer" }), "wait", "the question the close went through still holds it");
  assert.equal(panelFocus({ was: true, now: false, within: false, held: "elsewhere" }), null, "the dock was pressed: the focus is the person's");
  assert.equal(panelFocus({ was: true, now: false, within: false, held: "nowhere" }), null, "they had turned away before it closed");
  assert.equal(panelFocus({ was: true, now: false, within: true, held: "elsewhere" }), null, "something else already took it");
});

test("what the panel shows changed under the focus — a note opened, Back to the list — and the new content takes it", () => {
  assert.equal(panelFocus({ was: true, now: true, within: true, held: "nowhere" }), "in");
  assert.equal(panelFocus({ was: true, now: true, within: true, held: "elsewhere" }), null, "the focus survived the change");
  assert.equal(
    panelFocus({ was: true, now: true, within: true, held: "layer" }),
    "wait",
    "the question the change went through — unsaved work, a deletion — still holds it, and what it would give the focus back to is gone",
  );
  assert.equal(panelFocus({ was: true, now: true, within: false, held: "layer" }), null, "a change behind somebody else's dialog is not theirs");
  assert.equal(panelFocus({ was: true, now: true, within: false, held: "nowhere" }), null, "an agent's change is not a reason to take the focus");
  assert.equal(panelFocus({ was: false, now: false, within: false, held: "nowhere" }), null);
});

test("waiting on a layer: the focus moves once nothing holds it, and is left alone when something else took it or the wait ran out", () => {
  assert.equal(panelFocusWait("nowhere", 1), "go");
  assert.equal(panelFocusWait("layer", 1), "wait");
  assert.equal(panelFocusWait("layer", WAIT_LOOKS - 1), "wait");
  assert.equal(panelFocusWait("layer", WAIT_LOOKS), "drop");
  assert.equal(panelFocusWait("elsewhere", 1), "drop");
  assert.ok(WAIT_LOOKS >= 60, "a dialog's leaving is a few hundred milliseconds of frames");
});

test("Escape restores a maximized panel, closes it from its list, and is the editor's inside a note or a drawing", () => {
  assert.equal(panelEscape({ taken: false, maximized: true, inDocument: false }), "restore");
  assert.equal(panelEscape({ taken: false, maximized: true, inDocument: true }), "restore");
  assert.equal(panelEscape({ taken: false, maximized: false, inDocument: false }), "close");
  assert.equal(panelEscape({ taken: false, maximized: false, inDocument: true }), null, "a note being written is never closed by a stray key");
  assert.equal(panelEscape({ taken: true, maximized: true, inDocument: false }), null, "a find bar, a search box with words, a menu took it first");
  assert.equal(panelEscape({ taken: true, maximized: false, inDocument: false }), null);
});

test("both panels are drawn by these rules: the focus hook, the marked landing places, a dock that says open", () => {
  const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const notes = src("notes/NoteOverlay.tsx");
  const draw = src("draw/DrawOverlay.tsx");
  assert.ok(notes.includes("useFloatingPanelFocus(open, panel, current?.id ?? null, NOTES_DOCK);"), "Notes: the focus follows the panel and what it shows");
  assert.ok(draw.includes("useFloatingPanelFocus(open && enabled, panel, onCanvas, DRAW_DOCK);"), "Drawings: the same, and only while Draw is on");
  for (const [name, text, id] of [["Notes", notes, "NOTES_PANEL_ID"], ["Drawings", draw, "DRAW_PANEL_ID"]]) {
    assert.ok(text.includes(`id={${id}}`) && text.includes("tabIndex={-1}") && text.includes("data-float-panel"), `${name}: the panel can hold the focus itself, and is never a Tab stop`);
    assert.equal(text.split("data-panel-focus").length - 1, 2, `${name}: the list's search box is where the focus lands (named once in a comment, once on the box)`);
  }
  assert.ok(src("notes/NoteEditor.tsx").includes("data-panel-focus"), "an open note: its text");
  for (const [file, id, mark] of [["notes/NoteDock.tsx", "NOTES_PANEL_ID", 'data-dock="notes"'], ["draw/DrawDock.tsx", "DRAW_PANEL_ID", 'data-dock="draw"']]) {
    const dock = src(file);
    assert.ok(dock.includes("aria-expanded={open}") && dock.includes(`aria-controls={open ? ${id} : undefined}`), `${file}: open or not is said, and which panel`);
    assert.ok(dock.includes(mark), `${file}: findable, for the focus to come back to`);
  }
  const hook = src("shell/floatingPanelFocus.ts");
  assert.ok(hook.includes("panelFocus({ was: was.current, now: open, within: within.current, held: held() })"), "the hook decides nothing itself");
  assert.ok(hook.includes('(el?.querySelector<HTMLElement>("[data-panel-focus]") ?? el)?.focus({ preventScroll: true });'), "the marked place, else the panel");
  assert.ok(hook.includes("opener.current?.isConnected ? opener.current : document.querySelector<HTMLElement>(dock)"), "back to what held the focus, else the dock");
  const css = src("styles.css");
  assert.ok(css.includes("[data-float-panel]:focus-visible {\n  outline-offset: -2px;\n  border-radius: var(--radius-card);\n}"), "a focused panel's ring is drawn inside it, on its own corners");
});
