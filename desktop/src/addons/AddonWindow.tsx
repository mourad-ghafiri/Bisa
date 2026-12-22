/**
 * One addon's window: a sandboxed frame in a box the person can drag — and,
 * as the manifest allows, resize, close, see through (18 — Addons).
 *
 * The frame is `<iframe sandbox="allow-scripts" src=…>` — no
 * `allow-same-origin`, so its origin is opaque; no popups, no forms, no
 * top navigation. Its `src` is the node's token-less files route, never a
 * URL that carries the token. The node's headers fence what the page may
 * load; the shell refuses any navigation off that origin; and the one
 * door out is the bridge (`useAddonBridge`). This component paints the
 * box and moves it; every fact is `addonWindowModel.mjs`'s. An addon
 * granted the YouTube player gets it as the shell's own view over a box of
 * this window (`useAddonMediaHost`), never as a frame of the page's.
 *
 * A pointer over an iframe is the iframe's — so while any drag or resize
 * runs, the layer lays a **shield** over every frame (`shielded`), and the
 * grip captures the pointer as well.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../api";
import { t } from "../i18n/l10n.mjs";
import { prefersReducedMotion } from "../shell/motion";
import type { SlotState } from "../shell/layerSlots";
import type { Addon } from "../types";
import { ErrorNote, ICON, Tooltip, cn, dockBox, placementOf, useDockDrag, useDockViewport } from "../ui";
import type { Placement } from "../ui";
import { useAddonBridge } from "./addonBridge";
import type { AddonBridgeHandlers, AddonLoad, AddonSummary } from "./addonBridge";
import { useAddonMediaHost } from "./addonMediaHost";
import type { AddonEvent } from "./addonBridgeModel.mjs";
import { barTitle, entryOf, frameKeyOf, manifestWindow, notStartedWords } from "./addonsModel.mjs";
import { BAR_HEIGHT, boxHeight, clampSize, hiddenByLayer, keyStep, placementAfterResize, sizeBounds, sizeFrom, sameSize } from "./addonWindowModel.mjs";
import { useBrowserClear, useBrowserCutsAround } from "../shell/browserClear";
import type { Size } from "./addonWindowModel.mjs";
import { moveAddon, raiseAddon, resizeAddon, setAddonHidden, useAddons, windowOf } from "./addonsStore";

/** The layer's floor: `z-30`, under the panels (z-40). A window stands `level` above it (`stackOf`). */
const LAYER_FLOOR = 30;

export function AddonWindow({
  addon,
  first,
  slots,
  layerVisible,
  shielded,
  onShield,
  summary,
  load,
  onOpenUrl,
  onRestart,
  level,
}: {
  addon: Addon;
  /** Where it opens before anyone placed it: beside the other windows of its corner, on nobody (`firstPlaces`). */
  first: Placement;
  /** The native layers' boxes: a window under a browser tab hides. */
  slots: readonly SlotState[];
  /** The layer itself shows. */
  layerVisible: boolean;
  /** A drag or resize runs somewhere in the layer. */
  shielded: boolean;
  /** How far above the layer's floor this window stands: the last one pressed is in front. */
  level: number;
  onShield: (on: boolean) => void;
  summary: AddonSummary;
  load: AddonLoad | null;
  onOpenUrl: (url: string) => Promise<boolean>;
  /** The page said hello: whatever its last self asked the person is no longer asked. */
  onRestart: () => void;
}) {
  const { windowsVersion } = useAddons();
  const w = useMemo(() => manifestWindow(addon.manifest), [addon.manifest]);
  const frame = useRef<HTMLIFrameElement>(null);
  const [title, setTitle] = useState<string | null>(null);

  // A size before a viewport is known, then the stored preference against
  // the real one; the viewport re-measures the size it is told. The
  // preference is re-read when a window moved (`windowsVersion`), never
  // because the list was re-read: the object is not what places it.
  const seed = useDockViewport({ width: w.width, height: w.height });
  const bounds = useMemo(() => sizeBounds(w, seed), [w, seed]);
  // Keyed on the facts above, not the `addon` object: a re-read of the list must not move the window.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pref = useMemo(() => windowOf(addon, first, seed), [addon.id, first.h, first.x, first.v, first.y, seed.width, seed.height, seed.top, windowsVersion]);
  const [size, setSize] = useState<Size>(pref.size);
  useEffect(() => setSize(pref.size), [pref.size]);
  const [dock, setDock] = useState<Placement>(pref.dock);
  useEffect(() => setDock(pref.dock), [pref.dock]);

  const total = { width: size.width, height: boxHeight(size.height, w.frame) };
  const viewport = useDockViewport(total);
  const box = dockBox(dock, viewport);
  // A drag moves the box on every pointer move and is written once, when it
  // ends — localStorage and every other window are not touched per pixel.
  const drag = useDockDrag(box, viewport, setDock);
  const latest = useRef({ dock, size });
  latest.current = { dock, size };
  const wasDragging = useRef(false);
  useEffect(() => {
    if (wasDragging.current && !drag.dragging) moveAddon(addon.id, latest.current.dock, latest.current.size);
    wasDragging.current = drag.dragging;
  }, [drag.dragging, addon.id]);

  // Resize from the bottom-right corner: the top-left stays where it was.
  const resizing = useRef<{ x: number; y: number; start: Size; dock: Placement } | null>(null);
  const [isResizing, setResizing] = useState(false);
  const onResizeDown = useCallback(
    (e: React.PointerEvent) => {
      if (!w.resizable) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      resizing.current = { x: e.clientX, y: e.clientY, start: size, dock };
      setResizing(true);
      onShield(true);
    },
    [w.resizable, size, dock, onShield],
  );
  const onResizeMove = useCallback(
    (e: React.PointerEvent) => {
      const r = resizing.current;
      if (!r) return;
      const next = sizeFrom(r.start, e.clientX - r.x, e.clientY - r.y, bounds);
      setSize(next);
      setDock(placementAfterResize(r.dock, r.start, next));
    },
    [bounds],
  );
  const onResizeUp = useCallback(() => {
    const r = resizing.current;
    if (!r) return;
    resizing.current = null;
    setResizing(false);
    onShield(false);
    resizeAddon(addon.id, size, dock);
  }, [addon.id, size, dock, onShield]);

  // The same two gestures from the keyboard: an arrow on the grip moves the
  // window a step, an arrow on the corner sizes it a step (Shift for a long
  // one) — clamped and written exactly as the pointer's are.
  const onMoveKey = useCallback(
    (e: React.KeyboardEvent) => {
      const step = keyStep(e.key, e.shiftKey);
      if (!step) return;
      e.preventDefault();
      const next = placementOf({ left: box.left + step.dx, top: box.top + step.dy }, viewport);
      setDock(next);
      moveAddon(addon.id, next, size);
    },
    [addon.id, box.left, box.top, viewport, size],
  );
  const onResizeKey = useCallback(
    (e: React.KeyboardEvent) => {
      const step = keyStep(e.key, e.shiftKey);
      if (!step || !w.resizable) return;
      e.preventDefault();
      const next = sizeFrom(size, step.dx, step.dy, bounds);
      if (sameSize(next, size)) return;
      const nextDock = placementAfterResize(dock, size, next);
      setSize(next);
      setDock(nextDock);
      resizeAddon(addon.id, next, nextDock);
    },
    [addon.id, w.resizable, size, dock, bounds],
  );

  // A press inside the page never reaches the app — but focus moving into the
  // frame blurs the app's window, and then the frame is what has the keyboard.
  useEffect(() => {
    const onBlur = () => {
      if (document.activeElement === frame.current) raiseAddon(addon.id);
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [addon.id]);

  // The shield counts gestures, so it moves on a drag's edges only — never
  // on mount, which would take a count another window's gesture holds — and
  // a window that leaves mid-drag gives its count back.
  const shielding = useRef(false);
  useEffect(() => {
    if (drag.dragging === shielding.current) return;
    shielding.current = drag.dragging;
    onShield(drag.dragging);
  }, [drag.dragging, onShield]);
  useEffect(
    () => () => {
      if (shielding.current) onShield(false);
      // A resize holds a count of its own: a window that leaves mid-resize —
      // its addon switched off, removed — gives it back too, or no frame in
      // the layer would take the pointer again.
      if (resizing.current) onShield(false);
    },
    [onShield],
  );

  // Over a browser tab the layer leaves a hole for the window (ide/18) where the platform can; elsewhere it hides while they meet.
  const cutsAround = useBrowserCutsAround();
  const under = hiddenByLayer(box, total, slots, cutsAround);
  const visible = layerVisible && !under;
  const shell = useRef<HTMLDivElement>(null);
  useBrowserClear(`addon:${addon.id}`, shell, visible);

  // The frame reloads when the record moves — grants are said in the hello —
  // and when the person asks it to, from the note a page that never said
  // hello leaves in the box.
  const [reloads, setReloads] = useState(0);
  const frameKey = frameKeyOf(addon, reloads);
  const [start, setStart] = useState<"loading" | "ready" | "missed">("loading");
  useEffect(() => setStart("loading"), [frameKey]);

  // The media player beside the window: its words reach the addon through
  // the bridge's event door, read through a ref the bridge fills below.
  const sendRef = useRef<(topic: AddonEvent, payload: unknown) => void>(() => {});
  const media = useAddonMediaHost(frame, addon, { visible, shielded, epoch: frameKey, onState: (state) => sendRef.current("media", state), onOpenUrl });

  const handlers: AddonBridgeHandlers = useMemo(
    () => ({
      onResize: (asked) => {
        const next = clampSize(asked, bounds);
        // The size it has: nothing to write, and nobody else to redraw — a page that asks on
        // every frame of its own layout would otherwise turn the whole layer over each time.
        if (sameSize(next, size)) return;
        setSize(next);
        const nextDock = placementAfterResize(dock, size, next);
        setDock(nextDock);
        resizeAddon(addon.id, next, nextDock);
      },
      onClose: () => setAddonHidden(addon.id, true),
      onTitle: (name) => setTitle(name),
      onOpenUrl,
      onMediaEmbed: media.embed,
      onMediaBox: media.move,
      onMediaRemove: media.remove,
      onReady: () => {
        setStart("ready");
        onRestart();
      },
      onStartMissed: () => setStart("missed"),
      onPress: () => raiseAddon(addon.id),
    }),
    [addon.id, bounds, dock, size, onOpenUrl, onRestart, media],
  );
  const { sendEvent } = useAddonBridge(frame, addon, { visible, summary, load, handlers, epoch: frameKey });
  sendRef.current = sendEvent;

  const still = prefersReducedMotion();
  // A glyph's name is a tooltip — the keyboard reaches it, a native title it never sees — and it stands by while a gesture runs.
  const tips = !drag.dragging && !isResizing;
  // A title is the page's that named it: a page loaded afresh has named nothing yet.
  useEffect(() => setTitle(null), [frameKey]);
  const name = barTitle(addon, title);

  return createPortal(
    <div
      ref={shell}
      // A group on the page, not a dialog: a window never takes the page from the person.
      role="group"
      aria-label={name}
      // A pane like every floating one: on a glass family the surface carries alpha, and without
      // the frost the app's own words read through the window. A see-through window asks for none.
      data-pane={w.transparent ? undefined : ""}
      onPointerDownCapture={() => raiseAddon(addon.id)}
      // The keyboard coming to the window's own controls — Tab onto its grip — raises it too.
      onFocusCapture={() => raiseAddon(addon.id)}
      // content, never translated: the addon's own name in its bar.
      style={{ left: box.left, top: box.top, width: total.width, height: total.height, visibility: visible ? "visible" : "hidden", zIndex: LAYER_FLOOR + level }}
      className={cn(
        "group fixed z-30 flex flex-col overflow-hidden rounded-control",
        w.transparent ? "bg-transparent" : "border border-border bg-surface shadow-lg",
        !still && !drag.dragging && !isResizing && "anim",
        (drag.dragging || isResizing) && "select-none",
      )}
    >
      {w.frame === "none" ? (
        // No bar: a grip that appears when the pointer is near — 24 px tall, so it can be hit (WCAG 2.5.8).
        <Tooltip label={t("addons-addon-window-move", { name })} side="bottom" active={tips}>
          <button
            type="button"
            aria-label={t("addons-addon-window-move", { name })}
            data-addon-chrome=""
            onPointerDown={drag.onPointerDown}
            onKeyDown={onMoveKey}
            className="absolute left-1/2 top-0 z-10 flex h-6 min-w-7 -translate-x-1/2 cursor-grab items-center justify-center rounded-b-control bg-surface-2 px-2 text-text-dim opacity-0 group-hover:opacity-100 focus-visible:opacity-100 active:cursor-grabbing"
          >
            <ICON.grip size={12} aria-hidden />
          </button>
        </Tooltip>
      ) : (
        <div
          style={{ height: BAR_HEIGHT }}
          onPointerDown={drag.onPointerDown}
          className="flex shrink-0 cursor-grab items-center gap-1 border-b border-hairline bg-surface-2 px-0.5 text-2xs text-text-dim active:cursor-grabbing"
        >
          {/* The grip is the bar's handle for the keyboard: arrows move the window; the pointer drags the whole bar. */}
          <Tooltip label={t("addons-addon-window-move", { name })} active={tips}>
            <button
              type="button"
              aria-label={t("addons-addon-window-move", { name })}
              data-addon-chrome=""
              onKeyDown={onMoveKey}
              className="flex h-6 w-6 shrink-0 cursor-grab items-center justify-center rounded-control focus-visible:text-text active:cursor-grabbing"
            >
              <ICON.grip size={12} aria-hidden />
            </button>
          </Tooltip>
          {/* content, never translated */}
          <span className="min-w-0 flex-1 truncate font-medium text-text">{name}</span>
          {/* Put away, in the footer's words: the × ends nothing for good, and the footer's read-out brings the window back. */}
          {w.closable && (
            <Tooltip label={t("addons-addon-window-close", { name })} active={tips}>
              <button
                type="button"
                aria-label={t("addons-addon-window-close", { name })}
                data-addon-chrome=""
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setAddonHidden(addon.id, true)}
                className="anim flex h-6 w-6 shrink-0 items-center justify-center rounded-control hover:bg-selected hover:text-text"
              >
                <ICON.close size={12} aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        <iframe
          key={frameKey}
          ref={frame}
          title={name}
          sandbox="allow-scripts"
          src={api.addonFileUrl(addon.id, entryOf(addon.manifest))}
          referrerPolicy="no-referrer"
          allow=""
          // @ts-expect-error — the attribute WebKit reads for a see-through frame.
          allowtransparency="true"
          className={cn("block h-full w-full border-0", w.transparent ? "bg-transparent" : "bg-surface")}
          // `light`, said outright — see `AddonScene.tsx`: the scheme a page that declares none has.
          style={w.transparent ? { colorScheme: "light" } : undefined}
        />
        {/* A page that said no hello in time — blank, broken, or slow: the kit's failure note says so, its Retry reloads the frame; the frame stays under it, so a slow page that arrives is not lost. */}
        {start === "missed" && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface p-2">
            <ErrorNote error={notStartedWords(addon.manifest.name)} retry={() => setReloads((n) => n + 1)} />
          </div>
        )}
        {/* The shield: while anything in the layer is dragged or resized, no frame takes the pointer. */}
        {shielded && <div aria-hidden className="absolute inset-0" />}
        {/* The corner: a 24 px hit box whose mark is drawn at rest — a handle nobody sees is found by accident. */}
        {w.resizable && (
          <Tooltip label={t("addons-addon-window-resize", { name })} side="left" active={tips}>
            <button
              type="button"
              aria-label={t("addons-addon-window-resize", { name })}
              data-addon-chrome=""
              onPointerDown={onResizeDown}
              onPointerMove={onResizeMove}
              onPointerUp={onResizeUp}
              onPointerCancel={onResizeUp}
              onKeyDown={onResizeKey}
              className="absolute bottom-0 right-0 h-6 w-6 cursor-nwse-resize touch-none"
            >
              <span aria-hidden className="absolute bottom-1 right-1 h-2 w-2 rounded-sm border-b-2 border-r-2 border-text-dim" />
            </button>
          </Tooltip>
        )}
      </div>
    </div>,
    document.body,
  );
}
