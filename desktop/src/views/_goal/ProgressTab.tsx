/**
 * The run read downward: every step of the frozen workflow as a
 * row, the live ones open, with what each produced and the verbs it admits.
 * With no workflow yet, a guided goal shows where the Workflow Agent stands
 * (`DesigningCard`) and a manual one the two ways out.
 */
import { placeOf } from "../../shell/viewMemoryStore";
import type { GoalView, NeedsAction } from "../../types";
import { Button, ICON, RelativeTime } from "../../ui";
import { ProposalCard } from "../_studio/ProposalCard";
import { RunHistory } from "../_workflow/RunHistory";
import { DesigningCard } from "./DesigningCard";
import { runStanding } from "./goalPageModel.mjs";
import { modeOf } from "./goalMode.mjs";
import { failureNote, finishedLine, progressRows } from "./progressModel.mjs";
import { afterFailureWords, cancelWords, runIsQueued } from "./runControl.mjs";
import { heldSteps } from "./yourMoveModel.mjs";
import { RunFailedNote } from "./RunFailedNote";
import { RunSteps } from "./RunSteps";
import { t } from "../../i18n/l10n.mjs";

export function ProgressTab({
  view,
  proposal,
  onEditPlan,
  onChanged,
  onOpenItem,
  onDecide,
  onRestart,
  onNewRun,
  startOffered = false,
  onOpenFiles,
  asked,
  newRunLabel = t("goal-progress-tab-new-run"),
}: {
  view: GoalView;
  /** What the page's *Your move* band asks: a step whose ask is there points up to it. */
  asked: NeedsAction[];
  /** The Workflow Agent's proposal, when one is waiting — the goal's landing. */
  proposal: NeedsAction | null;
  /** Open the canvas to edit the proposed steps before adopting. */
  onEditPlan: () => void;
  onChanged: () => void;
  onOpenItem: (item: string) => void;
  onDecide: () => void;
  /** The finished banner's *Restart*, when the goal offers one. */
  onRestart?: () => void;
  /** The finished banner's *New run…*, when the goal offers one. */
  onNewRun?: () => void;
  /** The goal offers the start of a plan nothing has run yet: the line over the plan says so — the header's button is the door. */
  startOffered?: boolean;
  /** Open the goal's files — where a finished run's work is. */
  onOpenFiles?: () => void;
  /** Its words, when the goal's start is another verb: *Run now…*, *Start listening…*. */
  newRunLabel?: string;
}) {
  const { goal, run, runs, strip } = view;
  const rows = progressRows(run, strip);

  // The proposed plan is the goal's landing: before any run, the
  // agent's design is the first thing a person sees — every step, and the
  // doors to adopt it, ask for changes, or edit it — not a pointer elsewhere.
  if (proposal?.proposal) {
    return (
      <div className="mx-auto w-full max-w-2xl p-6">
        {/* A tinted ground, no edge of its own: one bordered thing at a time — the card inside is it. */}
        <div className="rounded-card bg-accent-soft/40 p-3">
          <ProposalCard
            goal={goal.id}
            action={proposal}
            proposal={proposal.proposal}
            hero
            onEdit={onEditPlan}
            onResolved={onChanged}
          />
        </div>
      </div>
    );
  }

  // No run yet: the designing card, whatever the mode — for a manual goal it
  // says the design is the person's and opens the Workflow tab.
  if (rows.length === 0) return <DesigningCard view={view} onChanged={onChanged} />;

  const { finished } = runStanding(run);
  const queued = runIsQueued(run);
  // A failure is said above the steps, in the danger roles; a run that ended otherwise keeps the quiet line under them.
  const failure = finished ? failureNote(run) : null;
  // What it came to, when, and how long it took (`finishedLine`).
  const ended = finished && run && !failure ? finishedLine(run) : null;
  const waysOn = (
    <>
      {onRestart && !goal.closed && (
        <Button size="sm" variant={failure ? "default" : "ghost"} onClick={onRestart}>
          <ICON.restart size={12} aria-hidden />{t("goal-progress-tab-restart")}</Button>
      )}
      {onNewRun && !goal.closed && (
        <Button size="sm" variant={failure ? "default" : "ghost"} onClick={onNewRun}>
          <ICON.run size={12} aria-hidden />{newRunLabel}</Button>
      )}
    </>
  );
  return (
    // On the page's edge, under the header and the tabs, never a centred column of its own; capped so a step's state stays near its name.
    <div className="flex w-full max-w-4xl flex-col gap-2 px-4 py-3">
      {queued && (
        <p className="flex items-center gap-2 px-3 py-1 text-2xs text-text-dim">
          <ICON.queued size={12} aria-hidden />{t("goal-progress-tab-queued-starts-when-live-run-finishes")}</p>
      )}
      {/* A plan nothing has run yet: the badge says the move is the person's, and this line says which move. */}
      {!run && startOffered && <p className="px-3 py-1 text-2xs text-text-dim">{t("goal-progress-tab-not-started")}</p>}
      {failure && (
        // Who acts next is one sentence, the same wherever the failure is read (`afterFailureWords`); on a closed goal nobody does.
        <RunFailedNote head={failure.head} reason={failure.reason} next={goal.closed ? null : afterFailureWords(modeOf(goal), view.guidance)}>
          {waysOn}
        </RunFailedNote>
      )}
      {/* Keyed by the run: another run's rows are its own, opened as they were left on it. */}
      <RunSteps key={run?.id ?? "plan"} run={run} strip={strip} place={run ? placeOf({ name: "run", id: run.id }) : placeOf({ name: "goal", id: goal.id })} held={heldSteps(asked, run?.id)} onChanged={onChanged} onOpenItem={onOpenItem} onDecide={onDecide} />
      {ended && run && (
        <p className="flex flex-wrap items-center gap-2 px-3 py-2 text-2xs text-text-dim">
          <span>
            {run.cancelled ? t("goal-progress-tab-run", { cancelled: cancelWords(run.cancelled) }) : ended.words}
            {ended.at !== null && (
              <>
                {" "}
                <RelativeTime at={ended.at} />
                {ended.took !== null && ` · ${ended.took}`}
              </>
            )}
          </span>
          {waysOn}
          {onOpenFiles && !run.cancelled && (
            <Button size="sm" variant="ghost" onClick={onOpenFiles}>
              <ICON.file size={12} aria-hidden />{t("goal-progress-tab-open-files")}</Button>
          )}
        </p>
      )}
      {/* The runs, under the run: history and the queue in one list, with
          the view into each and the withdrawal of a queued one. */}
      <RunHistory goal={goal.id} runs={runs} onChanged={onChanged} />
    </div>
  );
}
