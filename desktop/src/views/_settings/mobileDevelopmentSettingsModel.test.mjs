/**
 * Settings › Capabilities › Mobile Development, as facts (ide/19). Run with
 * `node --test desktop/src/views/_settings/mobileDevelopmentSettingsModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { INSTALL, checkedWords, componentRows, deviceRows, doctorRows, platformSegments, platformShown, platformWords, policySegments, policyWords, simulatorProblem, statusWords, verbName, verbWords } from "./mobileDevelopmentSettingsModel.mjs";

const toolchain = (over = {}) => ({
  flutter: { installed: true, path: "/opt/flutter/bin/flutter", version: "3.24.3", channel: "stable", dart: "3.5.3" },
  xcode: { installed: false },
  ios_runtimes: [],
  ios_devicetypes: [],
  cocoapods: { installed: false },
  android: { path: "/Users/me/Library/Android/sdk", adb: "/Users/me/Library/Android/sdk/platform-tools/adb", emulator: null, avds: [] },
  java: { installed: true, version: "17.0.10" },
  doctor: [],
  ...over,
});

test("the platforms control holds iOS off macOS with the reason, and shows Android there whatever was written", () => {
  const mac = platformSegments(true);
  assert.deepEqual(mac.map((s) => s.id), ["both", "ios", "android"]);
  assert.ok(mac.every((s) => !s.disabled));
  const linux = platformSegments(false);
  assert.equal(linux[0].disabled, true);
  assert.equal(linux[1].disabled, true);
  assert.equal(linux[1].hint, "iOS needs Xcode, which runs on macOS only");
  assert.equal(linux[2].disabled, false);
  assert.equal(platformShown("both", false), "android");
  assert.equal(platformShown("both", true), "both");
  assert.equal(platformShown("android", false), "android");
  assert.equal(platformWords("ios"), "iOS only");
  // What is listed is what the words say: simulators, emulators and Android phones — no iPhone is listed from here.
  assert.deepEqual(mac.map((s) => s.hint), ["Simulators, emulators and Android phones", "The simulators alone", "The emulators and Android phones alone"]);
  assert.deepEqual(policySegments().map((s) => s.id), ["everyone", "assigned", "nobody"]);
  assert.deepEqual(policySegments().map((s) => s.label), ["Everyone", "Assigned", "Nobody"]);
  assert.ok(policyWords("assigned").includes("Flutter Development"));
});

test("the status card says off, on, or on without Flutter", () => {
  assert.equal(statusWords({ enabled: false, platforms: "both", flutter: true }).label, "Off");
  assert.equal(statusWords({ enabled: false, platforms: "both", flutter: true }).tone, "quiet");
  const on = statusWords({ enabled: true, platforms: "android", flutter: true });
  assert.equal(on.tone, "ok");
  assert.ok(on.sentence.includes("Android only"));
  const missing = statusWords({ enabled: true, platforms: "both", flutter: false });
  assert.equal(missing.tone, "warn");
  assert.equal(statusWords({ enabled: true, platforms: "both", flutter: null }).tone, "ok", "unread is not missing");
});

test("the setup rows say what was found, the official way in for what was not, and hold a side that is off", () => {
  const rows = componentRows(toolchain(), { platforms: "both", mac: true });
  assert.deepEqual(rows.map((r) => r.id), ["flutter", "xcode", "runtime", "cocoapods", "android", "avd", "java"]);
  assert.equal(rows[0].tone, "ok");
  assert.equal(rows[0].found, "3.24.3 (stable) · Dart 3.5.3 · /opt/flutter/bin/flutter");
  assert.equal(rows[0].install, null, "found: nothing to install");
  assert.equal(rows[1].tone, "warn");
  assert.equal(rows[1].install, INSTALL.xcode);
  // Xcode's line is the one Flutter's and Apple's own pages give: select the installed Xcode, then its first launch.
  assert.equal(rows[1].install.command, "sudo sh -c 'xcode-select -s /Applications/Xcode.app/Contents/Developer && xcodebuild -runFirstLaunch'");
  assert.ok(!rows[1].install.command.includes("--install"), "`xcode-select --install` installs the Command Line Tools, not Xcode");
  assert.equal(rows[4].tone, "ok");
  assert.ok(rows[4].found.includes("no emulator"));
  assert.equal(rows[5].tone, "warn");
  assert.equal(rows[5].install.command, null, "a virtual device is made in Android Studio");
  // Android off: its rows are held, not missing.
  const ios = componentRows(toolchain(), { platforms: "ios", mac: true });
  assert.equal(ios[4].tone, "quiet");
  assert.equal(ios[4].held, "Android is off in the platforms above");
  assert.equal(ios[4].install, null);
  // Off macOS: the iOS rows are held with the reason.
  const linux = componentRows(toolchain(), { platforms: "both", mac: false });
  assert.equal(linux[1].held, "iOS needs Xcode, which runs on macOS only");
  assert.equal(linux[2].tone, "quiet");
  assert.deepEqual(componentRows(null, { platforms: "both", mac: true }), [], "unread: no rows");
  // A runtime found names itself.
  const withRuntime = componentRows(toolchain({ ios_runtimes: [{ identifier: "x", name: "iOS 18.2", version: "18.2", available: true }, { identifier: "y", name: "iOS 17.5", version: "17.5", available: false }] }), { platforms: "both", mac: true });
  assert.equal(withRuntime[2].tone, "ok");
  assert.equal(withRuntime[2].found, "iOS 18.2");
  assert.deepEqual(doctorRows([{ state: "ok", name: "Flutter", detail: "3.24.3" }, { state: "missing", name: "Xcode" }, { state: "warning", name: "Android toolchain" }]).map((r) => r.tone), ["ok", "warn", "neutral"]);
  assert.equal(checkedWords(0), "not checked yet");
  assert.equal(checkedWords(1000, 1010), "checked just now");
  assert.equal(checkedWords(1000, 1000 + 5 * 60), "checked 5 m ago");
  assert.equal(checkedWords(1000, 1000 + 3 * 3600), "checked 3 h ago");
});

test("the devices' verbs follow their kind and state, and a simulator draft needs its three words", () => {
  const rows = deviceRows(
    [
      { id: "A", name: "iPhone 16", platform: "ios", kind: "simulator", state: "booted", os: "iOS 18.2" },
      { id: "B", name: "iPad", platform: "ios", kind: "simulator", state: "shutdown", os: "iOS 18.2" },
      { id: "P", name: "Pixel 8", platform: "android", kind: "emulator", state: "running" },
      { id: "R", name: "SM G991B", platform: "android", kind: "physical", state: "offline" },
    ],
    "both",
  );
  assert.deepEqual(rows.map((r) => r.verbs), [["shutdown", "show"], ["boot"], ["shutdown"], []]);
  assert.equal(rows[0].words, "iOS 18.2 · simulator · booted");
  assert.equal(rows[1].words, "iOS 18.2 · simulator · shut down");
  assert.equal(rows[3].words, "device · offline");
  assert.deepEqual(deviceRows(rows.length ? [{ id: "P", name: "Pixel 8", platform: "android", kind: "emulator", state: "running" }] : [], "ios"), [], "a platform that is off hides its devices");
  assert.equal(simulatorProblem({ name: " ", devicetype: "x", runtime: "y" }), "Name the simulator");
  assert.equal(simulatorProblem({ name: "Test", devicetype: "", runtime: "y" }), "Choose a device type");
  assert.equal(simulatorProblem({ name: "Test", devicetype: "x", runtime: "" }), "Choose a runtime");
  assert.equal(simulatorProblem({ name: "Test", devicetype: "x", runtime: "y" }), null);
  assert.ok(rows.every((r) => r.busy === null && r.held === null), "nothing under way, nothing held");
});

test("a device on its way up or not answering has no verb; one the app runs on is not shut down under it; a busy one says what is under way", () => {
  const devices = [
    { id: "A", name: "iPhone 16", platform: "ios", kind: "simulator", state: "booted", os: "iOS 18.2" },
    { id: "B", name: "iPad", platform: "ios", kind: "simulator", state: "booting", os: "iOS 18.2" },
    { id: "emulator-5554", name: "Pixel 8", platform: "android", kind: "emulator", state: "offline", image: "Pixel_8" },
    { id: "Pixel_Fold", name: "Pixel Fold", platform: "android", kind: "emulator", state: "shutdown", image: "Pixel_Fold" },
    { id: "R", name: "SM G991B", platform: "android", kind: "physical", state: "running" },
  ];
  const rows = deviceRows(devices, "both", { running: ["A", "R"], busy: { Pixel_Fold: "boot" } });
  assert.deepEqual(rows.map((r) => r.verbs), [["shutdown", "show"], [], [], ["boot"], []], "an emulator adb cannot talk to is never booted by its serial; a phone has no verb");
  assert.deepEqual(rows[0].held, { shutdown: "The app is running on it — stop the app first" }, "the launcher's rule, said here too");
  assert.equal(rows[4].held, null, "a phone has no shutdown to hold");
  assert.equal(rows[1].words, "iOS 18.2 · simulator · booting", "the state is a person's word");
  assert.equal(rows[2].words, "emulator · offline");
  assert.deepEqual(rows.map((r) => r.busy), [null, null, null, "boot", null], "the busy row is the one marked");
  assert.equal(verbWords("boot", "boot"), "Booting…");
  assert.equal(verbWords("boot", null), "Boot");
  assert.equal(verbWords("shutdown", "shutdown"), "Shutting down…");
  assert.equal(verbWords("shutdown", "boot"), "Shut down");
  assert.equal(verbWords("show", "show"), "Show");
  assert.deepEqual(["boot", "shutdown", "show"].map((v) => verbName(v, "iPad")), ["Boot iPad", "Shut down iPad", "Show the window of iPad"], "each button is named with its device, and starts with the word on it");
});
