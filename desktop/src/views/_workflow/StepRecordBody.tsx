/**
 * What a step's record says once it ran: the error it failed with, the
 * answer a person gave, and the output it produced — drawn the same way
 * under a goal's step row (`views/_goal/StepRow.tsx`) and in the panel's
 * *This run* section (`Inspector.tsx`), so a run reads alike on both.
 *
 * The output is read as what it says (`stepRecordModel.outputView`): text
 * as text, a record as labelled lines, and the raw record — indented JSON,
 * read seldom — behind a fold of its own that opens closed. With `fold`,
 * the whole output sits under a kit fold (`SectionHeader` + `useCollapsed`)
 * remembered under that name; without one it is drawn open, as a row that
 * was just expanded wants.
 */

import { Fragment, useState } from "react";
import type { Answer } from "../../types";
import { LinkedText, SectionHeader, useCollapsed } from "../../ui";
import { answerSummary } from "../../askModel.mjs";
import { outputView } from "./stepRecordModel.mjs";
import { t } from "../../i18n/l10n.mjs";

const RAW = "max-h-64 overflow-auto rounded-control bg-surface-2 p-2 font-mono text-2xs";

export function StepRecordBody({ error, answer, output, fold }: { error: string | null | undefined; answer: Answer | null | undefined; output: unknown; fold?: string }) {
  const said = answerSummary(answer);
  const view = outputView(output);
  const [folded, toggle] = useCollapsed(fold ?? "", false);
  // The raw record opens closed each time: the lines above it are what is read.
  const [raw, setRaw] = useState(false);
  if (!error && !said && view === null) return null;
  const drawn =
    view === null ? null : view.text !== null ? (
      <LinkedText className="break-words whitespace-pre-wrap text-text" text={view.text} />
    ) : view.lines.length === 0 ? (
      <LinkedText as="pre" className={RAW} text={view.raw} />
    ) : (
      <>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
          {view.lines.map((l) => (
            <Fragment key={l.label}>
              <dt className="font-mono text-text-dim">{l.label}</dt>
              <LinkedText as="dd" className="min-w-0 break-words text-text" text={l.value} />
            </Fragment>
          ))}
        </dl>
        <div className="flex flex-col gap-1.5">
          <SectionHeader flush title={t("workflow-step-record-raw")} open={raw} onToggle={() => setRaw((was) => !was)} />
          {raw && <LinkedText as="pre" className={RAW} text={view.raw} />}
        </div>
      </>
    );
  return (
    <div className="flex flex-col gap-2 text-2xs">
      {error && <p className="text-danger">{error}</p>}
      {said && <p className="text-text-dim">{t("goal-step-row-answered", { said })}</p>}
      {drawn && (
        <div className="flex flex-col gap-1.5">
          {fold ? <SectionHeader flush title={t("workflow-inspector-output")} open={!folded} onToggle={toggle} /> : <SectionHeader flush title={t("workflow-inspector-output")} />}
          {(!fold || !folded) && drawn}
        </div>
      )}
    </div>
  );
}
