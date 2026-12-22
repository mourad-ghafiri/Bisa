/**
 * Draw, as the desktop draws it (19 — Drawings) — source-text facts that
 * hold the shape across the files: the overlay and the bridge are mounted
 * outside the routed screen; the panel is a pane at `z-40` that yields to the
 * native layer when maximized; the canvas is reached through the kit's third
 * entry, with its assets pointed home and the image tool off; an agent's
 * skeleton keeps its ids and a snapshot rides as an upload; the footer, the
 * keymap and Settings carry the feature. Run with
 * `node --test desktop/src/scenarios/draw.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { COMMANDS } from "../shell/keymapModel.mjs";
import { FIRST_PLACES } from "../ui/firstPlacesModel.mjs";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");
const root = join(src, "..", "..");
const read = (rel) => readFileSync(join(src, rel), "utf8");
const readRoot = (rel) => readFileSync(join(root, rel), "utf8");

test("the overlay and the bridge are mounted in App.tsx outside the routed screen, and the content box is published for maximize", () => {
  const app = read("App.tsx");
  const screen = app.indexOf("<Screen route={route} />");
  for (const mount of ["<DrawOverlay />", "<DrawPanel />"]) {
    const at = app.indexOf(mount);
    assert.ok(at > screen, `${mount} is mounted, and not inside the screen`);
  }
  assert.ok(app.includes('OverlayBoundary name="draw panel"'), "the panel has its own boundary");
  assert.ok(app.includes("publishContentBox(el.getBoundingClientRect())"), "the content column's box is published from the one observer");
  assert.ok(app.includes("LAYOUT_CHANGED, onLayout"), "and re-read when the layout moves");
});

test("the panel is a pane at z-40 on the shared maximized frame, and Escape asks the canvas first", () => {
  const overlay = read("draw/DrawOverlay.tsx");
  assert.ok(overlay.includes("data-pane") && overlay.includes("z-40") && overlay.includes("bg-bg"), "a pane, under every dialog, laying its own ground");
  // The frame itself — the content box, the surface, the fixed style — is `shell/maximizedPanel.ts`'s, guarded in `scenarios/maximize.test.mjs`.
  assert.ok(overlay.includes("useMaximizedPanel(open, maximized)"), "maximized on the frame Notes shares");
  assert.ok(overlay.includes("restoreOnEscape(canvasApi.current?.getAppState()"), "Escape restores only when the canvas has nothing to cancel");
  assert.ok(overlay.includes("createPortal(body, document.body)"));
  assert.ok(overlay.includes('<RepoStrip repo={api.drawingsRepo} subject="Drawings" pulls={false}'), "the repository strip, with no pull");
  assert.ok(overlay.includes("<NewDrawingDialog") && !overlay.includes("newMenuItems"), "New is a dialog, never a menu of places × templates");
  const dialog = read("draw/NewDrawingDialog.tsx");
  assert.ok(dialog.includes("<Tile") && dialog.includes("<TemplatePreview") && dialog.includes('role="radiogroup"'), "a gallery of tiles with previews");
  assert.ok(dialog.includes("titleFollowsTemplate(") && dialog.includes("targets.length > 1 &&"), "the title follows the template; Where only when several places are offered");
  assert.ok(!read("draw/TemplatePreview.tsx").includes("excalidraw"), "a preview never loads the canvas");
});

test("the canvas is the kit's third entry, pointed at this app's assets, with the image tool off and no outside door", () => {
  const entry = read("ui/excalidraw.ts");
  assert.ok(entry.indexOf("EXCALIDRAW_ASSET_PATH") < entry.indexOf('import("@excalidraw/excalidraw")'), "assets pointed home before the module loads");
  assert.ok(entry.includes("/excalidraw/"), "the app's own path");
  const canvas = read("draw/ExcalidrawCanvas.tsx");
  assert.ok(canvas.includes("image: false"), "vector only");
  assert.ok(canvas.includes("loadScene: false") && canvas.includes("saveToActiveFile: false") && canvas.includes("export: false"), "nothing leaves from the canvas's menu");
  assert.ok(!canvas.includes("WelcomeScreen") && !canvas.includes("LiveCollaboration"), "no welcome screen, no collaboration door");
  assert.ok(read("ui/excalidraw.css").includes(".library-menu-browse-button"), "the public library site is not offered");
  assert.ok(!read("ui/index.ts").toLowerCase().includes("excalidraw"), "the kit index carries no canvas");
  const pkg = JSON.parse(readRoot("desktop/package.json"));
  assert.equal(pkg.scripts.predev, "node scripts/sync-excalidraw-assets.mjs");
  assert.equal(pkg.scripts.prebuild, "node scripts/sync-excalidraw-assets.mjs");
  assert.ok(readRoot(".gitignore").includes("desktop/public/excalidraw/"), "the copied fonts are not committed");
});

test("the bridge keeps an agent's ids, saves through the guarded PATCH, and uploads a snapshot rather than sending bytes", () => {
  const bridge = read("draw/drawBridge.ts");
  assert.ok(bridge.includes("regenerateIds: false"), "an agent's ids are kept");
  assert.ok(bridge.includes("api.patchDrawing(detail.id, { scene: { elements, app_state }, base_hash: base })"), "the same guarded save the editor uses");
  assert.ok(bridge.includes("api.uploadAttachment(file, AbortSignal.timeout(UPLOAD_MS))"), "a snapshot is an upload");
  assert.ok(bridge.includes("api.answerDrawingRequest(pending.id, result)"), "and every request is answered");
  assert.ok(bridge.includes("liveSceneFor(detail.id)") && bridge.includes("offscreenApi()"), "the live canvas when the drawing is open, the offscreen one otherwise");
  const panel = read("draw/DrawPanel.tsx");
  assert.ok(panel.includes("DRAW_PRESENCE_MS") && panel.includes(".drawingRequests()"), "the presence read is the desktop's heartbeat");
  assert.ok(panel.includes('e.payload.type === "drawing_request"'), "and each frame is heard");
  const offscreen = read("draw/OffscreenScene.tsx");
  assert.ok(offscreen.includes('visibility: "hidden"') && !offscreen.includes('display: "none"'), "the offscreen canvas has a laid-out box");
});

test("the editor saves against the store's hash, adopts theirs on a conflict, and hears its own drawing's changes", () => {
  const editor = read("draw/DrawEditor.tsx");
  const overlay = read("draw/DrawOverlay.tsx");
  assert.ok(editor.includes("base_hash: atStore(s.auto, lastSaved(s.id, api_)?.hash ?? null).savedHash"), "the hash the store last gave through this canvas");
  assert.ok(editor.includes("saveConflicted") && editor.includes("CaptureUpdateAction.NEVER"), "a 409 freezes saving; adopting theirs is not undoable");
  assert.ok(!editor.includes("useEngineEvents("), "the editor is no subscriber of its own");
  assert.ok(editor.includes("heard.drawing === live.current.id") && overlay.includes("if (e.payload.drawing === active) setHeard({ drawing: active, hash: e.payload.hash, removed: e.payload.removed === true });"), "the overlay hands the open drawing's frame down, so one heard before the editor mounted is judged on the mount");
  assert.ok(overlay.includes("setHeard({ drawing: row.id, hash: row.hash })"), "and on reconnect the row's hash is judged as a frame would be");
  assert.ok(editor.includes("reloadDecision("), "and decides with the model");
  assert.ok(editor.includes('origin={{ kind: "drawing", id: detail.id }}') && editor.includes("<ConversationDrawer"), "the Ask drawer is the shared conversation drawer, about the drawing");
});

test("the footer, the keymap, Settings and the wire carry the feature", () => {
  const footer = read("shell/StatusBar.tsx");
  assert.ok(footer.includes("<DrawStat />"), "the footer draws the one Draw switch");
  // The two docks stand Draw then Notes from the left (the defaults: Draw 84 from the right, Notes 24), and so do their switches under them.
  assert.ok(footer.indexOf("<DrawStat />") < footer.indexOf("icon={ICON.note}"), "the footer's Draw switch stands before the Notes switch, as the docks do");
  const stat = read("shell/DrawStat.tsx");
  assert.ok(stat.includes("icon={ICON.draw}") && stat.includes("setDrawDockVisible(!dockVisible)"), "the switch shows or hides the dock");
  assert.ok(stat.includes("useBusyDrawings()") && stat.includes("<WorkingDot"), "and wears a dot while an agent draws");
  const command = COMMANDS.find((c) => c.id === "toggle_draw");
  assert.ok(command, "toggle_draw is a keymap command");
  assert.equal(command.chords.default, "Mod+Alt+D");
  assert.ok(read("shell/shortcuts.ts").includes('case "toggle_draw":'), "and the handler answers it");
  const settings = read("views/Settings.tsx");
  // The rail is `settingsLink.mjs`'s; the screen draws the panel under the tab's id.
  assert.ok(read("views/_settings/settingsLink.mjs").includes('panel("draw", t("screens-settings-draw"),'), "the rail has the Draw panel");
  assert.ok(settings.includes('panel.id === "draw" &&') && settings.includes('<RegistryPanel group="draw" />') && settings.includes("<DrawPanel />"), "Settings draws both panels under it");
  const hand = read("types.hand.ts");
  assert.ok(hand.includes('type: "drawing_changed"') && hand.includes('type: "drawing_request"'), "both frames are typed");
  assert.ok(read("activity.ts").includes("drawing_changed: true") && read("activity.ts").includes("drawing_request: true"), "and the exhaustiveness map knows them");
  const noteOverlay = read("notes/NoteOverlay.tsx");
  assert.ok(noteOverlay.includes('<RepoStrip repo={api.notesRepo} subject="Notes" pulls'), "the notes overlay draws the same strip");
});

test("each dock wears a count of its own — every record there is, kept by the frames whether or not the panel is open — and no panel hands one down", () => {
  // The panel's list is one tab's and alive only while it is open; a badge fed from it was absent
  // after a launch and frozen while the panel was closed. The dock reads its own live count.
  for (const [dock, hook, store] of [
    ["notes/NoteDock.tsx", "useNoteCount()", "notes/noteCount.ts"],
    ["draw/DrawDock.tsx", "useDrawingCount()", "draw/drawingCount.ts"],
  ]) {
    const text = read(dock);
    assert.ok(text.includes(`const count = ${hook};`), `${dock} reads its own count`);
    assert.ok(text.includes("countBadge") && text.includes("showCount && Boolean(count) && ("), `${dock} paints it only when the badge is on and the count is some`);
    assert.ok(read(store).includes("createLiveCount({"), `${store} is a live count`);
  }
  for (const [overlay, dock] of [
    ["notes/NoteOverlay.tsx", "<NoteDock />"],
    ["draw/DrawOverlay.tsx", "<DrawDock />"],
  ]) {
    const text = read(overlay);
    assert.ok(text.includes(dock), `${overlay} draws the bare dock`);
    assert.ok(!/<(?:Note|Draw)Dock[^>]*\bcount=/.test(text), `${overlay} hands no count down`);
  }
  // The factory: one read per burst of frames, read again when the bus comes back, answers in
  // order, and nothing left ticking once nothing shows the count.
  const live = read("shell/liveCount.ts");
  assert.ok(live.includes('busSubscribe({ stream: "engine" }, '), "it hears every engine frame — a goal's deletion is goal-scoped");
  assert.ok(live.includes("reloadOnReconnect(watchConnection, "), "and reads again when the bus comes back");
  assert.ok(live.includes("const latest = createLatest();") && live.includes("latest.close();") && live.includes("latest.open();"), "answers land in order, through strict mode's remount");
  const stop = live.slice(live.indexOf("function stop()"), live.indexOf("function subscribe("));
  assert.ok(stop.includes("clearTimeout(flush)") && stop.includes("inFlight?.abort()"), "the last listener leaving ends the timer and the read");
  assert.ok(live.includes("if (listeners.size === 1) start();") && live.includes("if (listeners.size === 0) stop();"), "the first listener starts it, the last stops it");
});

test("the panel's × is there whatever is open — the list, a note, a drawing — and an agent is asked with the agent glyph", () => {
  // The × closes the panel and keeps the open record the open one (`setNotesOpen(false)` / `setDrawOpen(false)`, through
  // the leave guard); Back is what returns to the list. Both live in every header, so the way out never moves.
  for (const [file, close, label] of [
    ["notes/NoteOverlay.tsx", "setNotesOpen(false)", "notes-note-overlay-close-notes"],
    ["notes/NoteEditor.tsx", "setNotesOpen(false)", "notes-note-overlay-close-notes"],
    ["draw/DrawOverlay.tsx", "setDrawOpen(false)", "draw-overlay-close"],
    ["draw/DrawEditor.tsx", "setDrawOpen(false)", "draw-overlay-close"],
  ]) {
    const src = read(file);
    assert.ok(src.includes(`onClick={() => ${close}}`) && src.includes(`aria-label={${file.endsWith("Editor.tsx") ? "t" : "tr"}("${label}")}`), `${file}: the panel's ×`);
  }
  for (const file of ["notes/NoteEditor.tsx", "draw/DrawEditor.tsx"]) {
    const src = read(file);
    assert.ok(src.includes("<ICON.agent size={14} aria-hidden />") && !src.includes("ICON.dm"), `${file}: Ask an agent wears the agent glyph, not a message bubble`);
  }
});

test("a note or a drawing is deleted from its list row, asked first in the editor's own words", () => {
  // The trash is the row's sibling, never nested in the row's button, and shows on hover or focus (`row-actions`);
  // it asks in the danger dialog the editor asks in, then calls the same delete, and a record already gone just leaves.
  for (const [file, del, label, words, gone] of [
    ["notes/NoteOverlay.tsx", "api.deleteNote(n.id)", "notes-note-overlay-delete-note", "notes-note-editor-delete-title", 'noteRefusal(e.status) === "gone"'],
    ["draw/DrawOverlay.tsx", "api.deleteDrawing(r.id)", "draw-overlay-delete-drawing", "draw-editor-delete-title", "e.status === 404"],
  ]) {
    const src = read(file);
    assert.ok(src.includes('className="group relative"') && src.includes("row-actions anim absolute"), `${file}: the row holds its trash beside the row's button`);
    assert.ok(src.includes(`aria-label={tr("${label}"`) && src.includes("<ICON.delete size={13} aria-hidden />"), `${file}: the trash names the record it deletes`);
    assert.ok(src.includes("<ConfirmDialog") && src.includes(`tr("${words}"`) && /confirmLabel=\{[^}]+\}\s+danger/.test(src), `${file}: asked first, in a danger dialog`);
    assert.ok(src.includes(del) && src.includes(gone) && src.includes("sayFailure("), `${file}: the same delete, gone counts as done, a failure said through the kit`);
  }
});

test("the Draw shell: off is off everywhere, the dock clears the panels, and one Escape does one thing", () => {
  const status = read("shell/DrawStat.tsx");
  assert.ok(status.includes("if (!enabled) return null;"), "with Draw off, the footer has no switch for a dock that is not there");
  const panel = read("draw/DrawPanel.tsx");
  assert.ok(panel.includes("const on = read && enabled;"), "nothing is served before the settings are read: the default must not serve a machine that turned Draw off");
  const store = read("draw/drawStore.ts");
  // The default is the bottom row's (`ui/firstPlacesModel.mjs`): one table for the two docks and the pet, so none stands on another.
  assert.ok(store.includes("const DEFAULT_DOCK: Placement = FIRST_PLACES.draw;"), "the default is the table's");
  const dock = [null, FIRST_PLACES.draw.x, FIRST_PLACES.draw.y];
  assert.deepEqual([FIRST_PLACES.draw.h, FIRST_PLACES.draw.v], ["right", "bottom"]);
  // The docks' row stands above the footer (the paint's clamp, `dockModel`'s `bottom`), and the floating panels end
  // above that row — footer, 8, a 48px dock, 8 — so a dock on the row covers neither panel's corner and no footer toggle.
  const kit = read("ui/Dock.tsx");
  assert.ok(kit.includes('export const PANEL_ABOVE_DOCKS = "bottom-[calc(var(--spacing-chrome)+64px)] max-h-[calc(100vh-var(--spacing-chrome)*2-72px)]";'), "one literal for where a panel ends and how tall it may be");
  assert.ok(kit.includes("bottom: aboveFooter ? chrome : 0"), "the footer is as tall as the chrome, and only a dock that asks is kept above it");
  for (const file of ["notes/NoteDock.tsx", "draw/DrawDock.tsx"]) assert.ok(read(file).includes("useDockViewport(DOCK_SIZE, { aboveFooter: true })"), `${file}: painted above the footer`);
  assert.ok(Number(dock[2]) + 48 <= 8 + 48 + 8 + 24, "the default stands on the docks' row once clamped: under the panels' bottom edge");
  assert.ok(Number(dock[1]) >= 24 + 48 + 8, "and beside the notes dock, not on it");
  const overlay = read("draw/DrawOverlay.tsx");
  assert.ok(overlay.includes("const canvasBusy = onCanvas !== null && !restoreOnEscape(canvasApi.current?.getAppState() ?? null);"), "a canvas with something of its own to cancel keeps the key — and only a canvas that is there is asked");
  assert.ok(overlay.includes("const step = panelEscape({ taken: e.defaultPrevented || canvasBusy, maximized, inDocument: onCanvas !== null });"), "a search box that took the key keeps it, as the Notes panel's does");
  const app = read("App.tsx");
  assert.ok(app.includes('closest("[data-terminal-panel], [data-draw-canvas]")'), "the canvas's own Escape — a shape let go of — does not also close the Details pane");
  const preview = read("draw/TemplatePreview.tsx");
  assert.ok(preview.includes("useId()") && !preview.includes('id="tpl-arrow"'), "each preview's arrowhead is its own: one id per document");
  for (const file of ["draw/library/drawing.mjs", "draw/library/software.mjs", "draw/library/stickers.mjs"]) {
    const words = [...read(file).matchAll(/(?:box|caption|title|frame|sticky|label)\("[a-z0-9-]+",(?: -?\d+,){0,4} "([A-Z][a-z]+[^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(words, [], `${file}: a shape's words are the catalogue's`);
  }
});

test("the empty Drawings panel says where a drawing lives: on this machine unless its repository is pushed — never that it travels to the workspace", () => {
  // `docs/architecture/19-drawings.md`: "Drawings do not sync" — a decision of the hardening pass. The first screen says the same.
  const catalog = readRoot("locales/en/desktop/draw.ftl");
  const line = catalog.split("\n").find((l) => l.startsWith("draw-overlay-nothing-here-yet = "));
  assert.equal(line, "draw-overlay-nothing-here-yet = Nothing here yet. A drawing stays on this machine unless you push its repository, and an agent can draw into it.");
  assert.ok(!/travels to everyone/.test(catalog), "no message promises a sharing that does not exist");
  assert.match(readRoot("docs/architecture/19-drawings.md"), /\*\*Drawings do not sync\.\*\*/, "the decision the words follow");
  assert.ok(read("draw/DrawOverlay.tsx").includes('all: tr("draw-overlay-nothing-here-yet"),'), "drawn by the panel's empty state");
});

test("New drawing opens on its name, selected, with the gallery under it and every blurb whole", async () => {
  const { t } = await import("../i18n/l10n.mjs");
  const { TEMPLATES } = await import("../draw/templates/index.mjs");
  const dialog = read("draw/NewDrawingDialog.tsx");
  // Focus went to Name at the bottom: at 1024 the dialog opened scrolled, the first row of pictures — the chosen one among them — above the fold.
  assert.ok(dialog.indexOf('htmlFor="new-drawing-title"') < dialog.indexOf('role="radiogroup"'), "Name and Where stand above the gallery");
  assert.ok(dialog.includes("titleBox.current?.select();"), "the proposed name is selected: typing replaces it");
  // A tile's blurb is clamped to two lines of about thirty characters at the dialog's narrowest: three were cut mid-sentence.
  for (const tpl of TEMPLATES) assert.ok(tpl.blurb.length <= 56, `${tpl.id}: “${tpl.blurb}” fits two lines`);
  assert.equal(t("draw-overlay-here", { t: "Storefront" }), t("notes-note-overlay-here", { t: "Storefront" }), "the place you stand on is marked one way in both panels");
});
