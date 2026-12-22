/**
 * What a person can do to the selected step of a run — a goal's or a run of
 * the workspace: answer a human step, mark it done by hand, release a wait,
 * decide an approval (through its gate, pinned above the conversation), or
 * open the agent's work item.
 *
 * The verbs come from `runView.mjs`'s `stepActions`; this is paint over
 * `api.answerStep`, `api.markStepDone` and `api.releaseStep`, each addressed
 * to the run by its id. *This step is yours* and the accent ground are worn
 * only while the step waits on the person (`runView.yours`): an agent step
 * with an item to open is the agent's, and its door is a plain row.
 *
 * One place asks. Where the page's *Your move* band holds this step's ask
 * (`above`), the row points up to it and keeps only what the band does not
 * offer — *Done by hand* — rather than drawing the same form a second time.
 * *Done by hand* ends the step with no answer and the run moves on: it is
 * asked first, in the danger confirm (The Irreversible Asks Rule).
 */

import { useState } from "react";
import { api } from "../../api";
import type { Step, StepRecord } from "../../types";
import { Button, Checkbox, ConfirmDialog, ICON, TextArea, useToast } from "../../ui";
import { attempt } from "../_work/useAsync";
import { openWords, stepActions, yours } from "./runView.mjs";
import { t } from "../../i18n/l10n.mjs";

export function StepActions({
  run: runId,
  step,
  record,
  onChanged,
  onOpenItem,
  onDecide,
  above = false,
}: {
  /** The run the step belongs to. */
  run: string;
  step: Step;
  record: StepRecord | null | undefined;
  onChanged: () => void;
  onOpenItem?: (item: string) => void;
  /** Bring the page's *Your move* band into view — an answer is given and a decision signed there. */
  onDecide?: () => void;
  /** The band above holds this step's ask: the row points to it and draws no second form. */
  above?: boolean;
}) {
  const toast = useToast();
  const actions = stepActions(step, record);
  const mine = yours(step, record);
  const [answer, setAnswer] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Sent once: the step moves on the node when a verb lands, and a second
  // click before the row is redrawn must not send it again.
  const [sent, setSent] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (actions.length === 0) return null;
  const run = (label: string, fn: () => Promise<unknown>) => async () => {
    if (busy || sent) return;
    setBusy(true);
    await attempt(fn, toast.error, () => {
      setSent(true);
      toast.ok(label);
      onChanged();
    });
    setBusy(false);
  };
  const options = step.kind === "human" ? (step.options ?? []) : [];
  const multi = step.kind === "human" && step.multi === true;
  const doneByHand = (className?: string) =>
    actions.includes("done") ? (
      <Button size="sm" className={className} disabled={busy || sent} onClick={() => setConfirming(true)}>
        <ICON.ok size={12} aria-hidden />{t("workflow-step-actions-done-hand")}</Button>
    ) : null;
  return (
    // No edge of its own: it sits inside the step's bordered card, and the accent ground — worn only while the step is yours — already says so.
    <div className={mine ? "flex flex-col gap-2 rounded-control bg-accent-soft/50 p-3" : "flex flex-col gap-2"}>
      {mine && <p className="text-xs font-semibold text-accent-ink">{t("workflow-step-actions-step-yours")}</p>}
      {actions.includes("answer") && above && (
        <div className="flex flex-wrap items-center gap-2">
          {/* The sentence keeps a line's worth of room: in a narrow pane the buttons drop under it rather than squeezing it to a word a line. */}
          <p className="min-w-0 flex-[1_1_14rem] text-2xs text-text-dim">{t("workflow-step-actions-answer-above")}</p>
          {onDecide && <Button size="sm" onClick={onDecide}>{t("workflow-step-actions-go-gate")}</Button>}
          {doneByHand()}
        </div>
      )}
      {actions.includes("answer") && !above && (
        <>
          {options.length > 0 && !multi && (
            <div className="flex flex-wrap gap-1.5">
              {options.map((o) => (
                <Button key={o.id} size="sm" disabled={busy || sent} onClick={run(t("workflow-step-actions-answered", { o: o.label }), () => api.answerStep(runId, step.id, { selected: [o.id], text: answer.trim() || null, unsure: false }))}>
                  {o.label}
                </Button>
              ))}
            </div>
          )}
          {options.length > 0 && multi && (
            // The question allows several: each option is a box, and one
            // button sends what is ticked.
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap gap-2">
                {options.map((o) => (
                  <Checkbox
                    key={o.id}
                    label={o.label}
                    checked={picked.includes(o.id)}
                    disabled={busy || sent}
                    onChange={(on) => setPicked(on ? [...picked, o.id] : picked.filter((id) => id !== o.id))}
                  />
                ))}
              </div>
              <div>
                <Button
                  size="sm"
                  disabled={busy || sent || picked.length === 0}
                  onClick={run(t("workflow-step-actions-answered-one-option-options", { picked: picked.length }), () =>
                    api.answerStep(runId, step.id, { selected: picked, text: answer.trim() || null, unsure: false }),
                  )}
                >
                  {t("workflow-step-actions-answer-with", { picked: picked.length })}
                </Button>
              </div>
            </div>
          )}
          <TextArea rows={2} value={answer} placeholder={options.length > 0 ? t("workflow-step-actions-anything-options-miss") : t("workflow-step-actions-answer")} disabled={busy || sent} onChange={(e) => setAnswer(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" size="sm" disabled={busy || sent || !answer.trim()} onClick={run(t("workflow-step-actions-answered-2"), () => api.answerStep(runId, step.id, { selected: [], text: answer.trim(), unsure: false }))}>{t("workflow-step-actions-send-answer")}</Button>
            <Button size="sm" variant="ghost" disabled={busy || sent} onClick={run(t("workflow-step-actions-said-not-sure"), () => api.answerStep(runId, step.id, { selected: [], text: null, unsure: true }))}>{t("workflow-step-actions-i-m-not-sure")}</Button>
            {doneByHand("ml-auto")}
          </div>
        </>
      )}
      {actions.includes("decide") && (
        <div className="flex items-center gap-2">
          {/* With a door to it, the band is on this page; without one — the list's popover — the sentence says where it is. */}
          <p className="min-w-0 flex-1 text-2xs text-text-dim">{onDecide ? t("workflow-step-actions-approval-signed-decision-decide-gate-pinned") : t("workflow-step-actions-decide-on-page")}</p>
          {onDecide && (
            <Button size="sm" onClick={onDecide}>{t("workflow-step-actions-go-gate")}</Button>
          )}
        </div>
      )}
      {actions.includes("release") && (
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-2xs text-text-dim">{t("workflow-step-actions-run-holds-here-until-release")}</p>
          <Button size="sm" variant="primary" disabled={busy || sent} onClick={run(t("workflow-step-actions-released"), () => api.releaseStep(runId, step.id))}>{t("workflow-step-actions-release")}</Button>
        </div>
      )}
      {actions.includes("open") && record?.work_item && onOpenItem && (
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-2xs text-text-dim">{openWords(record)}</p>
          <Button size="sm" onClick={() => onOpenItem(record.work_item!)}>{t("workflow-step-actions-open-work-item")}</Button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        title={t("workflow-step-actions-done-hand-title", { step: step.name || step.id })}
        body={t("workflow-step-actions-done-hand-body")}
        confirmLabel={t("workflow-step-actions-done-hand")}
        danger
        onConfirm={() => {
          setConfirming(false);
          void run(t("workflow-step-actions-marked-done"), () => api.markStepDone(runId, step.id))();
        }}
      />
    </div>
  );
}
