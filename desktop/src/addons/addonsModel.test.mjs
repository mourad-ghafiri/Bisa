import test from "node:test";
import assert from "node:assert/strict";
import { boxHeight } from "./addonWindowModel.mjs";
import { START_DEADLINE_MS, barTitle, declaredOf, entryOf, frameKeyOf, grantToggle, addonCommands, huntStatus, raised, stackOf, staleWindowIds, isScene, manifestWindow, isGranted, notStartedWords, offerRows, originWords, overlayRows, permissionWords, problemLines, pruneHidden, restoreAddon, reviewWords, rowStateWords, sameAddon, sceneNotStartedWords, sortAddons, sortedPermissions, stateWords, stoppedWords, switchWords, titleWords, visibleAddons, windowFacts, withEnabled } from "./addonsModel.mjs";

const addon = (id, over = {}) => ({ id, manifest: { name: id, version: "1.0.0", license: "MIT", permissions: [], window: { width: 1, height: 1 } }, origin: "local", enabled: true, granted: [], installed_at: 0, files_present: true, active: true, ...over });

test("the words say how many show, and what state each addon is in", () => {
  assert.equal(titleWords(0, 0), "No addons");
  // *None* is a fact somebody read. Before the first answer, and after a read that failed with nothing yet known, it is not said.
  assert.equal(titleWords(0, 0, { loaded: false, failed: false }), "Reading the addons…");
  assert.equal(titleWords(0, 0, { loaded: false, failed: true }), "The addons could not be read");
  assert.equal(titleWords(0, 0, { loaded: true, failed: false }), "No addons");
  assert.equal(titleWords(1, 2, { loaded: true, failed: true }), "1 of 2 addons showing", "a later read that failed keeps what the last one said");
  assert.equal(titleWords(2, 3), "2 of 3 addons showing");
  assert.equal(switchWords(true).label, "Show addons");
  assert.notEqual(switchWords(true).hint, switchWords(false).hint);
  assert.equal(stateWords({ active: true, files_present: true }), "running");
  assert.equal(stateWords({ active: false, files_present: true }), "off");
  assert.equal(stateWords({ active: false, files_present: true, enabled: true }), "starting", "the switch is on and the node has not listed it running yet");
  assert.equal(stateWords({ active: false, files_present: false, enabled: true }), "files not on this machine");
  assert.equal(stateWords({ active: false, files_present: false }), "files not on this machine");
  assert.equal(originWords({ catalog: { slug: "clock" } }), "built in");
  assert.equal(originWords("local"), "imported");
});

test("every permission has plain words, and network names its hosts", () => {
  const net = { network: { hosts: ["api.example.com", "*.example.org"] } };
  assert.match(permissionWords(net), /api\.example\.com, \*\.example\.org/);
  for (const word of ["platform_info", "theme", "system_load", "workspace_summary", "notify", "clipboard_write", "storage", "open_url", "navigate", "media"]) {
    const words = permissionWords(word);
    assert.ok(words.length > 8 && !words.includes("addons-"), `${word}: ${words}`);
  }
  assert.equal(permissionWords("bogus"), permissionWords(42));
  assert.deepEqual(sortedPermissions(["navigate", net, "theme"]), ["theme", net, "navigate"]);
  // `media` says its sites — `*` as any site — and the player when it asks for one.
  const media = { media: { hosts: ["*"], youtube: true } };
  assert.match(permissionWords(media), /any site/);
  assert.match(permissionWords(media), /YouTube/);
  assert.match(permissionWords({ media: { hosts: ["cdn.example", "*.media.example"] } }), /cdn\.example, \*\.media\.example/);
  assert.doesNotMatch(permissionWords({ media: { hosts: ["cdn.example"] } }), /YouTube/);
  assert.match(permissionWords({ media: { hosts: [], youtube: true } }), /YouTube/);
  assert.doesNotMatch(permissionWords({ media: { hosts: [], youtube: true } }), /sites/);
  assert.deepEqual(sortedPermissions(["navigate", media, net, "theme"]), ["theme", net, "navigate", media], "the reaching ones last");
});

test("a grant toggles exactly the declared permission, never a widened one", () => {
  const net = { network: { hosts: ["api.example.com"] } };
  const declared = ["storage", net, "notify"];
  assert.deepEqual(grantToggle([], declared, "storage", true), ["storage"]);
  assert.deepEqual(grantToggle(["storage"], declared, { network: { hosts: ["evil.example"] } }, true), ["storage", net], "the declaration is what is granted");
  assert.deepEqual(grantToggle(["storage", net], declared, net, false), ["storage"]);
  assert.deepEqual(grantToggle(["storage"], declared, "clipboard_write", true), ["storage"], "undeclared: nothing added");
  assert.equal(isGranted(["storage", net], { network: { hosts: ["other"] } }), true, "granted by word");
  assert.equal(isGranted(["storage"], "notify"), false);
});

test("the review names the addon, its version and licence, and one line per permission", () => {
  const r = reviewWords({ name: "Weather", version: "1.0.0", license: "MIT", permissions: [{ network: { hosts: ["api.open-meteo.com"] } }, "storage"] });
  assert.match(r.title, /Weather/);
  assert.match(r.version, /1\.0\.0/);
  assert.match(r.version, /MIT/);
  assert.equal(r.lines.length, 2);
  assert.match(r.lead, /2/);
  const none = reviewWords({ name: "Calculator", version: "1.0.0", license: "MIT", permissions: [] });
  assert.equal(none.lines.length, 0);
  assert.match(none.lead, /nothing/);
  assert.equal(none.reach, null, "a window's reach is its box: nothing to add");
  assert.equal(r.reach, null);
  // A scene asks for no permission and reaches the whole app: the review says so.
  const scene = reviewWords({ name: "Bug hunt", version: "1.0.0", license: "MIT", permissions: [], window: { frame: "scene" } });
  assert.match(scene.reach, /whole window/);
  assert.match(scene.lead, /nothing/);
});

test("problems read as field: sentence; lists sort running first, then by name", () => {
  const tx = (text) => `<${text.id}>`;
  assert.deepEqual(problemLines([{ field: "name", text: { id: "problem-addon-needs-name" } }, { text: { id: "x" } }], tx), ["name: <problem-addon-needs-name>", "<x>"]);
  const sorted = sortAddons([addon("zeta"), addon("alpha", { active: false }), addon("beta")]);
  assert.deepEqual(sorted.map((a) => a.id), ["beta", "zeta", "alpha"]);
  const rows = offerRows([
    { slug: "b", manifest: { name: "B" }, installed: true },
    { slug: "z", manifest: { name: "Zeta" }, installed: false },
    { slug: "a", manifest: { name: "Alpha" }, installed: false },
  ]);
  assert.deepEqual(rows.map((r) => r.slug), ["a", "z"], "installed ones are left out; the rest by name");
});

test("the layer draws the active windows not put away, and nothing when switched off — the one rule the footer counts by", () => {
  const addons = [addon("a"), addon("b", { active: false }), addon("c")];
  assert.deepEqual(visibleAddons(addons, ["c"], true, true).map((a) => a.id), ["a"]);
  assert.deepEqual(visibleAddons(addons, [], false, true), []);
  assert.deepEqual(visibleAddons(addons, [], true, false), []);
  assert.equal(titleWords(visibleAddons(addons, ["c"], true, true).length, addons.length), "1 of 3 addons showing", "installed-but-off addons still count as installed");
  assert.equal(barTitle(addon("clock"), null), "clock");
  assert.equal(barTitle(addon("clock"), "  "), "clock");
  assert.equal(barTitle(addon("clock"), "Lisbon"), "Lisbon");
});

test("the popover lists every installed addon — running first — with what shows, what is put away and what may be switched on", () => {
  const addons = [addon("zeta"), addon("alpha", { enabled: false, active: false }), addon("beta"), addon("gone", { enabled: false, active: false, files_present: false })];
  const rows = overlayRows(addons, ["beta"], true, true);
  assert.deepEqual(rows.map((r) => r.addon.id), ["beta", "zeta", "alpha", "gone"], "every installed addon, running first, then by name");
  assert.deepEqual(rows.map((r) => [r.running, r.shown, r.putAway, r.canEnable]), [
    [true, false, true, true],
    [true, true, false, true],
    [false, false, false, true],
    [false, false, false, false],
  ]);
  assert.deepEqual(rows.map(rowStateWords), ["put away", "running", "off", "files not on this machine"]);
  assert.ok(overlayRows(addons, [], false, true).every((r) => !r.shown), "the layer off: nothing shows, every row stays");
  assert.ok(overlayRows(addons, [], true, false).every((r) => !r.shown), "the machine's switch off: the same");
});

test("a switch off leaves at once, a switch on waits for the node's word, an unknown id changes nothing, and the put-away list forgets what left", () => {
  const addons = [addon("a"), addon("b", { enabled: false, active: false }), addon("c", { enabled: false, active: false, files_present: false })];
  const off = withEnabled(addons, "a", false);
  assert.deepEqual(off.map((a) => [a.id, a.enabled, a.active]), [["a", false, false], ["b", false, false], ["c", false, false]]);
  // On: the switch reads on, `active` stays as the node last said — the
  // window mounts only once the node lists it running and serves its files;
  // a frame mounted before that got a bare 404 and never loaded again.
  const on = withEnabled(addons, "b", true);
  assert.deepEqual(on.map((a) => [a.id, a.enabled, a.active]), [["a", true, true], ["b", true, false], ["c", false, false]]);
  assert.equal(stateWords(on[1]), "starting");
  assert.equal(withEnabled(addons, "c", true)[2].active, false, "enabled without its files here is not active — as the node computes it");
  // A refusal puts the object held before the switch back in its place alone.
  const prior = addons[1];
  const back = restoreAddon(withEnabled(on, "a", false), prior);
  assert.deepEqual(back.map((a) => [a.id, a.enabled, a.active]), [["a", false, false], ["b", false, false], ["c", false, false]]);
  assert.equal(back[1], prior, "the very object");
  assert.deepEqual(restoreAddon(addons.slice(0, 1), prior), addons.slice(0, 1), "an id no longer listed: the list as it is");
  assert.equal(withEnabled(addons, "nope", true), addons, "an unknown id: the same list, by reference");
  assert.equal(addons[1].enabled, false, "the list given is never changed in place");
  const hidden = ["a", "zombie", "c"];
  assert.deepEqual(pruneHidden(hidden, addons), ["a", "c"]);
  const same = ["a"];
  assert.equal(pruneHidden(same, addons), same, "nothing to prune: the same list, by reference");
});

test("two readings of one addon are the same by their facts, and a window's slot is its place among every installed addon by id", () => {
  const a = addon("a", { granted: ["storage"] });
  assert.equal(sameAddon(a, { ...a }), true);
  assert.equal(sameAddon(a, { ...a, enabled: false }), false);
  assert.equal(sameAddon(a, { ...a, granted: [] }), false);
  assert.equal(sameAddon(a, { ...a, installed_at: 9 }), false);
  assert.equal(sameAddon(a, { ...a, manifest: { ...a.manifest, name: "renamed" } }), true, "the manifest's words are not what a window holds");
  assert.equal(sameAddon(a, { ...a, manifest: { ...a.manifest, version: "1.1.0" } }), false, "a built-in refreshed to another version keeps its installed_at: the version is the fact that moves");
  assert.equal(frameKeyOf(a), "a:0:1.0.0:[\"storage\"]:0");
  assert.notEqual(frameKeyOf(a, 1), frameKeyOf(a, 0), "a reload asked is a new frame");
  assert.notEqual(frameKeyOf({ ...a, manifest: { ...a.manifest, version: "1.1.0" } }), frameKeyOf(a));
  assert.ok(START_DEADLINE_MS >= 5000 && START_DEADLINE_MS <= 15000, "long enough for a slow page, short enough to be read as an answer");
  assert.equal(notStartedWords("Clock"), "Clock has not started");
  assert.match(sceneNotStartedWords("Bug hunt"), /Bug hunt/);
  assert.match(stoppedWords("Clock"), /Clock/);
  assert.match(huntStatus("Bug hunt", "hunt"), /Bug hunt.*Esc/, "what a screen reader hears when the scene takes the pointer");
  assert.equal(huntStatus("Bug hunt", "work"), "", "and nothing at work");
  // What a first place is worked out from: every running window, put away or not, so one that shows or hides moves nobody.
  const boxOf = (id) => {
    const w = manifestWindow(addon(id).manifest);
    return boxHeight(w.height, w.frame);
  };
  const addons = [addon("clock"), { ...addon("cpu"), active: false }, addon("calculator"), { ...addon("hunt"), manifest: { ...addon("hunt").manifest, window: { frame: "scene" } } }];
  assert.deepEqual(windowFacts(addons), [
    { id: "clock", dock: "bottom_right", width: manifestWindow(addon("clock").manifest).width, height: boxOf("clock") },
    { id: "calculator", dock: "bottom_right", width: manifestWindow(addon("calculator").manifest).width, height: boxOf("calculator") },
  ], "a switched-off addon and a scene take no place in a row");
  const bare = { ...addon("clock"), manifest: { ...addon("clock").manifest, window: { ...addon("clock").manifest.window, frame: "none", height: 90 } } };
  assert.equal(windowFacts([bare])[0].height, 90, "a frameless window's box is its page; a framed one's has its bar");
  assert.ok(boxOf("clock") > manifestWindow(addon("clock").manifest).height);
});

test("a switch the node refused goes back alone, on the list as it stands — and the list's reads land in the order they were asked", async () => {
  const { readFileSync } = await import("node:fs");
  // Clock was switched off; while the PATCH was out, a re-read landed: the weather addon is off now too.
  const before = [addon("clock"), addon("weather")];
  const optimistic = withEnabled(before, "clock", false);
  const reread = withEnabled(optimistic, "weather", false);
  // The node refuses: the clock's object from before the switch goes back —
  // running again, not merely switched on — and the weather's stays as the
  // node said; a flip by rule would have left the clock on with its window gone.
  const back = restoreAddon(reread, before[0]);
  assert.deepEqual(back.map((a) => [a.id, a.enabled, a.active]), [["clock", true, true], ["weather", false, false]], "the list from before the switch would have put the weather back on");
  assert.deepEqual(withEnabled(reread, "clock", true).map((a) => a.active), [false, false], "a flip by rule cannot bring the window back: only the node's word or the object held before can");
  const store = readFileSync(new URL("./addonsStore.ts", import.meta.url), "utf8");
  assert.ok(store.includes("if (prior) set({ ...state, addons: restoreAddon(state.addons, prior) });"), "the object held before the switch goes back in its place");
  assert.ok(!store.includes("set({ ...state, addons: before });"), "never the whole list as it was");
  const refusal = store.slice(store.indexOf("if (prior) set({"), store.indexOf("throw e;"));
  assert.ok(refusal.includes("void refreshAddons();"), "and the node is asked what stands");
  // Of two reads out, the newest asked for lands; one that refused is said and leaves `loaded` as it was.
  const refresh = store.slice(store.indexOf("export async function refreshAddons"), store.indexOf("/** Show or hide every window at once"));
  assert.ok(refresh.includes("const ticket = reads.begin();") && refresh.split("reads.lands(ticket)").length - 1 === 2, "the answer and the refusal are both held to the ticket");
  assert.ok(refresh.includes('set({ ...state, failed: failureReason("addons", "the addons could not be read", e) });') && !refresh.includes("set({ ...state, loaded: true });"), "a read that refused is not a list that was read, and its reason is the node's words or the log's pointer, never an exception's text");
  for (const surface of ["../views/_settings/AddonsPanel.tsx", "../shell/AddonsOverlay.tsx"]) assert.ok(readFileSync(new URL(surface, import.meta.url), "utf8").includes("{failed && "), `${surface} says the refusal`);
});

test("a manifest's window, permissions and entry are read with their defaults where the wire left them out", () => {
  assert.deepEqual(manifestWindow({}), { width: 240, height: 160, min_width: null, min_height: null, max_width: null, max_height: null, resizable: true, closable: true, transparent: false, frame: "bar", default_dock: "bottom_right" });
  const w = manifestWindow({ window: { width: "300", height: 0, min_width: 100, max_height: 400, resizable: false, closable: false, transparent: true, frame: "none", default_dock: "top_left" } });
  assert.deepEqual(w, { width: 300, height: 160, min_width: 100, min_height: null, max_width: null, max_height: 400, resizable: false, closable: false, transparent: true, frame: "none", default_dock: "top_left" });
  assert.equal(manifestWindow({ window: { width: 240, height: 160, frame: "scene" } }).frame, "scene");
  assert.equal(manifestWindow({ window: { width: 240, height: 160, frame: "glass" } }).frame, "bar");
  assert.equal(isScene({ manifest: { window: { frame: "scene" } } }), true);
  assert.equal(isScene({ manifest: { window: { frame: "none" } } }), false);
  assert.equal(isScene({ manifest: {} }), false);
  assert.deepEqual(declaredOf({}), []);
  assert.deepEqual(declaredOf({ permissions: ["storage"] }), ["storage"]);
  assert.equal(entryOf({}), "index.html");
  assert.equal(entryOf({ entry: "" }), "index.html");
  assert.equal(entryOf({ entry: "main.html" }), "main.html");
});

test("a window's remembered place is forgotten once its addon is no longer installed — and only its place", () => {
  const keys = ["bisa.addons.window.clock", "bisa.addons.window.gone", "bisa.addons.window.", "bisa.addons.storage.gone", "bisa.addons.layer", "other"];
  assert.deepEqual(staleWindowIds(keys, "bisa.addons.window.", [{ id: "clock" }]), ["gone"]);
  assert.deepEqual(staleWindowIds(keys, "bisa.addons.window.", [{ id: "clock" }, { id: "gone" }]), []);
  assert.deepEqual(staleWindowIds([], "bisa.addons.window.", []), []);
});

test("a window pressed or focused comes forward, and the stack fits under the panels however many windows there are", () => {
  assert.deepEqual(raised([], "clock"), ["clock"]);
  assert.deepEqual(raised(["clock", "cpu"], "clock"), ["cpu", "clock"]);
  const top = ["cpu", "clock"];
  assert.equal(raised(top, "clock"), top, "already in front: the same list, nothing redrawn");
  // A level is how far above the layer's floor a window stands: never raised is the floor, in the list's own order.
  const shown = ["calculator", "clock", "cpu"];
  assert.equal(stackOf([], shown, "calculator"), 0);
  assert.equal(stackOf([], shown, "cpu"), 2);
  assert.equal(stackOf(["cpu", "calculator"], shown, "clock"), 0, "never raised stays under the ones that were");
  assert.equal(stackOf(["cpu", "calculator"], shown, "cpu"), 1);
  assert.equal(stackOf(["cpu", "calculator"], shown, "calculator"), 2);
  assert.equal(stackOf(["gone", "cpu"], shown, "cpu"), 2, "an addon no longer shown takes no level");
  assert.equal(stackOf([], shown, "nowhere"), 0);
  // Ten levels stand between the layer's floor and the panels: past ten windows the oldest share the floor.
  const many = Array.from({ length: 14 }, (_, i) => `a${i}`);
  assert.equal(stackOf(many, many, "a13"), 9);
  assert.equal(stackOf(many, many, "a5"), 1);
  assert.equal(stackOf(many, many, "a4"), 0);
  assert.equal(stackOf(many, many, "a0"), 0);
});

test("the palette's rows for the addons: the layer, each running window, and the door to their settings", () => {
  const list = [addon("clock"), addon("cpu"), { ...addon("calculator"), active: false, enabled: false }];
  const rows = addonCommands({ addons: list, hidden: ["cpu"], layerShown: true, switchedOn: true });
  assert.deepEqual(rows.map((r) => [r.id, r.label]), [
    ["layer", "Hide addons"],
    ["away:clock", "Put clock away"],
    ["show:cpu", "Show cpu"],
    ["settings", "Addons in Settings"],
  ]);
  assert.equal(rows[1].addon, "clock");
  // The layer hidden: its row brings it back, and a window's own row would do nothing a person could see.
  assert.deepEqual(addonCommands({ addons: list, hidden: [], layerShown: false, switchedOn: true }).map((r) => r.id), ["layer", "settings"]);
  assert.equal(addonCommands({ addons: list, hidden: [], layerShown: false, switchedOn: true })[0].label, "Show addons");
  // The machine's switch off, or nothing installed: only the door to the settings, where both are changed.
  assert.deepEqual(addonCommands({ addons: list, hidden: [], layerShown: true, switchedOn: false }).map((r) => r.id), ["settings"]);
  assert.deepEqual(addonCommands({ addons: [], hidden: [], layerShown: true, switchedOn: true }).map((r) => r.id), ["settings"]);
});
