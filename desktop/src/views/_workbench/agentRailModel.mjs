/**
 * The Agent panel's addressing (ide/09), as facts.
 *
 * A conversation's turns are `conversationPaneModel.sessionsOf`; the rows of
 * a checkout are the rail's (`workstreamSessionsModel`). What is left here is
 * what a composer decides on its own: who an unaddressed message reaches —
 * in a conversation (`addressee`) and in a channel (`channelAddressee`).
 */

import { defaultAddresseeIn, reachableIn } from "../_studio/addressModel.mjs";

/**
 * The agent an unaddressed message reaches, as the composer's chip draws it:
 * the conversation's own agent when it has one (`defaultAddresseeIn` — the
 * Workflow Agent in a conversation about a workflow), else the default the
 * setting names (`agents.default`), else the general agent — the engine's
 * own order (`default_agent`), so the chip never promises the wrong agent.
 * An agent that is disabled, unknown, or the Workflow Agent where the
 * conversation is about a checkout (`reachableIn`) falls through exactly as
 * the engine's does.
 * @param {readonly {id: string, name?: string, enabled?: boolean}[]} agents
 * @param {string | null | undefined} defaultId
 * @param {string} generalId
 * @param {string} [originKind] what the conversation is about; a checkout's by default
 */
export function addressee(agents, defaultId, generalId, originKind = "workstream") {
  const usable = (id) => (agents ?? []).find((a) => a.id === id && a.enabled !== false && reachableIn(a, originKind)) ?? null;
  return usable(defaultAddresseeIn(originKind)) ?? usable(defaultId) ?? usable(generalId) ?? null;
}

/**
 * The agent a message that names nobody reaches in a channel, as the engine
 * decides it (`conversation.rs::dispatch`): a standing channel whose audience
 * names nobody — the whole workspace reads it — is a room with nobody to
 * answer for it, and one agent takes the message: the workspace's default
 * (`agents.default`), else the General Agent.
 *
 * Nobody in particular where the audience is named: a direct channel's
 * agents, and a restricted channel's, answer for being in the room, each of
 * them, and no default is asked — so no one agent can be promised there.
 * @param {{kind?: string, audience?: {audience?: string, principals?: readonly string[]} | null} | null | undefined} channel
 * @param {readonly {id: string, name?: string, enabled?: boolean}[]} agents
 * @param {string | null | undefined} defaultId
 * @param {string} generalId
 */
export function channelAddressee(channel, agents, defaultId, generalId) {
  if (!channel || channel.kind !== "standing") return null;
  if ((channel.audience?.principals ?? []).length > 0) return null;
  return addressee(agents, defaultId, generalId, "channel");
}
