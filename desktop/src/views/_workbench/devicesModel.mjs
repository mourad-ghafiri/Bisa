/**
 * The devices of the Project IDE (ide/19), as facts with no React in them:
 * which listed device a tab stands for, what a device is called in a strip,
 * a tooltip and a menu, which glyph it wears, and the Devices button's menu
 * — the main click and the caret's items, in the order they are offered,
 * each held item with the reason it is held. The node lists the devices
 * (`GET /mobile-development/devices`) and composes the run line; nothing here names a
 * program or a path. Every word a person reads is a message: a state or a
 * kind is never the wire's own word. Plain `.mjs`, so `node --test` reads it.
 */

import { t } from "../../i18n/l10n.mjs";

/**
 * @typedef {import("../../types").MobileDevice} Device
 * @typedef {import("../../types").MobileDevelopmentProblem} Problem
 * @typedef {"boot" | "shutdown" | "show"} DeviceVerb
 */

/** @param {readonly Device[]} devices @param {string} id */
export function deviceById(devices, id) {
  return devices.find((d) => d.id === id) ?? null;
}

/**
 * What a device's tab, its captures and its place in a layout are kept
 * under: the image's name for an emulator — its id while it is shut down,
 * and what stays when it boots and the id becomes an `adb` serial — and the
 * id for everything else.
 * @param {Device} device
 */
export function deviceKey(device) {
  return device.image || device.id;
}

/**
 * The listed device a tab's key stands for: the one with that id, else the
 * emulator running that image — so a tab opened on a shut-down emulator is
 * still its tab once it is up, and the other way round.
 * @param {readonly Device[]} devices @param {string} key
 */
export function deviceForTab(devices, key) {
  return deviceById(devices, key) ?? devices.find((d) => d.image === key) ?? null;
}

/**
 * The key to open a device's document under: the tab already open for it —
 * by its key, or by its id for a tab made before the image was known —
 * else its key.
 * @param {readonly string[]} tabs the device tabs open here @param {Device} device
 */
export function tabKeyFor(tabs, device) {
  const key = deviceKey(device);
  return tabs.includes(key) ? key : tabs.includes(device.id) ? device.id : key;
}

/** Whether an app can run on it now. @param {Device} device */
export function isUp(device) {
  return device.state === "booted" || device.state === "running";
}

/** Whether it can be booted from here: a simulator or an emulator that is shut down — not one on its way up, not one that is there and not answering, never a phone. @param {Device} device */
export function isBootable(device) {
  return device.kind !== "physical" && device.state === "shutdown";
}

/** Whether the platforms setting lets a device through. @param {string} platforms @param {string} platform */
export function platformAllows(platforms, platform) {
  return platforms === "both" || platforms === platform;
}

/** The `ICON` name a device wears: a simulator or an emulator is a phone on this screen, a physical one a phone in hand. @param {Device} device */
export function deviceIcon(device) {
  return device.kind === "physical" ? "device" : "simulator";
}

/** A kind, in a person's word. @param {string} kind */
export function kindWord(kind) {
  if (kind === "simulator") return t("workbench-devices-kind-simulator");
  if (kind === "emulator") return t("workbench-devices-kind-emulator");
  return t("workbench-devices-kind-physical");
}

/** A state, in a person's words — one this version does not know is said as that, never shown raw. @param {string} state */
export function stateWord(state) {
  switch (state) {
    case "booted":
      return t("workbench-devices-state-booted");
    case "running":
      return t("workbench-devices-state-running");
    case "shutdown":
      return t("workbench-devices-shut-down");
    case "offline":
      return t("workbench-devices-state-offline");
    case "booting":
      return t("workbench-devices-state-booting");
    default:
      return t("workbench-devices-state-unknown");
  }
}

/** What is under way on a device, as a word beside it. @param {DeviceVerb} verb */
export function busyWord(verb) {
  if (verb === "boot") return t("workbench-devices-busy-booting");
  if (verb === "shutdown") return t("workbench-devices-busy-shutting-down");
  return t("workbench-devices-busy-showing");
}

/** A device's facts after its name: `iOS 18.2 · simulator · booted`. @param {Device} device */
export function deviceFacts(device) {
  return t("workbench-devices-facts", { os: device.os ?? "", os_flag: device.os ? "yes" : "no", kind: kindWord(device.kind), state: stateWord(device.state) });
}

/** The device as a tooltip says it: `iPhone 16 · iOS 18.2 · simulator · booted`. @param {Device} device */
export function deviceTitle(device) {
  return t("workbench-devices-title", { name: device.name, facts: deviceFacts(device) });
}

/** A device's state as a strip note, or nothing while it is up. @param {Device} device */
export function deviceNote(device) {
  return isUp(device) ? null : stateWord(device.state);
}

/**
 * Where a device stands, for the bar over its mirror: what it is doing —
 * the act under way, running the app, up, or its state. The OS is the
 * bar's own word beside it, left out where the pane is narrow.
 * @param {Device} device @param {{running: boolean, busy?: DeviceVerb | null}} facts
 */
export function deviceStanding(device, { running, busy = null }) {
  return busy ? busyWord(busy) : isUp(device) ? (running ? t("workbench-device-doc-running-app") : t("workbench-device-doc-state-up")) : stateWord(device.state);
}

/** What a finished act says, or nothing for one that changes no state. @param {DeviceVerb} verb @param {string} name the device as it is now */
export function actDoneWords(verb, name) {
  if (verb === "boot") return t("workbench-devices-is-up", { name });
  if (verb === "shutdown") return t("workbench-devices-is-shut-down", { name });
  return null;
}

/** What failed, to lead the reason. @param {DeviceVerb} verb @param {string} name */
export function actFailedWords(verb, name) {
  if (verb === "boot") return t("workbench-devices-could-not-boot", { name });
  if (verb === "shutdown") return t("workbench-devices-could-not-shut-down", { name });
  return t("workbench-devices-could-not-show", { name });
}

/** A second press on a device with an act under way: what is under way. @param {string} name @param {DeviceVerb} verb */
export function busyRefusal(name, verb) {
  return t("workbench-devices-already", { name, verb });
}

/** A platform's problem as one sentence: what could not be listed, and why. @param {Problem} problem */
export function problemLine(problem) {
  return t("workbench-devices-could-not-be-listed", { what: problemWords(problem), why: problem.error });
}

/** A platform whose devices could not be listed, as a line. @param {Problem} problem */
function problemWords(problem) {
  return problem.platform === "ios" ? t("workbench-devices-problem-ios") : t("workbench-devices-problem-android");
}

/** Why a device that is there cannot be used yet. @param {Device} device */
function offlineHint(device) {
  return device.kind === "physical" ? t("workbench-devices-plugged-not-answering-unlock-trust-computer") : t("workbench-devices-emulator-not-answering");
}

/**
 * The Devices button's menu.
 *
 * The main click is the one thing most worth doing: show the device the app
 * runs on; else run on the device that is up; else boot a simulator or an
 * emulator; else the setup. The caret lists every device of the platforms
 * that are on — up first — with its verbs by state, then what could not be
 * listed — a platform's tool, or the whole list, in which case the devices
 * drawn are the last ones read —, then the setup. An item that is held says
 * why on its second line: a device with an act under way, one that is there
 * and not answering, one that cannot be shut down under the app.
 *
 * @param {{platforms: string, devices: readonly Device[], problems?: readonly Problem[], failed?: string | null, tabs: readonly string[], running: readonly string[], busy?: Readonly<Record<string, DeviceVerb>>, held?: string | null}} facts
 *   `failed` why the list could not be read, or `null`; `tabs` the device tabs open here, by key; `running` the device ids with a run terminal live; `busy` the act under way per device id; `held` why nothing can be run or booted here — a checkout not on disk yet
 * @returns {{main: {id: string, label: string, hint: string, icon: string, disabled?: boolean}, items: {id: string, label: string, hint?: string, icon: string, disabled?: boolean, danger?: boolean, separatorBefore?: boolean, typeahead?: string}[]}}
 */
export function deviceMenu({ platforms, devices, problems = [], failed = null, tabs, running, busy = {}, held = null }) {
  const setup = { id: "check", label: t("workbench-devices-check-setup"), hint: t("workbench-devices-settings-capabilities-mobile-development-what-installed"), icon: "settings" };
  const listed = devices.filter((d) => platformAllows(platforms, d.platform));
  const ordered = [...listed.filter(isUp), ...listed.filter((d) => !isUp(d))];
  const runningOn = new Set(running);
  const isOpen = (d) => tabs.includes(deviceKey(d)) || tabs.includes(d.id);
  const wait = held !== null;
  const items = [];
  for (const [i, d] of ordered.entries()) {
    const from = items.length;
    const first = i === 0 ? {} : { separatorBefore: true };
    const under = busy[d.id] ?? null;
    const view = { id: `view:${d.id}`, label: isOpen(d) ? t("workbench-devices-show", { d: d.name }) : t("workbench-devices-open-beside-code", { d: d.name }), icon: deviceIcon(d) };
    if (isUp(d)) {
      const onIt = runningOn.has(d.id);
      if (onIt) {
        items.push({ ...view, hint: t("workbench-devices-app-running-on-it"), ...first });
        items.push({ id: `stop:${d.id}`, label: t("workbench-devices-stop-app", { d: d.name }), icon: "terminate", danger: true, disabled: wait });
      } else {
        items.push({ id: `run:${d.id}`, label: t("workbench-devices-run", { d: d.name }), icon: "play", disabled: wait || under !== null, ...first });
        items.push(view);
      }
      if (d.kind !== "physical") {
        if (under === "shutdown") items.push({ id: `shutdown:${d.id}`, label: t("workbench-devices-shutting-down", { d: d.name }), icon: "stop", disabled: true });
        else if (onIt) items.push({ id: `shutdown:${d.id}`, label: t("workbench-devices-shut-down-2", { d: d.name }), hint: t("workbench-devices-stop-app-first"), icon: "stop", disabled: true });
        else items.push({ id: `shutdown:${d.id}`, label: t("workbench-devices-shut-down-2", { d: d.name }), icon: "stop", disabled: wait || under !== null });
      }
    } else if (under === "boot" || d.state === "booting") {
      items.push({ id: `booting:${d.id}`, label: t("workbench-devices-booting", { d: d.name }), hint: deviceFacts(d), icon: "boot", disabled: true, ...first });
    } else if (isBootable(d)) {
      items.push({ id: `boot:${d.id}`, label: t("workbench-devices-boot", { d: d.name }), hint: deviceFacts(d), icon: "boot", disabled: wait, ...first });
    } else {
      // There and not answering — a phone to unlock, an emulator still starting or stuck: said, never offered.
      items.push({ id: `offline:${d.id}`, label: t("workbench-devices-offline", { d: d.name }), hint: offlineHint(d), icon: deviceIcon(d), disabled: true, ...first });
    }
    // A row leads with its verb — it names its act — so type-ahead is given the device's name: in a long list, "pix" finds a Pixel.
    for (const item of items.slice(from)) item.typeahead = d.name;
  }
  // What could not be listed: the list itself — whatever is drawn above is
  // the last one read — or a platform's tool, each with the node's reason.
  const unlisted = failed !== null ? [{ id: "problem:list", label: t("workbench-devices-list-not-read"), hint: failed }] : problems.map((p) => ({ id: `problem:${p.platform}`, label: problemWords(p), hint: p.error }));
  for (const [i, p] of unlisted.entries()) {
    items.push({ ...p, icon: "warn", disabled: true, ...(i === 0 && items.length > 0 ? { separatorBefore: true } : {}) });
  }
  items.push({ ...setup, separatorBefore: items.length > 0 });
  const up = ordered.find(isUp);
  const runningDevice = ordered.find((d) => isUp(d) && runningOn.has(d.id));
  const onItsWay = ordered.find((d) => !isUp(d) && (busy[d.id] === "boot" || d.state === "booting"));
  const bootable = ordered.find(isBootable);
  let main;
  if (runningDevice) {
    main = { id: `view:${runningDevice.id}`, label: t("workbench-devices-show-2", { runningDevice: runningDevice.name }), hint: t("workbench-devices-app-running-screen-beside-code", { runningDevice: runningDevice.name }), icon: deviceIcon(runningDevice) };
  } else if (up) {
    main = { id: `run:${up.id}`, label: t("workbench-devices-run-2", { up: up.name }), hint: t("workbench-devices-flutter-run-terminal-screen-beside-code-2", { up: up.name }), icon: "play", disabled: wait || (busy[up.id] ?? null) !== null };
  } else if (onItsWay) {
    main = { id: `booting:${onItsWay.id}`, label: t("workbench-devices-booting", { d: onItsWay.name }), hint: t("workbench-devices-booting-wait", { d: onItsWay.name }), icon: "boot", disabled: true };
  } else if (bootable) {
    main = { id: `boot:${bootable.id}`, label: t("workbench-devices-boot-2", { bootable: bootable.name }), hint: t("workbench-devices-boot-then-run-app", { kind: kindWord(bootable.kind) }), icon: "boot", disabled: wait };
  } else {
    const why =
      failed !== null
        ? t("workbench-devices-could-not-be-listed", { what: t("workbench-devices-list-not-read"), why: failed })
        : problems.length > 0
        ? problemLine(problems[0])
        : listed.length === 0 && devices.length > 0
          ? t("workbench-devices-every-device-here-platform-off-settings")
          : t("workbench-devices-no-simulator-emulator-phone-here-settings");
    main = { id: "check", label: t("workbench-devices-no-device-check-setup"), hint: why, icon: "device" };
  }
  // What holds the checkout holds the button: the hint says both.
  if (wait && main.id !== "check") main = { ...main, hint: t("workbench-devices-hint-held", { hint: main.hint, reason: held }) };
  return { main, items };
}

/**
 * The Devices button's name for assistive technology: the word on it, how
 * many devices are up, and what a press does — the visible word first, so
 * the name a person says is the name they see.
 * @param {{main: string, up: number, root?: string | null}} facts `root` the checkout's label, when the header names it
 */
export function launcherName({ main, up, root = null }) {
  const name = t("shell-device-launcher-name", { up, main });
  return root ? t("shell-device-launcher-main-with-device", { main: name, label: root }) : name;
}
