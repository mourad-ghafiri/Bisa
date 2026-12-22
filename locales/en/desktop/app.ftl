### Bisa — the desktop: app (`desktop/src/desktop/src`).

app-activity-acted-without-replying = { $agent } acted without replying
app-activity-agent-s-work-kept-uncommitted = an agent's work is kept uncommitted
app-activity-answer = Answer
app-activity-answered-going = answered — going on
app-activity-artifacts = Artifacts
app-activity-ask-allowed = an ask was allowed
app-activity-ask-denied = an ask was denied
app-activity-asked = asked to { $request }
app-activity-asked-decision = asked for a decision: “{ $p }”
app-activity-asked-join-waits = { $by } asked to join and waits on you
app-activity-boundary = Boundary
app-activity-boundary-acted = boundary “{ $boundary }” acted beside step “{ $step }”
app-activity-branch = Branch
app-activity-calibrated = Calibrated
app-activity-ask-content = content from outside
app-activity-ask-question = a question
app-activity-ask-sign-in = a sign-in to { $provider }
app-activity-call = a call
app-activity-call-2 = Call
app-activity-answer-no = no
app-activity-answer-yes = yes
app-activity-cause = Cause
app-activity-changed = { $who } changed
app-activity-changed-who-here = changed who is here
# `$ids`: whether the reader has a heading for the row (the Pulse: no) or only the id to tell one from another (the live line: yes).
app-activity-claimed-item-via = { $ids ->
    [no] claimed an item via { $harness }
   *[yes] claimed item { $work_item } via { $harness }
  }
app-activity-classifier = the classifier
app-activity-code-host-accounts = code host accounts
app-activity-commit-refused = a commit was refused
app-activity-commits = commits by { $identity } <{ $email }>
app-activity-committed = committed { $commit } on { $branch }
app-activity-connector-accounts-changed = connector accounts changed
app-activity-connector-definitions-changed = connector definitions changed
app-activity-content-from-withheld-from = content from { $source } was withheld from { $agent }
app-activity-cost = Cost
app-activity-decided = Decided by
app-activity-designing-off-node-nobody-designs-workflow = designing is off on this node; nobody designs the workflow
app-activity-designing-workflow = designing the workflow
app-activity-detail = Detail
app-activity-engine-paused = engine paused
app-activity-engine-resumed = engine resumed
app-activity-error = Error
app-activity-event-recorded = a { $source } event arrived and was kept: nothing listens for it yet
app-activity-event-started-no-run = an event started no run: { $reason }
app-activity-event-started-run-goal = { $ids ->
    [no] { $subject ->
        [heading] an event started a run
       *[line] an event started a run on goal { $goal }
      }
   *[yes] an event started run { $run } on goal { $goal }
  }
app-activity-event-started-run-workspace = { $ids ->
    [no] an event started a run in the workspace
   *[yes] an event started run { $run } in the workspace
  }
app-activity-event-started-this-run = { $source } event started this run
# How an agent's work on a work item ended; `$why` is ": the reason", or nothing.
app-activity-execution-ended = { $outcome ->
    [completed] work on the item finished
    [failed] work on the item failed{ $why }
    [cancelled] work on the item was cancelled{ $why }
    [aborted] work on the item was stopped
    [budget_exhausted] work on the item ran out of budget
    [unknown] work on the item ended
   *[other] work on the item ended: { $outcome }
  }
app-activity-session-said = { $who } { $state }
app-activity-expects = Expects
app-activity-fact = Fact
app-activity-failed = { $pre }{ $ev } failed
app-activity-files-under-need-rescan = files under { $scope } { $p } need a rescan
app-activity-finished-session-left-roster = a finished session left the roster
app-activity-gate = Gate
app-activity-gave-document = gave the document { $file }
app-activity-global-git-identity = your global git identity
app-activity-goal-closed = goal closed ({ $closed })
# `$subject`: the row stands under a heading that names the thing (`heading`), or the line has to (`line`).
app-activity-goal-deleted = { $subject ->
    [heading] goal deleted
   *[line] goal { $goal } deleted
  }
app-activity-goal-updated = { $subject ->
    [heading] goal updated
   *[line] goal { $goal } updated
  }
app-activity-harness = Harness
app-activity-hash = Hash
app-activity-held-message-let-through = a held message in { $scope } was let through
app-activity-held-message-refused = a held message in { $scope } was refused
app-activity-host = Host
app-activity-input-tokens = Input tokens
app-activity-invitation-accepted = an invitation was accepted ({ $role })
app-activity-invitation-expired = an invitation expired
app-activity-invitation-made = an invitation was made for the { $role } role
app-activity-invitation-refused = an invitation was refused
app-activity-invitation-withdrawn = an invitation was withdrawn
app-activity-joined = { $who } joined as a { $role }
app-activity-just-created = just created
app-activity-language-server-failed = language server for { $language } failed
app-activity-language-server-started = language server for { $language } started
app-activity-language-server-stopped = language server for { $language } stopped
app-activity-left = { $who } left
app-activity-listener = Listener
app-activity-connector-account-answered-check = connector { $connector }: an account answered its check
app-activity-connector-account-failed-check = connector { $connector }: an account failed its check
app-activity-mcp-server-answered-probe = MCP server { $p } answered its probe
app-activity-mcp-server-failed-probe = MCP server { $p } failed its probe
app-activity-membership-moved = your membership at { $host } moved
app-activity-mobile-development-devices-changed = the mobile devices changed
app-activity-mobile-development-toolchain-examined-again = the mobile toolchain was examined again
app-activity-model = Model
app-activity-git-profiles = profiles
app-activity-goal-label = Goal
app-activity-origin-label = Origin
app-activity-name = Name
app-activity-needs-answer = { $tool } needs your answer ({ $who }){ $call }{ $why }
app-activity-no-verdict = no verdict
app-activity-note = Note
app-activity-now = { $who } is now a { $role }
app-activity-object = Object
app-activity-options = Options
app-activity-outcome = Outcome
app-activity-output = Output
app-activity-output-tokens = Output tokens
app-activity-payload = Payload
app-activity-phase = Phase
app-activity-point = Point
app-activity-posted-message = posted a message
app-activity-project = Project
app-activity-project-created = project { $slug } created{ $born }
app-activity-project-deleted = { $subject ->
    [heading] project deleted
   *[line] project { $project } deleted
  }
app-activity-project-edited = project edited
app-activity-project-needs-someone-commit = project { $slug } needs someone to commit — { $why }
app-activity-provider = Provider
app-activity-question = Question
app-activity-rationale = Rationale
app-activity-read-content-from-allowed-after-screen = { $agent } read content from { $source } — allowed by you after the screen held it
app-activity-read-content-from-not-screened = { $agent } read content from { $source } — not screened
app-activity-read-content-from-screened-safe = { $agent } read content from { $source } — screened safe
app-activity-reason = Reason
app-activity-refused = refused { $tool } ({ $who }){ $call }{ $why }
app-activity-relays-changed = the relays changed
app-activity-repairing-workflow = repairing the workflow
app-activity-replied = { $agent } replied
# The same two, in the Pulse under the agent's own name.
app-activity-replied-titled = replied
app-activity-acted-without-replying-titled = acted without replying
app-activity-result-accepted = result accepted
app-activity-revision = Revision
app-activity-rule = Rule
app-activity-run = Run
# A run's facts. Under a heading (`$ids` no) the run is the goal's own, or the workflow's the heading names: neither id is said.
app-activity-run-amended-revision = { $ids ->
    [no] run amended to revision { $revision }
   *[yes] run { $run } amended to revision { $revision }
  }
app-activity-run-failed = { $ids ->
    [no] run failed
   *[yes] run { $run } failed
  }
app-activity-run-finished-done = { $ids ->
    [no] run finished
   *[yes] run { $run } finished
  }
app-activity-run-queued-line-workflow = { $ids ->
    [no] run queued ({ $position } in line)
   *[yes] run { $run } queued ({ $position } in line) on workflow { $workflow }
  }
app-activity-run-queued-workflow-rev = { $ids ->
    [no] run queued, revision { $revision }
   *[yes] run { $run } queued on workflow { $workflow } rev { $revision }
  }
app-activity-run-started-workflow = { $ids ->
    [no] run started
   *[yes] run { $run } started on workflow { $workflow }
  }
app-activity-run-started-workflow-rev = { $ids ->
    [no] run started, revision { $revision }
   *[yes] run { $run } started on workflow { $workflow } rev { $revision }
  }
app-activity-scheduled-onto = scheduled onto { $harness }
app-activity-publish-failed = could not { $what } — { $reason }
app-activity-script = { $g } script { $first }
app-activity-served-artifact-pages-changed = served artifact pages changed
app-activity-served-folders-changed-workstream = served folders changed on workstream { $workstream }
app-activity-session = Session
app-activity-session-aborted = session aborted
app-activity-session-completed = session completed
app-activity-session-parked = session parked
app-activity-session-revived = session revived
app-activity-session-started = session started
app-activity-sign = sign in to { $provider }
app-activity-signal = Signal
app-activity-signal-started-this-run = signal { $name } started this run
app-activity-size = Size
app-activity-something-moved = something moved in { $scope } at { $host }
app-activity-source = Source
app-activity-ssh-keys = SSH keys
app-activity-status = Status
app-activity-step = Step
# A step's id is its name in the workflow, and may be a word (a step named "done"): it is marked as a name.
app-activity-step-cancelled = step “{ $id }” cancelled
app-activity-step-diverted = step “{ $step }” diverted by boundary “{ $boundary }”
app-activity-step-done = step “{ $id }” done → { $branch }
app-activity-step-done-2 = step “{ $id }” done
app-activity-step-failed = step “{ $id }” failed
app-activity-step-pending-again = step “{ $id }” is pending again
app-activity-step-skipped = step “{ $id }” skipped
app-activity-step-started = step “{ $id }” started
app-activity-step-started-item = step “{ $id }” started (item { $work_item })
app-activity-step-waiting = step “{ $id }” is waiting on you
app-activity-sub-agent = ↳ sub-agent { $ev } { $description }
app-activity-sub-agent-failed = ↳ sub-agent failed
app-activity-subject = Subject
app-activity-submitted-result = { $ids ->
    [no] submitted a result
   *[yes] submitted the result for { $work_item }
  }
app-activity-tokens = { $output_tokens } tokens · { $usd_cents }
app-activity-tokens-2 = { $pre }{ $output_tokens } tokens · { $usd_cents }
app-activity-tool = Tool
app-activity-tool-s-answer = a tool's answer
app-activity-type = Type
app-activity-verb = Verb
app-activity-verdict = Verdict
app-activity-waits-conversation = { $tool } waits on you in the conversation
app-activity-withdrew-question = withdrew a question — { $reason }
app-activity-work-had-already-started = (work had already started)
app-activity-work-item = Work item
app-activity-workflow = Workflow
app-activity-workflow-agent = the Workflow Agent is { $job }{ $why }
app-activity-workflow-agent-2 = the Workflow Agent: { $status }{ $why }
app-activity-workflow-agent-about-start = the Workflow Agent is about to start { $job }
app-activity-workflow-agent-asked = the Workflow Agent asked you{ $why }
app-activity-workflow-agent-could-not-start = the Workflow Agent could not start { $job }{ $why }
app-activity-workflow-agent-proposed-adopt = the Workflow Agent proposed{ $why } — adopt it?
app-activity-workflow-agent-designed-workflow-rev = the Workflow Agent designed workflow { $workflow } (rev { $revision })
app-activity-workflow-agent-proposed-workflow-rev-adopt = the Workflow Agent proposed workflow { $workflow } (rev { $revision }) — adopt it?
app-activity-workflow-designed-revision = { $subject ->
    [heading] the Workflow Agent wrote revision { $revision }
   *[line] the Workflow Agent wrote workflow { $workflow } as revision { $revision }
  }
app-activity-workflow-agent-stopped = the Workflow Agent stopped { $job }{ $why }
app-activity-workflow-deleted = { $subject ->
    [heading] workflow deleted
   *[line] workflow { $workflow } deleted
  }
app-activity-workflow-saved-revision = { $subject ->
    [heading] workflow saved as revision { $revision }
   *[line] workflow { $workflow } saved as revision { $revision }
  }
app-activity-workstream = workstream is { $g }
app-activity-workstream-edited = workstream edited
app-activity-workstream-opened = workstream opened on { $branch }
app-activity-workstream-opened-2 = workstream opened
app-activity-writing = { $agent } is writing
app-api-answer-could-not-be-read = the node's answer could not be read
app-api-caller-gave-up = the caller gave up
app-api-fetch-failed = fetch failed ({ $status })
app-api-no-answer-within-s = no answer within { $seconds } s
app-api-node-unreachable = node unreachable
app-api-opening-file-from-machine-needs-desktop = Opening a file from this machine needs the desktop app.
app-api-pasting-files-from-machine-needs-desktop = Pasting files from this machine needs the desktop app.
app-api-pasting-picture-from-clipboard-needs-desktop = Pasting a picture from the clipboard needs the desktop app.
app-api-saving-file-machine-needs-desktop-app = Saving a file on this machine needs the desktop app.
app-api-shell-refused = the shell refused
app-api-stream-ended-before-finished = The stream ended before it finished — the node went away. Try again once it is back.
app-api-upload-failed = upload failed ({ $status })
app-app-close-confirmation = the close confirmation
app-app-companion = the companion
app-app-details-pane = the details pane
app-app-details-pane-2 = details pane
app-app-hit-error-move-another-screen-bring = The { $what } hit an error. Move to another screen to bring it back.
app-app-notes-panel = the notes panel
app-app-opening = Opening…
app-app-palette = the palette
app-app-resize-sidebar = Resize sidebar
app-app-security-toasts = the security toasts
app-app-setup-gate = the setup gate
app-app-sidebar = the sidebar
app-app-status-bar = the status bar
app-app-top-chrome = the top chrome
app-app-workstream-script-toasts = the workstream script toasts
app-ask-not-sure = not sure
app-log-more-fields-dropped = more fields dropped

## By hand — a sentence with a plural, a slot or several pieces; the generator keeps this section.
app-activity-agent-asked-embedded-browser = an agent asked the embedded browser to { $action }{ $flag ->
    [yes] {" "}{ $url }
   *[no] {""}
  }
app-activity-approved-declined-gate = { $flag ->
    [yes] approved
   *[no] declined
  } the { $gate } gate
app-activity-approved-declined-step = { $flag ->
    [yes] approved
   *[no] declined
  } step “{ $step }”
app-activity-decision-making-agent-applied = Decision-Making Agent · { $point }{ $flag ->
    [yes] {" "}→ { $chosen }
   *[no] {""}
  } · applied
app-activity-decision-making-agent-failed-failed = Decision-Making Agent · { $point } · { $flag ->
    [yes] failed — { $reason }
   *[no] failed
  }
app-activity-decision-making-agent-unsure-unsure = Decision-Making Agent · { $point } · { $flag ->
    [yes] unsure — { $reason }
   *[no] unsure
  }
app-activity-file-files-review = { $pending } { $pending ->
    [one] file
   *[other] files
  } to review
app-activity-gate-gate = { $verb } the { $gate } { $flag ->
    [yes] gate — { $said }
   *[no] gate
  }
app-activity-message-from-being-read-held = a message from { $author } in { $scope } is { $flag ->
    [yes] being read
   *[no] held — { $why }
  }
app-activity-redacted-secret-secrets-before = redacted { $n } { $n ->
    [one] secret
   *[other] secrets
  } before { $where }{ $kinds }
app-activity-submitted-result-artifact-artifacts = { $ids ->
    [no] submitted a result
   *[yes] submitted the result for { $work_item }
  } ({ $artifacts } { $artifacts ->
    [one] artifact
   *[other] artifacts
  })
app-activity-conversation-started-about = conversation started about { $kind ->
    [node] this node
    [workspace] the workspace
   *[other] a { $kind }
  }
app-activity-files-kept-undone-restored = { $act ->
    [keep] kept
    [undo] undid
   *[other] restored
  } { $files ->
    [one] 1 file
   *[other] { $files } files
  }{ $skipped ->
    [0] {""}
   *[other] {" "}— { $skipped } left alone
  }
app-activity-answered-step = answered step “{ $step }”: { $answer }
app-activity-goal-created = goal { $goal } { $origin ->
    [spawned] spawned
    [run] spawned by run { $run }
   *[captured] captured
  }
# The same, in the Pulse under the goal's own title: the id is not said again.
app-activity-goal-created-titled = goal { $origin ->
    [spawned] spawned
    [run] spawned by run { $run }
   *[captured] captured
  }
app-activity-event-queued = { $source } event queued for { $host ->
    [goal] a goal
   *[workflow] a workflow
  }
app-activity-start-event-could-not-start-run = { $host ->
    [goal] a goal's
   *[workflow] a workflow's
  } start event could not start a run: { $error }
app-activity-listening-changed = { $host ->
    [goal] a goal
   *[workflow] a workflow
  } { $flag ->
    [yes] started
   *[no] stopped
  } listening
app-activity-git-setup-changed = git setup changed: { $what }
app-types-harness-default = harness default
app-activity-answer-question = answer: { $text }
app-activity-answer-verb = answer
app-activity-next-in-line = next
# English ordinals by CLDR category: 1st 2nd 3rd 4th … 11th 12th 13th … 21st.
app-activity-ordinal = { ORDINAL($n) ->
    [one] { $n }st
    [two] { $n }nd
    [few] { $n }rd
   *[other] { $n }th
  }
app-activity-run-tool = run { $tool }
app-activity-asked-you = asked you: { $text }
app-activity-model-went-away = model { $model } went away: { $reason }
app-activity-session-failed-error = session failed: { $error }
app-activity-session-suspended = session suspended: { $reason }
app-activity-settings-changed-at = settings changed at { $scope }: { $keys }
# A thing said by its name where its id's tail would stand (`activityModel.sayer`).
app-activity-named = “{ $name }”
# A message's whole text, in the opened detail of a row too narrow for it.
app-activity-message = Message
# The engine's fact of a project joining or leaving a goal, under the project's own heading.
app-activity-attached-to-goal = { $flag ->
    [yes] attached to a goal
   *[no] detached from a goal
  }
# A note or a drawing about a goal or a project the workspace lists: by its name.
app-activity-record-changed-named = { $what ->
    [note] a note
   *[drawing] a drawing
  } about the { $scope ->
    [goal] goal
   *[project] project
  } “{ $name }” changed
# A note or a drawing changed, in the Pulse: what it is about, never the fact's name.
app-activity-record-changed = { $scope ->
    [workspace] a workspace { $what ->
        [note] note
       *[drawing] drawing
    }
    [node] { $what ->
        [note] a note
       *[drawing] a drawing
    } about this node
   *[other] { $what ->
        [note] a note
       *[drawing] a drawing
    } about a { $scope }
  } changed
app-activity-step-failed-error = step “{ $id }” failed: { $error }
app-activity-switched-from-to = switched from { $from } to { $to }: { $reason }
app-activity-waiting-on-you-question = waiting on you: { $question }

## Addons (`App.tsx`, `activityModel.mjs`).
app-app-addons = the addons
app-app-who-commits-dialog = the who-commits dialog
app-activity-addon-changed = addon { $id }: { $what }
app-app-draw-panel = the drawings panel
app-activity-agent-asked-canvas = an agent asked the canvas to { $action }

## Events and gateways: a step's state moved to diverted, before its fact names the boundary (`activityModel.mjs`).
app-activity-step-diverted-2 = step “{ $id }” diverted

## The overlay that shows a hook's secret once (`App.tsx`).
app-app-hook-secrets = the hook secrets dialog

## The activity's lines (`activityModel.mjs`) — words moved out of the model.
app-activity-step-in-state = step “{ $id }” { $state }
app-activity-you = you
app-activity-rule-named = rule { $rule }
app-activity-a-rule = a rule
app-activity-noted = noted “{ $text }”
app-activity-asked-quoted = asked “{ $p }”
app-activity-project-attached-detached = project { $project } { $flag ->
    [yes] attached
   *[no] detached
  }
app-activity-run-cancelled = { $ids ->
    [no] run
   *[yes] run { $run }
  } { $cause ->
    [stopped] stopped
    [restarted] restarted
    [withdrawn] withdrawn
    [closed] closed
    [retired] retired with its goal
   *[cancelled] cancelled
  }
app-activity-language-server-method = language server ({ $language }): { $method }
app-activity-conversation-change = conversation { $change }
app-activity-redacted-before-the = the { $at }
app-activity-file-changed-from = { $path } { $kind }{ $flag ->
    [yes] {" "}from { $from }
   *[no] {""}
  }

## A recorded answer in one phrase (`askModel.mjs`) — words moved out of the model.
app-ask-chose = chose { $picked }

## The activity feed's lines (`activityModel.mjs`) — the guard's allowed call, and a workflow, a goal or a project put away or taken back out.
app-activity-allowed = allowed { $tool } ({ $who }){ $call }
app-activity-workflow-archived = { $subject ->
    [heading] workflow
   *[line] workflow { $workflow }
  } { $flag ->
    [yes] archived
   *[no] unarchived
  }
app-activity-goal-archived = { $subject ->
    [heading] goal
   *[line] goal { $goal }
  } { $flag ->
    [yes] archived
   *[no] unarchived
  }
app-activity-project-archived = { $subject ->
    [heading] project
   *[line] project { $project }
  } { $flag ->
    [yes] archived
   *[no] unarchived
  }

## The piece of the chrome that fell, as its fallback names it (`App.tsx` — *The header hit an error…*).
app-app-chrome-header = header
app-app-chrome-sidebar = sidebar
app-app-chrome-footer = footer
