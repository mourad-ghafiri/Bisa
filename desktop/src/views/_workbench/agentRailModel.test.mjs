import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { addressee, channelAddressee } from "./agentRailModel.mjs";

test("the addressee is the project's default agent, and the general agent when that one cannot take it", () => {
  const general = { id: "general-agent", name: "General Agent", enabled: true };
  const workflow = { id: "workflow-agent", name: "Workflow Agent", enabled: true };
  const reviewer = { id: "reviewer", name: "Reviewer", enabled: true };
  const asleep = { id: "asleep", name: "Asleep", enabled: false };
  const agents = [general, workflow, reviewer, asleep];
  assert.equal(addressee(agents, "reviewer", "general-agent"), reviewer);
  assert.equal(addressee(agents, null, "general-agent"), general, "unset: the general agent");
  assert.equal(addressee(agents, "nope", "general-agent"), general, "unknown: the general agent");
  assert.equal(addressee(agents, "asleep", "general-agent"), general, "disabled: the general agent");
  assert.equal(addressee(agents, "workflow-agent", "general-agent"), general, "the Workflow Agent is never a checkout's default");
  assert.equal(addressee(agents, "workflow-agent", "general-agent", "project"), general, "nor a project's");
  assert.equal(addressee(agents, "workflow-agent", "general-agent", "goal"), workflow, "a conversation about a goal may name it");
  assert.equal(addressee(agents, "workflow-agent", "general-agent", "workflow"), workflow);
  assert.equal(addressee([], "reviewer", "general-agent"), null, "nobody at all");
});

test("the addressee at the edges: no agents is nobody, a default that is the general agent is it once, a disabled default falls to the general agent, and an id listed twice is the first", () => {
  const general = { id: "general-agent", name: "General Agent", enabled: true };
  assert.equal(addressee(undefined, "general-agent", "general-agent"), null);
  assert.equal(addressee([], "general-agent", "general-agent"), null);
  assert.equal(addressee([general], "general-agent", "general-agent"), general);
  const asleep = { id: "reviewer", name: "Reviewer", enabled: false };
  assert.equal(addressee([general, asleep], "reviewer", "general-agent"), general);
  const first = { id: "twice", name: "First", enabled: true };
  const second = { id: "twice", name: "Second", enabled: true };
  assert.equal(addressee([first, second, general], "twice", "general-agent"), first);
});

test("a conversation about a workflow reaches the Workflow Agent before the setting, and the setting's agent stands in when it cannot answer", () => {
  const general = { id: "general-agent", name: "General Agent", enabled: true };
  const workflow = { id: "workflow-agent", name: "Workflow Agent", enabled: true };
  const reviewer = { id: "reviewer", name: "Reviewer", enabled: true };
  assert.equal(addressee([general, workflow, reviewer], "reviewer", "general-agent", "workflow"), workflow, "the room's own, whatever agents.default says");
  assert.equal(addressee([general, { ...workflow, enabled: false }, reviewer], "reviewer", "general-agent", "workflow"), reviewer, "disabled: the setting's agent");
  assert.equal(addressee([general, reviewer], null, "general-agent", "workflow"), general, "gone and unset: the general agent");
  assert.equal(addressee([general, workflow, reviewer], "reviewer", "general-agent", "workspace"), reviewer, "elsewhere the setting rules");
});

test("in a channel the whole workspace reads, a message that names nobody reaches the default agent; where the audience is named, nobody in particular", () => {
  const general = { id: "general-agent", name: "General Agent", enabled: true };
  const workflow = { id: "workflow-agent", name: "Workflow Agent", enabled: true };
  const reviewer = { id: "reviewer", name: "Reviewer", enabled: true };
  const asleep = { id: "asleep", name: "Asleep", enabled: false };
  const agents = [general, workflow, reviewer, asleep];
  // The engine's rule (`conversation.rs::dispatch`): a standing channel with
  // nobody named in its audience is a room with nobody to answer for it, and
  // one agent takes what names nobody — `agents.default`, else the General Agent.
  const open = { id: "general", kind: "standing", audience: { audience: "workspace" } };
  assert.equal(channelAddressee(open, agents, null, "general-agent"), general);
  assert.equal(channelAddressee(open, agents, "reviewer", "general-agent"), reviewer);
  assert.equal(channelAddressee(open, agents, "asleep", "general-agent"), general, "a disabled default falls to the General Agent");
  assert.equal(channelAddressee(open, agents, "workflow-agent", "general-agent"), workflow, "a channel may name the Workflow Agent: a workflow is asked for there");
  assert.equal(channelAddressee(open, [], null, "general-agent"), null, "nobody at all");
  // A named audience answers for itself — every agent in it, for being in the
  // room — and no default is asked: no one agent can be promised.
  const closed = { id: "design", kind: "standing", audience: { audience: "restricted", principals: ["ab12"] } };
  assert.equal(channelAddressee(closed, agents, "reviewer", "general-agent"), null);
  assert.equal(channelAddressee({ ...closed, audience: { audience: "restricted", principals: [] } }, agents, null, "general-agent"), general, "an audience that names nobody is nobody in particular, as the engine reads it");
  assert.equal(channelAddressee({ ...closed, audience: { audience: "restricted" } }, agents, null, "general-agent"), general);
  assert.equal(channelAddressee({ id: "dm", kind: "direct", audience: { audience: "restricted", principals: ["ab12"] } }, agents, null, "general-agent"), null, "a direct channel never needs it");
  assert.equal(channelAddressee(null, agents, null, "general-agent"), null);
  assert.equal(channelAddressee({ id: "x", kind: "standing" }, agents, null, "general-agent"), general, "a record with no audience written reads as the workspace's");

  // The composer says it in a channel as it does in the IDE: one chip, drawn once.
  const src = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
  const chip = src("../_studio/UnaddressedChip.tsx");
  assert.ok(chip.includes('t("studio-conversation-thread-unaddressed-message-reaches", { reaches: name })'), "the chip's sentence names who is reached");
  assert.ok(chip.includes("<Tooltip label={words}>") && chip.includes('<span className="sr-only">{words}</span>'), "said to a pointer and to a screen reader, never by a native title alone");
  const thread = src("../_studio/ConversationThread.tsx");
  assert.ok(thread.includes("const addresseeChip = reaches && <UnaddressedChip name={reaches.name} />;"), "the IDE's thread draws the shared chip");
  const channels = src("../Channels.tsx");
  assert.ok(channels.includes("const reaches = channelAddressee(channel, ws.agents, defaultAgent, GENERAL_AGENT);"), "the channel asks the same rule");
  assert.ok(channels.includes("addressee={reaches && <UnaddressedChip name={reaches.name} />}"), "and draws the same chip before the addressed ones");
  assert.ok(channels.includes('emptyHint={reaches ? t("screens-channels-say-something-agent-answers", { agent: reaches.name }) : undefined}'), "an empty channel says who answers, by name");
  // No surface promises the General Agent where it cannot know who takes the message.
  const chat = src("../_studio/Chat.tsx");
  assert.ok(!chat.includes("studio-chat-say-something-message-addresses-nobody-reaches"), "the conversation's own fallback names no agent");
});
