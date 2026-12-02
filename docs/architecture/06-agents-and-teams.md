# 06 — Agents and teams

An **agent** is a definition, not a process: a prompt bound to a harness, a model plan, skills and
MCP servers, with its own attested keypair so its work is signed as itself — and so is what the
platform says on an agent's behalf: a workflow's `notify` is its author's, a step's question the
Workflow Agent's, a nameless tool post the General Agent's; the owner's key signs only what the
person did. A **session** is one live run of a harness — evidence, never the unit of work. One
agent is the exception to the definition, and it is stated once, [below](#the-core-agents): the
Decision-Making Agent is a core agent with no prompt and no keypair of its own.

---

## The model

```rust
pub struct Agent {
    pub id: AgentId,                    // a slug; the id is the slug
    pub name: String,
    pub description: String,
    pub system_prompt: String,
    pub harness: HarnessId,
    pub models: ModelPlan,              // ordered candidates + a strategy + an effort
    pub skills: Vec<SkillId>,           // referenced, never copied
    pub mcp_servers: Vec<McpId>,        // referenced; local, never synced
    pub respond: RespondPolicy,         // OwnerOnly | Members
    pub enabled: bool,
    pub tags: Tags,
    pub origin: AgentOrigin,            // Local | Catalog { slug } | Core
    pub pubkey: PrincipalId,            // attested by the owner
    pub created_at: u64,
}

pub struct Team {
    pub id: TeamId,
    pub name: String,
    pub purpose: Option<String>,
    pub members: Vec<Assignee>,         // agents and humans
    pub enabled: bool,
    pub tags: Tags,
    pub origin: Origin,
    pub created_at: u64,
}
```

**The outward surfaces are two.** An agent reaches the outside world through the embedded browser
(ide/18) — pages the person can see, on the desktop — and through connectors (03 § Connectors) —
declared APIs called as an account this machine holds: read live by any session through
`call_connector`, written only by a workflow's `connector` step behind a gate. There is no OS-level automation of the
platform's own: a computer-use server, like any other capability the platform did not write, enters
only as an installed MCP server on an agent, mounted where the harness is judged and kept off the
observed ones by default (11 § MCP servers), so nothing acts on the machine that a rule did not see.

**An installed MCP server** is a registry entry (`mcp/<id>.json`, local, never synced) with one of
the protocol's three transports (`McpServerConfig`): a process over **stdio** (`command`, `args`,
`env`, `cwd`), **Streamable HTTP** (`url`, `headers` — MCP 2025-03-26 onwards) or the 2024-11-05
**HTTP+SSE** transport (`url`, `headers` — deprecated by the spec, still spoken). The registry
speaks both protocol eras: the *handshake era* (revisions 2024-11-05 through 2025-11-25:
`initialize` → `notifications/initialized` → `ping`) and the *discover era* (2026-07-28: stateless,
one `server/discover`). A **probe** (`bisa-mcp-probe`, `POST /mcp/probe`, `POST /mcp/{id}/probe`,
`bisa mcp probe`) dials a server over its transport, negotiates whichever era it speaks, and
reports who answered, the negotiated revision, its capabilities and tools — or the stage it
stopped at (spawn · initialize · ping · tools); the answer is the server's **health**, kept in the
engine's memory beside the entry and read with it. Every `env` and `headers` value is written once
and never read back: the wire and the terminal answer `••••••`, and an edit that sends the mask back
keeps the stored value.

**An edit is one write, of the fields it names.** `PATCH /agents/{id}` and `PATCH /teams/{id}`
check every field of the body before anything is written, then hand the engine an edit
(`directory::AgentEdit`, `TeamEdit`) that the store applies to the record **as it stands**, under
the roster's one writer (`update_agent_with`, `update_team_with`): two edits of different fields
both stand, whoever made them and however close together, and neither carries a field back as it
read it a moment before. The engine announces what the edit did to the enablement — the
transition, read from the record the store answered before and after, never from a read of its
own — in every channel the member is in (`membership.rs`). An edit that is refused changed
nothing, stood nobody down and told no room. What a body leaves out is kept; `photo`,
`description` and a team's `purpose` are taken away by `null`. Every surface keeps to it: the
command line sends a node the words it was given (`bisa agent edit` — a rename carries no switch),
the desktop's editor the fields that changed, its switches `enabled` alone; with no node the
command line writes the record itself, through an engine of its own for the one edit that must
be announced.

**One writer for the roster.** Creating, editing, enabling, attaching, detaching and removing an
agent or a team — and removing a skill or an MCP server — run one after the other
(`Workspace::roster_writer`): an edit that meets a removal finds the record gone, and an agent's
id is minted where nothing holds it. `state` is no agent's id — it is the folder the agents'
snapshots are kept in — and a new agent needs a prompt, which no edit may blank.

**A removal is finished, or it is asked again.** The store checks that nothing points at the
record, takes its index row, its tags and its snapshot, then the record itself, then — for an
agent — its key and its folder, and says `StoreEvent::DefinitionRemoved` once the record went;
the node carries it on the event stream as the record's snapshot frame with `removed: true`, and
every open list drops it. Stopped before the record, the agent is whole and the removal is asked
again; stopped after, the next removal finishes. The engine ends the turns the agent runs in
conversations first (`directory::remove_agent`); a direct channel with it stays as history. A
record that will not parse is removed by its id.

**A record that cannot be read costs that record.** The four lists leave it out and say so in the
log; asked for by itself it is `Unreadable`, by its file; a reference to it — a skill on an agent,
an agent on a team, an assignee of a goal, a project or a work item, a channel's roster — is
answered with that, never as *unknown*: one check stands behind every door that takes an assignee
(`Workspace::check_assignee`), and each keeps only its own sentence for a name that is not there.
A record the disk will not give — its permissions, a failing read — costs its row in the roster's
lists the same way, and is named among the workspace's problems
([08 — Persistence](08-persistence.md#a-list-tolerates-one-broken-file)).

**Teams have `enabled`**, because
[channels](05-channels.md) derive `general`'s membership from the enablement of *agents and teams*,
and because an agent could be stood down without being deleted and a team could not.

Disable semantics match an agent's exactly: a disabled team is out of the addressing directory, out
of every roster, and not expanded by the assignment union — but it is not deleted, keeps its
members, and comes back unchanged. Addressed all the same — a workflow's `notify` that names it —
it reaches nobody: not its members, and not the core agents that are in every room
(`Workspace::team_addressed`).

---

## The core agents

Three agents are the platform's own: always here, never removed, their names fixed. Two of them
**hold a record** — a key, a prompt, a conversation — and exist in every workspace from its first
open; `AgentId::CORE` names exactly those two. The third judges, and holds none.

| | General Agent | Workflow Agent | Decision-Making Agent |
|---|---|---|---|
| id | `general-agent` | `workflow-agent` | `decision-making-agent` (`AgentId::DECISION_MAKING`) — reserved: no agent record may take it |
| addressed as | `@General Agent` | `@Workflow Agent` | never — nothing messages it, assigns it or wakes it |
| reached by | a message, a mention, triage | a message, a mention, a capture, a failed step | a decision point's typed question, a `judge` step, the `decide` tool |
| definition | `library/core/general-agent.toml` | `library/core/workflow-agent.toml` | `library/core/decision-making-agent.toml` |
| does | triage, staffing, delegation: answers what nobody addressed, installs and assigns the staff a piece of work needs, hands the *shape* of the work to the Workflow Agent | design: reads a goal, asks at most one round, proposes a workflow from the closest template — the events it starts on, waits for and ends with, and its gateways, among its steps — validates it, and repairs a run that failed | judgement: which of an agent's models leads, who of a pool takes a work item, whether a tool call is harmful — always beside a rule that runs when it is off, unsure, or does not answer ([15](15-decision-making-agent.md)) |
| holds | a record: its key, its prompt, its conversations | the same | nothing per workspace — no key, no prompt, no row |
| origin | `AgentOrigin::Core` | `AgentOrigin::Core` | — |
| ensured by | `ensure_core_agents()` in `Workspace::open`, and nowhere else — made when missing, and at every open restated to the shipped definition's description, prompt and respond policy (`restate_core_agent`), its harness, plan, switch, photo, key, birth and attestation kept; a file that does not parse is left alone and named | the same call | nothing to ensure: compiled in, read by `decision_making_agent()` |
| set up | harness, model plan and the decision-making switch only; the name is fixed | the same | who answers for it and whether it is on: the `decisions.*` settings (Settings › Decision Settings › Decision Making); the name is fixed |
| removable · disableable | no · no | no · no | no · off until it is switched on |

**The rest of this section is about the two that hold a record.** Rooms, wakes, pickers, tool sets
and work queues are questions asked of agents that can be addressed; the Decision-Making Agent is in
none of them, and "a core agent" in a rule about any of them is the General Agent or the Workflow
Agent.

**Capabilities.** Both see the whole workspace. Their tool sets are the common set plus a shared
core set, and then one set each that the other never receives:

| Tool set | Tools |
|---|---|
| **Common** — every session | `list_connectors`, `call_connector` (a read through an installed connector — the operation's host policy, deadline, cap and circuit, the answer redacted and screened as content from outside; a write is refused: it is a `connector` step behind a gate), `get_goal` (refused by name in a workspace run's work item, which has no goal — *orient with `get_run`*), `ask_human`, `await_human`, `ask_human_and_wait`, `add_note`, `spawn_sub_goal`, `emit_signal`, `post_message`, `recall_store`, `recall_get`, `recall_list`, `note_read`, `skill_read` (an installed skill's body, or one of its reference sections by slug or title — [§ Skills](#skills)), `note_append`, `note_write`, `review_notes_list`, `review_note_resolve`, `create_project`, `decide` (typed questions to the Decision-Making Agent, refused in a sentence unless it is switched on for the session's agent — [15](15-decision-making-agent.md)), and the twenty-one browser tools (ide/18) — `browser_open`, `browser_tabs`, `browser_close`, `browser_snapshot`, `browser_read`, `browser_find`, `browser_click`, `browser_fill`, `browser_type`, `browser_press`, `browser_select`, `browser_hover`, `browser_scroll`, `browser_back`, `browser_forward`, `browser_reload`, `browser_wait`, `browser_console`, `browser_eval`, `browser_screenshot`, `browser_emulate`, `browser_serve` — the seven drawing tools ([19](19-drawings.md)) — `drawing_list`, `drawing_read`, `drawing_create`, `drawing_draw`, `drawing_mermaid`, `drawing_erase`, `drawing_snapshot` — and the five mobile development tools (ide/19), on every menu and answered only where mobile development is on — `mobile_development_status`, `mobile_development_devices`, `mobile_development_boot`, `mobile_development_screenshot`, `mobile_development_appearance` |
| **Work item** — a session running an `agent` step | `get_run` (the run the item belongs to — its workflow, inputs, steps, work items, journal, budget, and whose goal it is: `null` for a workspace run; the session orients with it, then with `get_goal` when the run is a goal's), `yield_result`, `report_progress` |
| **Conversation** — a conversation's turn | `pr_reviews_list`, `pr_review_submit`, `pr_thread_reply`, `pr_thread_resolve` — the pull request of the checkout the conversation runs in, a workstream's or a project's primary; off a checkout they refuse |
| **Goal** — a session designing a goal's workflow, and the Workflow Agent's turn in a goal's thread (launched knowing the goal) | `revise_statement`, `propose_workflow`, `amend_workflow` |
| **The General Agent and the Workflow Agent** | `workspace_overview`, `list_staff`, `list_catalog` |
| **General Agent only** | `install_catalog_entry`, `assign`, `capture_goal` — work that recurs or waits for something (*every Monday…*, *whenever someone posts in #support…*) captured as a standing goal in the workspace's default mode: the Workflow Agent designs its workflow with the start event the statement names, and the goal listens once the design is adopted ([03 — Workflows](03-workflows.md#listening)) |
| **Workflow Agent only** | `list_workflow_templates`, `get_workflow` (an installed workflow by id, a template by slug, or — named none, in a conversation about a workflow — that workflow with its validation problems), `validate_workflow`, `save_workflow` — the one write to a library workflow: from the conversation about it, and to that workflow alone (`intake::conversation_workflow`), whole, at the revision it read; refused with its problems, refused as moved when the person saved meanwhile; announced as the agent's hand (`WorkflowChanged { designed: true }`), which the designer beside the conversation and the Inbox hear |

A project an agent makes with `create_project` is a git repository like any other the platform makes,
and gets its identity the same way: it inherits the person's global git config, and — only
when nothing resolves there — the person is asked through `committer.needed`, wherever they are. The
agent's own settlement commit still needs that answer; refused for want of one, it is kept uncommitted
and made by the engine the moment who commits is set.

There is no removal tool and no self-edit tool, and neither agent can adopt a workflow, decide a
gate, start a run or turn a workflow on: **an agent proposes; a person adopts** — and a person
arms what listens, save the starts an auto goal's adoption may arm on its own (a schedule, a
signal, a run's end, a platform topic, a message). The engine re-checks the caller on
every core-only op, because the intake socket is a path on disk.

**They are in every room and in no work queue.** Both participate in every team and every channel,
and neither is a candidate for an unassigned `agent` step. Those are two different questions asked
of the same data, and the split runs along one line: `principals()` — who may be addressed —
includes them; `workers()` — who may be *given* the work — excludes them, because they guide,
design and delegate, and an agent that could win the routing race for an implementation step would
be doing the one thing its role forbids. A step whose own `assignee` names one still reaches it: the
exclusion cancels *implicit* membership, never a request somebody typed.

**They are offered in no picker**, and kept in the resolution set so `@General Agent` and
`@Workflow Agent` still work — in a goal thread and in a channel. That is safe only because triage
means you no longer have to reach for the first, and an auto or guided capture wakes the second on its own.
**A conversation about a checkout is the Workflow Agent's one exception**: it designs workflows and
shapes goals, and a project or a workstream has neither, so there it is neither offered nor resolved,
and the engine's `dispatch` never wakes it — mentioned or named as the project's default
(`ConversationOrigin::reaches_workflow_agent`, [13 — Conversations](13-conversations.md),
[ide/09](ide/09-agents-in-the-ide.md)). A conversation about a goal, a workflow, the workspace or the
node keeps it.

**The Workflow Agent staffs its steps from who is here — or from who carries the goal.** Its design
and repair wakes carry the **staff roster** (`staff.rs`: every installed and enabled agent that is not
a core agent, with its harness, skills and teams; every enabled team with its members) rendered under
a `STAFF` heading. A goal that names agents or teams to carry it — its assignees, picked in the New
Goal dialog's *Who carries it*, `--assignee` or the goal's *Assignees* — narrows it to those
(`StaffRoster::for_goal` over `Workspace::staff_scope`): each named team and every enabled member of
it, so a step names a team whole or one of its members, and each named agent; people are left out,
they decide gates. A goal that names none inherits its nearest ancestor's pick, and with none on the
chain the roster is the whole enabled staff, as before. A named agent since disabled, or a team
stood down, drops out; when nobody named is left, `STAFF` says so and asks for nobody else (I63) —
beside the `GOAL`, `CONNECTORS` and `TEMPLATES` blocks read from the record once per wake — and
`list_staff` returns the same for a chat wake — the goal's roster when the session serves a goal (the
MCP server passes the session's goal; the answer's `scoped` says which roster it is). When this machine develops for mobile
([ide/19](ide/19-mobile-development.md)), the `GOAL` block gains one line — *Mobile: iOS and
Android · Flutter 3.24 — mobile_development_devices lists the simulators, emulators and phones here* — a fact
from the last toolchain examination, never a probe and never a rule: the designer stays universal,
and a mobile goal reaches the Mobile Developer through its staff line, which names Flutter, iOS,
Android and the stores. The directive says every `agent`
step names an assignee from that list — `{ "agent": id }`, or `{ "team": id }` when the work needs
several members' skills — never a core agent, and, when nobody fits, the closest with a word about
it, or an input of kind `assignee` for the person to fill; it cannot install. The rule is enforced at
the agent's door, not in core validation: `validate_workflow` reports `unstaffed_step` and
`unknown_assignee` — against the goal's roster in a session that serves a goal, so an installed agent
the goal does not name is *not among the agents and teams that carry this goal* — and
`propose_workflow` and `amend_workflow` refuse an unstaffed agent step while staff exists, and one
that names somebody off the goal's roster — a hand-drawn design keeps the placement fallback (the goal's assignees, then the
routing race), and an empty roster refuses nothing. A wake also **speaks in the goal's thread** as
the Workflow Agent — a greeting, its question, the proposal, a stall — and every move is a
`Guidance` fact ([03 — Workflows](03-workflows.md#the-goal-and-its-status)).

## Sessions and presence

A session is one live run of a harness; what it is *doing* is **presence**, folded once in the
engine (`presence.rs`) and served as `GET /sessions`. Adapters map their wire into
`SessionEvent`s and never decide anything; the engine folds those into one `SessionState` —
`starting · idle · thinking · running { tool } · waiting { on } · done · aborted · failed · parked`
— per `LiveRunId`, with the harness, the model, the effort it runs at, the agent definition, the session id, the work
item, the goal, the run (`SessionMeta.run` — how the roster names a workspace run's worker, which no
goal holds, and links its run's page), the workstream, the project, **where it stands on disk**
(`cwd` — the checkout, or the scratch folder a design wake or an ask runs in), **why it exists**
(`origin`, a typed `SessionOrigin` in the core: a run's `step` by id and name and whether this
session *resumed* an item a restart cut short; the Workflow Agent's `design` with its phase,
*design* or *repair*; a `turn` of a conversation with its scope — the string `agent_thinking`
spells, so a screen can pair the two — and the person on another node who woke it; a `terminal`;
an `ask` with its purpose — the classifier, a decision at its point, a commit or a pull-request
message), the accumulated cost and the
**sub-agents** the
harness spawned (`SubagentStarted`, the `Nested` events under it, `SubagentEnded`). A
`SessionState` frame goes out on a change — never per token — and a finished session stays in the
roster for `retain_ended_secs` (60) before `SessionGone`; a parked one is resumable and stays. The
registry keeps its four control statuses; presence is what a person reads. The origin is said at
registration and said again — a bumped revision — when it changes: a chat's *woken by* on every
wake, a design wake's phase on a follow-up (`Presence::origin`).

A session is one of five **kinds** (`SessionKind` — the store's word, on the roster as `kind`):
`worker`, a step's work item; `guided`, the Workflow Agent's design or repair wake; `conversation`,
a turn of a conversation, naming it (`conversation`) — a conversation about a note or a drawing is
one of these, there is no kind of its own; `terminal`, a harness
a person opened in a terminal, reporting through its hooks; `ask`, **one bounded question to a
model and nothing else** (`ask.rs`) — the classifier reading a command, the Decision-Making Agent
judging a point, a commit or a pull-request message suggested — a row of the roster while it
runs, with its purpose, its harness, its model and its pid, stoppable from its row like any other
(a stopped ask answers *no verdict*, *no judgement* or a failed suggestion, never a guess), and
never a row of the sessions index: it runs at the read tier in a scratch folder under a deadline,
so a crash's orphan can hurt no checkout ([08 — Persistence](08-persistence.md)). **Every session
the engine drives is a row**, and every row knows its harness child: the broadcaster replays a
`ProcessStarted` announced before anybody listened, so a worker's, a design wake's, a chat turn's
and an ask's pid are on the row and the record, what the resources overlay attributes a process
by and what a restart terminates. Presence carries every kind; which are
drawn where is the reader's rule — the IDE's rail draws work sessions and terminals, and a
conversation's turn is shown, followed and stopped on its conversation
([13 — Conversations](13-conversations.md#the-rail-draws-work-sessions-and-terminals)); the
desktop's footer lists every harness process the engine drives — a design wake and an ask among
them, having no checkout to be found by — each saying who it is, what for, where and since when
([ide/09](ide/09-agents-in-the-ide.md)).

**A stop ends the harness, and says so only once it has.** Every harness the engine spawns leads a
**process group of its own** (`bisa_harness::proc`), and a stop is two-phased everywhere: the cancel
the harness understands — Claude Code's kill, an ACP `session/cancel`, pi's `abort` — then `SIGTERM`
to the whole group, a grace (three seconds) to leave, then `SIGKILL`; a let-go is EOF, five seconds,
then the same. So no command a tool was running, no injected MCP server and no dev server outlives
the stop, and an ACP, pi or omp session is ended rather than only asked. The engine, for its part,
keeps every row told to stop in a ledger until its driver has torn the session down — the process
gone — and a verb that stops sessions (`ending.rs`: a goal's stop, restart, close, retirement; a
run's; the roster's *Terminate*; the engine's own stop) **waits for that** before it answers: until
nothing of the scope stands, or its deadline (`stop_deadline_ms`, five seconds) passes, when what
still has a process of ours is terminated by the engine itself and said — `Ended { sessions,
terminated, still_live, children }` on every answer, worded on the desktop. A row that reads
*aborted* has no harness behind it, whatever the session was doing; a record that still names a pid
is a process that outlived its driver, ended at the next boot if nothing else does.

**A session that is stopped while it waits is released**, and one stopped while it starts never
runs. A worker or a design wake at a permission, a question or a gate is blocked on the Inbox's
answer; a stop or a cancelled step (`cancel_work`, a divert, an amendment) withdraws every gate the
session opened (`GateEntry.session`, `Gates::pending_for_session`) — a worker's own question
(`ask_human`) among them: its gate is bound to the session that asked, and whatever its work item
asked through no session goes with the item (`Gates::pending_for_work_item`, from
`executor::cancel_item`). The goal's own question, the designer's, is bound to no session and
outlives its wake. Each withdrawal journals a `withdrawn` fact on
the home, and answers the harness a refusal in words (`GateResolution.withdrawn`;
`inputs::WITHDRAWN`) that is **never remembered as the person's *no*** — the guard's record of a
person's decision is not written for it — so the driver's next pass sees the stop and the harness is
aborted. Every driver's row stands before its harness is launched and reads the stop wherever it
waits — the pause, the placement, the permit, the judgement, the launch, the first prompt — so a
stop that lands while a harness starts finds a row to end and a driver to tell, and a session that
did start is aborted before it says a word. A driver that leaves by an early return or a panic ends
its row and its record (`sessions::Driven`, *the session's driver went away*), so no row is left in
*starting*; a parked row loses its pid and leaves the roster after the retention; a chat turn has
the workers' wall clock (`default_wall_clock_secs`); a step a restart cut short three times fails on
the fourth (`MAX_INTERRUPTIONS`, *interrupted too often*) rather than resuming on every boot. **A
goal's stop stops the goals it spawned, and its close or deletion closes them**, recursively
(`GoalOrigin::Spawned`; a run of the workspace's children by `GoalOrigin::Run`) — a stopped turn of a
thread is aborted, not let finish.

**A harness that stops for a person raises an `InputRequested`** — a permission, a question, a
sign-in — and blocks until the engine calls `HarnessSession::answer` (capability `INPUT_REQUESTS`).
One answerer (`inputs.rs`) decides for every driver: a permission inside the step's tier ceiling —
in an auto goal a `write` step's reads as `exec` (`goals.auto.ceiling`), so an ordinary command is
inside it — is allowed at once; anything else on a goal or a workspace run becomes an escalation gate homed on it,
in the Inbox — the goal's row, or the workspace run's workflow's — the session's presence says
*waiting* first, then the gate opens — and the decision goes back as `Allow`, `Deny { reason }` or
`Text`; a workspace run is attended, so above the ceiling it always asks a person; a refusal is an answer the agent hears, not an abort. Claude Code speaks this
through its control protocol (`--permission-prompt-tool stdio`, `control_request` /
`control_response`), and `AskUserQuestion` arrives as a question; ACP forwards
`session/request_permission` — a call known by its id, so a request that names the id and nothing
else is judged as the call that was announced ([crates/adapters](crates/adapters.md)); A2A maps
`input-required` and `auth-required`. A conversation's turn about a checkout has no goal and asks
**in the conversation** ([ide/20](ide/20-reviewing-agent-changes.md#the-asks-desk)); a turn outside
any goal and any checkout — about a workflow, the workspace or the node — has nobody to escalate to
and is refused ([feature status](../feature-status.md)).

---

## Addressing

One question, one predicate, seven surfaces: the `@` autocomplete, the address tray, the channel
roster picker, the new-DM dialog, the assignee picker, an agent card's Message button, and the
command palette. One component draws the row, one function decides a match.

```mermaid
graph TB
    dir["<b>The addressing directory</b><br/>every enabled agent + every human member"]
    dir --> pick["Pickers<br/><i>what you are offered</i>"]
    dir --> res["Resolution<br/><i>what a token becomes</i>"]

    core["General Agent · Workflow Agent"] -.->|"<b>out</b> of every picker"| pick
    core -->|"<b>in</b> resolution"| res
    dis["A disabled agent"] -.->|"out"| pick
    dis -.->|"<b>out</b>"| res

    style dir fill:#ddf4ff,stroke:#0969da
```

The two special cases run in **opposite directions**, and each has a reason:

- **A core agent** is hidden from pickers and kept resolvable. An entry absent from the directory
  produces no token at all, so `@Workflow Agent` would stop working.
- **A disabled agent** is removed from the directory entirely. Hiding it from a picker while leaving
  its name resolvable is worse than either: the message carries a `p` tag nothing will answer *and*,
  because it addressed somebody, triage does not answer either. The message reaches nobody, with no
  error.

**An unknown mention token is refused, never dropped.** A selection that quietly resolves to nothing
is an address the human believes they gave.

**A key gets the check an id gets.** A mention may be a 64-hex key, and a key is taken only when it
is the owner's, a member's or an enabled agent's: a disabled agent named by its key is refused in
the words its id is refused in, and a key that is nobody's here is refused as that
(`check_key_is_addressable`). An agent another node of this workspace told of — a row in the index
with no record here — is addressed while its row says enabled.

**Unknown is not uninstalled.** A picker marks an agent whose harness this machine lacks, and marks
nothing at all while the answer is still in flight or the read failed. A fact about *this machine*
is never a reason to withhold the agent — a collaborator's node may have the harness.

**Who wakes whom.** A human's message wakes a core agent when it names nobody — the default agent,
`agents.default`, or the general agent when it cannot be reached; in a conversation about a
workflow, the Workflow Agent before either, as the room's own (`ScopeFacts::owner_agent`,
[13 § Origins](13-conversations.md#origins--placement-frame-reach)), and no triage is asked there. Where two or more agents may
answer and the Decision-Making Agent is on for the workspace or for the default agent, triage puts it a
`choice` over who should — asked off the dispatch path, so a slow judgement never holds up the
message — and falls to the default agent when it is unsure, fails, or is off
([15](15-decision-making-agent.md#the-decision-points)). A message from the General Agent wakes
each agent it names, once — the Workflow Agent included, which is how the General Agent hands the
shape of the work to `@Workflow Agent` — whatever their respond policy: its hand-off carries the
owner's authority (`may_respond`). The Workflow Agent hands off to nobody: no respond policy admits
its post, and it never wakes the General Agent. No other agent's message wakes anybody, and nobody
wakes itself, so a chain stops at two hops (`the_general_agents_post_wakes_each_agent_it_names_once`,
`the_workflow_agent_hands_off_to_nobody`, `a_three_hop_chain_stops`).

---

## Assignment

One union, two filters. Nothing re-implements it.

```
assignee(agent step) ─── set? it wins alone
        │
        ├── else ──▶ assignees(goal) ∪ assignees(the item's project) ∪ ancestors
        │             (a workspace run has no goal: the project's alone, else the routing race)
        │
        ├── workers()   = agents, enabled, harness resolvable, minus the General and Workflow Agents
        └── approvers() = humans, plus teams expanded to their humans
```

Naming somebody on a step is a decision, not a suggestion the goal's assignment gets to widen. Where
the eligible pool has two members or more and the Decision-Making Agent is on — the workspace's switch, the
run's workflow's, or any pool member's own — `assign::choose` puts it a `choice` over the pool by
each agent's own description before the lot (`assign::pick`) ever runs; unsure, off, or a pick
outside the pool falls straight to the lot ([15](15-decision-making-agent.md#the-decision-points)). Teams
expand one level. Any walk over a user-editable parent link — a goal's `origin.parent` — carries a
visited set, because a goal can end up its own ancestor and an unbounded loop inside a gate check
would be a very bad place for one.

---

## Context injection

What a session receives, and — the part that matters — **how it differs by placement**.

```mermaid
graph TB
    launch["Session launch"] --> what{"What is this<br/>session for?"}
    what -->|"an agent step"| goalctx["<b>Step context</b>"]
    what -->|"a conversation turn<br/>elsewhere"| chatctx["<b>Conversation context</b>"]
    what -->|"a conversation turn<br/>about a checkout"| projctx["<b>Project context</b>"]
    what -->|"a guided wake"| designctx["<b>Design context</b>"]

    goalctx --> common["<b>Always</b><br/>the agent's role (its system prompt), first · skills — native files in the platform's own folder for Claude Code, an appendix elsewhere: the body and an index of its reference sections where the harness mounts the platform's servers, the whole text where it cannot · MCP servers — the platform's own, and the agent's installed ones where the harness is judged (11)<br/>model plan · signing keys · tool tier<br/>placement, and what kind of directory it is<br/>the embedded browser, never the machine's — out of sight in an auto goal (ide/18)<br/>the UI/UX Design skill, where the workspace holds every agent to it (design.agents)"]
    chatctx --> common
    projctx --> common
    designctx --> common
```

| | Agent step (a work item) | Guided wake (the Workflow Agent) | Conversation turn about a checkout (a workstream or a project) | Conversation turn about a goal, a workflow, the workspace or the node |
|---|---|---|---|---|
| goal statement | ✅ on a goal's run (`framing::goal_note`); none in a workspace run | ✅ | — | — |
| the agent's role — its system prompt, opening the first prompt (`framing::role_block`; a step with no agent has none) | ✅ | — (the directive is the role) | ✅ | ✅ |
| the step's instructions, rendered | ✅ | — | — | — |
| the result protocol, and the step's `output_schema` when it has one | ✅ | — | — | — |
| the unattended line — decide with defaults, say the assumptions, ask only for what a person alone holds (`executor::UNATTENDED_APPENDIX`) | ✅ on an auto goal | — (the design directive says it) | — | — |
| the design or repair directive | — | ✅ | — | — |
| the staff roster — enabled agents and teams, or the goal's own when it names any, and how to name them | — | ✅ (`STAFF`; `list_staff` for a conversation turn) | — | — |
| project name, root, vcs | when the step names one | — | ✅ | — |
| **attached goals** | — | — | ✅ **named, 0..n** | — |
| the goal's documents — the files the person gave it as context, by the folder's absolute path and each name (`documents::note`; `get_goal` lists each with its path, type and size) | ✅ when the goal has any | ✅ when the goal has any | — | — |
| the conversation transcript — its last fifty messages, oldest first; the harness holds the rest as its own context ([13 § Memory](13-conversations.md#memory)) | — | — | ✅ (it *is* the memory) | ✅ (it *is* the memory) |
| placement | a project's workstream — the step's project or the goal's only one — or `goals/<id>/scratch/` when the goal has none; in a workspace run the project the step names, else `workflows/runs/<id>/scratch/` | `goals/<id>/scratch/` | the workstream's checkout — the project tree for the primary, the primary for a project origin | `agents/<id>/scratch/` |
| tool tier | the step's `tier_ceiling` — a `write` step's read as `exec` in an auto goal (`goals.auto.ceiling`); above it, a person in a guided or manual goal or a workspace run, the classifier in an auto one ([11](11-security.md#the-guards-evaluation-order)) | `Exec` | the conversation's **mode** — manual `Write`, auto `Exec`, plan `Read`; above it the person is asked in the conversation itself ([ide/20](ide/20-reviewing-agent-changes.md#modes)) | `Exec` |

### The project prompt says what it does not have

An agent working in a project with no step must not infer that a workflow is judging it somewhere it
cannot see. The prompt states the absence:

> You are working in the project **web-app** at `~/.bisa/projects/web-app/tree`. It is a git
> repository on branch `main`.
>
> This project is attached to 2 goals: **Dark mode**, **SSO rollout**. You are not running a work
> item for any of them, so no workflow step is judging this session and no result is owed here. Do
> what was asked, and use `ask_human` when the request is ambiguous rather than choosing for the
> person.

And when there are none:

> This project is not attached to any goal.

### The session is told what kind of directory it is in

Two placements are workstreams, committed when the step settles. Three are scratch folders that
nothing ever commits and that are not repositories — a goal's, a workspace run's and an agent's. A prompt that gets a session to the right directory and
then says nothing about it produces an agent that assumes the version control it needs is there and
runs `git init` when it is not — leaving the work in a folder no Projects panel can show.

So every first prompt names the directory and says what it is for, and `create_project` is in the
**common** tool set so that "put it in a project" is an action any session can take rather than
advice it cannot follow.

---

## Model plans and failover

An agent carries a `ModelPlan` — an ordered list plus a strategy (`fallback`, `weighted`,
`round_robin`, `least_busy`, `auto_route`) — rather than a single model. An empty plan is the honest
way to say "whatever the harness runs by default".

**`auto_route` lets the Decision-Making Agent lead.** Each model in the plan may carry a `suited_for`
sentence — what it is the right one for; the Decision-Making Agent reads the task and picks among the
plan's ready models by those sentences, and its pick leads the order the same way a hard step
`model` pin does, only softer: a plan with fewer than two ready models is not a question, and with no
sure pick the plan's own order stands. It is [15 — The Decision-Making Agent](15-decision-making-agent.md#the-decision-points).

A quota wall arrives as a **typed** `ModelUnavailable`, classified once at the adapter boundary and
never re-read as prose above it. The engine keeps a health ledger keyed on `(harness, model)` —
never on the model alone, because "this model is rate-limited" is only ever true of *this harness's*
account and credentials.

`ModelPlan::order` is a pure function of `(plan, health, rotation, lead)` — no clock, no RNG, no
registry — which is what makes the five strategies exhaustively testable; `lead` is read by
`auto_route` alone, and only when it names a ready model of the plan. All models cooling still yields the
whole list rather than nothing, because a cooldown is a *guess*, and returning nothing would turn
"everything is briefly throttled" back into "this step failed" — the exact failure the taxonomy
exists to remove.

The launch walk is two-dimensional and the dimensions are walked for different reasons: a harness
that probes unavailable is abandoned entirely; a model that says no moves to the next model on the
*same* harness; any other launch error fails the step.

**How the model reaches the harness** is the adapter's: a flag for the CLIs that take one
(`--model`, `-m`), and for an agent that speaks ACP — a generic target, GitHub Copilot CLI, Grok
Build, Gemini CLI — the session's own config option of category `model`, set before the first
prompt and before the effort (Gemini CLI still speaks the draft before config options: its
session lists `models`, and is set with `session/set_model`); for Muse Code the `modelId` of
`session/start`, checked against the host's own `model/list` first, so a model the sign-in does
not list ends the launch before any session file is written. **A session is never recorded on a model it is not running**: an ACP session
that chooses its model among ones that do not include the model asked, or that refuses it when it
is set, ends `ModelUnavailable` before any prompt — *a model that says no* — and the walk moves to
the plan's next. A session that offers no model option cannot be told; it runs the agent's own
default, as it always did ([crates/adapters](crates/adapters.md)).

**Which harnesses are walked** is one rule, read once the item is taken
(`executor::harnesses_for`): the ones the step named — the author's word, whoever takes the item;
else the harness of the agent that took it, since **an agent runs on its own harness** — it is
what made the agent a candidate, `workers()` offering work only to one whose harness is there;
else the platform's default (`DEFAULT_HARNESS`, Claude Code). The item says where it ran
(`harness_candidates`), so a session resumed after a restart runs where the first one did.

**What ships.** Every agent the platform ships — the two core agents that hold a record and the
catalog's thirty-two — carries one plan: `claude-opus-5-5[1m]`, then `claude-sonnet-5-5[1m]`,
`fallback`. Both are Claude Code's ids for Opus 5.5 and Sonnet 5.5 with the one-million-token
window ([models overview](https://platform.claude.com/docs/en/about-claude/models/overview),
[Claude Code — model configuration](https://code.claude.com/docs/en/model-config), read
2026-09-29); a test in `bisa-store` holds all thirty-four to it. A workspace keeps the plans its
agents already have: a core agent is made when it is missing and keeps its harness, its plan and
its switch at every open — only its shipped words are restated (`restate_core_agent`) — and
nothing is migrated.

---

## Effort

**Effort** is how hard a model works on a task: `minimal` · `low` · `medium` · `high` · `xhigh` ·
`max` (`Effort`, ordered, in `crates/bisa-core/src/effort.rs`). What somebody *asks for* is an
`EffortChoice`: one of the six, or `auto`. Thinking switched off is not an effort and has no word.
One vocabulary serves every harness; each adapter translates a level into its own flag, variant or
command ([crates/adapters](crates/adapters.md)).

**Who decides** — the first that is set:

| | Carried by |
|---|---|
| 1. the step | an `agent` step's `effort` ([03](03-workflows.md)), copied onto its work item (`WorkItemSpec.effort`) |
| 2. the model | `ModelChoice.effort` — that model's own, in the plan |
| 3. the agent | `ModelPlan.effort` — the plan's, for every model that names none |
| 4. the setting | `agents.effort` — project, then workspace; `high` |

The agent's effort lives in its plan, so every door that carries a plan carries it: the agent
editor, `PATCH /agents`, the setup gate's fix, kind 33403, and the four launch sites. It is also
why a core agent's effort may be edited: the plan is one of the three things that may. The agents
the platform ships name none, so the setting is one dial for all of them.

`resolve(step, model, plan, setting)` is a pure function and answers `Level(effort)` or
`Auto { fallback }` — the fallback being the next level further down the chain that is a level,
and `high` when there is none.

**`auto` asks the Decision-Making Agent** — decision point `model.effort`, selected explicitly
([15](15-decision-making-agent.md#the-decision-points)). It is asked **once for a launch walk**,
beside the route and under the same deadline (`decider::walk`), and only when an attempt of the
walk could resolve to `auto`. The two are asked together, so the question is about the model the
plan leads with before anybody routed it — a step's pinned model when there is one — and every
attempt fits the answer to its own model. Unsure, failed, or an answer naming a level nobody
offered: the fallback runs. A conversation's relaunch after a model wall carries both answers
with it, so neither is asked twice.

**The level is fitted per attempt.** The walk sets the model, then resolves that model's effort and
fits it to what `(harness, model)` takes — `HarnessAdapter::efforts(model)`, synchronous, spawning
nothing: the level itself, else the nearest below, else the lowest above (`Effort::clamp_to`). A
model wall moves to the next model with the same judged level, fitted again. **An empty list is
nothing sent**: a harness without the control (`HarnessCaps::EFFORT` unset), or a model that takes
none, runs at the harness's own default and its session says no effort. An ACP agent says what it
takes only once a session is open, so before then every level may be asked for and the adapter
fits it among what the session advertises — as pi fits a level to its model.

| Harness | How the level is passed | Levels |
|---|---|---|
| Claude Code | `--effort <level>`, at launch and on every revival — the flag does not persist ([CLI reference](https://code.claude.com/docs/en/cli-reference)) | by model ([model configuration](https://code.claude.com/docs/en/model-config)): `low`–`max` with `xhigh` on Fable, Opus 4.7 and later, Sonnet 5 and later; without `xhigh` on Opus 4.6 and Sonnet 4.6 and on an id the adapter does not know; none on Haiku |
| Codex | `-c model_reasoning_effort="<level>"`, every turn ([config reference](https://learn.chatgpt.com/docs/config-file/config-reference)) | `low` `medium` `high` — Codex lists no models, so only the levels every model takes |
| OpenCode | OpenCode 1: `--variant <name>`, every turn ([CLI](https://opencode.ai/docs/cli/), [models](https://opencode.ai/docs/models/)); OpenCode 2: the session's `thought_level` config option, as every ACP harness ([ACP](https://opencode.ai/v2/docs/cli/acp/), read 2026-10-13) | OpenCode 1, by the id's provider prefix: `anthropic/` `high` `max` · `openai/` `minimal`–`xhigh` · `google/` `low` `high` · none otherwise; OpenCode 2, all six, held to what the session offers |
| pi | `--thinking <level>` ([pi-mono](https://github.com/badlogic/pi-mono), the coding agent's CLI reference) | all six; pi fits the level to the model |
| Oh My Pi | the `set_thinking_level` command, written before the first prompt — no flag is documented ([oh-my-pi](https://github.com/can1357/oh-my-pi), its RPC reference) | all six |
| ACP | `session/set_config_option` on the option whose category is `thought_level` ([session config options](https://agentclientprotocol.com/protocol/session-config-options)) — after the model, when the session chooses one: the levels fitted are the ones the model's own answer offers | all six may be asked for; the adapter fits the level among what the session advertises |
| GitHub Copilot CLI | as ACP — reasoning effort is a session config option of its ACP server ([changelog](https://github.com/github/copilot-cli/blob/main/changelog.md)); no `--effort` word is passed | `low`–`max` on a `claude-*` model, `low`–`xhigh` on any other and on none — *`max` is the highest-depth tier for Anthropic models* ([CLI reference](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference)) |
| Grok Build | as ACP — the session's `reasoning_effort` option ([agent mode](https://github.com/xai-org/grok-build/blob/main/crates/codegen/xai-grok-pager/docs/user-guide/15-agent-mode.md)) | `minimal`–`xhigh`; a model that takes none advertises none, and is sent none |
| Muse Code | `turn/start`'s `reasoningEffort`, every turn ([the Muse Session Protocol](https://meta-models.github.io/muse-code-sdk/1.4/), [configuration](https://dev.meta.ai/docs/muse-code/configuration)) | `minimal`–`max`, held to the model's `variants` from `model/list`; Muse's `none` and `ultra` are never sent |
| Gemini CLI | nothing — its ACP session offers no `thought_level` option and the CLI documents no control for how hard a model works ([ACP mode](https://geminicli.com/docs/cli/acp-mode), [CLI reference](https://geminicli.com/docs/cli/cli-reference)) | none |
| Goose, Cursor Agent, A2A, a custom harness | nothing — none documents a control | none |

Every page was read on 2026-09-29, Copilot CLI's and Grok Build's on 2026-09-30, Gemini CLI's on 2026-10-05, Muse Code's on 2026-10-19. A harness refusing a level would fail the launch as any other
launch error does, which is why the lists for a model the platform does not know are the
conservative ones.

**What a session keeps.** A session's effort is chosen when it launches. A conversation's later
turns reuse the live session and its effort; a session parked after its idle time is never
revived — the next turn, or the Workflow Agent's next wake, launches afresh and decides again
(the adapters' `attach` and the `ResumeToken` a session row keeps are each harness's own to
resume a session on its side; the engine calls none of them). After a node restart nothing of a
judged level is kept, and the next launch asks again. A harness a person opens in a terminal is theirs
([ide/06](ide/06-terminals.md)): the platform passes it no model and no effort.

The session the Decision-Making Agent itself runs in never resolves `auto`: it takes
`decisions.harness.effort`, and the security classifier `security.classifier.effort`.

---

## Skills

**A skill is a procedure; the system prompt is the role.** The prompt says who an agent is and what
it refuses to do; a skill is the checklist it works through for one kind of thing. That split is what
lets twenty agents share one code-review checklist instead of twenty prompts each growing a drifting
copy.

Skills live in one library and are referenced by id, never copied per agent — and edited in one place,
Settings › Capabilities › Skills (`SkillsPanel`) and `bisa skill`; the agent editor picks from the library and opens
the door there, never a skill form of its own. A catalog agent carries
at most six — four of its own, and the two platform skills every one carries, Embedded Browser and Drawing — because every
skill is delivered into every session that agent runs and the list is a tax on each launch. A
reference that no longer resolves costs that skill and nothing else.

**A skill is a body and, after it, reference sections read on demand.** Its markdown is one record
(`Skill.markdown`, at most 64 KiB — `MAX_SKILL_BYTES`); a heading `## Reference: <Title>` opens a
section, and everything before the first is the body (`bisa_core::skill::parts`). The body rides every
prompt of a carrier — for a catalog skill it stays under 32 KiB (`MAX_SKILL_BODY_BYTES`, the bundle
test's rule) — and a section is read when the skill says to: with **`skill_read`**, the one tool every
session holds for it (the skill's id, and a section by slug or title; any agent may read any installed
skill, since guidance is nobody's secret), or, on Claude Code in the platform's own folder, from the
file written beside `SKILL.md` (`reference/<slug>.md`). How the skill reaches a session follows what the
harness can do (`bisa_harness::skills::Delivery`): a harness that mounts the platform's servers gets the
body and one line naming the sections to read with `skill_read`; one that cannot — pi, omp, a custom
harness — gets the whole text, since a section it could not open would be a promise the prompt cannot
keep. The file Claude Code loads carries the platform's marker in its front matter's `metadata`
(`bisa-skill`, `bisa-hash`, the Agent Skills specification's own map): a stale copy of ours is
rewritten at the next launch, a file somebody edited or wrote themselves is left alone and the skill
rides the prompt instead, and nothing under `.claude/skills` is ever deleted, since a goal's scratch is
shared by every work item of the goal.

The catalog ships one skill in this shape: **UI/UX Design** (`ui-ux-design`), the UI/UX Designer's own
and the Developer's — a body of the procedure, and eleven reference sections (the craft floor, the
modes, the review protocol and report, the accessibility checks, responsive and viewports, native
mobile, type, colour and space, motion, states and copy, the design record, the stacks), each read
whole and kept small. The bundle test holds the section titles, so a section a session asks for by
name is one that exists. The procedure has two places to look — a page in the embedded browser, a
mobile app on a device through the mobile tools — and *Native mobile* is the floor for the second
([ide/19 § Design reaches the device](ide/19-mobile-development.md#design-reaches-the-device)).

**A catalog agent can come with a skill it does not carry.** An agent's file may name `companions`
beside its `skills`: skill slugs an install brings with the agent and that the agent's record never
holds, so they ride no prompt and count toward no cap. It is for a skill the workspace's word, not
the agent's own list, holds its work to — the Mobile Developer comes with `ui-ux-design`, which its
sessions read with `skill_read` where `design.agents` says so. A catalog row's `requires` lists the
carried skills and then the companions, so the install plan a person is shown names both;
*Update from the catalog* brings a companion that is missing and leaves the agent's skills as they
are; the bundle test holds that a companion is a catalog skill the agent does not also carry.

**Who follows the UI/UX Design skill is the workspace's word.** The skill (`ui-ux-design`, the UI/UX
Designer's own) is the standard for anything that changes what a
person sees or does on a screen, and `design.agents` (Settings › Capabilities › Design) says who is held
to it once it is installed:

| `design.agents` | an agent that carries the skill | an agent that does not |
|---|---|---|
| **everyone** — the default | the skill, as any skill | one sentence in the prompt (`framing::design_note`, `bisa_core::design::DESIGN_NOTE`): the workspace follows the skill, read it with `skill_read` before such work and look at the result in the embedded browser — on a device too (`DESIGN_NOTE_ON_DEVICE`), where the mobile tools would answer this session — or, on a harness without the platform's tools, the whole skill appended and a sentence saying so, and that the session has none of the tools the skill names |
| **assigned** | the skill, as any skill | nothing |
| **nobody** | nothing — the skill is dropped from the session's skills (`design::filter_skills`) | nothing |

Nothing is said while the skill is not installed: a sentence about a skill `skill_read` cannot find
would send an agent to a door that is not there. The MCP server's instructions carry a fixed hint
(`DESIGN_HINT`) naming the tool and the setting, since the server reads no settings.

---

## What is open

Known, written down, and not changed by the pass that hardened this area (2026-11): each is a
question of authority, to be settled by a security pass rather than beside a fix.

- **The intake socket takes a caller's word for which agent it is.** A session's tool calls name
  their work item, and a core agent's name `agent`; the engine checks that the scope exists, not
  that the caller is that agent. The socket is this machine's and its sessions are the engine's
  own, which is what the rule leans on.
- **A member can reach an owner-only agent through the General Agent.** The General Agent answers
  a member, and its hand-off carries the owner's authority past every respond policy
  (`may_respond`).
- **Gate rights travel through teams as they stand.** A guest on a team a gate is assigned to, a
  team stood down that a listed policy still names, and a person on a team who is no member of the
  workspace are not separately checked.
- **An agent's attestation outlives it at peers.** Removing an agent removes its key here; a peer
  that verified its attestation has no word that it ended.

Also open, and smaller: a core agent whose key is lost is not re-keyed; agent and team ids share
no namespace under `@`; an explicit assignment that cannot be honoured runs with no agent rather
than failing; no command-line verb renames a team or stands it down; an MCP server's change has no
frame of its own, so another window follows on its next probe or reconnect; the store's *still
used* refusal carries its holders and its remedy in English.

---

## What holds it

| Promise | Held by |
|---|---|
| The core agents exist from the first open, are always on, and a fresh workspace has nothing else | `bisa-node` `node::a_fresh_workspace_has_the_two_core_agents_and_nothing_else`; the store's `core_agents.rs` tests |
| A core agent changes only its harness, its plan and its decision-making switch; it is never removed or stood down | the unit tests of `bisa-core` `agent.rs` (`check_update`, `check_remove`); the journey `the_roster_and_its_library` (refused from the command line) |
| The Decision-Making Agent's id and name are reserved | `bisa-core` `agent.rs`; `bisa-store` `studio::an_agent_named_as_the_decision_making_agent_is_refused_for_its_slug_is_reserved` |
| An edit is one write: refused, it changed nothing, stood nobody down and told no room; made, it is said once | `bisa-node` `node::an_edit_that_is_refused_stands_nobody_down`; the journey `the_roster_and_its_library` |
| `null` takes a description, a purpose or a picture away; what is left out is kept | `bisa-node` `node::what_an_edit_names_as_nothing_is_taken_away` |
| What the command line sends a node is a body the node reads | `bisa-cli` `agents::tests::what_is_sent_to_the_node_is_a_body_the_node_reads`, `a_member_is_said_as_the_node_reads_one`, `a_reference_goes_into_a_route_as_an_id_and_nothing_else` |
| A team stood down is addressed by nothing, carries no work, and comes back as it was | `bisa-engine` `assign::a_team_stood_down_is_addressed_by_nothing_and_comes_back_as_it_was`; `guided::a_guided_wake_names_every_enabled_agent_and_team_and_no_disabled_one` |
| A disabled agent cannot be addressed; an unknown mention is refused, never dropped | `bisa-store` `studio::a_disabled_agent_cannot_be_addressed`, `studio::a_mention_by_the_key_of_a_disabled_agent_is_refused`, `studio::a_strangers_key_is_no_mention`; the unit test `conversation::mentions_resolve_agents_teams_and_the_channel_handle` |
| A record that cannot be read costs that record and never the list, and is never said to be unknown | `bisa-store` `durability::an_unreadable_record_of_the_roster_costs_that_record_and_not_the_list`; `bisa-node` `node::a_record_that_cannot_be_read_is_never_said_to_be_unknown` |
| Nothing is removed while something names it, and the refusal names what | `bisa-store` `usage.rs`; the journey `the_roster_and_its_library` |
| A probe is a report, never an error; its answer is the server's health; a secret comes back masked and a mask sent back keeps the stored value | `bisa-engine` `mcp_health.rs`; `bisa-node` `node::a_probe_is_a_report_never_an_error_and_registers_nothing`, `mcp_registry_and_agent_wiring`; `bisa-core` `mcp.rs` (`masking_hides_every_value…`); `bisa-store` `usage::an_edit_that_keeps_a_masked_value_keeps_the_stored_one`; the journey (the platform's own server dialled) |
| An install is transitive and idempotent | `bisa-store` `catalog.rs`; `bisa-engine` `core_agent::installing_a_catalog_entry_is_transitive_idempotent_and_journalled`; the journey |
| An update from the catalog is a person's act and restates one skill, agent or team — its words, an agent's skills, a team's agents — keeping what the person chose, and refuses a kind installed once or an id that is not this entry's | `bisa-store` `tests/it/catalog.rs` (`updating_an_installed_agent_restates_the_bundles_words_and_keeps_what_the_person_chose` and its three neighbours); `bisa-node` `node::an_update_from_the_catalog_restates_one_entry_and_the_listing_says_when_a_copy_differs`; `bisa-cli` `catalog_install_update_restates_an_installed_entry_and_is_honest_when_nothing_changed` |
| Every core-only op refuses any other session | `bisa-engine` `core_agent::every_core_agent_op_refuses_any_other_session`, `intake_scope.rs` |
| The assignment union: nearest wins, teams expand one level, humans take no work, a parent cycle ends | `bisa-engine` `assign.rs` (`explicit_beats_project_beats_goal_beats_ancestor`, `teams_expand_and_humans_never_take_work`, `a_parent_cycle_terminates`, `an_explicit_item_assignee_wins_alone`) |
| The core agents are in every room and in no work queue | `bisa-engine` `assign::the_core_agent_is_never_offered_work_it_was_not_asked_for_by_name`, `the_core_agent_is_a_principal_of_every_team` |
| Who wakes whom, and a chain stops at two hops | `bisa-engine` `conversation.rs` (`an_agents_own_message_never_wakes_it`, `a_hand_off_from_the_core_agent_wakes_one_agent_and_then_stops`, `an_unaddressed_channel_message_wakes_the_core_agent_and_nobody_else`) |
| An agent runs on its own harness | `bisa-engine` `assign.rs` (the three harness tests); the journey `models_and_effort` |
| Presence: states never tokens, a finished session leaves after retention, sub-agents nest | `bisa-engine` `presence.rs` |
| The plan's order is a pure function of plan, health, rotation and lead | the unit tests of `bisa-core` `model_plan.rs` |
| The desktop's roster: an id its list does not hold is asked of the node and answered in the node's words — a record that cannot be read is said by its file, never as *not found*; a team stood down is offered by no picker and an assignment made before says why; a team's or a skill's record moving reads the list again; an edit of an agent is one `PATCH`, a cleared description `null`; a new agent starts on a harness installed here, or on none | `desktop/src/views/rosterModel.test.mjs`, `desktop/src/views/_work/agentDraftModel.test.mjs`, `desktop/src/scenarios/agentEditor.test.mjs` |
| The desktop's MCP editor: a refusal is put beside the field it is about by the refusal's id, never by its words; a *Test connection* answer is drawn only over the draft it dialled; a probe's answer is the row's health | `desktop/src/views/_settings/mcpFormModel.test.mjs`, `desktop/src/views/_settings/mcpHealthModel.test.mjs` |

**Left open.** A harness that is handed no MCP server (pi, Oh My Pi, a custom harness) still
takes an `agent` step, runs its session, and the step ends *without yielding a result*
([feature status](../feature-status.md)). What would refuse it before a session is spent is a
capability of its own — *settles a work item* — since `MCP_SERVERS` is not that: the A2A adapter
is handed no server and yields for its agent. It is not built.
