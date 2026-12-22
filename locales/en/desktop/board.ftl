### Bisa — the desktop: board (`desktop/src/views/_board`).

board-board-backlog = Backlog
board-board-card-due = Due { $due }
board-board-card-more = More for { $title }
board-board-card-no-checkout = no checkout
board-board-card-open = Open { $title }, in { $project }
board-board-card-open-project = Open the project { $project }
board-board-card-pinned = Pinned
board-board-center-add-project-first = Add a project first: a workstream is a branch of one.
board-board-center-all-workstreams = All workstreams
board-board-center-archived = Archived
board-board-center-board = Board
board-board-center-board-scope = Board scope
board-board-center-card-s-column-yours-branch-still = A card's column is yours; the branch is still the branch
board-board-center-change-due-date = Change the due date…
board-board-center-clear-due-date = Clear the due date
board-board-center-close = Close
board-board-center-close-2 = Close { $title }?
board-board-center-every-workstream-pick-project-group-rail = Every workstream; pick a project or a group in the rail to narrow
board-board-center-find-card = Find a card
board-board-center-find-card-title-branch-project-note = Find a card — title, branch, project, note
board-board-center-label-yours-branch-still-branch-empty = The label is yours; the branch is still the branch. Empty goes back to the branch.
board-board-center-move = Move to { $c }
board-board-center-new-workstream = New workstream…
board-board-center-no-workstreams-yet = No workstreams yet
board-board-center-pin = Pin
board-board-center-project-s-root-first-workstream-open = A project's root is its first workstream; open one and it is a card here.
board-board-center-rail-s-selection-shows-every-workstream = The rail's selection; × shows every workstream again
board-board-center-rename-workstream = Rename the workstream
board-board-center-set-due-date = Set a due date…
board-board-center-show-all-workstreams = Show all workstreams
board-board-center-stop = Stop
board-board-center-stop-process = Stop the process?
board-board-center-unpin = Unpin
board-board-changes-commits-pull-request = Changes, commits, a pull request
board-board-closed-put-away = Closed, or put away
board-board-column-view-fold = Fold { $column }
board-board-column-view-move = Move to { $column }
board-board-column-view-overdue = · { $overdue } overdue
board-board-column-view-overdue-2 = { $overdue } overdue
board-board-column-view-unfold = Unfold { $column }
board-board-doing = Doing
board-board-done = Done
board-board-due-days = due in { $days } days
board-board-due-today = due today
board-board-due-tomorrow = due tomorrow
board-board-merged = Merged
board-board-next-up = Next up
board-board-opened-nothing-touched-yet = Opened, nothing touched yet
board-board-overdue-day = overdue by a day
board-board-overdue-days = overdue by { $days } days
board-board-todo = Todo
board-due-dialog-cancel = Cancel
board-due-dialog-clear = Clear
board-due-dialog-day-not-instant-same-day-wherever = A day, not an instant: the same day wherever the workspace is read. The card reads it as overdue, due soon or due.
board-due-dialog-due = Due
board-due-dialog-due-date = Due date — { $title }
board-due-dialog-no-due-date = No due date.
board-due-dialog-set = Set
board-due-dialog-setting = Setting…

## By hand — a sentence with a plural, a slot or several pieces; the generator keeps this section.
board-board-card-shell-shells = { $shells } { $shells ->
    [one] shell
   *[other] shells
  }
board-board-center-closed-record-board-under-archived = { $title } closed — its record is on the Board under Archived.{ $flag ->
    [yes] {" "}{ $ended }{ $ended2 }.
   *[no] {""}
  }
board-board-center-open-project = Open the project
board-board-due-on = due { $due }
board-board-count = { $shown } of { $total } { $total ->
    [one] workstream
   *[other] workstreams
  }
board-board-count-away = { $count } · { $away } archived
board-board-center-archived-column = Archived column
board-board-column-view-drop-card-move-one = Drop a card here, or move one from its menu.
board-board-over-doing-limit = Over the Doing limit — a warning, never a refusal
board-board-close-record-moves-archived = The record moves to Archived; the checkout stays on disk. Removing the checkout is the IDE's, with a recovery ref first.
board-board-card-project = project
