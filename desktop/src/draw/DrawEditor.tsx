/**
 * A drawing on the canvas (19 — Drawings): a header bar — back, the title,
 * the status, *Save*, the Ask drawer, maximize, delete and the panel's × —
 * over the canvas,
 * with the drawer beside it when it is open. *Save* saves now (⌘S too);
 * leaving with unsaved strokes asks through the panel's leave guard
 * (`shell/documentGuard.ts`), and *Delete* asks first.
 *
 * # Saving
 *
 * Every stroke the canvas reports is compared with what the store last
 * confirmed (`liveScene.lastSaved`): a hover changes nothing, a stroke bumps
 * an element's version. A change arms the timer; the timer saves the scene
 * — the drawn elements and the two facts of the app state — against the
 * hash the store last gave, one PATCH in flight at a time
 * (`autosaveModel.mjs`). A 409 means somebody drew meanwhile: saving stops,
 * the bar says so, and *Take theirs* adopts what is there — a drawing has no
 * textual merge, so the strokes since are the price, said in words.
 *
 * A `drawing_changed` frame for this drawing whose hash is not the one last
 * saved means somebody else drew: a clean canvas reloads; a dirty one is a
 * conflict, resolved the same way. The frames reach the editor through the
 * overlay (`heard`), the one subscriber, so a frame between the detail's
 * read and this mount is judged on the mount. The bridge saves through the
 * same `liveScene` record when it draws on this canvas, so an agent's stroke
 * landing here is never mistaken for somebody else's write; a save it made
 * offscreen moves no record of ours and arrives as that frame.
 *
 * The canvas is **live from its first change**: Excalidraw hands its API
 * over before the scene loads and reports nothing while loading, so the
 * first `onChange` is the load, and the record is made from it — never from
 * the empty canvas the API arrived on, which read every drawing as moved. A
 * reload asked before the canvas was there is owed to that first change.
 *
 * **What is saved is what the canvas last reported** (`latest`), never what
 * the canvas's API answers at the moment of the save: the save that flushes
 * on the way out runs after the canvas has unmounted, when its API reads as
 * an empty scene — and an empty scene at the right hash is a save the store
 * takes. Nothing is armed once the editor is gone.
 *
 * A save the node refuses for what the scene holds is said and not sent
 * again until the canvas changes; one the node could not take is tried
 * again at growing waits. A drawing deleted elsewhere is said as gone: the
 * canvas keeps what is on it, to be kept as a new drawing.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "../api";
import { errorFields, log } from "../log";
import type { DrawingDetail } from "../types";
import { Button, Chip, ConfirmDialog, Tooltip } from "../ui";
import { cn } from "../ui/cn";
import { ICON } from "../ui/icons";
import { loadExcalidraw } from "../ui/excalidraw";
import type { AppState, ExcalidrawImperativeAPI, OrderedExcalidrawElement } from "../ui/excalidraw";
import { abandoned, adoptDecision, adopted, atStore, changed, failureKind, frameHeard, heardAfterSave, opened, rearms, reloadDecision, reloadOwed, retryDelay, saveAsked, saveConflicted, saveFailed, saveGone, saveLanded } from "./autosaveModel.mjs";
import type { Autosave } from "./autosaveModel.mjs";
import { MAX_DRAWING_TITLE_CHARS, canvasAppState, copyTitle, drawSaveHeldWords, drawStatusTone, drawStatusWords, drawnElements, persistedAppState, sceneMoved } from "./drawModel.mjs";
import { ExcalidrawCanvas } from "./ExcalidrawCanvas";
import { ConversationDrawer } from "../views/_studio/ConversationDrawer";
import { lastSaved, noteSaved, registerLiveScene, unregisterLiveScene } from "./liveScene";
import { MaximizeToggle } from "../shell/MaximizeToggle";
import { isSaveChord, useDocumentHold } from "../shell/documentGuard";
import { drawGuard, setDrawAskOpen, setDrawOpen, toggleDrawMaximized, useDrawOverlay } from "./drawStore";
import { t } from "../i18n/l10n.mjs";

type ExcalidrawModule = typeof import("@excalidraw/excalidraw");

export function DrawEditor({
  detail,
  scopeName,
  scopeIcon,
  onSaved,
  onBack,
  onDeleted,
  onCopied,
  onApi,
  heard,
}: {
  detail: DrawingDetail;
  /** What the drawing is about, in the words the list's chip uses. */
  scopeName: string;
  /** The glyph the list's chip wears for what the drawing is about. */
  scopeIcon: (typeof ICON)["draw"];
  onSaved: (next: DrawingDetail) => void;
  onBack: () => void;
  onDeleted: () => void;
  /** What is on the canvas was kept as a new drawing — this one is left for it; `gone` when this one no longer exists. */
  onCopied: (copy: DrawingDetail, gone: boolean) => void;
  /** The canvas's API as it mounts, for the panel's Escape rule. */
  onApi: (api: ExcalidrawImperativeAPI | null) => void;
  /**
   * The latest `drawing_changed` the overlay heard for this drawing — its
   * hash — judged here (`reloadDecision`): the overlay is the one subscriber,
   * so a frame heard before this editor mounted is judged on its mount.
   */
  heard: { drawing: string; hash: string; removed?: boolean } | null;
}) {
  const { saveDelay, maximized, askOpen } = useDrawOverlay();
  // Read at arm time, through a ref: `save` is made once and re-arms
  // through the `arm` it closed over, which must still take the delay as
  // the preference stands now, not as it stood when `save` was made.
  const delay = useRef(saveDelay);
  delay.current = saveDelay;
  const [mod, setMod] = useState<ExcalidrawModule | null>(null);
  const [title, setTitle] = useState(detail.title);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  /** Somebody else drew while this canvas had strokes of its own: saving waits for the person to settle it. */
  const [conflict, setConflict] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The drawing was deleted elsewhere: nothing more is saved to it; the canvas keeps what is on it. */
  const [gone, setGone] = useState(false);
  const [copying, setCopying] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const canvas = useRef<ExcalidrawImperativeAPI | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The save in the air, for whoever must wait for it. */
  const running = useRef<Promise<boolean> | null>(null);
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;
  /** *Take theirs*, for the save that finds somebody else's scene once it answered — set below, where it is defined. */
  const adoptRef = useRef<(explicit?: boolean) => Promise<void>>(() => Promise.resolve());
  /** Whether there are unsaved strokes, as the leave guard reads it between renders. */
  const dirtyRef = useRef(false);
  /** The scene as the canvas last reported it — what a save sends. Never read back from the canvas, which reads as empty once it has unmounted. */
  const latest = useRef<{ elements: readonly OrderedExcalidrawElement[]; app: ReturnType<typeof persistedAppState> } | null>(null);
  /** Strokes counted, so a read that comes back knows whether the pen moved while it was out. */
  const strokes = useRef(0);
  /** The editor has unmounted: a save still in the air lands, and arms nothing after it. */
  const unmounted = useRef(false);
  const live = useRef<{ id: string; auto: Autosave; lastAppState: ReturnType<typeof persistedAppState> }>({
    id: detail.id,
    auto: opened(detail.hash),
    lastAppState: detail.scene.app_state ? persistedAppState(canvasAppState(detail.scene.app_state)) : persistedAppState(null),
  });

  useEffect(() => {
    void loadExcalidraw()
      .then(setMod)
      .catch((e: unknown) => {
        log.warn("draw", "the canvas could not be loaded", errorFields(e));
        setError(t("draw-editor-could-not-load-canvas"));
      });
  }, []);

  /** The scene the store last confirmed through this canvas, so its next change is measured against it. */
  const confirm = useCallback((id: string, hash: string, elements: readonly OrderedExcalidrawElement[]) => {
    const api_ = canvas.current;
    if (api_) noteSaved(id, { hash, elements }, api_);
  }, []);

  const save = useCallback(async (): Promise<boolean> => {
    const s = live.current;
    const api_ = canvas.current;
    const scene = latest.current;
    if (!api_ || !scene) return false;
    const asked = saveAsked(s.auto);
    s.auto = asked.next;
    if (!asked.run) return running.current ?? (!s.auto.dirty && !s.auto.conflicted);
    setSaving(true);
    const elements = drawnElements(scene.elements);
    const app_state = scene.app;
    const run = (async () => {
      try {
        const { drawing } = await api.patchDrawing(s.id, { scene: { elements, app_state }, base_hash: atStore(s.auto, lastSaved(s.id, api_)?.hash ?? null).savedHash });
        s.auto = saveLanded(s.auto, drawing.hash);
        s.lastAppState = app_state;
        confirm(s.id, drawing.hash, elements);
        setConflict(false);
        setError(null);
        onSavedRef.current(drawing);
      } catch (e) {
        const kind = failureKind(e instanceof ApiError ? e.status : null);
        if (kind === "conflict") {
          s.auto = saveConflicted(s.auto);
          setConflict(true);
        } else if (kind === "gone") {
          // Deleted under the canvas: no save can land, so none is tried again; what is drawn stays to be kept as a new drawing.
          s.auto = saveGone(s.auto);
          setGone(true);
        } else if (kind === "refused") {
          // The scene itself is what the node will not keep — said in its own sentence, and not sent again until the canvas changes.
          s.auto = saveFailed(s.auto, "refused");
          setError(t("draw-editor-save-refused", { why: e instanceof Error ? e.message : String(e) }));
        } else {
          s.auto = saveFailed(s.auto, "retry");
          setError(t("draw-editor-could-not-save"));
        }
      } finally {
        running.current = null;
        setSaving(false);
        // A frame heard while this save was in the air is judged now that it
        // answered: the save's own echo is nothing — and so is the bridge's,
        // which saves through this canvas's record — any other hash is
        // somebody else's scene (`heardAfterSave`).
        const late = heardAfterSave(atStore(live.current.auto, lastSaved(live.current.id, api_)?.hash ?? null));
        live.current.auto = late.next;
        // An editor that has gone adopts nothing and arms nothing: its last save was the flush.
        if (!unmounted.current) {
          if (late.decision === "reload") void adoptRef.current();
          else if (late.decision === "conflict") {
            live.current.auto = saveConflicted(live.current.auto);
            setConflict(true);
          }
          setDirty(live.current.auto.dirty);
          if (rearms(live.current.auto)) arm();
        }
      }
      return !live.current.auto.dirty && !live.current.auto.conflicted;
    })();
    running.current = run;
    return run;
    // `arm` is defined below and depends on `save` in turn; the re-arm reads
    // it through the closure at run time, when it exists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirm]);

  /** Save now and say whether the canvas is clean afterwards — the hold's save, and the Save button's. */
  const saveNow = useCallback(async (): Promise<boolean> => {
    for (let round = 0; round < 3; round++) {
      if (running.current) await running.current;
      else if (!(await save())) return false;
      const a = live.current.auto;
      if (a.conflicted) return false;
      if (!a.dirty && !a.inFlight && !running.current) return true;
    }
    return false;
  }, [save]);

  /** Let go: nothing drawn since the last save is saved. */
  const discard = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    live.current.auto = abandoned(live.current.auto);
    // Read by the leave guard before the next render: let go of now, not at the next paint.
    dirtyRef.current = false;
    setDirty(false);
  }, []);

  const arm = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    // After a save the node could not take, the wait grows (`retryDelay`): a node that is down is not sent the whole scene at every tick.
    timer.current = setTimeout(() => void save(), retryDelay(delay.current, live.current.auto.failures));
  }, [save]);

  /** Every change the canvas reports: the first is the load; then a stroke arms a save and a hover does not. */
  const onChange = useCallback(
    (elements: readonly OrderedExcalidrawElement[], appState: AppState) => {
      const s = live.current;
      const api_ = canvas.current;
      if (!api_) return;
      const app = persistedAppState(appState);
      // Kept for the save, which sends this and never asks the canvas again.
      latest.current = { elements, app };
      const saved = lastSaved(s.id, api_);
      // The first change the canvas reports is the load — Excalidraw says
      // nothing while it loads — so the record is made from it, at the hash
      // the drawing was read at: nothing is dirty, and a reload owed while
      // the canvas was not there is done now.
      if (!saved) {
        registerLiveScene(s.id, api_, { hash: s.auto.savedHash, elements });
        s.lastAppState = app;
        if (s.auto.owed) void adoptRef.current();
        return;
      }
      const movedApp = app.view_background_color !== s.lastAppState.view_background_color || app.grid !== s.lastAppState.grid;
      if (!movedApp && !sceneMoved(elements, saved.elements)) return;
      strokes.current += 1;
      // Nothing is saved to a drawing that is gone; its canvas is still drawn on, to be kept as a new one.
      if (s.auto.gone) return;
      s.auto = changed(s.auto);
      if (!dirty) setDirty(true);
      if (!s.auto.conflicted) arm();
    },
    [arm, dirty],
  );

  /**
   * Take what is there: the store's scene replaces the canvas's, and saving
   * resumes. `explicit` is the person's *Take theirs*; a reload a frame
   * asked for replaces the canvas only if no stroke landed while its read
   * was out (`adoptDecision`) — otherwise it is a conflict to settle.
   */
  const adopt = useCallback(async (explicit = false) => {
    const api_ = canvas.current;
    const m = mod;
    if (!api_ || !m || !lastSaved(live.current.id, api_)) {
      // Not loaded yet: the load would wipe whatever is put on the canvas
      // now, so the reload is owed to the first change the canvas reports.
      live.current.auto = reloadOwed(live.current.auto);
      return;
    }
    const strokesAtAsk = strokes.current;
    try {
      const { drawing } = await api.drawing(live.current.id);
      if (unmounted.current) return;
      if (adoptDecision(explicit, strokesAtAsk, strokes.current) === "conflict") {
        live.current.auto = saveConflicted(live.current.auto);
        setConflict(true);
        setDirty(true);
        return;
      }
      const elements = m.restoreElements(drawing.scene.elements as Parameters<typeof m.restoreElements>[0], null, { repairBindings: true });
      api_.updateScene({ elements, appState: canvasAppState(drawing.scene.app_state), captureUpdate: m.CaptureUpdateAction.NEVER });
      live.current.auto = adopted(live.current.auto, drawing.hash);
      live.current.lastAppState = persistedAppState(canvasAppState(drawing.scene.app_state));
      const shown = api_.getSceneElements();
      confirm(drawing.id, drawing.hash, shown);
      latest.current = { elements: shown, app: live.current.lastAppState };
      setTitle(drawing.title);
      setConflict(false);
      setError(null);
      setDirty(false);
      onSavedRef.current(drawing);
    } catch (e) {
      if (failureKind(e instanceof ApiError ? e.status : null) === "gone") {
        live.current.auto = saveGone(live.current.auto);
        setConflict(false);
        setGone(true);
        setDirty(false);
      } else setError(t("draw-editor-could-not-re-read"));
    }
  }, [confirm, mod]);

  adoptRef.current = adopt;

  // Somebody else drew: reload when clean, conflict when not; our own save's
  // echo is nothing — the bridge's through this canvas too — and while a save
  // is in the air a frame may be that echo outrunning the answer, so it waits
  // for it. The frames come down from the overlay, the one subscriber.
  const judge = useCallback((hash: string, removed: boolean) => {
    const api_ = canvas.current;
    // Deleted elsewhere: said, and saved to no more — the canvas keeps what is on it.
    if (removed) {
      if (timer.current) clearTimeout(timer.current);
      live.current.auto = saveGone(live.current.auto);
      setConflict(false);
      setGone(true);
      setDirty(false);
      return;
    }
    if (live.current.auto.gone) return;
    const decision = reloadDecision(atStore(live.current.auto, lastSaved(live.current.id, api_ ?? undefined)?.hash ?? null), hash);
    if (decision === "reload") void adoptRef.current();
    else if (decision === "wait") live.current.auto = frameHeard(live.current.auto, hash);
    else if (decision === "conflict") {
      live.current.auto = saveConflicted(live.current.auto);
      setConflict(true);
    }
  }, []);
  useEffect(() => {
    if (heard && heard.drawing === live.current.id) judge(heard.hash, heard.removed === true);
  }, [heard, judge]);

  // Flush once on unmount, and forget the live scene once the flush has
  // landed — the save reads and writes that record, so it must outlive it —
  // this canvas's record alone: a canvas that took the drawing meanwhile
  // keeps its own.
  // Mounted — again, under a development double mount, whose simulated
  // unmount must not leave the editor counted as gone for good: with the
  // flag stuck, a save that landed changed nothing on screen.
  useEffect(() => {
    unmounted.current = false;
  }, []);
  useEffect(
    () => () => {
      unmounted.current = true;
      if (timer.current) clearTimeout(timer.current);
      const id = live.current.id;
      const api_ = canvas.current;
      // The flush sends the last scene the canvas reported (`latest`) — the canvas itself has unmounted by now and reads as empty.
      const flush = live.current.auto.dirty && !live.current.auto.conflicted ? save() : Promise.resolve(false);
      void flush.finally(() => {
        if (api_) unregisterLiveScene(id, api_);
      });
      onApi(null);
    },
    // Unmount only: following `save` or `onApi` would flush and hand the
    // canvas back while the editor is still open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // The API arrives before the scene loads: held, and registered live by the
  // first change the canvas reports (`onChange`), never from an empty canvas.
  const takeApi = useCallback(
    (api_: ExcalidrawImperativeAPI) => {
      canvas.current = api_;
      onApi(api_);
    },
    [onApi],
  );

  const renameIfMoved = async () => {
    const next = title.trim();
    if (next === "" || next === detail.title) {
      setTitle(detail.title);
      return;
    }
    try {
      const { drawing } = await api.patchDrawing(detail.id, { title: next });
      onSavedRef.current(drawing);
    } catch (e) {
      log.warn("draw", "a drawing could not be renamed", { drawing: detail.id, ...errorFields(e) });
      setError(t("draw-editor-could-not-rename"));
    }
  };

  /**
   * Keep what is on the canvas as a new drawing: the way out of a conflict
   * that loses nothing, and the only way to keep a canvas whose drawing was
   * deleted elsewhere. Filed where this one is, under its title with *mine*;
   * this drawing is then let go of, as it stands in the store.
   */
  const keepAsNew = async () => {
    const scene = latest.current;
    if (!scene || copying) return;
    setCopying(true);
    try {
      const { drawing } = await api.createDrawing({
        scope: detail.scope,
        id: detail.scope_id,
        title: copyTitle(title || detail.title, t("draw-editor-copy-suffix")),
        scene: { elements: drawnElements(scene.elements), app_state: scene.app },
      });
      const wasGone = live.current.auto.gone;
      discard();
      onCopied(drawing, wasGone);
    } catch (e) {
      // The node's sentence when it refused the scene itself; a word of ours otherwise.
      setError(failureKind(e instanceof ApiError ? e.status : null) === "refused" ? t("draw-editor-save-refused", { why: e instanceof Error ? e.message : String(e) }) : t("draw-editor-could-not-copy"));
      setCopying(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    // Nothing is saved at a drawing that is going away.
    const before = live.current.auto;
    discard();
    try {
      await api.deleteDrawing(detail.id);
      onDeleted();
    } catch (e) {
      // A drawing already gone is a delete that happened: the editor leaves, as it would have.
      if (failureKind(e instanceof ApiError ? e.status : null) === "gone") {
        onDeleted();
        return;
      }
      // Still here: what was drawn since the last save is saved as before.
      live.current.auto = before;
      setDirty(before.dirty);
      if (rearms(before)) arm();
      log.warn("draw", "a drawing could not be deleted", { drawing: detail.id, ...errorFields(e) });
      setError(t("draw-editor-could-not-delete"));
      setDeleting(false);
    }
  };

  // Where the save stands: a word or two in the header, in its ink, and the reason a Save that cannot be pressed gives. The sentence is the banner's.
  const saveFacts = { gone, conflict, error, saving, dirty };
  const status = drawStatusWords(saveFacts);
  const held = drawSaveHeldWords(saveFacts);
  const ScopeGlyph = scopeIcon;
  dirtyRef.current = dirty;
  // The hold: what the leave guard and the quit question read.
  useDocumentHold(drawGuard, "drawing", detail.id, { dirty: () => dirtyRef.current, save: saveNow, title: () => title, discard });

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      data-draw-editor
      onKeyDownCapture={(e) => {
        // The keymap's `save` — ⌘S by default, a rebinding followed — for this drawing.
        if (isSaveChord(e)) {
          e.preventDefault();
          void saveNow();
        }
      }}
    >
      <header className="@container flex shrink-0 items-center gap-1 border-b border-hairline px-2 py-1.5">
        <Tooltip label={t("draw-editor-back-to-list")}>
          <button type="button" aria-label={t("draw-editor-back-to-list")} onClick={onBack} className="anim flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-text-dim hover:bg-surface-2 hover:text-text">
            <ICON.back size={14} aria-hidden />
          </button>
        </Tooltip>
        <input
          value={title}
          aria-label={t("draw-editor-title")}
          maxLength={MAX_DRAWING_TITLE_CHARS}
          readOnly={gone}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => void (gone ? undefined : renameIfMoved())}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          className="min-w-0 flex-1 bg-transparent text-xs font-medium text-text focus:outline-none"
        />
        {/* What the drawing is about, as the list's rows say it; the whole name in the tip when the chip cuts it. In a narrow panel the glyph stands alone — the word still read out — so the title keeps its room. */}
        <Tooltip label={scopeName}>
          <span className="inline-flex min-w-0 shrink-0">
            <Chip icon={ScopeGlyph} className="max-w-32">
              <span className="min-w-0 truncate @max-xl:sr-only">{scopeName}</span>
            </Chip>
          </span>
        </Tooltip>
        <span aria-live="polite" className={cn("tnum shrink-0 whitespace-nowrap text-2xs", drawStatusTone(saveFacts) === "danger" ? "text-danger" : "text-text-dim")}>
          {status}
        </span>
        <Button size="sm" disabled={held !== null} disabledReason={held ?? undefined} onClick={() => void saveNow()}>
          {t("draw-editor-save")}
        </Button>
        <Tooltip label={askOpen ? t("draw-editor-hide-ask") : t("draw-editor-ask-agent")}>
          <button
            type="button"
            aria-label={t("draw-editor-ask-agent")}
            aria-pressed={askOpen}
            onClick={() => setDrawAskOpen(!askOpen)}
            className={cn("anim flex h-7 w-7 shrink-0 items-center justify-center rounded-control", askOpen ? "bg-selected text-text" : "text-text-dim hover:bg-surface-2 hover:text-text")}
          >
            <ICON.agent size={14} aria-hidden />
          </button>
        </Tooltip>
        {/* The drawing's own verbs end here; a hairline, then the window's. The trash stood between Maximize and Close, one slip from either. It hovers as a list row's trash does. */}
        <Tooltip label={t("draw-editor-delete")}>
          <button type="button" aria-label={t("draw-editor-delete")} disabled={deleting} onClick={() => setConfirmingDelete(true)} className="anim flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-text-dim hover:bg-danger-soft hover:text-danger disabled:opacity-45">
            <ICON.delete size={14} aria-hidden />
          </button>
        </Tooltip>
        <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-hairline" />
        <MaximizeToggle maximized={maximized} onToggle={toggleDrawMaximized} />
        {/* The panel's ×, last as in the list: it closes the panel and keeps this drawing the open one. */}
        <Tooltip label={t("draw-overlay-close")}>
          <button type="button" aria-label={t("draw-overlay-close")} onClick={() => setDrawOpen(false)} className="anim flex h-7 w-7 shrink-0 items-center justify-center rounded-control text-text-dim hover:bg-surface-2 hover:text-text">
            <ICON.close size={13} aria-hidden />
          </button>
        </Tooltip>
      </header>
      <ConfirmDialog
        open={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={() => {
          setConfirmingDelete(false);
          void remove();
        }}
        title={t("draw-editor-delete-title", { title: title.trim() || t("shell-leave-guard-this-drawing") })}
        body={t("draw-editor-delete-body")}
        confirmLabel={t("draw-editor-delete-confirm")}
        danger
      />
      {gone && (
        <div role="status" className="flex shrink-0 items-center gap-2 border-b border-hairline bg-danger-soft py-1 pl-3 pr-2 text-2xs text-danger">
          <span className="min-w-0 flex-1">{error ?? t("draw-editor-gone")}</span>
          <Button size="sm" variant="ghost" disabled={copying} onClick={() => void keepAsNew()}>
            {t("draw-editor-save-as-new")}
          </Button>
        </div>
      )}
      {/* What failed, in a row with the width for it: the header says "Not saved" and no more. A canvas that never loaded says so where the canvas would be. */}
      {error && !gone && mod && (
        <div role="alert" className="shrink-0 border-b border-hairline bg-danger-soft px-3 py-1.5 text-2xs text-danger">
          {error}
        </div>
      )}
      {conflict && !gone && (
        <div className="flex shrink-0 items-center gap-2 border-b border-hairline bg-danger-soft py-1 pl-3 pr-2 text-2xs text-danger">
          <span className="min-w-0 flex-1">{t("draw-editor-strokes-since-are-lost")}</span>
          <Button size="sm" variant="ghost" onClick={() => void adopt(true)}>
            {t("draw-editor-take-theirs")}
          </Button>
          <Button size="sm" variant="ghost" disabled={copying} onClick={() => void keepAsNew()}>
            {t("draw-editor-keep-as-new")}
          </Button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <div className="min-h-0 min-w-0 flex-1">
          {mod ? <ExcalidrawCanvas mod={mod} detail={detail} onApi={takeApi} onChange={onChange} /> : <p className="p-4 text-2xs text-text-dim">{error ?? t("draw-editor-loading-canvas")}</p>}
        </div>
        {askOpen && (
          <ConversationDrawer
            origin={{ kind: "drawing", id: detail.id }}
            icon={<ICON.draw size={14} aria-hidden />}
            subject={detail.title}
            widthKey="bisa.draw.askwidth"
            label={t("draw-editor-ask-width")}
            hint={t("draw-editor-ask-hint")}
          />
        )}
      </div>
    </div>
  );
}
