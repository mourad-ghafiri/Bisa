/**
 * Mobile development in the Project IDE, as the desktop draws it (ide/19)
 * — source-text facts that hold the shape across the files: the device
 * document carries its context marker, the one capture hook and the
 * capture tray; the Devices button follows the Browser one; the mirror
 * reads its cadence, pauses when the window is hidden and never when it is
 * only behind another; one list, one busy device and one door for a
 * device's acts across the three surfaces; the webview names a device and
 * never a program — the shell reads the run line from the node and keeps
 * the folder under the checkout; a device tab is saved with the layout;
 * Settings lists the panel; the words are the feature's own; the icons
 * exist. Run with
 * `node --test desktop/src/scenarios/mobileDevelopment.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { emptyWorkbench, openTab, openTabBeside, panesFor, rootKey, tabId } from "../views/_workbench/workbenchModel.mjs";
import { leaves } from "../shell/paneTreeModel.mjs";

const src = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => readFileSync(join(src, rel), "utf8");

test("the device document carries its context marker, the one capture hook, the capture tray and the note box", () => {
  const doc = read("views/_workbench/DeviceDoc.tsx");
  assert.ok(doc.includes("data-device-doc"), "the body carries data-device-doc");
  assert.ok(doc.includes("useDeviceCapture({"), "captures go through the one hook");
  assert.ok(doc.includes("<CaptureTray") && doc.includes("<CaptureNoteBox"), "the tray and the note box");
  for (const verb of ['aria-label={t("workbench-device-doc-hot-reload")}', 'aria-label={t("workbench-device-doc-hot-restart")}', 'aria-label={t("workbench-device-doc-stop-app")}', 'aria-label={t("workbench-device-doc-run-app-device")}'] ) {
    assert.ok(doc.includes(verb), `the bar has ${verb}`);
  }
  assert.ok(doc.includes('write("r")') && doc.includes('write("R")') && doc.includes('write("q")'), "reload, restart and stop are keys to the run terminal");
  assert.ok(doc.includes("mobileDevelopmentRunSession(sessions, wid, liveId)"), "the run terminal is found by workstream and the id the device has now");
  assert.ok(doc.includes("const device = off ? null : deviceForTab(devices, deviceId);") && doc.includes("const liveId = device?.id ?? deviceId;"), "the tab is its device's across a boot: found by its key, driven by its id");
  assert.ok(doc.includes("<DeviceMirror") && doc.includes("key={device.id}") && doc.includes("deviceId={device.id}"), "the mirror reads the id the node knows now");
  assert.ok(!doc.includes("flutter run"), "the document never spells the run line: the node composes it");
  // Off is said as off — never as a device that was unplugged — and the node is asked nothing.
  assert.ok(doc.includes("useDevices(known ? enabled : !settings.loading)"), "the switch says whether the node is asked");
  assert.ok(doc.includes('const off = (known && !enabled) || refused === "off";') && doc.includes('t("workbench-device-doc-off-title")'), "an off state of its own");
  assert.ok(doc.includes('refused === "failed"') && doc.includes("<ErrorNote"), "a list that could not be read is said with its reason and a way to ask again");
  // Keys go to a terminal that can take them.
  assert.ok(doc.includes("run.terminalId === null"), "reload, restart and stop wait for the run's terminal");
  // A held button's reason is the kit's to carry (`Button.disabledReason`: a wrapper the keyboard reaches, words a screen reader reads) — no hand-made copy of it.
  assert.ok(doc.includes("disabled={held !== null} disabledReason={held ?? undefined}") && !doc.includes("tabIndex={held ? 0 : -1}"), "the reason is read by the keyboard and a screen reader, the kit's way");
  // The camera's rows say why they are held, on the row itself; its picture is a screenshot, the page bar's word.
  assert.ok(doc.includes("disabled: cameraHeld !== null, hint: cameraHeld ?? undefined"), "a held camera row carries its reason");
  // A press on the live picture goes nowhere on the device, and is answered in words.
  assert.ok(doc.includes("onPointerDown={inspecting ? undefined : touch}") && doc.includes("touched });"), "the mirror says it is a picture when it is pressed");
  // The whole title is a tip the keyboard reaches, never a native title.
  assert.ok(doc.includes("<Tooltip label={device ? deviceTitle(device) : deviceId}>") && !doc.includes("title={device ? deviceTitle(device) : deviceId}"), "the device's facts are a kit tip");
});

test("the mirror reads its cadence from the model, pauses when the window is hidden — never when it is only behind another — and says what it is doing", () => {
  const doc = read("views/_workbench/DeviceDoc.tsx");
  assert.ok(doc.includes("mirrorCadence({ up: true, awake, errors })"), "the cadence is the model's, from the window's visibility and the failures alone");
  assert.ok(doc.includes("useVisible()"), "hidden: no frame is asked");
  assert.ok(!doc.includes('addEventListener("blur"') && !doc.includes("hasFocus"), "behind the Simulator window the mirror keeps running: the focus is no pause");
  assert.ok(doc.includes("api.mobileDevelopmentFrameUrl("), "frames come from the node, never bytes through the page");
  assert.ok(doc.includes("mirrorStatus({") && doc.includes('role="status" aria-live="polite"'), "one line about itself, said to a screen reader as it changes");
  assert.ok(doc.includes("useReloadOnReconnect(() => setErrors(0))"), "a node that came back resumes the mirror");
  assert.ok(doc.includes("if (cadence.stopped) void refreshDevices();"), "frames that stopped ask the list whether the device is still there");
  // The picture on screen is the last frame that arrived: the next loads out of sight, so a missed frame leaves no broken picture.
  assert.ok(doc.includes("pictureSources(pictures, asked)") && doc.includes("setPictures(frameArrived(pictures, slot, frame))"), "two pictures, swapped by the model's rule");
  assert.ok(doc.includes('!front && "[visibility:hidden]"') && !/"invisible"/.test(doc), "the one loading is hidden the way this stylesheet spells it");
  assert.ok(doc.includes("const [seq, setSeq] = useState(0);") && doc.includes("const asked = seq > 0 ?"), "no frame is asked for before the mirror first polls");
  assert.ok(doc.includes("hinted: marks.length === 0") && doc.includes("{status?.drawn ? status.words : null}"), "how to mark is written once: by the tray while it holds no capture, by the strip after");
  // The bar is one row beside the code: its words fold to glyphs, and the title gives way before a button wraps.
  assert.ok(doc.includes('const BAR_WORD = "sr-only @2xl:not-sr-only";') && doc.includes('className="@container flex shrink-0 flex-wrap'), "a narrow pane folds the bar's words to their glyphs, still each button's name");
  assert.equal(doc.split("<span className={BAR_WORD}>").length - 1, 5, "Run, Reload, Restart, Stop and Window");
  // Marking: the one waiting for its note is drawn, a second is not begun over it, and the keyboard can mark the whole screen.
  assert.ok(doc.includes("drawnRect(box)") && doc.includes("n={marks.length + 1}"), "the pending mark is drawn where it was made, with the number it will take");
  assert.ok(doc.includes("if (pending) {\n      onHeld();"), "a press while a mark waits is answered, not begun");
  assert.ok(doc.includes("onMouseDown={(e) => {\n              if (pending) e.preventDefault();"), "and it does not take the keyboard out of the note");
  assert.ok(doc.includes('disabledReason={pending !== null ? t("workbench-device-mirror-note-first") : undefined}'), "the held whole-screen button says what waits first");
  assert.ok(doc.includes('t("workbench-device-doc-mark-whole-screen")') && doc.includes("onClick={() => onMark(null)}"), "a button marks the whole screen: no pointer needed");
  const hook = read("views/_workbench/useDeviceCapture.ts");
  assert.ok(hook.includes("beginRefusal({ up, taking, pending: pending !== null })"), "the rule is the model's");
  assert.ok(hook.includes("useSessionDraft<Marking>(pendingKey(scope, tabKey), IDLE)"), "the mark waiting for its note is the session's: a tab shown again still has it");
  const model = read("views/_workbench/deviceMirrorModel.mjs");
  assert.ok(model.includes("export const FRAME_MS = 500"), "a few frames a second, never a video");
});

test("the Devices button follows the Browser one in the IDE's header, on a checkout alone, and opens a device beside the code", () => {
  const screen = read("views/Workbench.tsx");
  assert.ok(screen.indexOf("<BrowserLauncher") < screen.indexOf("<DeviceLauncher"), "Browser, then Devices");
  assert.ok(screen.includes('scope === "workstream" && (\n          <DeviceLauncher'), "a checkout's alone");
  assert.ok(screen.includes("openDocBeside(key, tab)"), "a device opens beside the code");
  assert.ok(screen.includes('tab.kind === "device" && scope === "workstream"'), "the document is a checkout's");
  const launcher = read("shell/DeviceLauncher.tsx");
  assert.ok(launcher.includes("deviceMenu({"), "the menu is the model's");
  assert.ok(launcher.includes("mobileDevelopment: { device: device.id }"), "a run names the device, and nothing else");
  assert.ok(launcher.includes("hint: item.hint,"), "a held item's reason reaches the screen");
  assert.ok(launcher.includes("onOpenDevice(tabKeyFor(openDevices, after))"), "a boot opens the device it answered, under its tab's key");
  assert.ok(launcher.includes("aria-label={launcherName({"), "the button's name starts with the word on it");
  assert.ok(!launcher.includes("() => null,"), "a read that failed keeps the last answer: the button does not leave the header");
});

test("one list, one busy device and one door for a device's acts, across the button, the document and Settings", () => {
  const store = read("shell/devicesStore.ts");
  assert.ok(store.includes('f.payload.payload.type === "mobile_development_changed"'), "the list follows the bus, once for every surface");
  assert.ok(store.includes("useEffect(() => (load ? store.attach() : undefined), [load]);"), "a surface that reads the list follows it for as long as it does");
  assert.ok(store.includes("e instanceof ApiError && e.status === 409"), "the list's one 409 is the switch");
  const acts = read("shell/useDeviceActs.ts");
  assert.ok(acts.includes("runOnDevice(device.id, verb)") && acts.includes("e instanceof DeviceBusyError"), "the door: one act per device, a second press said");
  const surfaces = ["shell/DeviceLauncher.tsx", "views/_workbench/DeviceDoc.tsx", "views/_settings/MobileDevelopmentPanel.tsx"];
  for (const rel of surfaces) {
    const text = read(rel);
    assert.ok(text.includes("useDeviceActs()"), `${rel} acts through the one door`);
    assert.ok(!/api\.mobileDevelopmentDevice(Boot|Shutdown|Show)\(/.test(text), `${rel} asks the node for no act itself`);
    assert.ok(!text.includes('"mobile_development_changed") void refreshDevices()'), `${rel} follows no bus of its own for the list`);
  }
  const panel = read("views/_settings/MobileDevelopmentPanel.tsx");
  assert.ok(panel.includes("deviceRows(devices, platforms, { running: mobileDevelopmentRunDevices(sessions), busy })"), "Settings holds Shut down under a running app, as the button does");
  assert.ok(panel.includes("disabledReason={held ?? undefined}") && panel.includes("aria-label={verbName(verb, r.name)}"), "a held verb says why, and each button names its device");
  assert.ok(panel.includes('e.payload.what === "toolchain"'), "the setup is read again when the node examined it again");
  const shots = read("shell/deviceShots.ts");
  assert.ok(shots.includes("return copyImage(await bytesOf(shot));") && !shots.includes("navigator.clipboard"), "Copy the screen goes through the kit's clipboard door, as a tab's shot does");
  const centre = read("views/_workbench/CenterDocuments.tsx");
  assert.ok(centre.includes("deviceForTab(devicesHere, t.id)"), "the strip's tab is its device's across a boot");
});

test("the words are the feature's own: no wire word, no glued fragment, no borrowed message, and the shell hands the node's refusal through", () => {
  const doc = read("views/_workbench/DeviceDoc.tsx");
  assert.ok(doc.includes("deviceStanding(device, {") && !/\{device\.state\}|: device\.state\b/.test(doc), "a device's state is a person's word, never the wire's");
  const menu = read("ui/Menu.tsx");
  assert.ok(menu.includes("hint?: string;") && menu.includes("{item.hint}"), "the kit's menu draws an item's second line");
  for (const rel of ["views/_settings/MobileDevelopmentPanel.tsx", "views/_settings/mobileDevelopmentSettingsModel.mjs"]) {
    const said = [...read(rel).matchAll(/\b(?:tr|t|rich)\("(settings-[a-z0-9-]+)"/g)].map((m) => m[1]);
    assert.ok(said.length > 10, `${rel} says its words through the catalogue`);
    assert.deepEqual(said.filter((id) => !id.startsWith("settings-mobile-development-")), [], `${rel} borrows no other panel's message`);
  }
  const model = read("views/_settings/mobileDevelopmentSettingsModel.mjs");
  assert.ok(!/command: "[^"]*xcode-select --install/.test(model) && model.includes("xcodebuild -runFirstLaunch"), "the Xcode line is Xcode's first launch, not the Command Line Tools' installer");
  assert.ok(read("views/_workbench/ContextTray.tsx").includes("<section aria-label={title}"), "a tray's name is its caller's message, not a noun recased in code");
  assert.ok(read("views/_studio/ContextChips.tsx").includes('t("workbench-context-chips-capture-where"'), "a capture's detail is one message");
  assert.ok(read("terminal/Terminal.tsx").includes('t("terminal-terminal-exited"'), "a terminal's exit line is the window's language");
  const shell = read("../src-tauri/src/terminal.rs");
  assert.ok(!shell.includes("mobile development is off, or this checkout has no Flutter app"), "the shell guesses no reason from a status: the node's own sentence is the answer");
});

test("the webview names a device and never a program: the shell reads the run line from the node and keeps the folder under the checkout", () => {
  const session = read("terminal/session.ts");
  assert.ok(session.includes("mobileDevelopment,\n    sub,\n    onOutput: channel,"), "terminal_open takes the device, and the folder under the placement beside it");
  assert.ok(session.includes("export async function writeTerminal("), "the one door to type into a terminal");
  const api = read("api.ts");
  assert.ok(!api.includes("mobile-development/run-command"), "the page never reads the run line — the shell's route");
  const shell = read("../src-tauri/src/terminal.rs");
  assert.ok(shell.includes("fn mobile_development_launch("), "the shell fetches the line");
  assert.ok(shell.includes("/mobile-development/run-command?device="), "from the node's route");
  assert.ok(shell.includes("fn mobile_development_cwd(") && shell.includes("starts_with(root)"), "the folder stays under the checkout");
  assert.ok(shell.includes('program: "sh".to_string()'), "run through the login shell like the project's run command");
  const model = read("shell/terminalsModel.mjs");
  assert.ok(model.includes("export function mobileDevelopmentRunSession(") && model.includes("export function mobileDevelopmentOf("), "the model knows a mobile run");
});

test("a device tab is a stored document: saved with the layout, split beside the code, named from the devices store", () => {
  const layout = read("views/_workbench/ideLayoutModel.mjs");
  assert.ok(layout.includes('t.kind === "device" ? { kind: "device", id: t.id }'), "saved with its id");
  const centre = read("views/_workbench/CenterDocuments.tsx");
  assert.ok(centre.includes("useDevices(tabs.some((t) => t.kind === \"device\"))"), "the devices are read only while a device tab is open");
  assert.ok(centre.includes('if (t.kind === "device") {'), "the strip names it from the store");
  const key = rootKey("workstream", "01JW");
  const state = openTabBeside(openTab(emptyWorkbench(), key, { kind: "file", path: "lib/main.dart" }), key, { kind: "device", id: "AAAA-1" });
  const panes = leaves(panesFor(state, key));
  assert.equal(panes.length, 2);
  assert.equal(panes[1].active, tabId({ kind: "device", id: "AAAA-1" }));
});

test("the feature is named Mobile Development everywhere a name is needed, and `mobile` alone means a phone, an app or a platform", () => {
  // The crate, the modules, the keys, the routes, the tools, the event: the one word, in every shape it takes.
  const api = read("api.ts");
  assert.ok(api.includes("`/mobile-development/status`") && api.includes("`/mobile-development/devices`") && api.includes("/mobile-development/simulators`"), "the routes");
  assert.ok(!/\/mobile[/`"]/.test(api), "no route is reached under `mobile` alone");
  assert.ok(api.includes("mobileDevelopmentStatus:") && api.includes("workstreamMobileDevelopment:") && api.includes("mobileDevelopmentFrameUrl:"), "the client's verbs");
  const model = read("views/_settings/mobileDevelopmentSettingsModel.mjs");
  for (const key of ['ENABLED_KEY = "mobile_development.enabled"', 'PLATFORMS_KEY = "mobile_development.platforms"', 'AGENTS_KEY = "mobile_development.agents"']) {
    assert.ok(model.includes(key), `the settings key: ${key}`);
  }
  assert.ok(!/"mobile\.[a-z]/.test(model) && !/"mobile\.[a-z]/.test(read("views/_settings/MobileDevelopmentPanel.tsx")), "no key of the feature says mobile alone");
  assert.ok(read("activity.ts").includes("mobile_development_changed: true"), "the event");
  assert.ok(read("types.hand.ts").includes('type: "mobile_development_changed"'), "the frame's kind");
  const terminals = read("shell/terminalsModel.mjs");
  assert.ok(terminals.includes("mobileDevelopment: mobileDevelopmentOf(") && !/\bmobile:/.test(terminals), "a terminal's device runs under the feature's name");
  const screens = read("../../locales/en/desktop/screens.ftl");
  assert.ok(screens.includes("screens-settings-mobile-development = Mobile Development"), "the person reads Mobile Development, title case as Decision Making");
  // What means a phone, an app or a platform keeps its word.
  assert.ok(read("ui/Tags.tsx").includes('"mobile",'), "the project tag");
  assert.ok(read("generatedNames.test.mjs").includes('"MobilePlatform"'), "the target platform's schema name");
  assert.ok(api.includes("MobileDevice"), "a device is a device");
});

test("Settings lists the Mobile Development panel under Capabilities, and the icons the feature wears exist", () => {
  const link = read("views/_settings/settingsLink.mjs");
  assert.ok(link.includes('"mobile-development",') && !link.includes('"mobile",'), "the tab id, the feature's word");
  const settings = read("views/Settings.tsx");
  assert.ok(link.includes('panel("mobile-development", t("screens-settings-mobile-development"),'), "the rail's panel, under Capabilities");
  assert.ok(link.indexOf('group("capabilities"') < link.indexOf('panel("mobile-development"') && link.indexOf('panel("mobile-development"') < link.indexOf('group("security"'), "in the Capabilities group");
  assert.ok(settings.includes('panel.id === "mobile-development" &&') && settings.includes("<MobileDevelopmentPanel />"), "the panel");
  assert.ok(settings.includes('<RegistryPanel group="mobile_development"'), "the paths are the registry panel's");
  const panel = read("views/_settings/MobileDevelopmentPanel.tsx");
  assert.ok(panel.includes("componentRows(") && panel.includes("api.mobileDevelopmentCheck()"), "the setup rows and Check again");
  assert.ok(panel.includes("platformSegments(isMac)"), "iOS is held off macOS");
  assert.ok(panel.includes("api.createSimulator("), "a simulator is made from here");
  assert.ok(!panel.includes("xcrun") && !panel.includes("adb "), "the panel names no program: the node probes");
  // A command a person pastes into a terminal is read first: shown whole beside the button that copies it.
  assert.ok(panel.includes("<CommandLine value={r.install.command} />") && panel.includes('<CopyText value={r.install.command} label={tr("settings-mobile-development-panel-copy-command")} />'), "the command itself, and its copy");
  assert.ok(panel.includes('<span className="whitespace-nowrap">{word}</span>'), "wrapped between its words, never at a flag's hyphen");
  const icons = read("ui/icons.ts");
  for (const key of ["device: Smartphone", "simulator: MonitorSmartphone", "hotReload: Flame", "hotRestart: RotateCcw", "boot: Power"]) {
    assert.ok(icons.includes(key), `icons.ts maps ${key}`);
  }
});

test("a capture is one chip kind across the wire, the tray and the framing", () => {
  const chips = read("views/_workbench/contextChips.mjs");
  assert.ok(chips.includes('case "capture":'), "the chip's label and identity");
  const studio = read("views/_studio/ContextChips.tsx");
  assert.ok(studio.includes('item.kind === "capture" ? <CaptureChip'), "drawn among the chips, as a chip of its own: it is a picture");
  const tray = read("views/_workbench/CaptureTray.tsx");
  assert.ok(tray.includes("<ContextTray"), "the same doors as an annotation tray");
  const annotation = read("views/_workbench/AnnotationTray.tsx");
  assert.ok(annotation.includes("<ContextTray"), "one tray of chips, two wrappers");
  const rust = readFileSync(join(src, "../../crates/bisa-core/src/message.rs"), "utf8");
  assert.ok(rust.includes("Capture {"), "the wire's variant");
  const framing = readFileSync(join(src, "../../crates/bisa-engine/src/framing.rs"), "utf8");
  assert.ok(framing.includes("[capture]"), "framed for the agent");
});

test("the doors under a device's captures: what is asked is the draft's and worded by the model, a review leads with the designer, the rows go to a harness only by the person's press, and a capture is seen wherever it is named", () => {
  const tray = read("views/_workbench/CaptureTray.tsx");
  assert.ok(tray.includes("ask={captureAsk({ mode, message: draft.message, count, label, noun })}"), "what Send asks is the model's, whole");
  assert.ok(tray.includes("<SegmentedControl<CaptureMode>") && tray.includes("options={CAPTURE_MODES.map((id) => ({ id, label: modeLabel(id) }))}"), "both modes are in sight, in the model's order");
  assert.ok(tray.includes("onChange={(next) => onDraft(setCaptureMode(draft, next))}"), "and the choice is the draft's");
  assert.ok(tray.includes("harness={{ words: () => captureHarnessWords({ mode, message: draft.message, device, label, captures: draft.captures }) }}"), "the words for a terminal follow what is asked");
  assert.ok(tray.includes("<CapturePreview") && tray.includes("<CaptureThumb sha256={c.shot.sha256} />"), "a line of the tray wears its picture and shows it whole");
  assert.ok(tray.includes("captureQuestion(mode)") && tray.includes("captureEmptyWords(mode)"), "the note's question and the empty tray's sentence follow what is asked");
  const shared = read("views/_workbench/ContextTray.tsx");
  assert.ok(shared.includes("api.postConversationMessage(landing.id, ask.body(agentId, [...chips]))") && !shared.includes("messageBody("), "the tray posts what it is handed and words nothing itself");
  assert.ok(shared.includes("ask.sent(agentName)") && shared.includes("ask.hint(chosen.name)"), "the toast and the tooltip are the request's own");
  assert.ok(shared.includes("const wanted = picked[ask.kind] ?? null;") && shared.includes("useAgentChoice(pid, wanted, ask.prefers)"), "who a request leads with, and a pick kept per kind of request");
  assert.ok(shared.includes('const DOOR_WORD = "sr-only @lg:not-sr-only";') && shared.includes("const word = lead ? DOOR_WORD : undefined;"), "the secondary doors fold to their glyphs only where the doors have a line of their own — an annotation tray's row is as it was");
  assert.ok(shared.includes('<div className="@container flex flex-wrap items-center gap-2">{doors}</div>') && shared.includes("wordClassName={word}") && shared.includes("<span className={word}>"), "folded by the width of the doors' own line, and still each door's name");
  assert.ok(shared.includes('className="min-w-40 flex-1 basis-40 text-2xs"') && tray.includes('className="min-w-40 flex-1 basis-40 text-2xs"'), "the message and the note keep a floor: neither is squeezed to a few letters");
  assert.ok(read("views/_workbench/AnnotationTray.tsx").includes("ask={editAsk({ content: annotationsContent(draft.message, count), target: annotationsTarget(count, page), about: file, noun })}"), "an annotated page asks for the edit it always did");
  assert.ok(read("views/_work/AgentPicker.tsx").includes("leadAgent(ws.agents, wanted, preferred, defaultId)"), "the lead is the model's rule");
  const hook = read("views/_workbench/useDeviceCapture.ts");
  assert.ok(hook.includes("path: taken.shot.path"), "a capture keeps the path of its picture");
  assert.ok(hook.includes("setDraft((prev) => clearedDraft(prev))"), "the rows leave; what was being asked stays");
  const doc = read("views/_workbench/DeviceDoc.tsx");
  assert.ok(doc.includes("mode={modeOf(capture.draft)}"), "the note box asks the tray's question");
  const studio = read("views/_studio/ContextChips.tsx");
  assert.ok(studio.includes("<CaptureThumb sha256={item.shot.sha256} />") && studio.includes("<CapturePreview"), "a capture's chip wears its picture and opens it");
  const preview = read("views/_studio/CapturePreview.tsx");
  assert.ok(preview.includes("usePhotoThumb(sha256)"), "the small picture is the run's shared thumbnail");
  assert.ok(preview.includes("api.attachmentUrl(shot.sha256, { image: true })"), "the picture whole, as the node holds it");
  assert.ok(preview.includes("markBox(mark, natural)"), "with the rectangle where it was drawn");
  assert.ok(preview.includes("onError={() => setMissing(true)}") && preview.includes('t("workbench-capture-preview-not-here")'), "and a picture this machine does not hold is said, never a broken image");
  const menu = read("views/_workbench/HarnessHandoffMenu.tsx");
  assert.ok(menu.includes("const choose = (id: string) => {") && !menu.includes("useEffect"), "a terminal is typed into only when a row is chosen: nothing on mount, nothing on a change of the rows");
});
