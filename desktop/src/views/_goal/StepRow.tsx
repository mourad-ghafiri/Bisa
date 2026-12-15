/**
 * One step of the run, read downward: a line that says what it is, where it
 * stands, who holds it and when it moved; open, the body — what it produced,
 * what went wrong, the work item it became, the project it made — and the
 * verbs the step admits right now, the same `StepActions` the canvas offers,
 * addressed to the run by its id. A step of a definition not started yet
 * (`run` null) has no body to act on.
 */
import type { Step, StepRecord } from "../../types";
import { Button, ICON, RelativeTime, STEP_KIND_ICON, SectionHeader, StepStateChip, cn } from "../../ui";
import { answerSummary } from "../../askModel.mjs";
import { StepRecordBody } from "../_workflow/StepRecordBody";
import { HOLDER_LABEL } from "../_goals/goalStripModel.mjs";
import { StepActions } from "../_workflow/StepActions";
import { StepGlyph } from "../_workflow/StepGlyph";
import { transcriptOf, type ProgressRow } from "./progressModel.mjs";
import { SessionTranscript } from "../_work/SessionTranscript";
import { navigate } from "../../router";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { projectsMadeByStep } from "../_work/projectOriginModel.mjs";
import { t } from "../../i18n/l10n.mjs";

export function StepRow({
  run,
  row,
  step,
  record,
  expanded,
  onToggle,
  onChanged,
  onOpenItem,
  onDecide,
}: {
  /** The run the step belongs to — a goal's or the workspace's; `null` for a ghosted step. */
  run: string | null;
  row: ProgressRow;
  step: Step | null;
  record: StepRecord | null;
  expanded: boolean;
  onToggle: () => void;
  onChanged: () => void;
  onOpenItem: (item: string) => void;
  onDecide: () => void;
}) {
  // A kind this window has no glyph for — a newer node's — keeps the column and draws nothing in it.
  const known = Object.hasOwn(STEP_KIND_ICON, row.kind);
  const said = answerSummary(row.answer);
  // The project this step of this run made, when it made one — the goal's
  // own design's or a library workflow's; either way, the IDE opens on it.
  const ws = useWorkspace();
  const made = run ? projectsMadeByStep(ws.projects, run, row.id) : [];
  const transcript = transcriptOf(row);
  const hasBody = row.error || row.output !== null || row.workItem || said || row.actions.length > 0 || made.length > 0;
  return (
    // The live step is told by its ground and its state chip, never a coloured stripe down its edge.
    <li className={cn("rounded-card border border-transparent", row.current && "bg-surface-2/60", expanded && "border-border")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        // Narrow (the list's own room, `RunSteps`' container), the holder and the time step aside and the name keeps the row.
        className="grid min-h-row w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-1.5 text-left hover:bg-surface-2 @md:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto]"
      >
        {/* The row's own glyph — a connector step wears its connector's mark, a run's row and a plan's ghost alike; a kind the kit does not know keeps the column. */}
        {known ? <StepGlyph kind={row.kind} connector={row.connector} /> : <span className="size-3.5" />}
        <span className="min-w-0 truncate text-sm">{row.name}</span>
        <StepStateChip state={row.state} />
        <span className="hidden min-w-16 truncate text-2xs text-text-dim first-letter:uppercase @md:block" title={row.holder ? HOLDER_LABEL[row.holder] : undefined}>{row.holder ? HOLDER_LABEL[row.holder] : ""}</span>
        <span className="tnum hidden w-24 text-right text-2xs text-text-dim @md:block">
          {row.startedAt !== null ? (
            <>
              <RelativeTime at={row.startedAt} />
              {row.duration !== null && ` · ${row.duration}`}
            </>
          ) : null}
        </span>
      </button>
      {expanded && hasBody && (
        <div className="flex flex-col gap-2 px-3 pt-1 pb-3 text-2xs">
          <StepRecordBody error={row.error} answer={row.answer} output={row.output} />
          {row.workItem && (
            <Button size="sm" variant="ghost" className="self-start" onClick={() => onOpenItem(row.workItem!)}>
              <ICON.workItem size={12} aria-hidden />{t("goal-step-row-open-work-item")}</Button>
          )}
          {transcript && (
            // What the agent wrote, inline and bounded — tailed while the step is live, polled only while the row stands open. The panel above stays the whole thing's door.
            <section className="flex flex-col gap-1.5">
              <SectionHeader flush title={t("goal-step-row-transcript")} />
              <SessionTranscript session={transcript.item} live={transcript.live} className="max-h-48" />
            </section>
          )}
          {made.map((p) => (
            <Button key={p.project.id} size="sm" variant="ghost" className="self-start" onClick={() => navigate({ name: "workbench", scope: "workstream", id: p.project.id })}>
              <ICON.project size={12} aria-hidden />{t("goal-step-row-open-project-step-made", { project: p.project.name })}</Button>
          ))}
          {run && step && row.actions.length > 0 && (
            <StepActions run={run} step={step} record={record} onChanged={onChanged} onOpenItem={onOpenItem} onDecide={onDecide} />
          )}
        </div>
      )}
    </li>
  );
}
