/**
 * What is wrong with a definition, by step and kind.
 *
 * The node's validator is the only authority; this list is its answer as
 * the rows the model made of it (`inspectorModel.mjs`): each led by its
 * step's name, then the kind in words a designer can act on, with the
 * server's own sentence beneath. A row with a step is a link to it.
 * When the node could not judge the current body (`unreadable`), one line
 * above the list says so — the list is then the node's last word, not its
 * word on what is on the canvas now.
 */

import { t, tx } from "../../i18n/l10n.mjs";
import { rich } from "../../i18n/rich";
import { ICON } from "../../ui";
import type { ProblemRow } from "./inspectorModel.mjs";

export function ProblemsList({
  rows,
  unreadable,
  onSelect,
  className,
}: {
  rows: readonly ProblemRow[];
  /** Why the node could not read the current design, when it could not. */
  unreadable?: string | null;
  onSelect?: (step: string) => void;
  className?: string;
}) {
  const notice = unreadable ? (
    <p className="mb-1 flex items-start gap-1.5 rounded-control border border-border bg-danger-soft px-2 py-1.5 text-2xs text-danger">
      <ICON.warn size={12} aria-hidden className="mt-0.5 shrink-0" />
      <span>{rich("workflow-problems-list-node-could-not-read-design", { detail: <span className="text-text-dim">{unreadable}</span> })}</span>
    </p>
  ) : null;
  if (rows.length === 0) {
    return (
      <div className={className}>
        {notice}
        <p className="flex items-center gap-1.5 text-2xs text-ok">
          <ICON.ok size={12} aria-hidden />
          {unreadable ? t("workflow-problems-list-no-problems-last-design-read") : t("workflow-problems-list-no-problems-can-run")}
        </p>
      </div>
    );
  }
  return (
    <div className={className}>
      {notice}
      {/* One list, rows divided by the hairline, on the danger wash with the plain edge — never a stack of red boxes, never a status colour with alpha. */}
      <ul className="flex flex-col divide-y divide-hairline rounded-control border border-border bg-danger-soft">
      {rows.map((row, i) => {
        const { step } = row;
        const body = (
          <>
            <span className="flex flex-wrap items-center gap-x-1.5 text-2xs font-medium text-danger">
              <ICON.warn size={12} aria-hidden className="shrink-0" />
              {/* Whose it is, by name — the id only when the step has none; nothing on the step's own page. */}
              {row.lead !== null && (
                <>
                  {row.mono ? <code className="font-mono">{row.lead}</code> : <span>{row.lead}</span>}
                  <span className="text-text-dim">·</span>
                </>
              )}
              <span>{row.kind}</span>
            </span>
            <span className="mt-0.5 block text-2xs text-text-dim">{tx(row.text)}</span>
          </>
        );
        return (
          <li key={`${step ?? ""}:${row.kind}:${i}`} className="px-2 py-1.5">
            {step && onSelect ? (
              <button type="button" className="anim w-full text-left hover:opacity-80" onClick={() => onSelect(step)}>
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
      </ul>
    </div>
  );
}
