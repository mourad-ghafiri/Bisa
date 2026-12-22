/**
 * Saving on purpose, leaving with unsaved work, deleting on purpose (ide/03
 * §Tabs, for the Notes and Draw editors): one leave guard both panel stores
 * own, one *Save · Don't save · Cancel* dialog the IDE's tabs draw too, a
 * Save button and ⌘S in each editor, a confirmed Delete. Source-text guards,
 * like `draw.test.mjs`.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { drawSaveHeldWords } from "../draw/drawModel.mjs";
import { noteSaveHeldWords } from "../notes/notesModel.mjs";
import { saveHeld, saveState } from "../shell/documentSaveModel.mjs";
import { t } from "../i18n/l10n.mjs";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(src, rel), "utf8");

test("every way out of an open note or drawing goes through the store's leave guard", () => {
  for (const [file, guard, clear, open, show] of [
    ["notes/notesStore.ts", "notesGuard", "clearActiveNote", "openNote", "setNotesOpen"],
    ["draw/drawStore.ts", "drawGuard", "clearActiveDrawing", "openDrawing", "setDrawOpen"],
  ]) {
    const store = read(file);
    assert.ok(store.includes(`export const ${guard} = createLeaveGuard(`), `${file}: one guard`);
    for (const fn of [clear, open, show]) {
      const body = store.slice(store.indexOf(`export function ${fn}(`));
      assert.ok(body.slice(0, body.indexOf("\n}")).includes(`${guard}.leave(`), `${file}: ${fn} asks the guard`);
    }
  }
});

test("each editor holds its document, saves on the button and on the keymap's save, and asks before Delete", () => {
  for (const [file, guard, kind] of [
    ["notes/NoteEditor.tsx", "notesGuard", "note"],
    ["draw/DrawEditor.tsx", "drawGuard", "drawing"],
  ]) {
    const editor = read(file);
    assert.ok(editor.includes(`useDocumentHold(${guard}, "${kind}",`), `${file}: the hold is the guard's and the quit question's`);
    assert.ok(editor.includes(`data-${kind === "note" ? "note" : "draw"}-editor`) && editor.includes("if (isSaveChord(e)) {"), `${file}: ⌘S saves this document`);
    // Live only with something to save, and saying why when it is not: the rule is `documentSaveModel.saveHeld`'s, read through the editor's own words.
    assert.ok(editor.includes("<Button size=\"sm\" disabled={held !== null} disabledReason={held ?? undefined} onClick={() => void saveNow()}>"), `${file}: a Save button, live only with something to save`);
    assert.ok(editor.includes(`const held = ${kind === "note" ? "noteSaveHeldWords" : "drawSaveHeldWords"}(saveFacts);`) && editor.includes("const saveFacts = { gone, conflict, error, saving, dirty };"), `${file}: the reason is the model's, from the editor's five facts`);
    assert.ok(editor.includes("<ConfirmDialog") && editor.includes("danger\n"), `${file}: Delete asks first, in red`);
    // Let go of: nothing more is saved. A note being deleted stops saving the same way and keeps its draft until the delete has landed.
    const stopsSaving = editor.includes("discard();") || editor.includes("s.abandoned = true;\n    if (timer.current) clearTimeout(timer.current);\n    try {\n      await api.deleteNote(");
    assert.ok(editor.includes("const discard = useCallback(") && stopsSaving, `${file}: nothing is saved at a record being deleted or let go of`);
  }
});

test("Save can be pressed only with something unsaved that a press would write, and each editor says why when it cannot", () => {
  const clean = { gone: false, conflict: false, error: null, saving: false, dirty: false };
  for (const words of [noteSaveHeldWords, drawSaveHeldWords]) {
    assert.equal(words({ ...clean, dirty: true }), null, "unsaved: Save writes");
    assert.equal(words({ ...clean, dirty: true, error: "the node was away" }), null, "a save that failed is tried again by the button");
    for (const held of [clean, { ...clean, dirty: true, saving: true }, { ...clean, dirty: true, conflict: true }, { ...clean, gone: true }]) {
      assert.equal(typeof words(held), "string", "nothing to save, a save under way, a conflict, a record gone: each a reason");
    }
    assert.equal(new Set([clean, { ...clean, dirty: true, saving: true }, { ...clean, dirty: true, conflict: true }, { ...clean, gone: true }].map(words)).size, 4, "four reasons, each its own sentence");
  }
  assert.equal(saveHeld(saveState({ ...clean, dirty: true })), null);
  assert.equal(saveHeld(saveState({ ...clean, error: "x" })), "saved", "a failure that left nothing unsaved is not a reason to save");
});

test("the question is one dialog — the IDE's tabs, the notes panel and the Draw panel draw it", () => {
  const dialog = read("shell/UnsavedDialog.tsx");
  assert.equal((dialog.match(/<Button\b/g) ?? []).length, 3, "Cancel · Don't save · Save");
  assert.ok(dialog.includes("GUARD_VERBS.cancel") && dialog.includes("GUARD_VERBS.discard") && dialog.includes("GUARD_VERBS.save"), "the platform's own words");
  for (const file of ["views/Workbench.tsx", "notes/NoteOverlay.tsx", "draw/DrawOverlay.tsx"]) {
    assert.ok(read(file).includes("<UnsavedDialog"), `${file} draws it`);
  }
  assert.ok(!read("views/Workbench.tsx").includes("GUARD_VERBS"), "the workbench no longer spells the footer itself");
  const guard = read("shell/documentGuard.ts");
  assert.ok(guard.includes("registerDirtySource(key, next)"), "a hold is a dirty source: the quit question counts it and the close flow saves it");
  assert.ok(guard.includes("if (clean) go();"), "Save proceeds only once the hold saved clean");
});

test("a floating editor's header gives the scope's name up before it squeezes the title", () => {
  // At the narrow opening width the title had some eighty pixels beside a chip that kept its whole word.
  for (const [file, under] of [["notes/NoteEditor.tsx", "@max-lg:sr-only"], ["draw/DrawEditor.tsx", "@max-xl:sr-only"]]) {
    const editor = read(file);
    assert.ok(editor.includes('<header className="@container flex shrink-0 items-center gap-1 border-b border-hairline px-2 py-1.5">'), `${file}: the header is what the chip measures`);
    assert.ok(editor.includes(`<span className="min-w-0 truncate ${under}">{scopeName}</span>`), `${file}: the glyph stays, the word is still read out, and the tooltip says it whole`);
  }
});

test("New drawing says its steps in the order the dialog has them", () => {
  const words = t("draw-new-description");
  assert.ok(words.indexOf("Name") < words.indexOf("filed") && words.indexOf("filed") < words.indexOf("picture"), "the name, where it is filed, then the picture");
});
