import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { guestChannelsHint, inviteVariant,
  expiryWords,
  inviteOffer,
  inviteState,
  joinAskWords,
  matrixNote,
  matrixRows,
  orderInvites,
  permissionLabel,
  personName,
  personWords,
  roleChangeWords,
  roleLabel,
  admitKey,
} from "./peopleModel.mjs";

test("roles and permissions have words, and unknown ones read as themselves", () => {
  assert.equal(roleLabel("guest"), "Guest");
  assert.equal(roleLabel("nope"), "nope");
  assert.equal(permissionLabel("open_dms"), "Open direct messages");
  assert.equal(permissionLabel("zzz"), "zzz");
});

test("the matrix becomes one row per permission with a cell per role", () => {
  const { roles, rows } = matrixRows({
    roles: [
      { role: "owner", words: "", permissions: ["read_workspace", "open_dms"] },
      { role: "guest", words: "", permissions: ["open_dms"] },
    ],
    permissions: [
      { permission: "read_workspace", words: "read" },
      { permission: "open_dms", words: "dms" },
    ],
  });
  assert.deepEqual(roles, ["owner", "guest"]);
  assert.deepEqual(rows.map((r) => r.holds), [[true, false], [true, true]]);
  assert.deepEqual(matrixRows(null), { roles: [], rows: [] });
});

test("a person reads by label, else by the key's first letters, with a second line", () => {
  assert.equal(personName({ pubkey: "ab".repeat(32), label: " Bob " }), "Bob");
  assert.equal(personName({ pubkey: "ab".repeat(32), label: null }), "abababab…");
  assert.equal(personName(null), "someone");
  assert.equal(personWords({ role: "guest", channels: ["design", "ops"] }), "on 2 channels");
  assert.equal(personWords({ role: "guest", channels: ["design"], client: "mobile" }), "on #design · from the mobile");
  assert.equal(personWords({ role: "guest", channels: [] }), "on no channel yet");
  assert.equal(personWords({ role: "member" }), "");
});

test("a role change and a removal say what they mean", () => {
  assert.equal(roleChangeWords("guest", "guest"), null);
  assert.match(roleChangeWords("guest", "member"), /Every standing channel opens/);
  assert.match(roleChangeWords("admin", "member"), /lose the channels and the people/);
  assert.match(roleChangeWords("member", "guest"), /only the channels/);
  // What the role allows and what their node offers are two things, and the sentence says both.
  assert.match(roleChangeWords("member", "admin"), /They reach what a member reaches/);
  assert.match(roleChangeWords("member", "admin"), /no screen or command on their node offers that yet/);
});

test("invitations have a state in words, an order, an offer and a life", () => {
  // The accent means waits on you: a request to join does, an invitation nobody has claimed waits on them.
  assert.deepEqual(inviteState({ state: { state: "requested" } }), { word: "waiting on you", tone: "accent", open: true });
  assert.deepEqual(inviteState({ state: { state: "pending" } }), { word: "pending", tone: "neutral", open: true });
  assert.equal(inviteState({ state: { state: "revoked" } }).word, "withdrawn");
  assert.equal(inviteState(null).word, "pending");
  assert.deepEqual(["pending", "accepted", "refused", "revoked", "expired"].map((state) => inviteState({ state: { state } }).word), ["pending", "accepted", "refused", "withdrawn", "expired"]);
  // Every state's word is the catalog's: the model spells none of its own.
  const model = readFileSync(new URL("./peopleModel.mjs", import.meta.url), "utf8");
  assert.ok(!/word: "[a-z]+"/.test(model) && !model.includes('"someone"') && !model.includes("`on #"), "no English word outside the catalog");
  const ordered = orderInvites([
    { id: "a", created_at: 1, state: { state: "accepted" } },
    { id: "b", created_at: 2, state: { state: "pending" } },
    { id: "c", created_at: 3, state: { state: "pending" } },
  ]);
  assert.deepEqual(ordered.map((i) => i.id), ["c", "b", "a"]);
  assert.equal(inviteOffer({ role: "guest", channels: ["design", "ops"] }), "Guest on #design, #ops");
  assert.equal(inviteOffer({ role: "guest", channels: [] }), "Guest on no channel yet");
  assert.equal(inviteOffer({ role: "member", channels: [] }), "Member");
  assert.equal(expiryWords(24), "1 day");
  assert.equal(expiryWords(6), "6 hours");
  assert.equal(expiryWords(0), "");
});

test("a key admitted by hand is 64 hex characters and nobody already here", () => {
  const me = "a".repeat(64);
  const people = [{ pubkey: "B".repeat(64) }];
  assert.deepEqual(admitKey("", people, me), { key: "", problem: "" });
  assert.equal(admitKey("not-a-key", people, me).problem, "A key is 64 hexadecimal characters.");
  assert.equal(admitKey("c".repeat(63), people, me).problem, "A key is 64 hexadecimal characters.");
  assert.equal(admitKey(` ${"A".repeat(64)} `, people, me).problem, "That is your own key.");
  assert.equal(admitKey("b".repeat(64), people, me).problem, "Already a member.", "case does not make a second person");
  assert.deepEqual(admitKey("C".repeat(64), people, me), { key: "c".repeat(64), problem: null });
  // The panel says the model's own sentence under the field — the one that is true of the key typed — and decides nothing from its words.
  const panel = readFileSync(new URL("./PeoplePanel.tsx", import.meta.url), "utf8");
  // The problem is the field's error — danger ink, announced — and the hint stays the hint: one sentence each, never the same one twice.
  assert.ok(panel.includes('error={keyProblem || undefined} hint={tr("settings-people-panel-somebody-who-already-knows-relays-invitation")}'), "a key that is yours, or already a member's, is told so — it once read as no hex key at all");
  assert.ok(panel.includes("disabled={keyProblem !== null || adding}"), "nothing typed, or a key with a problem, admits nobody");
  assert.ok(!/keyProblem\.includes\(/.test(panel), "a sentence of the catalog is never matched for a word");
  // A read that refused is said where its answer goes: *None made yet* and *None yet* are claims only an answer makes.
  assert.ok(panel.includes('{phase(invites) === "failed" && invites.error ? (') && panel.includes("<ErrorNote error={invites.error} retry={invites.reload} />"));
  assert.ok(panel.includes('{phase(hosts) === "failed" && hosts.error ? (') && panel.includes("<ErrorNote error={hosts.error} retry={hosts.reload} />"));
});

test("held messages are rows oldest first, named by the people list, with the classifier's standing and whether a release may be offered", async () => {
  const { heldRows, refuseHeldWords } = await import("./peopleModel.mjs");
  const bob = "b".repeat(64);
  const nobody = "c".repeat(64);
  const now = 1_700_000_000;
  const rows = heldRows(
    [
      { event_id: "e2", scope: "design", author: nobody, held_at: now - 120, reason: { reason: "no_verdict", why: "" } },
      { event_id: "e1", scope: "general", author: bob, held_at: now - 3600, reason: { reason: "harmful", why: " asks for a token " } },
      { event_id: "e3", scope: "general", author: bob, held_at: now - 10, reason: { reason: "pending" } },
    ],
    [{ pubkey: bob, label: "Bob" }],
    now,
  );
  assert.deepEqual(rows.map((r) => r.id), ["e1", "e2", "e3"], "oldest first");
  assert.equal(rows[0].person, "Bob");
  assert.equal(rows[1].person, `${nobody.slice(0, 8)}…`, "a key nobody labels reads by its first letters");
  assert.equal(rows[0].scope, "general");
  assert.match(rows[0].since, /ago/);
  assert.deepEqual(rows[0].state, { word: "held", tone: "danger" });
  assert.equal(rows[0].why, "asks for a token", "the classifier's reason, trimmed");
  assert.equal(rows[0].releasable, true);
  assert.equal(rows[1].why, "no verdict from the classifier", "no reason given reads as no verdict");
  assert.deepEqual(rows[2].state, { word: "being read", tone: "quiet" });
  assert.equal(rows[2].why, "", "nothing to say while it is being read");
  assert.equal(rows[2].releasable, false, "a release waits for the verdict");
  assert.deepEqual(heldRows(null, null, now), []);
  assert.match(refuseHeldWords(rows[0]), /No agent will ever hear it/);
  assert.match(refuseHeldWords(rows[0]), /general's log, where Bob said it/);
});

test("the matrix says under itself what a hosted role holds and no client offers yet", () => {
  const matrix = {
    roles: [
      { role: "owner", permissions: ["post_in_channels", "decide_gates", "manage_channels", "manage_people", "manage_settings"] },
      { role: "admin", permissions: ["post_in_channels", "decide_gates", "manage_channels", "manage_people"] },
      { role: "member", permissions: ["post_in_channels", "decide_gates"] },
      { role: "guest", permissions: ["post_in_channels"] },
    ],
    permissions: ["post_in_channels", "decide_gates", "manage_channels", "manage_people", "manage_settings"].map((permission) => ({ permission, words: permission })),
  };
  const note = matrixNote(matrixRows(matrix));
  assert.equal(
    note,
    "A person on another node holds these by their role, and their node has no screen or command for them yet: Decide gates governance names them for; Make and edit channels; Invite, promote and remove people. Today they are yours to do.",
  );
  assert.doesNotMatch(note, /Post in the channels|Change settings/, "what is offered, and what only the owner holds, is not in it");
  // A matrix where no hosted role holds any of them has nothing to say.
  const ownersOnly = { ...matrix, roles: [matrix.roles[0], { role: "guest", permissions: ["post_in_channels"] }] };
  assert.equal(matrixNote(matrixRows(ownersOnly)), "");
  assert.equal(matrixNote(matrixRows(null)), "");
  assert.equal(matrixNote(null), "");
});

test("a join request reads as a sentence: who, as what, and a guest's channels as they are written", () => {
  assert.equal(joinAskWords({ role: "member", channels: [] }, "Bob"), "Bob asks to join as a member");
  assert.equal(joinAskWords({ role: "admin", channels: [] }, "Bob"), "Bob asks to join as an admin");
  assert.equal(joinAskWords({ role: "guest", channels: [] }, "Bob"), "Bob asks to join as a guest");
  assert.equal(joinAskWords({ role: "guest", channels: ["Design-Review", "ops"] }, "Bob"), "Bob asks to join as a guest on #Design-Review, #ops", "a channel's name is not lowercased with the sentence");
  assert.equal(joinAskWords(null, "a1b2c3d4…"), "a1b2c3d4… asks to join as a guest");
});

test("a guest invitation says what the guest will reach as the channels are picked — and that none picked is direct messages only", () => {
  // The pills are choices, none made: the hint counts them, so four outlined names never read as a grant.
  assert.equal(guestChannelsHint(0, 4), "None picked: this guest reaches direct messages only. Pick the channels they reach — more can be added later from a channel's roster.");
  assert.equal(guestChannelsHint(1, 4), "1 of 4 picked: the guest reaches it and direct messages, nothing else. More can be added later from a channel's roster.");
  assert.equal(guestChannelsHint(3, 4), "3 of 4 picked: the guest reaches these and direct messages, nothing else. More can be added later from a channel's roster.");
  // No channel to pick: the way out is said instead.
  assert.equal(guestChannelsHint(0, 0), "No channel besides #general yet — make one first, or invite as a member.");

  const panel = readFileSync(new URL("./PeoplePanel.tsx", import.meta.url), "utf8");
  assert.ok(panel.includes("hint={guestChannelsHint(channels.length, standing.length)}"), "the dialog asks the one rule");
  assert.ok(panel.includes("{on ? <ICON.check size={10} aria-hidden /> : <ICON.channel size={10} aria-hidden />}"), "a picked pill wears the check: not by a faint fill alone");
});

test("Invite wears the accent only while an invitation can be claimed", () => {
  assert.equal(inviteVariant(false), "primary");
  assert.equal(inviteVariant(true), "default", "relays off: the door still stands — an invitation can be made ahead — but it is not the screen's ask");
});
