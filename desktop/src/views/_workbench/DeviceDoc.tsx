/**
 * A device's document in the Project IDE (ide/19): a simulator, an emulator
 * or a phone mirrored beside the code — the screen read from the node a few
 * times a second — with a bar over it that runs the checkout's app on it
 * (in a terminal the shell opens; the node composes the run line),
 * hot reloads, hot restarts and stops it (`r`, `R`, `q` to that terminal),
 * brings the Simulator window forward, captures the screen (copy, save,
 * attach) and turns the wand on; under it the note box a drawn rectangle
 * waits in and the capture tray. The mirror is watch-only: a touch is made
 * in the Simulator or emulator window, one click away.
 *
 * The device's facts, and the act under way on it, are the devices store's
 * — the same on every surface; the run terminal is the terminals store's,
 * found by workstream and device; the captures are `useDeviceCapture`'s.
 * The tab is kept under the device's key (`devicesModel.deviceKey`), so an
 * emulator booted from here is still this document: the bar, the run and
 * the mirror follow the id it has now. While mobile development is off the
 * document says so and asks the node nothing. The body carries
 * `data-device-doc`.
 */

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { api } from "../../api";
import { navigate } from "../../router";
import { WandCount } from "../../shell/AnnotateWand";
import { refreshDevices, useDevices } from "../../shell/devicesStore";
import type { DeviceVerb } from "../../shell/devicesStore";
import { attachDeviceShot, copyDeviceShot, saveDeviceShot, takeDeviceShot } from "../../shell/deviceShots";
import { boolOf } from "../../shell/settingsModel.mjs";
import { mobileDevelopmentRunSession } from "../../shell/terminalsModel.mjs";
import { useDeviceActs } from "../../shell/useDeviceActs";
import { useResolvedSettings } from "../../shell/useResolvedSettings";
import { openTerminalIn, useTerminals, writeToTerminalTab } from "../../shell/useTerminals";
import { useVisible } from "../../shell/visibility";
import type { MobileDevice } from "../../types";
import { Button, EmptyState, ErrorNote, ICON, Menu, Pending, Tooltip, cn, sayFailure, useToast } from "../../ui";
import type { ButtonProps, MenuItem } from "../../ui";
import { useReloadOnReconnect } from "../../ui/useReloadOnReconnect";
import { ENABLED_KEY } from "../_settings/mobileDevelopmentSettingsModel.mjs";
import { settingsSearch } from "../_settings/settingsLink.mjs";
import { CaptureNoteBox, CaptureTray } from "./CaptureTray";
import { ERROR_MS, NO_PICTURES, bootDoorWords, drawnRect, frameArrived, markCss, markFromDrag, mirrorCadence, mirrorStatus, pictureSources, shownPicture } from "./deviceMirrorModel.mjs";
import type { MirrorBox, MirrorPictures } from "./deviceMirrorModel.mjs";
import { busyWord, deviceForTab, deviceStanding, deviceTitle, isUp, problemLine } from "./devicesModel.mjs";
import { markWandName, modeOf } from "./captureModel.mjs";
import type { Mark } from "./captureModel.mjs";
import { useDeviceCapture } from "./useDeviceCapture";
import { t } from "../../i18n/l10n.mjs";

export function DeviceDoc({
  wid,
  pid,
  deviceId,
}: {
  wid: string;
  pid: string | null;
  /** The tab's key: the device's id, or — an emulator — its image, which a boot does not change. */
  deviceId: string;
}) {
  const toast = useToast();
  const actOn = useDeviceActs();
  const settings = useResolvedSettings(null);
  const known = settings.resolved !== null;
  const enabled = boolOf(settings.resolved, ENABLED_KEY, false);
  // The switch says whether the node is asked at all; when the settings
  // themselves could not be read, the node's own answer says.
  const { devices, problems, read, settled, refused, error, busy } = useDevices(known ? enabled : !settings.loading);
  const off = (known && !enabled) || refused === "off";
  const device = off ? null : deviceForTab(devices, deviceId);
  // The id the node knows it by now — an emulator's is another once it is up.
  const liveId = device?.id ?? deviceId;
  const { sessions } = useTerminals();
  const run = mobileDevelopmentRunSession(sessions, wid, liveId);
  const up = device ? isUp(device) : false;
  const label = device?.name ?? deviceId;
  const under = device ? (busy[device.id] ?? null) : null;
  const capture = useDeviceCapture({ wid, tabKey: deviceId, deviceId: liveId, label, up, settled: settled || off });
  const [shooting, setShooting] = useState(false);
  const root = useRef<HTMLDivElement | null>(null);
  const noteInput = useRef<HTMLInputElement | null>(null);

  /**
   * The control that had the keyboard is leaving the screen — a door that
   * was pressed, a note that was added: keep the keyboard in the document,
   * on the wand when marking ends, else on the document itself. Only when
   * the focus fell out; a person who moved on meanwhile is left where they are.
   */
  const refocus = (toWand = false) => {
    window.requestAnimationFrame(() => {
      const doc = root.current;
      const lost = document.activeElement === null || document.activeElement === document.body;
      if (!doc || !lost) return;
      (toWand ? (doc.querySelector<HTMLElement>("[data-device-wand]") ?? doc) : doc).focus();
    });
  };

  const say = (lead: string) => (e: unknown) => toast.error(sayFailure("devices", lead, e));
  const write = (data: string) => {
    if (!run) return;
    void writeToTerminalTab(run.key, data).catch(say(t("workbench-device-doc-could-not-type")));
  };
  const runApp = () => {
    if (!device) return;
    openTerminalIn({ scope: "workstream", id: wid, label: device.name, mobileDevelopment: { device: device.id } });
  };
  const boot = () => {
    if (!device) return;
    void actOn(device, "boot");
    refocus();
  };
  const show = () => {
    if (device) void actOn(device, "show");
  };
  const shot = (what: "copy" | "save" | "attach") => {
    if (!device || shooting) return;
    setShooting(true);
    const failed = what === "copy" ? t("workbench-device-doc-could-not-copy") : what === "save" ? t("workbench-device-doc-could-not-save") : t("workbench-device-doc-could-not-attach");
    void takeDeviceShot(device.id)
      .then(async (taken) => {
        if (what === "copy") {
          // The clipboard answers whether it took the picture — never assumed.
          if (await copyDeviceShot(taken)) toast.ok(t("workbench-device-doc-copied-screen"));
          else toast.error(t("workbench-device-doc-clipboard-refused"));
        } else if (what === "save") {
          const path = await saveDeviceShot(taken);
          if (path) toast.ok(t("workbench-device-doc-saved", { path }));
        } else {
          attachDeviceShot(taken, device.id, device.name, `workstream:${wid}`);
          toast.ok(t("workbench-device-doc-attached-screen-write-message-agent-panel"));
        }
      })
      .catch(say(failed))
      .finally(() => setShooting(false));
  };
  /** A mark waits for its note: say so, and put the keyboard where the note is written. */
  const waitForNote = () => {
    toast.info(t("workbench-device-mirror-note-first"));
    noteInput.current?.focus();
  };
  const mark = (m: Mark | null) => {
    if (capture.begin(m) === "pending") waitForNote();
  };

  // Why each of the bar's buttons is held, or `null` while it can be pressed.
  const down = up ? null : t("workbench-device-doc-boot-device-first");
  // The camera's rows are held with their reason on the row's second line: a held row takes no pointer, so the line is where it is read.
  const cameraHeld = down ?? (shooting ? t("workbench-device-doc-capturing-screen") : null);
  const cameraRow = (label: string, icon: MenuItem["icon"], what: "copy" | "save" | "attach"): MenuItem => ({ label, icon, onSelect: () => shot(what), disabled: cameraHeld !== null, hint: cameraHeld ?? undefined });
  const camera: MenuItem[] = [
    cameraRow(t("workbench-device-doc-copy-screen"), ICON.copy, "copy"),
    cameraRow(t("workbench-device-doc-save-screen"), ICON.save, "save"),
    cameraRow(t("workbench-device-doc-attach-screen-agent-panel"), ICON.attach, "attach"),
  ];
  const runHeld = run ? t("workbench-device-doc-app-running-device-terminal-strip") : (down ?? (under ? busyWord(under) : null));
  // The run's terminal takes a key once the shell has opened it: until then a press would go nowhere.
  const keysHeld = !run ? t("workbench-device-doc-run-device-first") : run.terminalId === null ? t("workbench-device-doc-run-starting") : null;
  // The captures already made are pictures, not the device: they stay in reach when it goes down.
  const traying = capture.draft.captures.length > 0 || (up && capture.inspecting);

  let absent: ReactNode = null;
  if (off) {
    absent = (
      <EmptyState
        icon={ICON.device}
        title={t("workbench-device-doc-off-title")}
        hint={t("workbench-device-doc-off-hint")}
        action={<Button size="sm" onClick={() => navigate({ name: "settings" }, settingsSearch("mobile-development"))}>{t("workbench-devices-set-up-mobile-development")}</Button>}
      />
    );
  } else if (refused === "failed") {
    // A list that could not be read is not an empty one: the reason, and the way to ask again.
    absent = (
      <div className="w-full max-w-md">
        <ErrorNote error={t("workbench-device-doc-list-not-read", { why: error ?? "" })} retry={() => void refreshDevices()} />
      </div>
    );
  } else if (problems.length > 0) {
    absent = (
      <div className="flex w-full max-w-md flex-col gap-2">
        {problems.map((p) => (
          <ErrorNote key={p.platform} error={problemLine(p)} retry={() => void refreshDevices()} />
        ))}
      </div>
    );
  } else if (read) {
    absent = <EmptyState icon={ICON.device} title={t("workbench-device-doc-device-not-here")} hint={t("workbench-device-doc-unplugged-platform-off-settings-capabilities-mobile-development")} action={<Button size="sm" onClick={() => void refreshDevices()}>{t("workbench-device-doc-look-again")}</Button>} />;
  } else {
    absent = <Pending what={t("workbench-device-doc-devices")} rows={2} />;
  }

  return (
    <div ref={root} data-device-doc tabIndex={-1} className="flex h-full min-h-0 flex-col outline-none">
      <div className="@container flex shrink-0 flex-wrap items-center gap-1 border-b border-hairline px-2 py-1 text-2xs" role="toolbar" aria-label={t("workbench-device-doc-device")}>
        {/* A device sits beside the code, in half a window: the bar is one
            row there. Its buttons' words fold to their glyphs below the
            width they fit in (`BAR_WORD`), and the title takes what is left
            and gives way first: the OS is left out of a narrow bar, then the
            name is shortened, and where the device stands is the last to go.
            The whole of it is the title's. */}
        <Tooltip label={device ? deviceTitle(device) : deviceId}>
          {/* The title takes the focus, so the whole of it — the OS a narrow bar leaves out — is a tip the keyboard reaches too. */}
          <span tabIndex={0} className="mr-1 flex min-w-0 flex-1 basis-24 items-center gap-1.5 rounded-control text-text">
            <ICON.simulator size={12} aria-hidden className="shrink-0 text-text-dim" />
            <span className="min-w-[6ch] shrink-[999] truncate">{label}</span>
            {device?.os && <span className="hidden shrink-0 text-text-dim @lg:inline">· {device.os}</span>}
            {device && <span className="truncate text-text-dim">· {deviceStanding(device, { running: run !== null, busy: under })}</span>}
          </span>
        </Tooltip>
        <BarButton hint={t("workbench-device-doc-run-app-device-terminal")} held={runHeld} onClick={runApp} aria-label={t("workbench-device-doc-run-app-device")}>
          <ICON.play size={12} aria-hidden /><span className={BAR_WORD}>{t("workbench-device-doc-run")}</span></BarButton>
        <BarButton hint={t("workbench-device-doc-hot-reload-r-run-terminal")} held={keysHeld} onClick={() => write("r")} aria-label={t("workbench-device-doc-hot-reload")}>
          <ICON.hotReload size={12} aria-hidden /><span className={BAR_WORD}>{t("workbench-device-doc-reload")}</span></BarButton>
        <BarButton hint={t("workbench-device-doc-hot-restart-r-run-terminal")} held={keysHeld} onClick={() => write("R")} aria-label={t("workbench-device-doc-hot-restart")}>
          <ICON.hotRestart size={12} aria-hidden /><span className={BAR_WORD}>{t("workbench-device-doc-restart")}</span></BarButton>
        <BarButton hint={t("workbench-device-doc-stop-app-q-run-terminal")} held={keysHeld} onClick={() => write("q")} aria-label={t("workbench-device-doc-stop-app")}>
          <ICON.terminate size={12} aria-hidden /><span className={BAR_WORD}>{t("workbench-device-doc-stop")}</span></BarButton>
        {device?.platform === "ios" && (
          <BarButton hint={t("workbench-device-doc-bring-simulator-window-forward-touch-app")} held={down} onClick={show} aria-label={t("workbench-device-doc-show-simulator-window")}>
            <ICON.expand size={12} aria-hidden /><span className={BAR_WORD}>{t("workbench-device-doc-window")}</span></BarButton>
        )}
        <Menu
          label={t("workbench-device-doc-capture-screen")}
          items={camera}
          trigger={
            <span className={cn("anim inline-flex h-6 items-center gap-1 rounded-control px-1.5 text-text-dim hover:bg-surface-2 hover:text-text", !up && "opacity-60")}>
              <ICON.camera size={12} aria-hidden />
            </span>
          }
        />
        <BarButton
          hint={capture.inspecting ? t("workbench-device-doc-stop-marking-screen") : t("workbench-device-doc-mark-spot-screen-agent")}
          held={up ? null : t("workbench-device-doc-boot-device-mark-screen")}
          className="relative"
          onClick={() => capture.setInspecting(!capture.inspecting)}
          // The captures waiting are in the name for a screen reader and at the corner for the eye — the page wand's dress (`WandCount`).
          aria-label={markWandName(capture.draft.captures.length)}
          aria-pressed={capture.inspecting}
          data-device-wand
        >
          <ICON.annotate size={12} aria-hidden />
          <WandCount n={capture.draft.captures.length} />
        </BarButton>
      </div>
      <div className="relative min-h-0 flex-1 bg-surface-2">
        {device && up && (
          <DeviceMirror
            // Another id is another device's screen: nothing of the last one is kept.
            key={device.id}
            deviceId={device.id}
            label={label}
            inspecting={capture.inspecting}
            taking={capture.taking || shooting}
            marks={capture.draft.captures.map((c) => c.mark)}
            pending={capture.pending ? { mark: capture.pending.mark } : null}
            onMark={mark}
            onHeld={waitForNote}
          />
        )}
        {device && !up && (
          <div className="flex h-full items-center justify-center p-6">
            <BootDoor device={device} busy={under} onBoot={boot} />
          </div>
        )}
        {!device && <div className="flex h-full items-center justify-center p-6">{absent}</div>}
      </div>
      {capture.pending && (
        <CaptureNoteBox
          mark={capture.pending.mark}
          label={label}
          mode={modeOf(capture.draft)}
          inputRef={noteInput}
          onAdd={(note) => {
            capture.add(note);
            refocus(true);
          }}
          onClose={() => {
            capture.cancel();
            refocus(true);
          }}
        />
      )}
      {traying && (
        <CaptureTray
          wid={wid}
          pid={pid}
          device={liveId}
          label={label}
          draft={capture.draft}
          onDraft={capture.setDraft}
          onDone={() => {
            capture.done();
            refocus(true);
          }}
        />
      )}
    </div>
  );
}

/**
 * One of the bar's buttons: its hint while it can be pressed, and why it is
 * held while it cannot. A held button takes no pointer and no focus, so the
 * words ride a wrapper that does — the kit's rule for a disabled button's
 * reason (`Button.disabledReason`) — and the tree is the same in both
 * states: a button that is held under the keyboard is never remounted.
 */
/** A bar button's word, folded to its glyph in a narrow pane: off the line, still the button's name (the IDE header's rule). */
const BAR_WORD = "sr-only @2xl:not-sr-only";

function BarButton({ hint, held, children, ...rest }: ButtonProps & { hint: string; held: string | null }) {
  return (
    <Tooltip label={hint} active={held === null}>
      <Button size="sm" variant="ghost" {...rest} disabled={held !== null} disabledReason={held ?? undefined}>
        {children}
      </Button>
    </Tooltip>
  );
}

/** The door drawn where the mirror would be while the device is not up. */
function BootDoor({ device, busy, onBoot }: { device: MobileDevice; busy: DeviceVerb | null; onBoot: () => void }) {
  const words = bootDoorWords(device, busy);
  return (
    <EmptyState
      icon={ICON.simulator}
      title={words.title}
      hint={words.hint}
      action={
        words.verb ? (
          <Button size="sm" variant="primary" onClick={onBoot}>
            <ICON.boot size={12} aria-hidden />
            {words.verb}
          </Button>
        ) : words.waiting ? (
          <span role="status" className="inline-flex items-center gap-1.5 text-2xs text-text-dim">
            <ICON.working size={12} aria-hidden className="motion-safe:animate-spin" />
            {busyWord("boot")}
          </span>
        ) : null
      }
    />
  );
}

/** How long the mirror says a press on it went nowhere: long enough to read, gone before it is in the way. */
const TOUCHED_MS = 5000;

/** A capture's number, on the mirror. */
function Badge({ n, className }: { n: number; className?: string }) {
  return <span className={cn("inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-2xs font-semibold text-accent-contrast", className)}>{n}</span>;
}

/**
 * The screen, read again a few times a second while the device is up and
 * the window is awake (`mirrorCadence`) — behind another window too, since
 * the app is touched in the Simulator's. The picture on screen is always
 * the last frame that arrived: the next one loads out of sight and takes
 * its place once it is whole, so a frame that fails and a mirror that
 * pauses leave the last one drawn. With the wand on, a drag over the picture is a rectangle in
 * device pixels and a click the whole screen — which the strip under the
 * picture also offers as a button, so the keyboard can mark it; the marks
 * made so far are numbered badges over the picture, and the one waiting for
 * its note is drawn dashed with the number it will take.
 *
 * The strip is the mirror's one line about itself (`mirrorStatus`): a
 * capture being taken, a frame that did not arrive, a device that stopped
 * answering — said to a screen reader as it changes, and written unless
 * the tray below is already saying it.
 */
function DeviceMirror({
  deviceId,
  label,
  inspecting,
  taking,
  marks,
  pending,
  onMark,
  onHeld,
}: {
  deviceId: string;
  label: string;
  inspecting: boolean;
  taking: boolean;
  marks: readonly (Mark | null)[];
  /** The mark waiting for its note, or `null`. */
  pending: { mark: Mark | null } | null;
  onMark: (mark: Mark | null) => void;
  /** A press landed while a mark waits for its note. */
  onHeld: () => void;
}) {
  const awake = useVisible();
  const [errors, setErrors] = useState(0);
  // No frame is asked for before the mirror first polls: one that opens in a hidden window asks nothing.
  const [seq, setSeq] = useState(0);
  const [pictures, setPictures] = useState<MirrorPictures>(NO_PICTURES);
  const [box, setBox] = useState<MirrorBox | null>(null);
  const [drag, setDrag] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(null);
  const timer = useRef<number | null>(null);
  const imgs = useRef<[HTMLImageElement | null, HTMLImageElement | null]>([null, null]);
  const cadence = mirrorCadence({ up: true, awake, errors });
  // A press on the live picture does nothing on the device — the mirror only
  // watches — so for a moment the strip says that, and where the app is touched.
  const [touched, setTouched] = useState(false);
  const touchTimer = useRef<number | null>(null);
  const touch = () => {
    setTouched(true);
    if (touchTimer.current !== null) window.clearTimeout(touchTimer.current);
    touchTimer.current = window.setTimeout(() => setTouched(false), TOUCHED_MS);
  };
  // With no capture yet, the tray under the mirror is saying how to mark.
  const status = mirrorStatus({ cadence, taking, inspecting, pending: pending !== null, hinted: marks.length === 0, touched });
  // The frame last asked for. It is the same one while the mirror pauses, so
  // a pause changes no picture's address and fetches nothing.
  const asked = seq > 0 ? api.mobileDevelopmentFrameUrl(deviceId, seq) : null;
  const sources = pictureSources(pictures, asked);
  const shown = shownPicture(pictures);

  // The node is back: whatever stopped the mirror may be over.
  useReloadOnReconnect(() => setErrors(0));
  // Frames stopped arriving: the device may be gone — the list says, and the document follows it.
  useEffect(() => {
    if (cadence.stopped) void refreshDevices();
  }, [cadence.stopped]);
  // Worth reading again — the window shown again, or asked to try again: a
  // new frame at once, never the address already on screen.
  const polled = useRef(false);
  useEffect(() => {
    if (cadence.poll && !polled.current) setSeq((s) => s + 1);
    // Paused: the frame that was due next is not asked for.
    if (!cadence.poll && timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    polled.current = cadence.poll;
  }, [cadence.poll]);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (touchTimer.current !== null) window.clearTimeout(touchTimer.current);
    },
    [],
  );
  // The picture's box, kept as the pane resizes: what a drag is mapped through.
  useEffect(() => {
    const el = imgs.current[pictures.front];
    if (!el) return;
    const measure = () => setBox({ clientWidth: el.clientWidth, clientHeight: el.clientHeight, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pictures]);

  const schedule = (ms: number) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSeq((s) => s + 1), ms);
  };
  // The picture out of sight reported its frame: it takes the screen, and the next is due.
  const loaded = (slot: 0 | 1, el: HTMLImageElement) => {
    const frame = sources[slot];
    if (slot === pictures.front || frame === null) return;
    setPictures(frameArrived(pictures, slot, frame));
    setErrors(0);
    setBox({ clientWidth: el.clientWidth, clientHeight: el.clientHeight, naturalWidth: el.naturalWidth, naturalHeight: el.naturalHeight });
    if (cadence.poll) schedule(cadence.every);
  };
  // It did not arrive: the screen keeps the last one, and the same picture asks again, later.
  const failed = (slot: 0 | 1) => {
    if (slot === pictures.front) return;
    setErrors((n) => n + 1);
    if (cadence.poll) schedule(ERROR_MS);
  };
  const retry = () => {
    setErrors(0);
    void refreshDevices();
  };

  const at = (e: ReactPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: ReactPointerEvent<HTMLElement>) => {
    if (!inspecting || taking) return;
    // A mark waits for its note: a second one is not begun over it.
    if (pending) {
      onHeld();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = at(e);
    setDrag({ start: p, end: p });
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    if (!drag) return;
    setDrag({ start: drag.start, end: at(e) });
  };
  const upAt = (e: ReactPointerEvent<HTMLElement>) => {
    if (!drag) return;
    const end = at(e);
    setDrag(null);
    if (!box) return;
    // A rectangle, or — a click — the whole screen.
    onMark(markFromDrag(drag.start, end, box));
  };
  const rect = drag && box ? markCss(markFromDrag(drag.start, drag.end, box) ?? { x: 0, y: 0, width: 0, height: 0 }, box) : null;
  // The mark waiting for its note, where it was drawn — the whole picture for a click.
  const waiting = pending && box ? (pending.mark ? markCss(pending.mark, box) : drawnRect(box)) : null;
  const strip = Boolean(status?.drawn) || inspecting;

  return (
    <div className="relative flex h-full w-full flex-col">
      {/* With the wand off a press here is a touch that goes nowhere: it is answered in words (`touch`). With it on, the layer above takes the press as a mark. */}
      <div className="relative min-h-0 flex-1" onPointerDown={inspecting ? undefined : touch}>
        {/* Two pictures, swapped (`pictureSources`): the one on screen is the
            last frame that arrived, and the next loads in the other, out of
            sight — a frame that fails takes nothing off the screen. */}
        {([0, 1] as const).map((slot) => {
          const source = sources[slot];
          const front = slot === pictures.front;
          return source ? (
            <img
              key={slot}
              ref={(el) => {
                imgs.current[slot] = el;
              }}
              src={source}
              alt={front ? t("workbench-device-doc-screen", { label }) : ""}
              aria-hidden={front ? undefined : true}
              draggable={false}
              onLoad={(e) => loaded(slot, e.currentTarget)}
              onError={() => failed(slot)}
              className={cn("absolute inset-0 h-full w-full select-none object-contain", !front && "[visibility:hidden]")}
            />
          ) : null;
        })}
        {shown === null && (
          <div className="flex h-full items-center justify-center">
            <Pending what={t("workbench-device-doc-screen-2")} rows={2} />
          </div>
        )}
        {marks.map((m, i) => {
          const css = m && box ? markCss(m, box) : null;
          return css ? (
            <span key={i} className="pointer-events-none absolute rounded border-2 border-accent" style={{ left: css.left, top: css.top, width: css.width, height: css.height }}>
              <Badge n={i + 1} className="absolute -left-2 -top-2" />
            </span>
          ) : m === null ? (
            <Badge key={i} n={i + 1} className="pointer-events-none absolute left-1 top-1" />
          ) : null;
        })}
        {waiting && (
          <span className="pointer-events-none absolute rounded border-2 border-dashed border-accent bg-accent/10" style={{ left: waiting.left, top: waiting.top, width: waiting.width, height: waiting.height }}>
            <Badge n={marks.length + 1} className="absolute -left-2 -top-2" />
          </span>
        )}
        {inspecting && (
          <div
            role="presentation"
            className={cn("absolute inset-0 touch-none", taking ? "cursor-progress" : pending ? "cursor-not-allowed" : "cursor-crosshair")}
            onPointerDown={down}
            // A press here would take the focus as it lands: while a mark
            // waits, the keyboard stays in its note, where `onHeld` put it.
            onMouseDown={(e) => {
              if (pending) e.preventDefault();
            }}
            onPointerMove={move}
            onPointerUp={upAt}
            onPointerCancel={() => setDrag(null)}
          >
            {rect && rect.width > 0 && <span className="pointer-events-none absolute rounded border-2 border-dashed border-accent bg-accent/10" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }} />}
          </div>
        )}
      </div>
      {/* Said as it changes; the strip below draws the same words for the eye. */}
      <span role="status" aria-live="polite" aria-label={t("workbench-device-doc-status")} className="sr-only">
        {status?.words ?? ""}
      </span>
      {strip && (
        // While marking, the strip is a row of its own — the bottom of a
        // phone's screen is where its navigation is, and nothing may cover
        // what a person came to mark. Otherwise it lies over the picture,
        // which is not the device's screen right now anyway.
        <div className={cn("flex min-h-8 items-center justify-between gap-2 px-3 py-1 text-2xs", inspecting ? "shrink-0 border-t border-hairline bg-surface" : "absolute inset-x-0 bottom-0 bg-surface/90")}>
          <span aria-hidden className={cn("min-w-0", status?.tone === "warn" ? "text-warn" : "text-text-dim")}>
            {status?.drawn ? status.words : null}
          </span>
          <span className="flex shrink-0 items-center gap-1">
            {inspecting && (
              <Button size="sm" variant="ghost" disabled={taking || pending !== null} disabledReason={pending !== null ? t("workbench-device-mirror-note-first") : undefined} onClick={() => onMark(null)}>
                {t("workbench-device-doc-mark-whole-screen")}
              </Button>
            )}
            {cadence.stopped && (
              <Button size="sm" variant="ghost" onClick={retry}>
                {t("workbench-device-doc-try-again")}
              </Button>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
