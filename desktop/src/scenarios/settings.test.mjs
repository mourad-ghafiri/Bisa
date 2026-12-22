/**
 * Settings that change what the IDE offers, followed through the models a
 * person would move: the Board switch, the mode cycle and its memory, the
 * links into panels, the proxy choice and its bypass list — with the
 * registry read from the Rust source where a fact is the node's (ide/13).
 * Run with `node --test desktop/src/scenarios/settings.test.mjs`.
 */
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";

import { BOARD_DEFAULTS, BOARD_ENABLED_KEY } from "../views/_board/boardSettings.mjs";
import { KEYS as DECISION_KEYS, blankKey, fieldsFor, keyFor, keySaved, keyTyped, maySaveKey, takesKey } from "../views/_settings/decisionsModel.mjs";
import { KEYS, MODES, modeSegments } from "../views/_settings/networkModel.mjs";
import { MASK, blank, toTransport, validate } from "../views/_settings/mcpFormModel.mjs";
import { healthTone, healthWords } from "../views/_settings/mcpHealthModel.mjs";
import { SETTINGS_GROUPS, SETTINGS_TABS, settingsPath, settingsSearch, settingsTab } from "../views/_settings/settingsLink.mjs";
import { DEFAULT_MODE, DEFAULT_MODE_KEY, availableModes, modeFor, nextMode, parseRememberedModes, rememberMode } from "../views/_workbench/ideModeModel.mjs";
import { englishFiles } from "../i18n/testing.mjs";
import { sourceFiles } from "../testWalk.mjs";

const registry = readFileSync(new URL("../../../crates/bisa-core/src/settings.rs", import.meta.url), "utf8");
const ROOT = "workstream:01JROOT";

test("turning the Board off hides the mode, drops a remembered Board mode to the default, and the cycle skips it", () => {
  // The switch is a registry key whose default is on.
  assert.ok(registry.includes(`"${BOARD_ENABLED_KEY}",`));
  assert.equal(BOARD_DEFAULTS.enabled, true);
  assert.ok(registry.includes(`"${DEFAULT_MODE_KEY}",`), "the default mode is a registry key too");

  // On: three modes, the cycle goes round.
  let memory = rememberMode({}, ROOT, "board");
  assert.deepEqual(availableModes(true), ["project", "agent", "board"]);
  assert.equal(modeFor(memory[ROOT], "project", true), "board", "the root remembers Board");
  assert.equal(nextMode("board", true), "project");

  // The person switches the Board off in Settings › Project IDE › Board.
  const boardEnabled = false;
  assert.deepEqual(availableModes(boardEnabled), ["project", "agent"]);
  assert.equal(modeFor(memory[ROOT], "project", boardEnabled), DEFAULT_MODE, "a remembered Board falls back rather than showing a centre that is hidden");
  assert.equal(nextMode("agent", boardEnabled), "project", "the cycle skips Board");
  assert.equal(modeFor(undefined, "board", boardEnabled), DEFAULT_MODE, "even the settings' own default is clamped");

  // The memory itself is untouched and comes back when the Board returns.
  memory = parseRememberedModes(JSON.parse(JSON.stringify(memory)));
  assert.equal(modeFor(memory[ROOT], "project", true), "board");
});

test("the mode memory is bounded and survives a round trip through storage, dropping what is not a root or a mode", () => {
  let memory = {};
  for (let i = 0; i < 12; i++) memory = rememberMode(memory, `workstream:${String(i).padStart(4, "0")}`, "agent", 10);
  assert.equal(Object.keys(memory).length, 10, "the cap holds");
  assert.ok(!("workstream:0000" in memory) && "workstream:0011" in memory, "the oldest went first");
  const stored = JSON.parse(JSON.stringify({ ...memory, "not-a-root": "agent", "goal:01": "carousel", [ROOT]: "project" }));
  const back = parseRememberedModes(stored);
  assert.equal(back[ROOT], "project");
  assert.ok(!("not-a-root" in back), "a key with no scope is not a root");
  assert.ok(!("goal:01" in back), "a word that is not a mode is dropped");
  assert.deepEqual(parseRememberedModes("[]"), {});
  assert.deepEqual(parseRememberedModes([["a", "b"]]), {});
});

test("a link into Settings lands on its panel, an unknown one on the first, and empty extras write nothing", () => {
  for (const tab of SETTINGS_TABS) assert.equal(settingsTab(tab), tab);
  assert.equal(settingsTab("nope"), SETTINGS_TABS[0]);
  assert.equal(settingsTab(null), SETTINGS_TABS[0]);
  assert.ok(SETTINGS_TABS.includes("board") && SETTINGS_TABS.includes("network") && SETTINGS_TABS.includes("ide"), "the panels this scenario walks exist");
  assert.deepEqual(settingsSearch("people", { join: "bisa1code", extra: "", gone: null, missing: undefined }), { tab: "people", join: "bisa1code" });
  assert.deepEqual(settingsSearch("network"), { tab: "network" });
});

test("the proxy is one of the registry's three words, drawn in its order, and the bypass list is what the person typed minus the noise", () => {
  const at = registry.indexOf(`"${KEYS.mode}",`);
  const choice = registry.slice(at, registry.indexOf("]),", at) + 3).match(/Choice\(&\[([^\]]*)\]\)/);
  assert.ok(choice);
  const words = choice[1].split(",").map((w) => w.trim().replace(/"/g, "")).filter(Boolean);
  assert.deepEqual([...MODES], words);
  assert.deepEqual(modeSegments().map((s) => s.id), words, "the segmented control is the registry's order");
  for (const key of Object.values(KEYS)) assert.ok(registry.includes(`"${key}",`), `${key} is registered`);
  assert.equal(KEYS.publicIpUrl, "network.public_ip_url", "the echo service is a registry key the panel draws as its own row");
});

test("every decisions.* key the panel edits is a registered setting, and a provider shows only its own", () => {
  const flat = [
    DECISION_KEYS.enabled,
    DECISION_KEYS.pointsOff,
    DECISION_KEYS.provider,
    DECISION_KEYS.harness.id,
    DECISION_KEYS.harness.model,
    DECISION_KEYS.harness.effort,
    DECISION_KEYS.agent.id,
    DECISION_KEYS.jev.model,
    DECISION_KEYS.rlcd.endpoint,
    DECISION_KEYS.rlcd.model,
    DECISION_KEYS.rlcd.auth,
    DECISION_KEYS.deadline,
    DECISION_KEYS.retries,
    DECISION_KEYS.confidenceAct,
    DECISION_KEYS.confidenceSecurity,
  ];
  for (const key of flat) assert.ok(registry.includes(`"${key}",`), `${key} is registered`);
  assert.ok(SETTINGS_TABS.includes("decision-making"), "Settings has a panel for it");

  // A person choosing a provider sees only its own fields, and only Jev and a
  // bearer-auth RLCD ask for a key.
  assert.deepEqual(fieldsFor("harness"), [DECISION_KEYS.harness.id, DECISION_KEYS.harness.model, DECISION_KEYS.harness.effort]);
  assert.deepEqual(fieldsFor("agent"), [DECISION_KEYS.agent.id]);
  assert.ok(takesKey("jev"));
  assert.ok(!takesKey("harness"));
  assert.ok(takesKey("rlcd", "bearer") && !takesKey("rlcd", "none"));
});

test("Settings draws the group Decision Settings over its one panel, Decision Making — two messages, one panel file", () => {
  // The rail is the model's (`SETTINGS_GROUPS`); the screen adds the glyph and draws the panel.
  const group = SETTINGS_GROUPS.find((g) => g.id === "decisions");
  assert.equal(group.label, "Decision Settings", "the group's heading");
  assert.deepEqual(group.panels.map((p) => [p.id, p.label]), [["decision-making", "Decision Making"]], "its one panel, under the tab's id");
  const model = readFileSync(new URL("../views/_settings/settingsLink.mjs", import.meta.url), "utf8");
  assert.equal(model.split('t("screens-settings-decision-settings")').length, 2, "the heading is said once");
  assert.equal(model.split('t("screens-settings-decision-making")').length, 2, "and so is the panel's label");
  const settings = readFileSync(new URL("../views/Settings.tsx", import.meta.url), "utf8");
  assert.ok(settings.includes('"decision-making": ICON.decisions,'), "the panel's glyph");
  assert.ok(settings.includes('{panel.id === "decision-making" && <DecisionsPanel />}'), "the tab draws the panel");
  assert.ok(settings.includes('import { DecisionsPanel } from "./_settings/DecisionsPanel";'), "the panel's file keeps its name");
  const words = new Map(englishFiles().flatMap(([, text]) => [...text.matchAll(/^([a-z0-9-]+) = (.*)$/gm)].map((m) => [m[1], m[2]])));
  assert.equal(words.get("screens-settings-decision-settings"), "Decision Settings");
  assert.equal(words.get("screens-settings-decision-making"), "Decision Making");
  assert.ok(!words.has("screens-settings-decisions"), "the one message both labels shared is gone");
  // Where it is, as the rail shows it: the doors say the model's path, and no message repeats it.
  assert.equal(settingsPath("decision-making"), "Settings › Decision Settings › Decision Making");
  assert.ok(!words.has("settings-security-panels-settings-decision-making") && !words.has("shell-setup-open-settings-decision-making"), "the two messages that spelt a shorter path are gone");
  // Every door into the panel names the tab it opens.
  for (const door of ["../views/Agents.tsx", "../views/_settings/SecurityPanels.tsx"]) {
    const text = readFileSync(new URL(door, import.meta.url), "utf8");
    assert.ok(text.includes('settingsSearch("decision-making")') && !text.includes('settingsSearch("decisions")'), `${door} opens Settings › Decision Making`);
  }
});

test("the Agents screen draws the three core agents in one block: the two that hold a record, then the Decision-Making Agent", () => {
  const agents = readFileSync(new URL("../views/Agents.tsx", import.meta.url), "utf8");
  const from = agents.indexOf("{cores.length > 0 && (");
  const to = agents.indexOf('t("screens-agents-three-core-agents-pinned-above-filters")');
  assert.ok(from > 0 && to > from, "the block, closed by the note under the three");
  const block = agents.slice(from, to);
  const two = block.indexOf("{cores.map((core) => (");
  const card = block.indexOf("<AgentCard");
  const third = block.indexOf("<DecisionMakingAgentCard />");
  assert.ok(two > 0 && card > two && third > card, "the General Agent and the Workflow Agent, then the Decision-Making Agent");
  assert.equal(block.split("<AgentCard").length, 2, "one card drawn per core agent that holds a record");
  assert.ok(agents.includes("const cores = useMemo(() => coreAgents(agents), [agents]);"), "the two are the model's");
  assert.ok(agents.includes("function DecisionMakingAgentCard() {"), "the third card is the screen's own");
  assert.ok(agents.includes("status.data?.agent.name") && agents.includes("status.data?.agent.description"), "its name and description are the status's agent");
  assert.ok(!agents.includes("status.data?.model"), "and nothing reads the field the status no longer has");
  assert.ok(agents.includes('t("screens-agents-decision-making-agent")') && agents.includes('t("screens-agents-reading")'), "while the status is read, the catalog names it");
  assert.ok(agents.includes("coreLine(status.data, status.error)"), "the line under them is the model's, a failed read included");
  const panel = readFileSync(new URL("../views/_settings/DecisionsPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("status.data.agent.name") && panel.includes("status.data.agent.description") && !panel.includes("status.data.model"), "the panel's header reads the same agent");
});

test("nothing that speaks of the Decision-Making Agent says it is anything but the third core agent", () => {
  const src = new URL("..", import.meta.url).pathname;
  const isSource = (p) => /\.(ts|tsx|mjs|mts)$/.test(p) && !/\.test\.mjs$/.test(p) && !/[\\/]scenarios[\\/]/.test(p) && !p.endsWith("types.gen.ts");
  const speaksOfIt = (text) => /decision-making agent|decision_making|decision-making/i.test(text);
  const files = [
    ...sourceFiles(decodeURIComponent(src), isSource).map((path) => [path, readFileSync(path, "utf8")]),
    ...englishFiles().filter(([path]) => /[\\/]desktop[\\/]/.test(path)),
  ].filter(([, text]) => speaksOfIt(text));
  assert.ok(files.length > 10, "the sources and the catalog speak of it");
  const faults = [];
  for (const [path, text] of files) {
    for (const phrase of ["not an agent", "not a third agent", "the core model", "third permanent object"]) {
      if (text.toLowerCase().includes(phrase)) faults.push(`${path}: “${phrase}”`);
    }
  }
  assert.deepEqual(faults, []);
});

test("an MCP server is registered, tested, checked and edited without a secret ever coming back", () => {
  // Register: a Streamable HTTP server with a bearer header.
  const d = { ...blank(), kind: "http", id: "docs", name: "docs", url: "https://mcp.example.test/mcp", headers: [{ k: "Authorization", v: "Bearer real" }] };
  assert.deepEqual(validate(d, false), {});
  const sent = toTransport(d);
  assert.equal(sent.headers.Authorization, "Bearer real", "the value goes up once");
  // The node answers it masked, with a health nobody asked for yet.
  const answered = { id: "docs", name: "docs", description: "", transport: { ...sent, headers: { Authorization: MASK } }, enabled: true, created_at: 1, health: { state: "unknown" } };
  assert.equal(healthWords(answered.health), "not checked yet");
  assert.equal(healthTone(answered.health), "quiet");
  // Check: the probe answered.
  const checked = { ...answered.health, state: "ok", server: { name: "docs", version: "2.0" }, protocol_version: "2025-06-18", tool_count: 4, checked_at: 1 };
  assert.equal(healthWords(checked), "docs 2.0 · 2025-06-18 · 4 tools");
  // Edit: the URL moves, the header stays masked and goes back as the mask.
  const again = toTransport({ ...blank(), kind: "http", id: "docs", name: "docs", url: "https://mcp.example.test/v2/mcp", headers: [{ k: "Authorization", v: MASK }] });
  assert.equal(again.headers.Authorization, MASK, "the node keeps the stored value");
});

test("the MCP panel keeps its shape: a switch for enabled, a three-way transport picker, one pair editor for env and headers, a test before saving, and no reveal of a secret", () => {
  const panel = readFileSync(new URL("../views/_settings/McpPanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("<Switch") && !panel.includes('server.enabled ? "Disable" : "Enable"'), "enabled is a switch, not a text button");
  assert.ok(panel.includes("<SegmentedControl") && panel.includes("KINDS.map("), "the transport picker offers the three kinds");
  assert.equal((panel.match(/<PairEditor/g) ?? []).length, 2, "one editor for the environment and for the headers");
  assert.ok(panel.includes("api.probeMcp({ transport: toTransport(d) })"), "Test connection dials the draft as typed");
  assert.ok(panel.includes("api.probeMcpById(id)") && panel.includes("Check all"), "a row checks itself, the panel checks every row");
  assert.ok(panel.includes("if (mcpMoved(e.payload)) reread();"), "a probe anywhere refreshes the rows");
  assert.ok(panel.includes("<SecretInput") && panel.includes("stored={isMasked(p.v)}"), "a value is the kit's secret field; the node's mask is its stored state, with nothing to show back");
  assert.ok(!panel.includes('type="password"'), "no bare password box beside the kit's field");
  const refs = readFileSync(new URL("../views/_work/LibraryRefs.tsx", import.meta.url), "utf8");
  assert.ok(refs.includes('m.health?.state === "failing"') && refs.includes("healthWords(m.health)"), "the agent picker says what Settings knows");
});

test("every secret is typed into one kit field, hidden by default, with an eye — and nothing ever asks the node for a secret back", () => {
  const src = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
  const sites = {
    "../views/_settings/DecisionsPanel.tsx": "<SecretInput",
    "../views/_settings/ConnectorsPanel.tsx": "<SecretInput",
    "../views/_settings/CodeHostPanel.tsx": "<SecretInput",
    "../views/_settings/McpPanel.tsx": "<SecretInput",
    "../views/_settings/SettingControl.tsx": "<SecretInput",
  };
  for (const [file, needle] of Object.entries(sites)) {
    const text = src(file);
    assert.ok(text.includes(needle), `${file} types secrets into the kit's field`);
    assert.ok(!text.includes('type="password"'), `${file} has no bare password box`);
  }
  const kit = src("../ui/SecretInput.tsx");
  assert.ok(kit.includes("useState(false)") && kit.includes("secretView("), "hidden by default; the rules are the model's");
  assert.ok(kit.includes("ICON.inspect") && kit.includes("ICON.hidden") && kit.includes("aria-pressed"), "an eye that says whether it is pressed");
  assert.ok(!kit.includes("localStorage") && !kit.includes("writeSessionDraft"), "a secret is never remembered");
  const decisions = src("../views/_settings/DecisionsPanel.tsx");
  assert.ok(decisions.includes("setBox(keySaved(box, provider));") && decisions.includes("disabled={busy || !maySaveKey(box, provider)}"), "the key stays in its box after Save; Save waits for a change");
  const kept = keySaved(keyTyped(blankKey("jev"), "jev", "not-a-real-key"), "jev");
  assert.deepEqual([kept.typed, maySaveKey(kept, "jev")], ["not-a-real-key", false]);
  assert.deepEqual(keyFor(kept, "rlcd"), blankKey("rlcd"), "and it is its provider's own: another provider's box is empty");
  assert.ok(!/get<[^>]*>\(`\/decisions\/key/.test(src("../api.ts")), "no route reads a key back");
  assert.ok(src("../views/_settings/ConnectorsPanel.tsx").includes("<SecretTextArea") && src("../views/_settings/ConnectorsPanel.tsx").includes("account?.secrets_set"), "a PEM block folds; a set field draws the mask");
  assert.ok(src("../views/_settings/SettingControl.tsx").includes("isSecretSetting(def.key)"), "a proxy URL is typed hidden");
  assert.ok(src("../views/_settings/mcpFormModel.mjs").includes('from "../../ui/secretInputModel.mjs"'), "one mask, the kit's");
});

test("the rail is one Tab stop on the panel that is open, and the arrows walk its rows", () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
  const hook = read("../ui/useToolbarKeys.ts");
  assert.match(hook, /nextStripIndex\(e\.key, all\.indexOf\(document\.activeElement as HTMLElement\), all\.length, axis\)/, "the strip's key rule, on the bar's own axis");
  assert.match(hook, /home \? all\.findIndex\(\(el\) => el\.matches\(home\)\)/, "the stop starts on the control the bar calls home");
  assert.match(hook, /stop\.current = null;/, "and goes back there when the focus leaves the bar");
  const screen = read("../views/Settings.tsx");
  assert.match(screen, /useToolbarKeys<HTMLElement>\(\{ axis: "y", home: '\[aria-current="page"\]' \}\)/);
  assert.match(screen, /onKeyDown=\{rail\.onKeyDown\}\s+onBlur=\{rail\.onBlur\}/);
});

test("People: withdrawing an invitation asks first, in a danger dialog that says the sent code stops working", () => {
  const panel = readFileSync(new URL("../views/_settings/PeoplePanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /onClick=\{\(\) => setWithdrawing\(i\)\}>\{tr\("settings-people-panel-withdraw"\)\}/, "the row's verb opens the question; it does not act");
  assert.doesNotMatch(panel, /onClick=\{\(\) => void once\(i\.id, \(\) => attempt\(\(\) => api\.revokeInvite/, "no withdrawal at one click");
  assert.match(panel, /open=\{withdrawing !== null\}[\s\S]{0,400}danger[\s\S]{0,200}confirmLabel=\{tr\("settings-people-panel-withdraw-invitation"\)\}/);
});

test("four Settings verbs that discard ask first, each in a danger dialog that names what goes", () => {
  const panel = (name) => readFileSync(new URL(`../views/_settings/${name}.tsx`, import.meta.url), "utf8");
  // Every override, in one press.
  const keymap = panel("KeymapPanel");
  assert.match(keymap, /onClick=\{\(\) => setClearing\(true\)\}>\{t\("settings-keymap-panel-clear-all-overrides"\)\}/);
  assert.match(keymap, /open=\{clearing\}[\s\S]{0,500}danger[\s\S]{0,300}confirmLabel=\{t\("settings-keymap-panel-clear-overrides"\)\}/);
  // A pet package a person imported.
  const pet = panel("PetPanel");
  assert.match(pet, /onClick=\{\(\) => setAsking\(pet\)\}/);
  assert.doesNotMatch(pet, /onClick=\{\(\) => void remove\(pet\.id\)\}/, "no removal at one click");
  assert.match(pet, /open=\{asking !== null\}[\s\S]{0,500}danger[\s\S]{0,300}confirmLabel=\{t\("settings-pet-panel-remove-pet"\)\}/);
  // The key the decisions are answered with.
  const decisions = panel("DecisionsPanel");
  assert.match(decisions, /onClick=\{\(\) => setClearing\(true\)\}>\{t\("settings-decisions-panel-clear"\)\}/);
  assert.match(decisions, /open=\{clearing\}[\s\S]{0,500}danger[\s\S]{0,300}confirmLabel=\{t\("settings-decisions-panel-clear-key"\)\}/);
  // The relays a person added.
  const relays = panel("RelaysPanel");
  assert.match(relays, /onClick=\{\(\) => setResetting\(true\)\}>\{t\("settings-relays-panel-reset-defaults"\)\}/);
  assert.match(relays, /open=\{resetting\}[\s\S]{0,500}danger[\s\S]{0,300}confirmLabel=\{t\("settings-relays-panel-reset-relays"\)\}/);
});

test("Addons: each addon's switch is named for what it runs, so three switches on a page are three names", () => {
  const panel = readFileSync(new URL("../views/_settings/AddonsPanel.tsx", import.meta.url), "utf8");
  assert.match(panel, /label=\{t\("settings-addons-panel-on", \{ name: addon\.manifest\.name \}\)\}/);
  const catalog = readFileSync(new URL("../../../locales/en/desktop/settings.ftl", import.meta.url), "utf8");
  assert.match(catalog, /^settings-addons-panel-on = Run \{ \$name \}$/m);
});

test("Appearance: a grid of cards is one bounded column until it has room for more, so a wide preview never pushes past the panel", () => {
  const panel = readFileSync(new URL("../views/_settings/AppearancePanel.tsx", import.meta.url), "utf8");
  const grids = [...panel.matchAll(/className="([^"]*\bgrid\b[^"]*@(?:xl|2xl):grid-cols-\d[^"]*)"/g)].map((m) => m[1]);
  assert.equal(grids.length, 4, "the four card grids");
  // `grid-cols-1` is one track of minmax(0, 1fr); without it the lone track is as wide as its widest card.
  for (const g of grids) assert.match(g, /\bgrid-cols-1\b/, g);
});

test("Connectors: a card's name is a heading that holds its disclosure button, named by the name alone", () => {
  const panel = readFileSync(new URL("../views/_settings/ConnectorsPanel.tsx", import.meta.url), "utf8");
  // A heading inside a button is lost to a screen reader: the button's children are presentational.
  assert.doesNotMatch(panel, /<button[^>]*aria-expanded[\s\S]{0,700}<h3/, "no heading inside the disclosure");
  assert.match(panel, /<h3 className="-m-1 flex min-w-0 flex-1">\s*<button\s+type="button"\s+aria-expanded=\{open\}\s+aria-controls=\{bodyId\}\s+aria-labelledby=\{`\$\{bodyId\}-name`\}\s+aria-describedby=\{`\$\{bodyId\}-facts`\}/);
  assert.match(panel, /<span id=\{`\$\{bodyId\}-name`\} className="text-sm font-semibold text-text">\{row\.name\}<\/span>/);
});

test("Addons: a running addon's chip is neutral, as the footer's popover draws it, and an off addon's grants say they wait for it to run", async () => {
  const panel = readFileSync(new URL("../views/_settings/AddonsPanel.tsx", import.meta.url), "utf8");
  // The accent is a summons; an addon that runs asks for nothing.
  assert.match(panel, /<Chip tone=\{addon\.active \? "neutral" : "quiet"\}>\{stateWords\(addon\)\}<\/Chip>/);
  assert.doesNotMatch(panel, /tone=\{addon\.active \? "accent"/);
  assert.match(panel, /t\("settings-addons-panel-may", \{ running: addon\.active \? "yes" : "no" \}\)/);
  const { t } = await import("../i18n/l10n.mjs");
  assert.equal(t("settings-addons-panel-may", { running: "yes" }), "It may");
  assert.equal(t("settings-addons-panel-may", { running: "no" }), "Once it runs, it may");
});

test("the rail brings a hidden open row to its middle by its own scroll, so the groups either side stay in view and no ancestor moves", () => {
  const screen = readFileSync(new URL("../views/Settings.tsx", import.meta.url), "utf8");
  assert.ok(screen.includes("list.scrollTop += own.top - box.top - (box.height - own.height) / 2;"));
  assert.ok(!screen.includes('row.scrollIntoView({ block: "nearest" })'), "flush at an edge, the row's own group was cut off above it");
  assert.ok(screen.indexOf("yieldKeptScroll(list);") < screen.indexOf("list.scrollTop +="), "the kept place yields first, as before every programmatic scroll");
});

test("one fill a region: an empty list's door is its empty state's alone, the same act weighs the same in every list, and a second way in is not a second fill", () => {
  const read = (name) => readFileSync(new URL(`../views/_settings/${name}`, import.meta.url), "utf8");
  const ssh = read("SshPanel.tsx");
  assert.ok(ssh.includes('{cards.length > 0 && <Button size="sm" variant="primary" onClick={() => setGenerating(true)}>{t("settings-ssh-panel-generate-key")}</Button>}'), "a fresh SSH panel shows one Generate key, the empty state's");
  const connectors = read("ConnectorsPanel.tsx");
  assert.ok(connectors.includes('<Button size="sm" onClick={() => setAdding(true)}>') && connectors.includes('<Button variant="primary" onClick={() => navigate({ name: "settings" }, settingsSearch("catalog-connector"))}>'), "a connector comes from the Library first: that door is the fill, a hand-written definition is not");
  const host = read("CodeHostPanel.tsx");
  assert.ok(host.includes('variant={cli.action === "signin" ? "default" : "primary"}'), "while the CLI's sign-in is the way in, a pasted token is the other way, not a second fill");
});

test("Add a connector: what the node found stands above the definition box, and the box leaves the dialog room for it", () => {
  const panel = readFileSync(new URL("../views/_settings/ConnectorsPanel.tsx", import.meta.url), "utf8");
  const answer = panel.indexOf('<div role="status" aria-live="polite" className="flex flex-col gap-2">');
  const box = panel.indexOf('<Field label={t("settings-connectors-panel-definition-json")}>');
  assert.ok(answer > 0 && box > answer, "the answer first: under a 22-row box it was out of view at 1024 by 768");
  assert.ok(panel.includes("rows={14}") && !panel.includes("rows={22}"));
});

test("Settings copy says one thing once, in the reader's words: no fact contradicted across a panel, no chord spelled for another keyboard, no pointer at something that is not there", async () => {
  const { t } = await import("../i18n/l10n.mjs");
  // The Pet panel's lead said nothing ships with the app; its card, rightly, that nine do.
  assert.doesNotMatch(t("screens-settings-companion-floats-over-app-shows-what"), /nothing ships/);
  assert.match(t("settings-pet-panel-blurb"), /Nine ship with the platform/);
  // The calibration note stands under a header, with no probabilities over it.
  assert.doesNotMatch(t("settings-decisions-calibrated-probabilities-above-model-s-own"), /\babove\b/);
  // The addons' lead named "three walls" and never said what they were; the review dialog says it plainly.
  assert.doesNotMatch(t("settings-addons-panel-blurb"), /three walls/);
  // The chord is spelled by the kit for the keyboard in hand, never typed into the sentence.
  assert.equal(t("settings-notes-panel-button-corner-alt-n-still-opens", { chord: "⌥N" }), "The button in the corner. ⌥N still opens the panel when this is off.");
  // A recording row's words are as short as a chord, so the chord column keeps its place.
  assert.equal(t("settings-keymap-panel-press-new-chord-esc-cancels"), "Press keys…");
  const notes = readFileSync(new URL("../views/_settings/NotesPanel.tsx", import.meta.url), "utf8");
  assert.ok(notes.includes('t("settings-notes-panel-button-corner-alt-n-still-opens", { chord: keyLabel("Alt+N") })'));
});

test("no addon installed: the empty list's door is the catalog its sentence names first, not the import that needs the desktop app", () => {
  const panel = readFileSync(new URL("../views/_settings/AddonsPanel.tsx", import.meta.url), "utf8");
  const empty = panel.slice(panel.indexOf('title={t("settings-addons-panel-none-installed-title")}'), panel.indexOf("{installed.map((a) => ("));
  assert.ok(empty.includes("onClick={toCatalog}") && empty.includes('t("settings-addons-panel-to-catalog")'), "the door goes to the catalog below");
  assert.ok(!empty.includes("startImport"), "the import keeps its own section, which says when it needs the desktop app");
  assert.ok(panel.includes("<div ref={catalog} tabIndex={-1}"), "and focus lands on the catalog, so a keyboard continues from there");
});

test("a feature's master switch stands first: the switch, then what it governs, then the read-outs", async () => {
  const { KEYS, MASTER, SCALARS } = await import("../views/_settings/securityRules.mjs");
  assert.deepEqual(MASTER, { redactor: [KEYS.redactor.enabled], guard: [KEYS.guard.enabled], classifier: [KEYS.classifier.enabled] });
  for (const feature of ["redactor", "guard", "classifier"]) assert.ok(SCALARS[feature].includes(MASTER[feature][0]), "the master is one of the feature's scalars: drawn once, first");
  const settings = readFileSync(new URL("../views/Settings.tsx", import.meta.url), "utf8");
  const order = (text, marks, why) => {
    let at = -1;
    for (const mark of marks) {
      const next = text.indexOf(mark, at + 1);
      assert.ok(next > at, `${why}: ${mark}`);
      at = next;
    }
  };
  order(settings, ['<RegistryPanel group="security" only={MASTER.redactor} />', "<RedactorPanel />", '<RegistryPanel group="security" only={SCALARS.redactor} omit={MASTER.redactor} />'], "the Redactor");
  order(settings, ['<RegistryPanel group="security" only={MASTER.guard} />', "<GuardPanel />", '<RegistryPanel group="security" only={SCALARS.guard} omit={MASTER.guard} />'], "the Guard");
  order(settings, ['<RegistryPanel group="security" only={MASTER.classifier} />', "<ClassifierPanel />", '<RegistryPanel group="security" only={SCALARS.classifier} omit={MASTER.classifier} />'], "the Classifier");
  const read = (name) => readFileSync(new URL(`../views/_settings/${name}`, import.meta.url), "utf8");
  order(read("DecisionsPanel.tsx"), ["<Header status={status} />", "<PointsCard status={status} />", "<ProviderCard status={status} />"], "Decision Making: its switch and where it applies, before who answers");
  order(read("LoggingPanel.tsx"), ['<Section title={t("settings-logging-panel-what-written")}>', '<Section title={t("settings-logging-panel-machine")}>'], "Logging: what is written, before what is on disk");
  order(read("CachePanel.tsx"), ['<Section title={t("settings-cache-panel-tuning")}>', '<Section title={t("settings-cache-panel-live-caches")}>'], "Cache: its switch and knobs, before the live read-out");
});

test("a danger confirmation's button names what it does to what: never a bare Delete, Forget, Remove, Leave, Refuse, Discard, Close or Update", async () => {
  const { t } = await import("../i18n/l10n.mjs");
  const said = {
    "settings-connectors-panel-delete-3": "Delete connector",
    "settings-connectors-panel-forget-confirm": "Forget account",
    "settings-connectors-panel-discard": "Discard changes",
    "settings-code-host-panel-forget-2": "Forget account",
    "settings-catalog-panel-update": "Update from the catalog",
    "settings-people-panel-forget-confirm": "Forget workspace",
    "settings-people-panel-close-invitation-confirm": "Close invitation",
    "settings-where-i-was-card-forget-confirm": "Forget places",
    "settings-addons-panel-remove-confirm": "Remove addon",
    "settings-git-profiles-panel-remove-confirm": "Remove profile",
    "settings-relays-panel-remove-confirm": "Remove relay",
    "settings-people-panel-remove-confirm": "Remove from workspace",
    "settings-people-panel-refuse-confirm": "Refuse message",
    "settings-people-panel-leave-confirm": "Leave workspace",
  };
  for (const [id, words] of Object.entries(said)) assert.equal(t(id), words, id);
  const read = (name) => readFileSync(new URL(`../views/_settings/${name}`, import.meta.url), "utf8");
  const labels = ["AddonsPanel.tsx", "CatalogPanel.tsx", "CodeHostPanel.tsx", "ConnectorsPanel.tsx", "GitProfilesPanel.tsx", "PeoplePanel.tsx", "RelaysPanel.tsx", "WhereIWasCard.tsx"]
    .flatMap((name) => [...read(name).matchAll(/confirmLabel=\{tr?\("([a-z0-9-]+)"\)\}/g)].map((m) => m[1]));
  for (const bare of ["settings-git-profiles-panel-remove-2", "settings-addons-panel-remove", "settings-people-panel-refuse", "settings-people-panel-leave"]) {
    assert.ok(!labels.includes(bare), `${bare} is a row's verb, not a confirmation's`);
  }
});

test("a Field's hint is set to the measure: under a wide control it ran a hundred characters a line, beside a switch's help at seventy-six", () => {
  const field = readFileSync(new URL("../ui/Field.tsx", import.meta.url), "utf8");
  assert.ok(field.includes('<span id={hintId} className="mt-1 block max-w-measure text-2xs text-text-dim">'));
});
