# 14 — Collaboration: people on other nodes

A workspace has one owner — the keypair on the node it lives on — and it may **host** people
who run their own node elsewhere. A hosted person is a **human only**: they bring no agents,
they write only a human's acts, and they reach exactly what their role and the owner's rosters
allow. This document is the model, the protocol, the security seams, the invariants and what a
client needs to be one.

The person's view is [guide/collaboration.md](../guide/collaboration.md).

---

## The model

**Hosted membership.** The owner's node is the authority for its workspace. A person on another
node who claims an invitation becomes a *hosted member* there: a row in the host's `members.json`
with a role, served pairwise over relays into a small **guest replica** on their own node — never a
second copy of the workspace, never a shared key. Their own node's workspace is untouched: what
they hold of the host lives under `hosts/<host-pubkey>/`, apart.

**Four roles, one matrix.** `MemberRole { Owner, Admin, Member, Guest }` and
`Permission { ReadWorkspace, PostInChannels, OpenDms, MentionAgents, DecideGates, ManageChannels,
ManagePeople, ManageAgents, ManageGovernance, ManageSettings }` in `bisa-core/member.rs`:

| | Owner | Admin | Member | Guest |
|---|---|---|---|---|
| read every standing channel | ● | ● | ● | |
| post in the channels reached | ● | ● | ● | ● |
| open direct messages | ● | ● | ● | ● |
| wake agents by mention | ● | ● | ● | |
| decide gates governance names them for | ● | ● | ● | |
| make and edit channels | ● | ● | | |
| invite, promote and remove people | ● | ● | | |
| install and edit agents, change governance and settings | ● | | | |

The matrix is one function, `MemberRole::permissions()`, tested in place and served by
`GET /workspace/roles` so no screen restates it.

**Reach.** `bisa_core::reaches(channel, role, person)` is the one rule: a direct channel reaches
its audience; a standing channel reaches every role that reads the workspace, and a guest only
when the roster lists them (`RosterPolicy::Listed { agents, teams, humans }`). Everything the
host sends a person passes this rule (`crates/bisa-net/src/truth.rs::reaches_fact`), and every
fact a person sends is checked against it at ingest.

**Invitations.** `Invite { id, role, channels, label, created_at, expires_at, state }` is the
record everyone sees — the wire, the events, the owner's list. `invites.json` (mode `0600`) keeps
each record beside the `secret_hash` of its code, and that hash lives in the store's rows alone:
`Invite` itself never carries it. The secret is minted once and exists only in the
code the person carries — the link `bisa://join/<nprofile>/<secret>` or the text
`<nprofile>:<secret>` (`bisa-collab/invite_code.rs`). A claim is single-use, expiring and
constant-time (`store/invites.rs::claim_and_admit`); `collab.join = admit` admits on a valid code,
`ask` records a `Requested` claim for the owner's Inbox, and `collab.default_role` says what an
invitation offers unless the owner picks.

**One writer, one admission, one removal.** `members.json` and `invites.json` are read, changed
and written under the people's one writer (`Workspace::people_writes`), taken before the held
list's and the roster's and never under them. A code is claimed by `claim_and_admit`, whole: the
code is spent first and its claimer admitted — a member at its role, their name added to each of
its channels' rosters as that roster stands — and put back to *pending* when the member cannot be
written, so a stop between the two leaves a used code and nobody admitted, never a member beside a
live code. Somebody who is a member already claims nothing: they are answered by what they are —
their node asked because it lost what it held — and the code stands for whoever it was made for. A
claimer hears *waiting* again on a code that waits for the owner. A person is removed by
`remove_person`, the owner's act and a person's own leave alike: the row first — from there ingest
refuses them, and a verdict landing on a message of theirs finds nobody to hold it for — then what
is held of theirs, then their places on rosters, each step safe to ask again. What already stands
— the role somebody holds, the profile they have — is no change: nothing is written, nobody is told.

---

## The protocol

Everything a guest needs to talk to a host is in `bisa-collab` and in
[reference/gep.md](../reference/gep.md#control-messages): the gift-wrap envelope (a signed GEP
event in a carrier rumor, or a control message; NIP-44 sealed pairwise; NIP-59 wrapped), the
control vocabulary, the invite code, and the relay pool. Relays see kind-1059 ciphertext and a
recipient pubkey. The pool (`Relays`) is one `nostr_sdk::Client` with reconnecting relays, a
health row per relay, a check before a relay is added, a live subscription for wraps to this key
and a periodic catch-up (NIP-77 where the relay speaks it, a since-window `REQ` otherwise). The
live subscription asks only for the window a wrap's stamp can fall in (`WRAP_TIMESTAMP_SLACK_SECS`):
renewed at every reshaping and reconnect, it no longer brings a relay's whole store again — history
is the catch-up's. The window's cursor is the process's alone (`Host::last_catchup`) and moves only
when a fetch landed — a relay was there to answer (`Relays::catch_up` says so): the first catch-up
after a start asks for everything, so a restart costs one full read of this key's wraps from every
relay, the price of a durable cursor not yet paid.

**A word carries its time, and a burst loses nothing.** `Incoming::Control` carries `at`, the
rumor's own `created_at` — NIP-59 tweaks the seal's stamp and the wrap's, never the rumor's, and the
seal signs it — so a receiver can tell an old word from the newest when a relay hands them back in
any order (the receivers' rule is theirs: the guest's session and the host's pump). Handing a wrap
on waits for the slowest reader to make room on the bus (`Relays::make_room`, bounded): a catch-up
unwraps faster than a reader applies, and a wrap dropped for a lagging reader was already noted as
handed on — lost to it for the life of the process, whatever a later catch-up fetched. A reader
that lagged all the same has the pool forget what it has seen (`Relays::forget_seen`) and reads
everything again — the host's pump on its next round, the guest's router at once.

**Every reader listens before a relay is contacted.** A relay streams what it kept the moment the
pool is given it, and the pool hands each wrap on once. So the node's pump
(`crates/bisa-cli/src/net.rs::Pump::start`) opens the pool with no relay, then the guest sessions
and their router, then the host's pump — whose readers attach in `Host::start` before anything is
fetched — and only then gives the pool its relays and makes the first pass; turning the switch on
follows the same order. Started the other way round, a node's own host pump was handed everything
a host had said to this node while it was off, ignored it, and the guest's side never heard it.

**What each person is told has one rule.** The host's words — a welcome, a role, the rooms a
person reaches, the directory, a removal, a refusal — were sent once, when the pump saw the change
happen: one no relay took was gone, and a change made while no pump ran was never said. The pump
now keeps, per person, what a relay last took from it (`net_people.json`: welcomed, role, a digest
of their rooms and of the directory, and the refusals said), and `host::reconcile` sends whatever
differs from what stands — at start, whenever the people or the channels move (in a task of its
own, woken by the store's events), and on every round while something is owed. A word is noted as
told only after a relay took it. A read that fails skips its part: nobody is told they reach
nothing, or that nobody is here, because a file would not read. When no record of what was told is
kept — the first time a pump serves the workspace, or a record that was lost or does not read —
what stands is taken as told for everyone the ledger shows a delivery to — nobody is welcomed
again, no history sent twice — and somebody admitted while no pump ran is owed their welcome.

**A member's words stand by their time.** A join, a leave and a profile carry `at`; the pump keeps
each person's newest join or leave (two of one second: the join, then the leave) and newest
profile in the same record, and an older one handed back changes nothing: an old leave removes
nobody invited again, an old join's spent code is answered by nothing, an old profile puts no name
back. With nothing heard yet from a person — admitted by key — the day they were admitted is the
floor for a leave.

**The ledger forgets with the person.** `net_published.jsonl` keeps `(member, event)` delivered
once. When a person is removed — or their node, a member's still, asks to join again because it
lost its copy (answered with the history at most once in ten minutes) — a line `-<member>` forgets
what was delivered to them, so the history follows them back. A first welcome forgets too: a fact relayed before it found a node that keeps nothing until
it is a member's. While no relay takes it a fact waits once for each person (`Outbox`), not once
more every round.

**One relay, whatever its spelling.** `collab_settings::canonical_relay_url` — scheme and host in
lowercase, a default port and a lone trailing slash left out — is what the pool, the settings'
list and the command line compare by (`same_relay`); the spelling a person typed is what is stored
and shown. Compared letter for letter, `wss://Relay.Example.com` connected and read *never tried*,
and two spellings of one relay were two rows over one connection. The pool is reshaped by one
caller at a time.

**Every real relay is TLS, and the process has one crypto provider for it.** A relay URL is `wss://` anywhere, or `ws://` on this machine alone (`collab_settings::is_relay_url`, the one rule the setting's write, the panel's field and an invite's relays are held to — a plaintext relay elsewhere is refused where it is written and not adopted from an invite, said in the log). The websocket stack
under `nostr-sdk` builds its TLS client with `rustls::ClientConfig::builder()` — the process-wide
provider — and `rustls` chooses one from its crate features only when exactly one backend is
compiled in. This workspace compiles both (`aws-lc-rs` is rustls' default and several dependents
turn it on; `ring` is what the direct transport and QUIC ask for; feature unification gives every
crate the union), and with both and none installed that call **panics** — inside the relay's own
connection task, so a relay sat at *connecting* for ever and said nothing, while everything over
`reqwest`, which names its own provider, kept working. So `bisa_collab::tls::ensure_crypto_provider`
installs **`ring`** — the backend the direct transport already names, one for the whole wire — as
the process default, once, **where a client is made**: `Relays::start` and `Relays::check`. Every
embedder — the node's pump, a one-shot CLI claim, a guest session, a mobile client — is covered by
construction and cannot forget; the `bisa` binary also calls it first thing in `main`, and a
provider a host application installed is respected. The relay tests run against a local `ws://`
relay, which is why TLS went unexercised: `tls.rs`' test now makes the exact call the stack makes,
and a `wss://` address with no TLS behind it must answer an error in words, never a panic.

**A row says why.** `RelayHealth.problem` is a sentence for a relay that was tried and is not
connected (`relay_problem`, from the status word and the attempt counters the relay layer keeps):
*never connected in 4 attempts — …*, *the connection dropped after 2 of 5 attempts connected — it
is retried on its own*, *the relay banned this node*. It is absent while a relay is connected, off,
or not tried yet, and it names what is known and guesses no cause: the layer keeps no last error,
and a sentence that invented one would send a person looking in the wrong place. Settings ›
Workspace › Relays & sync shows it under the row, whole; `bisa relay list` prints it indented.

**Relays are dialled directly.** `network.proxy.*` is for HTTP: the platform's proxies are HTTP
proxies and the relay layer tunnels only through SOCKS, so a network that lets nothing out but a
proxy reaches no relay. The never-connected sentence and `bisa relay doctor` both say so.

**Off by default.** `sync.enabled` is `false` on a fresh node and `sync.relays` holds four public
relays (`bisa_core::collab_settings::DEFAULT_RELAYS` — the registry's default reads the same
constant): the pool opens with no relay, the host pump does not start, a join and a claim are
refused with the switch named, and `GET /sync` lists every configured relay as `off`
(`RelayHealth::off`). `Relays::check` is a throwaway connection and works either way, which is
what lets a person try the relays before turning the wire on. Turning the switch on is a `sync.*`
write: the pump re-reads, the host pump starts and attaches its readers, the pool connects — no
restart. One change is applied at a time, and the pump's handle is held only to read or swap it,
so `GET /sync` never waits on a start that waits on relays.

| A member says | The host answers |
|---|---|
| `join { secret, label?, client }` | `welcome { workspace, role, members, channels }`, `waiting`, or `refused { reason }` |
| `profile { label?, photo?, face? }` | `members_changed` to everyone, the changer included |
| `want_face { sha256 }` | `face { face: { sha256, b64 } }` when the host holds it, else nothing |
| `open_dm { participants }` | `channels_changed { channels }` — the direct channel among them |
| `leave` | `removed` to the leaver's key, `members_changed` to everyone else — the leaver's record already says *left*, and that `removed` is the host's housekeeping, not a new fact: it changes nothing on the leaver's side (`guest session::a_members_second_claim_and_a_refusal_never_unseat_the_member`) |
| `iroh_addr { node_id, addrs }` | — (learned for the direct transport) |

And on the host's own moves: `role_changed { role }`, `channels_changed`, `members_changed`,
`removed { reason? }`.

**A person's profile travels with them.** Their **name** and their **face** are their own row of
their own workspace's members — set in Settings › You › Identity, `PUT /workspace/me` — and every
workspace they are a member of hears it: right after the welcome, and whenever it changes (the
store's `PeopleChange::ProfileChanged`, which the node's pump turns into a `profile` to every host,
`crates/bisa-cli/src/net.rs`). The host keeps a hosted member's profile only from that member's
own key (`hosted_role` first, then `bisa_core::clean_label` and `Face::decode`), writes it in one
move (`set_member_profile`, one `ProfileChanged`) and sends the directory whole. A face is
**bounded for the wire**: `MAX_FACE_BYTES` = 16 KiB (`bisa-core/attachment.rs`), a 96 px JPEG the
desktop scales to fit (ide/14 §Photos), since a control message is gift-wrapped once per recipient
and public relays refuse an event past a few dozen kilobytes; the base64 is refused above
`MAX_FACE_B64_CHARS` **before** a byte is decoded, then the hash must be the bytes' own and the
bytes a picture (`Face::decode`; a face that fails is dropped and the label still lands). The
directory carries every face **by reference** (`Directory.photo: AttachmentRef`, the owner's row
too, so the host's face reaches its guests the same way); a node that lacks the bytes asks
`want_face` once per hash (a set of in-flight asks, `GuestSession.asked`) and holds what comes back
under its hash — on the desktop's node through the `FaceStore` port over its own attachment store
(`bisa-guest/faces.rs`; `MemoryFaces` for a client with no store), so `GET /attachments/{sha}`
serves the face to its screens. A join carries no face: a stranger's join decodes nothing. A conversation fact — a message, a reaction, a retraction — travels as
itself, wrapped pairwise to each person who reaches it, the host's seal on every wrap. The host
relays a person's fact to the others who reach it; the person's node keeps its own copy the
moment it is signed. A `(member, event)` ledger, `net_published.jsonl`, keeps each fact delivered
once across restarts and one-shot processes.

**Admission at the host** is the store's ingest ladder ([09 — GEP](09-protocol-gep.md#who-may-write-what)),
which admits a hosted member's own key for the human kinds — `MESSAGE`, `REACTION`, `RETRACTION`,
`DECISION` — and `CHANNEL` for an admin, refuses every other kind with *a hosted member writes as a
human only*, refuses an attestation from any owner but this node's (*an agent of another node
never writes here — its person may*), and checks reach and `PostInChannels` on every conversation
fact. A person's fact must name **this** workspace: its coordinate, `33405:<owner>:<scope>`, carries
the owner's key, and one that names another workspace is refused for good. Two nodes may host each
other; what one's person says in their own `general` is relayed to the other as its host, sealed by
the same key that is a member there — and read by the scope's id alone it landed in the other
workspace's `general`, read by its classifier and relayed to its people. A person's message is a
plain post — never a membership event, an agent's reasoning or the platform's own sentence — and
their `DECISION` kind carries a decision and nothing else, on a goal or a run this node holds. A
person's reaction and retraction are said as they land (`RemoteFactArrived`), relayed at once and
drawn in the owner's open thread. The one check the pump makes before the ladder: a person's seal
carries that person's own fact, and nobody else's. A person's `DECISION` is **filed by its gate's
home**: its `a` tag names the journal the gate hangs off — a goal's, or a run of the workspace's
(`33413:<pk>:<RunId>`, [09](09-protocol-gep.md#the-kind-registry)) — the gate's governance policy
decides it there, and it lands on that journal and in the index's `approvals` under that goal or
that run, the same row a local decision writes (`record_decision`).

---

## The security seams

1. **The classifier reads a message from outside before an agent hears it.** The store holds the
   message as it applies it — the row (`held.json`, reason `pending`) is written before the message
   is in its room, so nothing that reads the room finds it unread, and a hold that cannot be
   written keeps the message out — and says `RemoteMessageArrived`;
   `engine/collab.rs::on_remote_message` puts its redacted text and the chips it carries — whole, bounded by the content screen's 16 KiB; longer is no verdict, held with that reason — to the classifier with the message
   brief (`bisa-security/classify.rs::MESSAGE_BRIEF` — prompt injection, secrets asked for, social
   engineering, links to run), and on *safe* releases it into the ordinary dispatch — every
   session it wakes working *for* that person. A workflow's `message` start, wait or boundary
   hears a message only there, so one from another node is heard after the hold and never
   before it; and a filter that says *you* or *agents* never matches a hosted person — a start
   names the person it listens to. *Harmful* or no verdict keeps it held with the
   reason, said as `MessageHeld`, shown to the owner with a caution, and reaches no agent until
   `POST /messages/{id}/release` lets it through or `POST /messages/{id}/refuse` drops it
   (`collab::refuse_message`: the row is gone, `MessageRefused` is said, nothing is dispatched, and
   the message stays in its scope's log). Settings › People lists the held messages with *Let
   through* and *Refuse*; `bisa workspace held`, `release` and `refuse` are the same three doors
   from the terminal — a release needs the node that wakes the agents, a refusal does not. Nothing
   bounds `held.json` but a release or a refusal: a host whose owner never answers keeps every held
   message. Every message is read in a task of its
   own, so the list has one writer at a time (`Workspace::held_writes`): a release of one that
   lands as the verdict of another loses neither. `security.collaboration.classify` off
   lets it through at once.

   **Held is out of everything an agent reads.** The hold used to stop the wake and nothing else:
   the next fresh session in the room was given the held message in its transcript. Every read of
   a room made for an agent — the transcript, the message a live session is handed, the files and
   chips of the newest, and the thread a guided wake's brief quotes to the Workflow Agent — goes
   through `conversation::heard_tail`, which leaves out what is held
   and what was refused (`Workspace::held_and_refused_ids`); `held.json` keeps the ids a refusal
   dropped beside the rows (`refused`, the newest 4096), and what is dropped with a removed author
   joins them. **The owner's word stands**: a verdict that lands after a release or a refusal
   finds no row and makes none (`restate_held`), and a refused id is never held again. **A release
   hands over its message** (`dispatch_released`): the session it wakes answers that one, not the
   newest of the room; one that can deliver nothing — its author gone, its room gone — refuses the
   message instead and says why. A held row whose room is deleted, or whose message its author
   takes back, is refused the same way. **Nothing waits for ever on a stop**: at start the node's
   engine reads every row left *being read* (`collab::resume_pending`), one at a time.
2. **An agent woken by an outsider runs with every tool beyond read-only put to the owner.**
   `Judge.on_behalf_of` carries the person and their role through `decide_tool`; with
   `security.collaboration.agent_tools = ask` a rule that would fall through or classify becomes
   *ask*, and the fallthrough ceiling clamps to the read tier. `as_owner` runs the agent as the
   owner's own message would.
3. **A message that leaves the machine is redacted before it is signed** — on the host,
   `messaging::post_as_person` when the scope reaches a hosted member
   (`collab::scope_leaves_the_machine`); on a guest, the built-in redactor in
   `GuestSession::post`. Invitation labels pass the redactor too.
4. **Who may wake an agent** is the role's: `RespondPolicy::Members` answers a hosted member only
   when the role holds `MentionAgents`; a guest's mention wakes nobody.

---

## What a guest holds

`bisa-guest` is the crate a mobile client embeds whole: `bisa-core` + `bisa-collab` +
`bisa-security` + `nostr` + `serde` + `tokio`, and **no** store, engine, harness or node.
`GuestStore` keeps one host's replica at `<data_dir>/hosts/<host-pubkey>/` — `host.json` (the
card, the role, the state), `channels.json`, `members.json` (each row with its face by hash),
`conversations/<scope>.jsonl`, `seen.jsonl`, `read.json`, and four small records of its own:
`heard.json` (when the newest of each kind of the host's words was said), `unsent.json` (this
person's facts no relay has taken), `waiting.jsonl` (facts that arrived before their room was named,
the newest 512) and `births.json` (each room's `created_at`); the faces themselves live behind the
`FaceStore` port the embedder gives every session. `GuestSession` speaks: `join`, `channels`,
`dms`, `members`, `messages`, `post`, `react`, `retract`, `open_dm`, `mark_read`, `leave`,
`send_profile`, and `on_incoming` applies the host's words — from the host's seal only, a fact whose
coordinate names this host's workspace, in a scope the person reaches, whoever wrote it (the host
admitted its author before relaying it) — and answers what to say back (the profile on becoming a
member, the faces it lacks, a leave the host did not hear), which `Guests::route` sends. `Guests`
supervises every membership on a node, routes the pool's inbound stream by the seal's sender, and
retries what is unsent.

**The newest word stands.** A relay hands the host's words back in any order — after a restart,
every one it kept. Each carries the time it was said (the rumor's own), and the copy keeps when the
newest of each kind was said: the membership (*waiting*, *refused*, *welcome*, *removed* — two of
one second ordered so), the role, the rooms, the directory. An older word changes nothing; a
welcome speaks to all four, each part against its own mark, and never moves the day the person
joined; a word stamped more than a day ahead of this clock is dropped. The record is written
before its mark, so a stop between the two costs a word applied twice, never one lost.

**What the copy does when the wire does not.** A post, a reaction or a retraction is written into
the copy and noted in `unsent.json`; with no relay to take it the door answers `queued`, the
message reads `unsent`, and it is sent — oldest first — by the router's retry (every 15 s while
anything waits) and before the next thing said. A claim no relay took changes nothing: what stood
is put back, and a person's own workspace's code is refused before anything is written. A
membership this person left applies nothing the host says after; whatever it says but *removed* —
its answer to a leave — is answered with the leave again, at most once a minute. A membership that
is over (left, removed, refused) can be forgotten: `Guests::forget` closes its session and moves
the replica whole to `hosts-forgotten/<host-pubkey>.<secs>/`.

**What the copy repairs.** `host.json` and `read.json` (and the four records above) that do not
parse are moved aside beside themselves (`<name>.unreadable.<secs>`) and read as absent — so the
workspace can be joined again; a file that cannot be read at all stays an error. A line cut short
by a stop is ended before the next is written; the *seen* set is seeded from the logs at open; a
fact is shown once. A room that comes back with another birth — deleted on the host and made again
under its id — has its log moved to `conversations/<scope>.<secs>.gone`, so it starts empty here
as it does there; the same room, taken away and given back, keeps what it held.

**Clients.** The desktop's node runs the pool, the host's pump and the guest sessions in one
process (`crates/bisa-cli/src/net.rs::Pump`), lends them to the node as `CollabDoors`, and the
desktop draws them through `/hosts/…`. A mobile client is the guest crate, the relay pool and a
UI: it needs a keypair, the invite code, and the relays the code names; it does not need a
workspace, an engine, a harness or the node. The wire shapes it reads — `Hosted`, `HostedMessage`,
`Directory`, `Channel` — are `bisa-guest`'s and `bisa-core`'s, with JSON schemas in
`desktop/api-schema.json`.

---

## What is open

Said as it is, so nobody reads a promise into a gap:

- **The tool-ask path of an agent woken by an outsider.** `Judge.on_behalf_of` carries the person
  for the turn that was woken. It is not carried across an agent's hand-off to another agent, a
  later wake of the same session overwrites it, an answer the guard remembers is remembered for
  everyone, an adapter with no tool guard asks nothing, and the classifier's own prompt is not
  hardened against the message it reads. A security pass of its own.
- **What a role holds and no client offers.** A member's gate decision and an admin's channel are
  admitted at the host's ingest; `ManagePeople` is consulted by nothing. No screen or command on a
  person's own node offers any of the three — the matrix says so under itself, the guide in its
  roles table. Until a door exists they are the owner's to do.
- **A host that moves relays.** A welcome's card lists the host's relays and a guest reads the
  list from nothing after the join: a host that changes relays is found only through one the two
  still share.
- **A workspace whose key changed** keeps a second owner row in `members.json`.
- **No fact sync beyond the ledger.** A fact a relay dropped before a guest came back is not asked
  for again; the ledger says it was delivered. The first catch-up after a start still reads
  everything a relay kept — there is no durable cursor.
- **Nodes on different releases.** A control word with a field this build does not know is dropped
  whole (`deny_unknown_fields`).
- **Bounds.** `held.json` (but for its refused ids) and `invites.json` grow until the owner
  answers or withdraws; the backlog is read whole every round; the rooms a person reaches are read
  once a person on each pass of `reconcile`.
- **The direct transport** carries attachment bytes alone: a fact said over it is refused by the
  coordinate rule, and a guest's copy receives nothing over it.
- **Small.** Clearing a name never reaches a host (a profile with no label keeps the old one
  there); a pending invitation does not keep the channel it names from being deleted; an offline
  `leave` with the wire off is said only when the host next speaks to a node that is running.

---

## Invariants

| | Invariant | Held by |
|---|---|---|
| C1 | A hosted member's node writes only a human's acts: its own key, the human kinds, a channel when an admin; every other kind is refused by name | `store/ingest.rs` (role admission); `tests/it/studio.rs` (`cross_workspace_message_ingest`) |
| C2 | An agent of another node never writes here, whatever it carries: an attestation is admitted only from this node's owner | `store/ingest.rs`; `tests/it/studio.rs` |
| C3 | A person receives exactly what their role reaches, wrapped to them alone; a guest sees only the channels it is rostered on | `net/truth.rs::reaches_fact`, `net/host.rs::reachers_of`; `tests/it/host.rs` |
| C4 | An invite secret is stored hashed, claimed once, in constant time, and expires — once under any race: the invitations and the members have one writer | `store/invites.rs::claim_and_admit`; its tests (`two_claims_of_one_code_at_once_admit_one`, `an_invitation_made_while_a_claim_lands_leaves_the_code_spent`) and `tests/it/host.rs` |
| C5 | A message from outside reaches an agent — heard or read — only after the classifier's *safe*, or the owner's release; never once refused, and never once its author is no longer a member, whenever that happened | `engine/collab.rs`, `engine/conversation.rs::heard_tail`, `store/held.rs` (one writer of the held list, the refused ids), `store/ingest.rs` (held as it lands); `tests/it/collab.rs` (`a_held_message_is_in_no_transcript`, `a_refusal_stands_whatever_the_classifier_says_after`, `a_message_let_through_is_heard_once`, `a_message_being_read_when_the_node_stopped_is_read_when_it_starts`), `tests/it/conversation_edges.rs::a_release_hands_over_the_message_released`, `tests/it/guided.rs::a_held_message_in_the_goals_thread_is_not_in_a_design_wakes_brief`; the unit test `a_release_and_a_verdict_at_once_lose_neither` in `store/held.rs` |
| C6 | An agent woken by an outsider asks for every tool beyond read-only unless the owner said otherwise | `engine/security.rs`, `engine/inputs.rs`; `tests/it/collab.rs` |
| C7 | What leaves the machine is redacted before it is signed — the words and the chips they carry | `engine/messaging.rs` (`words_for`, `chips_for`), `guest/session.rs`; `tests/it/collab.rs::a_terminals_tail_is_redacted_before_it_leaves`; the guest's unit test `a_guest_joins_is_welcomed_posts_a_redacted_message_and_refuses_an_unreached_channel` in `crates/bisa-guest/src/session.rs` |
| C8 | The host is the authority: a guest applies only what the host's seal carried | `guest/session.rs::on_incoming`; its unit tests `a_former_members_words_reach_a_newcomer` (the same fact under another seal is dropped), `a_fact_of_another_workspace_is_not_this_hosts` and `a_refusal_and_a_removal_are_kept_in_words_and_a_reopen_finds_the_replica` (another key's welcome ignored) |
| C9 | A guest replica is apart from the node's own workspace: `hosts/` holds nothing the store reads | `guest/store.rs`, `guest/session.rs` (`HOSTS_DIR`); `crates/bisa-net/tests/it/host.rs::a_replica_of_a_host_is_nothing_the_nodes_own_store_reads` (a node that is also a guest, its own index rebuilt beside the replica) |
| C10 | A membership is unseated only by the host's word to a member — a removal — never by a refusal, nor by an older word handed back: a member claiming again claims nothing, a refusal a member hears is dropped, and a *waiting* or a refusal said before the welcome changes nothing whenever it arrives | `guest/session.rs::join`, `on_control`; its tests (`an_old_waiting_never_unseats_a_member`, `the_newest_word_stands_whatever_order_they_arrive_in`); the journey `crates/bisa-cli/tests/it/e2e/two_nodes_and_a_relay.rs` |

---

## Tests

`scripts/test module core member` (the matrix, reach), `store invites`, `store studio` (role
admission at ingest), `collab wrap` and `collab relays` (the envelope, the pool against an in-process
`LocalRelay`), `guest session` (a join and a first message against a fake host; the newest word standing in every order, an unsent post kept and sent, a leave said again, a membership forgotten), `guest store` (a torn line, a room made again, a record that does not read), `net host` — and the pump's unit tests — (what each person is told at start and until a relay takes it, a member's old words, the ledger's forgetting; reach
per role, admission `admit` and `ask`, a leave, a relay change live; a member's name and face
kept on their own row alone, a face that lies about its bytes or is over the cap not kept and the
name landing all the same — `a_person_says_who_they_are_for_themselves_alone_and_a_face_is_kept_only_when_it_is_one`;
C9 — `a_replica_of_a_host_is_nothing_the_nodes_own_store_reads`), `engine collab` (the
classifier's hold and release, a member removed while the verdict was pending, a release for
somebody who left, a held message in no transcript, the owner's word standing over a late verdict, what was left *being read* read at start, chips redacted), `engine conversation_edges` (a release hands over its message), `node collab` (the routes with
a fake pump), the journeys of `crates/bisa-cli/tests/it/e2e/two_nodes_and_a_relay.rs` — two nodes and
a relay on loopback: invited, joined, read by the classifier, removed; and the wire off until it
is turned on, said by the verb and the route alike, then on with no restart, the relays added,
tried and removed by their verbs, a node that knows no relay learning the host's from the code —
written as its `sync.relays` through the engine's settings door, so whoever listens hears the
setting move and the list of relays names it —, an invitation withdrawn, a role changed and the reach with it,
a guest who leaves — and the desktop's `peopleModel` (a key typed under *Admit by key* told which
of its three faults it has; a read that refused said where its answer goes), `inviteCodeModel`,
`relayHealthModel` (a relay's state in the catalog's words; `checkAbout` — a check's answer drawn
only under the address it was about; `wireMoved` — the one rule the panel, People and the footer
read the wire again on), `hostedModel` (`hostedScreen` — a skeleton until the memberships
answered, never *not a member* unchecked), `workspaceLoadModel` (`degradedReads` — the hosted
sections' failures their own list, taken back by the next read that answers) and
`gonePlacesModel` (`membershipsKnown` — a host's places given up only on memberships the node
answered).
