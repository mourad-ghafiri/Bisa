/**
 * The setup gate's rules. Run with `node --test desktop/src/shell/setupModel.test.mjs`.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { CHECK_IDS, RECHECK_MS, UNREAD, afterRead, bannerWords, checkWords, codeSpans, commandsFor, doorLabel, doorTarget, fixBody, gateMode, gatePrimary, gateRows, linesCaption, movesReadiness, otherHarnessWords, offeredFixes, platformOf, progressWords, recheckMs, rereadWords, setupHome } from "./setupModel.mjs";

const rust = (path) => readFileSync(new URL(`../../../crates/${path}`, import.meta.url), "utf8");
const PLAN = { strategy: "fallback", models: [{ model: "claude-opus-5-5[1m]", weight: 1, enabled: true }, { model: "claude-sonnet-5-5[1m]", weight: 1, enabled: true }] };
const five = (states) => ({ ready: states.every((s) => s === "ready"), checks: states.map((state, n) => ({ id: CHECK_IDS[n], state, title: CHECK_IDS[n], detail: "", door: { door: "none" }, fixes: [] })), checked_at: 1 });

const hint = {
  url: "https://git-scm.com/install",
  commands: [
    { platform: "mac_os", command: "brew install git" },
    { platform: "linux", command: "sudo apt-get install git" },
    { platform: "windows", command: "winget install --id Git.Git -e --source winget" },
  ],
};

test("the platform is read off the navigator, and unknown reads as linux", () => {
  assert.equal(platformOf({ platform: "MacIntel" }), "mac_os");
  assert.equal(platformOf({ userAgent: "Mozilla/5.0 (Macintosh; …)" }), "mac_os");
  assert.equal(platformOf({ platform: "Win32" }), "windows");
  assert.equal(platformOf({ platform: "Linux x86_64" }), "linux");
  assert.equal(platformOf(null), "linux");
  assert.equal(platformOf({}), "linux");
});

test("the lines shown are this platform's, in the page's order", () => {
  assert.deepEqual(commandsFor(hint, "mac_os"), ["brew install git"]);
  assert.deepEqual(commandsFor(hint, "windows"), ["winget install --id Git.Git -e --source winget"]);
  assert.deepEqual(commandsFor(null, "linux"), []);
});

test("the gate is nothing while ready or unknown, a banner where things are fixed, the modal everywhere else", () => {
  assert.equal(gateMode({ ready: true, screen: "pulse" }), "none");
  assert.equal(gateMode({ ready: null, screen: "pulse" }), "none", "unknown never blocks");
  assert.equal(gateMode({ ready: undefined, screen: "settings" }), "none");
  assert.equal(gateMode({ ready: false, screen: "settings" }), "banner");
  assert.equal(gateMode({ ready: false, screen: "agents" }), "banner");
  assert.equal(gateMode({ ready: false, screen: "agent" }), "banner");
  assert.equal(gateMode({ ready: false, screen: "pulse" }), "modal");
  assert.equal(gateMode({ ready: false, screen: "workbench" }), "modal");
  assert.equal(gateMode({ ready: false, screen: null }), "modal");
});

test("progress counts the ready checks of the node's five", () => {
  assert.deepEqual([...CHECK_IDS], ["git", "harness", "decision_making_agent", "general_agent", "workflow_agent"]);
  assert.equal(progressWords({ checks: [{ state: "ready" }, { state: "missing" }, { state: "unready" }, { state: "ready" }, { state: "ready" }] }), "3 of 5 ready");
  assert.equal(progressWords(null), "0 of 0 ready");
});

test("a check's card wears its glyph, its tone and its state word", () => {
  assert.deepEqual(checkWords({ id: "git", state: "ready" }), { icon: "branch", tone: "ok", word: "ready" });
  assert.deepEqual(checkWords({ id: "harness", state: "missing" }), { icon: "harness", tone: "danger", word: "not installed" });
  assert.deepEqual(checkWords({ id: "decision_making_agent", state: "unready" }), { icon: "decisions", tone: "warn", word: "not set up" });
  assert.equal(checkWords({ id: "general_agent", state: "unready" }).icon, "coreAgent");
  assert.equal(checkWords({ id: "workflow_agent", state: "unready" }).icon, "coreAgent");
  assert.equal(checkWords(null).icon, "warn");
});

test("a check this build does not know is no check of the gate's, and reads as a caution", () => {
  assert.equal(CHECK_IDS.includes("a_later_check"), false);
  assert.equal(checkWords({ id: "a_later_check", state: "unready" }).icon, "warn");
});

test("a door opens Settings on its tab or Agents, and says so", () => {
  assert.deepEqual(doorTarget({ door: "settings", tab: "decision-making" }), { route: { name: "settings" }, search: { tab: "decision-making" } });
  assert.deepEqual(doorTarget({ door: "agents" }), { route: { name: "agents" } });
  assert.equal(doorTarget({ door: "none" }), null);
  assert.equal(doorTarget(null), null);
  assert.equal(doorLabel({ door: "settings", tab: "harnesses" }), "Open Settings › Capabilities › Harnesses", "the path as the rail shows it: group, then panel");
  assert.equal(doorLabel({ door: "settings" }), "Open Settings › Capabilities › Harnesses", "a door that names no tab opens Harnesses, and says so");
  assert.equal(doorLabel({ door: "settings", tab: "decision-making" }), "Open Settings › Decision Settings › Decision Making");
  assert.equal(doorLabel({ door: "settings", tab: "nowhere" }), "Open Settings › You › Identity", "a tab this build does not know names no door of its own: the button says where an unknown tab lands");
  assert.equal(doorLabel({ door: "agents" }), "Open Agents");
  assert.equal(doorLabel({ door: "none" }), "");
});

test("a fix is one call: workspace settings, or an agent's harness and plan", () => {
  assert.deepEqual(fixBody({ kind: "settings", label: "Use Mock", set: { "decisions.enabled": true } }), { kind: "settings", set: { "decisions.enabled": true } });
  const plan = { strategy: "fallback", models: [{ model: "m", weight: 1, enabled: true }] };
  assert.deepEqual(fixBody({ kind: "agent_harness", label: "Run on Mock", agent: "general-agent", harness: "mock", models: plan }), { kind: "agent", id: "general-agent", body: { harness: "mock", models: plan } });
  // The plan a fix writes is the node's — what the harness recommends — handed on whole, an effort included.
  const recommended = { strategy: "fallback", effort: "high", models: [{ model: "claude-opus-5-5[1m]", weight: 1, enabled: true }, { model: "claude-sonnet-5-5[1m]", weight: 1, enabled: true, effort: "max" }] };
  assert.deepEqual(fixBody({ kind: "agent_harness", label: "Run on Claude Code", agent: "workflow-agent", harness: "claude-code", models: recommended }).body, { harness: "claude-code", models: recommended });
  assert.deepEqual(fixBody({ kind: "settings", label: "Use Claude Code", set: { "decisions.harness.model": "claude-sonnet-5-5[1m]", "decisions.harness.effort": "high" } }).set, { "decisions.harness.model": "claude-sonnet-5-5[1m]", "decisions.harness.effort": "high" });
});

test("a fix that is no call is no button: nothing is made up for what the node did not say", () => {
  // An agent's move needs its agent, its harness and its plan — never a harness of "" or a plan invented empty, which would take the agent's models.
  assert.equal(fixBody({ kind: "agent_harness", label: "Run on Claude Code", harness: "claude-code", models: PLAN }), null, "no agent named");
  assert.equal(fixBody({ kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", models: PLAN }), null, "no harness named");
  assert.equal(fixBody({ kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "  ", models: PLAN }), null);
  assert.equal(fixBody({ kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "claude-code" }), null, "no plan: the agent's own is not replaced by none");
  assert.equal(fixBody({ kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "claude-code", models: [] }), null);
  // Settings that set nothing write nothing.
  assert.equal(fixBody({ kind: "settings", label: "Use it", set: {} }), null);
  assert.equal(fixBody({ kind: "settings", label: "Use it" }), null);
  // A kind this build does not know is never read as an agent's.
  assert.equal(fixBody({ kind: "install", label: "Install git", agent: "general-agent", harness: "claude-code", models: PLAN }), null);
  assert.equal(fixBody({ label: "Nameless" }), null);
  assert.equal(fixBody(null), null);
  // The kinds are the engine's two.
  const engine = rust("bisa-engine/src/readiness.rs");
  const fix = engine.slice(engine.indexOf("pub enum Fix"));
  assert.deepEqual([...fix.slice(0, fix.indexOf("\n}")).matchAll(/^ {4}([A-Z][A-Za-z]*) \{/gm)].map((m) => m[1]), ["Settings", "AgentHarness"], "`Fix` is settings written, or an agent moved to a harness");

  const check = { fixes: [
    { kind: "settings", label: "Use Claude Code · claude-sonnet-5-5[1m] as the Decision-Making Agent", set: { "decisions.enabled": true } },
    { kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "claude-code", models: PLAN },
    { kind: "agent_harness", label: "Run on Codex", agent: "general-agent", harness: "", models: PLAN },
    { kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "claude-code", models: PLAN },
    { kind: "settings", label: "", set: { "decisions.enabled": true } },
  ] };
  assert.deepEqual(offeredFixes(check).map((f) => f.label), ["Use Claude Code · claude-sonnet-5-5[1m] as the Decision-Making Agent", "Run on Claude Code"], "each call once by its label, in the node's order");
  assert.equal(offeredFixes(check)[1], check.fixes[1], "the node's own fix, handed on");
  assert.deepEqual(offeredFixes({ fixes: [] }), []);
  assert.deepEqual(offeredFixes(null), []);
});

test("every word a card says is the catalog's, the ready one included; the banner says how far along and the two ways on", () => {
  assert.equal(checkWords({ id: "git", state: "ready" }).word, "ready");
  const model = readFileSync(new URL("./setupModel.mjs", import.meta.url), "utf8");
  assert.ok(model.includes('state === "ready" ? t("shell-setup-ready-word")'), "said through the catalog, as the other two states are");
  assert.equal(bannerWords(five(["ready", "ready", "unready", "ready", "unready"])), "3 of 5 ready. Finish here, or go back to setup.");
  assert.equal(bannerWords(null), "0 of 0 ready. Finish here, or go back to setup.");
  const gate = readFileSync(new URL("./SetupGate.tsx", import.meta.url), "utf8");
  assert.ok(gate.includes("{bannerWords(readiness)}") && !gate.includes("Finish here"), "the banner's sentence is the model's, never the component's");
});

test("a read that landed is what the gate knows; one that failed keeps the last answer and says why", () => {
  assert.deepEqual(UNREAD, { readiness: null, error: null });
  const missing = five(["ready", "missing", "unready", "unready", "unready"]);
  let state = afterRead(UNREAD, { ok: true, readiness: missing });
  assert.deepEqual(state, { readiness: missing, error: null });
  // The node stops answering while the person installs a harness: the gate stays, with the reason.
  state = afterRead(state, { ok: false, error: "the node did not answer" });
  assert.equal(state.readiness, missing, "a node that stopped answering says nothing about git");
  assert.equal(state.error, "the node did not answer");
  // It answers again: everything is here, and the failure is forgotten.
  const ready = five(["ready", "ready", "ready", "ready", "ready"]);
  state = afterRead(state, { ok: true, readiness: ready });
  assert.deepEqual(state, { readiness: ready, error: null });
  // A first read that failed leaves the gate not knowing — and saying why.
  assert.deepEqual(afterRead(UNREAD, { ok: false, error: "503" }), { readiness: null, error: "503" });
});

test("the gate reads again on its own while something is missing and while it does not know — never once everything is here", () => {
  assert.equal(RECHECK_MS, 20_000, "every twenty seconds");
  assert.equal(recheckMs(UNREAD), null, "the first read is out: nothing to wait for yet");
  assert.equal(recheckMs({ readiness: five(["ready", "missing", "unready", "unready", "unready"]), error: null }), RECHECK_MS);
  assert.equal(recheckMs({ readiness: five(["ready", "ready", "ready", "ready", "ready"]), error: null }), null);
  // The first read failed — the node was not up yet when the desktop opened: asked again, or a machine with no harness never sees the gate.
  assert.equal(recheckMs({ readiness: null, error: "the node did not answer" }), RECHECK_MS);
  assert.equal(gateMode({ ready: undefined, screen: "inbox" }), "none", "and meanwhile what is unknown blocks nothing");
  // A re-read that failed keeps the answer, and the answer decides.
  assert.equal(recheckMs({ readiness: five(["ready", "missing", "ready", "ready", "ready"]), error: "the node did not answer" }), RECHECK_MS);
  assert.equal(recheckMs({ readiness: five(["ready", "ready", "ready", "ready", "ready"]), error: "the node did not answer" }), null);
});

test("a setting changed is worth reading the checks again; a fact about anything else is not", () => {
  assert.equal(movesReadiness({ type: "settings_changed", scope: "workspace", keys: ["decisions.enabled"] }), true);
  assert.equal(movesReadiness({ type: "goal_created", goal: "01G" }), false);
  assert.equal(movesReadiness({ type: "session_state" }), false);
  assert.equal(movesReadiness({}), false);
  assert.equal(movesReadiness(null), false);
  assert.ok(rust("bisa-engine/src/events.rs").includes("SettingsChanged"), "a fact the engine says");
});

test("the five checks are the engine's, in its order", () => {
  const engine = rust("bisa-engine/src/readiness.rs");
  const ids = engine.slice(engine.indexOf("pub enum CheckId"));
  const variants = [...ids.slice(0, ids.indexOf("\n}")).matchAll(/^ {4}([A-Z][A-Za-z]*),/gm)].map((m) => m[1].replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase());
  assert.deepEqual(variants, [...CHECK_IDS]);
});

const RUN_ON = { kind: "agent_harness", label: "Run on Claude Code", agent: "general-agent", harness: "claude-code", models: PLAN };

test("a ready check folds to a line, an agent's check that waits on a harness is a line saying so, and what can be done is a card — in the node's order", () => {
  const rows = gateRows(five(["ready", "missing", "unready", "unready", "unready"]));
  assert.deepEqual(rows.map((r) => r.check.id), CHECK_IDS, "the node's order is the order things are done in, so it is kept");
  assert.deepEqual(rows.map((r) => r.draw), ["line", "card", "line", "line", "line"], "one install is one card, never four tasks");
  assert.deepEqual(rows.map((r) => r.held), [false, false, true, true, true]);
  assert.deepEqual(rows[2].words, { icon: "decisions", tone: "neutral", word: "after a harness" }, "a held check says what it waits on, and is no alarm");
  assert.deepEqual(rows[0].words, { icon: "branch", tone: "ok", word: "ready" });
  assert.deepEqual(rows[1].words, { icon: "harness", tone: "danger", word: "not installed" });

  // A harness is here: the agents' checks can be acted on, so each is a card again.
  const found = gateRows(five(["ready", "ready", "unready", "unready", "ready"]));
  assert.deepEqual(found.map((r) => r.draw), ["line", "line", "card", "card", "line"]);
  assert.ok(found.every((r) => !r.held));
  assert.equal(found[2].words.word, "not set up");

  // git missing holds nothing: only a harness is what an agent stands on.
  assert.deepEqual(gateRows(five(["missing", "ready", "unready", "ready", "ready"])).map((r) => r.draw), ["card", "line", "card", "line", "line"]);

  // A fix the node vouches for is never folded away, harness or no harness.
  const vouched = five(["ready", "missing", "unready", "unready", "unready"]);
  vouched.checks[3].fixes = [RUN_ON];
  assert.deepEqual(gateRows(vouched).map((r) => r.draw), ["line", "card", "line", "card", "line"]);
  assert.equal(gateRows(vouched)[3].held, false);

  assert.deepEqual(gateRows(null), []);
  assert.deepEqual(gateRows({}), []);
});

test("the dialog's one primary is the first card's first fix — and Check again when what is missing is installed outside the app", () => {
  assert.deepEqual(gatePrimary(five(["ready", "missing", "unready", "unready", "unready"])), { kind: "check" }, "a harness is installed in a terminal: reading again is the next thing to press");
  const fixable = five(["ready", "ready", "unready", "unready", "ready"]);
  fixable.checks[3].fixes = [RUN_ON];
  assert.deepEqual(gatePrimary(fixable), { kind: "check" }, "the first card offers nothing, and a later card's fix is not the next thing to do");
  fixable.checks[2].fixes = [{ kind: "settings", label: "Use Claude Code as the Decision-Making Agent", set: { "decisions.enabled": true } }];
  assert.deepEqual(gatePrimary(fixable), { kind: "fix", check: "decision_making_agent" });
  fixable.checks[2].fixes = [{ kind: "settings", label: "Sets nothing", set: {} }];
  assert.deepEqual(gatePrimary(fixable), { kind: "check" }, "a fix that is no call is no primary");
  assert.deepEqual(gatePrimary(five(["ready", "ready", "ready", "ready", "ready"])), { kind: "check" });
  assert.deepEqual(gatePrimary(null), { kind: "check" });
});

test("the gate says when it reads again and what stays open, in the cadence's own number", () => {
  assert.equal(rereadWords(), "Checks again every 20 seconds and closes on its own. Settings and Agents stay open.");
  assert.ok(readFileSync(new URL("./setupModel.mjs", import.meta.url), "utf8").includes("seconds: RECHECK_MS / 1000"), "the number is the cadence, never a second copy of it");
});

test("the banner's way back lands where the gate shows: the home, or the Inbox when the home is a screen the banner covers", () => {
  assert.deepEqual(setupHome({ name: "inbox" }), { name: "inbox" });
  assert.deepEqual(setupHome({ name: "pulse" }), { name: "pulse" });
  assert.deepEqual(setupHome({ name: "agents" }), { name: "inbox" }, "Agents first in the sidebar would land under the banner again");
  assert.deepEqual(setupHome({ name: "settings" }), { name: "inbox" });
  assert.deepEqual(setupHome(null), { name: "inbox" });
  assert.deepEqual(setupHome(undefined), { name: "inbox" });
});

test("words in backticks are drawn as code, and a lone backtick stays what it is", () => {
  assert.deepEqual(codeSpans("run `claude` once and follow the prompt"), [
    { text: "run ", code: false },
    { text: "claude", code: true },
    { text: " once and follow the prompt", code: false },
  ]);
  assert.deepEqual(codeSpans("`git` and `gh`"), [{ text: "git", code: true }, { text: " and ", code: false }, { text: "gh", code: true }]);
  assert.deepEqual(codeSpans("no code here"), [{ text: "no code here", code: false }]);
  assert.deepEqual(codeSpans("a lone ` stays"), [{ text: "a lone ` stays", code: false }]);
  assert.deepEqual(codeSpans(""), []);
  assert.deepEqual(codeSpans(null), []);
  assert.deepEqual(codeSpans(undefined), []);
});

test("install lines say that one of them is enough, and the harness check says whose lines they are not", () => {
  assert.equal(linesCaption(0), null);
  assert.equal(linesCaption(1), null, "one line needs no word about a choice");
  assert.equal(linesCaption(2), "Either line installs it — run one.");
  const hint = { url: "https://example.test", commands: [{ platform: "macos", command: "x" }] };
  const harness = { id: "harness", state: "missing", title: "A coding harness", detail: "", hint, door: { door: "settings", tab: "harnesses" }, fixes: [] };
  assert.equal(otherHarnessWords(harness), "These lines install one harness, and one is enough. Another's lines are in Settings › Capabilities › Harnesses.");
  assert.equal(otherHarnessWords({ ...harness, state: "ready", hint: null }), null, "a ready check shows no lines");
  assert.equal(otherHarnessWords({ ...harness, hint: null }), null, "no lines, nothing to say of them");
  assert.equal(otherHarnessWords({ ...harness, id: "git" }), null, "git is one thing: its lines are its own");
  assert.equal(otherHarnessWords(null), null);
  const hintView = readFileSync(new URL("./InstallHint.tsx", import.meta.url), "utf8");
  assert.ok(hintView.includes("linesCaption(lines.length)"), "the caption stands over the lines, in the gate and in Settings › Harnesses alike");
  assert.ok(hintView.includes('aria-label={t("shell-setup-gate-copy-line", { command })}'), "each Copy names the line it copies: twenty buttons called Copy are one name twenty times");
  const gate = readFileSync(new URL("./SetupGate.tsx", import.meta.url), "utf8");
  assert.ok(gate.includes("otherHarnessWords(check)"), "the gate's harness card says where another harness's lines are");
});
