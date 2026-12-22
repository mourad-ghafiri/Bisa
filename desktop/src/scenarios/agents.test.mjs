/**
 * The Agents screen under a quick hand: a second click before the first
 * one's answer is on screen.
 *
 * Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { answerPlace, asksDelete, definitionRemoved, rosterNotOffered, stillStopping } from "../views/rosterModel.mjs";
import { t } from "../i18n/l10n.mjs";
import { heldFor, holding } from "../views/_work/heldAnswerModel.mjs";
import { answerableAddressed } from "../views/_studio/addressModel.mjs";

test("two skills attached quickly: both are on the agent", () => {
  // The roster's copy of the agent, as the window last read it.
  const ids = ["survey"];
  let held = null;
  const shown = () => heldFor(ids, held) ?? ids;

  // Attach one; the node answers the list it now holds, and the roster is being read again.
  const first = [...shown(), "brevity"];
  held = holding(ids, first);
  // Attach another before that read lands: built from the answer.
  const second = [...shown(), "house-style"];
  assert.deepEqual(second, ["survey", "brevity", "house-style"]);
  // The read lands with both; the held answer steps aside.
  const reread = ["survey", "brevity", "house-style"];
  assert.equal(heldFor(reread, holding(ids, second)), null);
});

test("abort pressed twice: asked once, and the button is the person's again when the node refuses or the row is done", () => {
  const live = [{ id: "s1" }, { id: "s2" }];
  let asked = [];
  const press = (id) => {
    if (stillStopping(asked, live).includes(id)) return false;
    asked = [...asked, id];
    return true;
  };
  assert.equal(press("s1"), true, "the first press asks the node");
  assert.equal(press("s1"), false, "the second finds the button latched");
  assert.equal(press("s2"), true, "another session is another button");
  // s1 ends: its row is no longer something to stop, and nothing is latched for it.
  assert.deepEqual(stillStopping(asked, [{ id: "s2" }]), ["s2"]);
  // The node refuses s2: the ask is taken back.
  asked = asked.filter((id) => id !== "s2");
  assert.deepEqual(stillStopping(asked, [{ id: "s2" }]), []);
});

test("Answer on a session that asked with no gate opens where it asked, never an Inbox with nothing picked", () => {
  const door = { name: "conversation", id: "01C" };
  const asking = { state: { state: "waiting", on: { on: "question", text: "which branch?" } }, conversation: "01C" };
  assert.deepEqual(answerPlace(asking, door), { door });
  const gated = { state: { state: "waiting", on: { on: "permission", tool: "Bash", gate_id: "g1" } }, conversation: "01C" };
  assert.deepEqual(answerPlace(gated, door), { inbox: "01C" });
});

test("an agent disabled, then removed, from another window: no picker lies, no dialog reopens, no send is refused for it", () => {
  const agents = [
    { id: "general-agent", origin: "core", pubkey: "pk-g", enabled: true },
    { id: "workflow-agent", origin: "core", pubkey: "pk-w", enabled: true },
    { id: "scout", origin: "local", pubkey: "pk-scout", enabled: false },
  ];
  assert.deepEqual(rosterNotOffered(agents), ["general-agent", "workflow-agent"], "a roster offers the disabled scout, marked, and neither core agent");
  // A conversation remembered the scout as its addressee.
  assert.deepEqual(answerableAddressed(["pk-scout"], agents, true), [], "disabled: let go of, so the next send names nobody and is triaged");
  // Then it is removed while its delete dialog stood open here.
  const frame = { scope: "scout", kind: 33403, snapshot: true, removed: true };
  assert.equal(definitionRemoved(frame), true);
  const after = agents.filter((a) => a.id !== "scout");
  assert.equal(asksDelete("scout", after.find((a) => a.id === "scout") ?? null), false);
  assert.deepEqual(answerableAddressed(["pk-scout"], after, true), []);
});

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the roster after the mediums: what is going is said, the card says what its agent is for, and the open card is marked for every reader", () => {
  const agents = read("../views/Agents.tsx");
  // The Running tab wears how many are going — a fact, never a call (quiet).
  assert.ok(agents.includes('badge: running > 0 ? <CountBadge count={running} tone="quiet" /> : undefined, count: running'));
  // A card of an agent at work wears its session's own chip; at rest it wears none.
  assert.ok(agents.includes("activity={agentActivity(sessions, a.id)}"));
  assert.ok(agents.includes("activity={agentActivity(sessions, core.id)}"));
  assert.ok(agents.includes("{activity && <SessionStateChip state={activity} />}"));
  // What it is for, by one rule (a blank description is no description); the model chain is the page's.
  assert.ok(agents.includes("{agentPurpose(a)}"));
  assert.ok(!agents.includes("planSummary"), "the card no longer prints the model chain");
  // The open card: the kit's selected ground and edge, and said to a screen reader.
  assert.ok(agents.includes('<Card selected={selected} className="flex h-full flex-col">'));
  assert.ok(agents.includes('aria-current={selected ? "true" : undefined}'));
  const card = read("../ui/Card.tsx");
  assert.ok(card.includes('selected && "border-text/50 bg-selected"'));
  assert.ok(!agents.includes("border-text/35"));
  // Twenty-five buttons named "Message" each say whom; a session's Answer says which.
  assert.ok(agents.includes('aria-label={t("screens-agents-message-named", { name: a.name })}'));
  assert.ok(agents.includes('aria-label={t("screens-agents-answer-named", { who: words.title })}'));
  assert.equal(t("screens-agents-message-named", { name: "Developer" }), "Message Developer");
  // The core agents stand in the roster's own grid, so the person's agents start a row sooner.
  assert.ok(agents.includes('<div className="grid gap-2 @xl:grid-cols-2">'));
  // The chip and the note under the block call them by one name.
  assert.equal(t("work-origin-platform-agent"), "core agent");
  assert.match(t("screens-agents-three-core-agents-pinned-above-filters"), /core agents/);
  // One act on a core agent has one name, in the menu and on the page.
  assert.equal(t("screens-agents-harness-models"), "Edit harness and models");
  assert.equal(agents.split('t("screens-agents-harness-models")').length - 1, 2);
  // Nothing running draws the kit's glyph tile like every other empty state.
  assert.ok(agents.includes("icon={ICON.harness}\n        title={t(\"screens-agents-nothing-running\")}"));
});

test("an agent's page after the mediums: what it is for comes first, its verbs start with Message, and what uses it is on the page", () => {
  const agents = read("../views/Agents.tsx");
  // Purpose first, in full ink; who it answers is the meta under it.
  const purpose = agents.indexOf('{purpose && <p className="mt-1 max-w-measure text-xs leading-relaxed text-text">{purpose}</p>}');
  const policy = agents.indexOf("{a.enabled ? respondsTo(a) : t(\"screens-agents-disabled-pane\")}");
  assert.ok(purpose > 0 && policy > purpose);
  // Its prompt, as written (never rendered as markdown), folded until asked for.
  assert.ok(agents.includes('<FoldedText plain text={a.system_prompt} className="max-w-measure text-xs leading-relaxed" />'));
  assert.ok(read("../ui/FoldedText.tsx").includes('plain ? <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-text">{text}</p> : <Markdown text={text} className="min-w-0 flex-1" />'));
  // Message leads the page's verbs.
  const verbs = agents.slice(agents.indexOf("{/* Message first"));
  assert.ok(verbs.indexOf('t("screens-agents-message")') < verbs.indexOf('t("screens-agents-edit-definition")'));
  // What holds it is a section of the page, not only the body of a refused delete.
  assert.ok(agents.includes('<Section level={3} title={t("screens-agents-used-by", { n: holders.length })}>'));
  assert.ok(agents.includes("<UsageRows usage={holders} remedy={false} />"));
  // A core agent's fixed lists say so once, at the head; a locked list invites nothing.
  assert.equal(agents.split("CORE_AGENT_LOCKED").length - 1, 2, "imported, and said once");
  assert.ok(agents.includes("library.entries.length === 0 && shown.length === 0 && !locked ?"));
  // The registry's door leads to the registry, as the editor's does.
  assert.ok(agents.includes('href={href({ name: "settings" }, settingsSearch("mcp"))}'));
  // A write from the page answers, as the editor's save does.
  assert.ok(agents.includes('toast.ok(t("work-agent-editor-agent-updated"));'));
  assert.ok(read("../views/_work/AgentEditor.tsx").includes('toast.ok(agent ? t("work-agent-editor-agent-updated") : t("work-agent-editor-agent-created"));'));
  // The key's fingerprint closes the page; it no longer stands above the verbs.
  assert.ok(agents.indexOf("<CopyText value={a.pubkey}") > agents.indexOf("<RecallPanel agent={a.id} />"));
  // The pane takes focus on a pick and gives it back on close; its sections are a level under its name.
  assert.ok(agents.includes("const move = paneFocus(was, id, document.activeElement === document.body);"));
  assert.ok(agents.includes('<h2 ref={heading} tabIndex={-1} className="truncate rounded-control text-lg font-semibold tracking-tight">{a.name}</h2>'));
  // The name is whole before its chips: in a narrow pane the chips drop to a line of their own.
  assert.ok(agents.includes('<div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">\n              {/* Takes focus when its card is picked'));
  assert.ok(agents.includes('aria-label={t("screens-agents-close-named", { name: a.name })}'));
  assert.ok(read("../ui/Card.tsx").includes("const Heading = level === 3 ? \"h3\" : \"h2\";"));
});

test("a delete something still holds: the dialog says so in its title, starts on the first holder, and each holder is a door that looks like one", () => {
  const refs = read("../views/_work/LibraryRefs.tsx");
  assert.ok(refs.includes("title={usageTitle(title, name, refs)}"));
  assert.ok(refs.includes("initialFocus={blocked ? firstHolder : cancel}"));
  assert.ok(refs.includes("<UsageRows usage={refs} first={firstHolder} />"));
  assert.ok(refs.includes('<ICON.forward size={12} aria-hidden className="shrink-0 text-text-dim" />'));
  // Every caller says whose dialog it is.
  for (const [file, name] of [
    ["../views/Agents.tsx", "name={deletable.name}"],
    ["../views/Teams.tsx", "name={selected.name}"],
    ["../views/Channels.tsx", "name={name}"],
    ["../views/_settings/McpPanel.tsx", "name={server.name}"],
    ["../views/_settings/SkillsPanel.tsx", 'name={deleting?.name ?? ""}'],
  ]) assert.ok(read(file).includes(name), file);
  // The note about gate policies is said when one is among the holders, never otherwise.
  assert.ok(read("../views/Agents.tsx").includes('note={holdsGatePolicy(usage.refs) ? t("screens-agents-agent-s-own-key-gate-policy") : undefined}'));
  // A holder's kind is a message, never a word typed into the component.
  for (const kind of ["agent", "team", "channel", "goal", "project", "workflow", "account"]) {
    assert.ok(refs.includes(`${kind}: tr("work-library-refs-kind-${kind}"),`), kind);
    assert.equal(t(`work-library-refs-kind-${kind}`), kind);
  }
});
