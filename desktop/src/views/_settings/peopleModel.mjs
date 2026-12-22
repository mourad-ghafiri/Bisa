/**
 * The people of a workspace, as facts (14-collaboration): the four roles in
 * words, what each may do, how a person's row reads, what an invitation
 * says about itself, and what removing or demoting somebody means. The
 * People panel and the Inbox draw these; nothing here fetches.
 *
 * The matrix itself is the node's (`GET /workspace/roles`) — a screen that
 * restated it would drift. What lives here is the wording around it.
 */

import { ago } from "../../i18n/format.mjs";
import { t } from "../../i18n/l10n.mjs";

/** The roles a person on another node may hold, in the order a picker offers them. */
export const HOSTED_ROLES = ["admin", "member", "guest"];

/** One word each — the picker's labels and the chips'. */
const ROLE_LABEL = {
  owner: t("settings-people-owner"),
  admin: t("settings-people-admin"),
  member: t("settings-people-member"),
  guest: t("settings-people-guest"),
};

/** What a role reaches, in one sentence — the picker's hint. */
export const ROLE_HINT = {
  owner: t("settings-people-workspace-theirs-everything"),
  admin: t("settings-people-every-channel-direct-messages-agents-mention"),
  member: t("settings-people-every-standing-channel-direct-messages-agents"),
  guest: t("settings-people-only-channels-they-put-direct-messages"),
};

/** The words a permission wears in the matrix table. */
const PERMISSION_LABEL = {
  read_workspace: t("settings-people-read-every-standing-channel"),
  post_in_channels: t("settings-people-post-channels-they-reach"),
  open_dms: t("settings-people-open-direct-messages"),
  mention_agents: t("settings-people-wake-agents-mention"),
  decide_gates: t("settings-people-decide-gates-governance-names-them"),
  manage_channels: t("settings-people-make-edit-channels"),
  manage_people: t("settings-people-invite-promote-remove-people"),
  manage_agents: t("settings-people-install-edit-agents"),
  manage_governance: t("settings-people-change-governance"),
  manage_settings: t("settings-people-change-settings"),
};

/** The word for a role; the role itself when this list has none. */
export function roleLabel(role) {
  return ROLE_LABEL[role] ?? String(role ?? "");
}

/** The word for a permission; the key itself when this list has none. */
export function permissionLabel(p) {
  return PERMISSION_LABEL[p] ?? String(p ?? "");
}

/**
 * The matrix as rows for a table: one per permission, a cell per role, from
 * the node's roles. Roles come in the order the node listed them.
 * @param {{ roles: { role: string, permissions: string[] }[], permissions: { permission: string, words: string }[] } | null | undefined} matrix
 */
export function matrixRows(matrix) {
  if (!matrix) return { roles: [], rows: [] };
  const roles = matrix.roles.map((r) => r.role);
  const rows = matrix.permissions.map((p) => ({
    permission: p.permission,
    label: permissionLabel(p.permission),
    words: p.words,
    holds: roles.map((role) => (matrix.roles.find((r) => r.role === role)?.permissions ?? []).includes(p.permission)),
  }));
  return { roles, rows };
}

/** A person's name as a row reads it: the label, else the key's first letters. */
export function personName(person) {
  const label = person?.label ?? "";
  if (label.trim()) return label.trim();
  const key = String(person?.pubkey ?? "");
  return key ? `${key.slice(0, 8)}…` : t("settings-people-someone");
}

/**
 * A person's second line: how they got here and what they use.
 * @param {{ role: string, client?: string | null, invited_by?: string | null, channels?: string[] }} person
 */
export function personWords(person) {
  const parts = [];
  if (person.role === "guest") {
    const n = (person.channels ?? []).length;
    parts.push(n === 0 ? t("settings-people-channel-yet") : n === 1 ? t("settings-people-on-channel", { channel: person.channels[0] }) : t("settings-people-channels", { n }));
  }
  if (person.client) parts.push(t("settings-people-from", { client: person.client }));
  return parts.join(" · ");
}

/** What changing a role means, said before it is done. */
export function roleChangeWords(from, to) {
  if (from === to) return null;
  if (to === "guest") return t("settings-people-they-keep-only-channels-they-put");
  if (to === "member") return from === "guest" ? t("settings-people-every-standing-channel-opens-them-they") : t("settings-people-they-lose-channels-people-every-standing");
  if (to === "admin") return t("settings-people-they-may-make-channels-invite-promote");
  return null;
}

/** What removing a person means, said before it is done. */
export const REMOVE_WORDS =
  t("settings-people-they-stop-receiving-anything-come-off");

/**
 * An invitation's tone per state, and whether it still means something. The
 * accent means *waits on you* (DESIGN.md §The One Summons Rule): a request
 * to join does; an invitation nobody has claimed yet waits on them.
 */
const INVITE_STATE = Object.freeze({
  pending: { tone: "neutral", open: true },
  requested: { tone: "accent", open: true },
  accepted: { tone: "ok", open: false },
  refused: { tone: "quiet", open: false },
  revoked: { tone: "quiet", open: false },
  expired: { tone: "quiet", open: false },
});

/** An invitation's state, in the catalog's words and a tone. */
export function inviteState(invite) {
  const state = invite?.state?.state ?? "pending";
  const known = Object.hasOwn(INVITE_STATE, state) ? INVITE_STATE[state] : { tone: "quiet", open: false };
  return { word: t("settings-people-invite-state", { state }), ...known };
}

/** The invitations that still mean something, newest first, then the rest. */
export function orderInvites(invites) {
  const all = [...(invites ?? [])];
  all.sort((a, b) => {
    const oa = inviteState(a).open ? 0 : 1;
    const ob = inviteState(b).open ? 0 : 1;
    return oa - ob || (b.created_at ?? 0) - (a.created_at ?? 0);
  });
  return all;
}

/** How long an invitation lives, in words, from the hours setting. */
export function expiryWords(hours) {
  const h = Number(hours) || 0;
  if (h <= 0) return "";
  if (h < 24) return t("settings-people-hour-hours", { h });
  const d = Math.round(h / 24);
  return t("settings-people-day-days", { d });
}

/** What an invitation offers, in one line: the role and the channels. */
export function inviteOffer(invite) {
  const role = roleLabel(invite?.role);
  const channels = invite?.channels ?? [];
  if (invite?.role === "guest") {
    return channels.length ? t("settings-people-role-on-channels", { role, channels: channels.map((c) => `#${c}`).join(", ") }) : t("settings-people-channel-yet-2", { role });
  }
  return role;
}

/**
 * Why a key typed under *Admit by key* cannot be admitted, or null when it
 * can: it is 64 hex characters, and it is nobody already here — not a
 * member, not you.
 * @param {string} raw @param {readonly {pubkey: string}[]} people @param {string} me
 * @returns {{key: string, problem: string | null}}
 */
export function admitKey(raw, people, me) {
  const key = String(raw ?? "").trim().toLowerCase();
  if (!key) return { key, problem: "" };
  if (!/^[0-9a-f]{64}$/.test(key)) return { key, problem: t("settings-people-key-64-hexadecimal-characters") };
  if (String(me ?? "").toLowerCase() === key) return { key, problem: t("settings-people-own-key") };
  if ((people ?? []).some((p) => String(p.pubkey).toLowerCase() === key)) return { key, problem: t("settings-people-already-member") };
  return { key, problem: null };
}

/**
 * The held messages as rows for Settings › People, oldest first: who said
 * it (the people list's label, else the key's first letters), where, since
 * when, where the classifier stands — still reading, or held — the reason
 * it gave, and whether a release may be offered: not while it is still
 * reading, since that verdict lands on its own.
 * @param {readonly import("../../types").HeldMessage[] | null | undefined} held
 * @param {readonly { pubkey: string, label?: string | null }[] | null | undefined} people
 * @param {number} now unix seconds
 */
export function heldRows(held, people, now) {
  const named = new Map((people ?? []).map((p) => [p.pubkey, p]));
  return [...(held ?? [])]
    .sort((a, b) => a.held_at - b.held_at)
    .map((h) => {
      const reason = h.reason?.reason ?? "no_verdict";
      const why = typeof h.reason?.why === "string" ? h.reason.why.trim() : "";
      const pending = reason === "pending";
      return {
        id: h.event_id,
        person: personName(named.get(h.author) ?? { pubkey: h.author }),
        scope: h.scope,
        since: ago(h.held_at, now),
        state: pending
          ? { word: t("settings-people-held-being-read"), tone: "quiet" }
          : { word: t("settings-people-held-held"), tone: "danger" },
        why: pending ? "" : why || t("settings-people-held-no-verdict"),
        releasable: !pending,
      };
    });
}

/** What refusing a held message means, said before it is done — it cannot be undone. */
export function refuseHeldWords(row) {
  return t("settings-people-held-refuse-words", { person: row.person, scope: row.scope });
}

/**
 * The role the *Invite someone* dialog opens on: the workspace's
 * `collab.default_role` when it is one a person on another node may hold,
 * else guest — the node's own fallback.
 * @param {unknown} setting the resolved value of `collab.default_role`
 */
export function inviteRole(setting) {
  return HOSTED_ROLES.includes(setting) ? setting : "guest";
}

/**
 * The hint under a guest invitation's channels, said as they are picked. The
 * pills are choices and none is made when the dialog opens, so the line
 * counts them — four outlined names with *a guest reaches these* read as a
 * grant that was never given — and says what a guest with none picked
 * reaches: direct messages, and nothing else. With no channel to pick it
 * says the way out.
 * @param {number} picked how many channels are picked
 * @param {number} total how many may be picked — every standing channel but #general
 */
export function guestChannelsHint(picked, total) {
  if (total === 0) return t("settings-people-panel-channel-besides-general-yet-make-one");
  return t("settings-people-panel-guest-channels-picked", { picked, total });
}

/**
 * The permissions a hosted role holds that no client offers a person on
 * another node yet: the host admits a member's gate decision and an admin's
 * channel, and nothing on their node has the screen or the command. Said
 * under the matrix, so the table reads as what the roles hold and the note
 * as what is offered today (14-collaboration, *What is open*).
 */
const NOT_OFFERED_YET = ["decide_gates", "manage_channels", "manage_people"];

/**
 * The note under the matrix: the rows a hosted role holds and no client
 * offers yet, named by their labels; empty when the matrix has none of them.
 * @param {{ roles: string[], rows: { permission: string, label: string, holds: boolean[] }[] }} table `matrixRows`'s answer
 */
export function matrixNote(table) {
  const hosted = (table?.roles ?? []).map((role) => HOSTED_ROLES.includes(role));
  const rows = (table?.rows ?? []).filter((row) => NOT_OFFERED_YET.includes(row.permission) && row.holds.some((held, i) => held && hosted[i])).map((row) => row.label);
  return rows.length ? t("settings-people-matrix-not-offered", { rows: rows.join("; ") }) : "";
}

/**
 * The line of a join request: who asks, and as what — a guest's with the
 * channels the invitation names, as they are written.
 * @param {{ role?: string, channels?: string[] }} invite @param {string} who
 */
export function joinAskWords(invite, who) {
  const channels = invite?.channels ?? [];
  if (invite?.role === "guest" && channels.length) return t("settings-people-panel-asks-to-join-on", { who, channels: channels.map((c) => `#${c}`).join(", ") });
  return t("settings-people-panel-asks-to-join-as", { who, role: String(invite?.role ?? "guest") });
}

/**
 * What *Invite someone* wears: the screen's primary while an invitation can
 * be claimed; a default button while relays are off — the note above it says
 * nobody can claim one, and the accent is not spent on a door that note
 * blocks. The door stays either way: an invitation can be made ahead.
 * @param {boolean} wireOff relays are off
 * @returns {"primary" | "default"}
 */
export function inviteVariant(wireOff) {
  return wireOff ? "default" : "primary";
}
