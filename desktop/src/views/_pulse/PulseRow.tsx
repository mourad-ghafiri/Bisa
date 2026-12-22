/**
 * One line of the Pulse, and what it could not fit.
 *
 * A row is fixed columns, and they keep their width when empty — an activity
 * list whose left edge moves per row is a list you have to read rather than
 * scan, and scanning is the only thing the screen is for: the fold, who, the
 * fact's glyph, what it is about, what happened, when.
 *
 * - **What it is about** is a column of its own (`pulseModel.withDividers`):
 *   said on a run's first row, blank where the run goes on, and absent for a
 *   row about nothing named — which then starts at the column's own edge, so
 *   a blank is never read as *nothing*.
 * - **The sentence is the door** when there is one, and plain words when
 *   there is none: a button that opens nothing is a stop for the keyboard
 *   that says *dimmed* to a screen reader and nothing else.
 * - **The fold** leads the row, as it leads every fold in the app (a section
 *   header, a tree): a chevron at the trailing edge is the mark of a door.
 *   It opens the detail — a verification's evidence, a decision's rationale,
 *   a result's output, the moment to the minute — and says whose it is.
 * - **When** is a cell of its own width: the row's age — or, under a day's
 *   divider (`underDay`, the Pulse), its time of day past the hour, since
 *   the divider says the day.
 *
 * The Inbox draws a row's notices with the same component, under no divider
 * and no subject: the Inbox row is what they are about.
 */

import type { DetailField, Tone } from "../../activity";
import type { PulseSource } from "../../types";
import { Avatar, ICON, LinkedText, RelativeTime, absolute, cn, type LucideIcon, type Mark } from "../../ui";
import { isoOf } from "../../i18n/format.mjs";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { t } from "../../i18n/l10n.mjs";
import { foldWords } from "./pulseModel.mjs";

export interface PulseItem {
  key: string;
  seq: number;
  at: number;
  text: string;
  tone: Tone;
  concept: string;
  /** What the row is about — the door the sentence opens, when there is one. */
  source: PulseSource;
  author?: string;
  title?: string;
  /** A kit glyph, or a tool's mark (git). */
  icon?: LucideIcon | Mark;
  detail?: DetailField[];
  /** The engine's fact of a happening its journal already tells: held, never drawn (`pulseModel.itemOf`). */
  echo?: boolean;
  /** What the row is about is gone: it says what happened and opens nothing. */
  gone?: boolean;
}

// The routine spine (a step started, a step done) recedes so a line that
// asks something — waiting, failed — is what the eye lands on in a busy feed;
// the row's subject keeps full ink, so every run still says what it is about.
// Receding is the secondary ink, never alpha: words on glass stay solid.
const TONE_CLASS: Record<Tone, string> = {
  spine: "text-text-dim",
  dim: "text-text-dim",
  fail: "text-danger",
  wait: "text-accent-ink",
  warn: "text-warn",
  danger: "text-danger",
};

// The glyph says the tone with the sentence: a failure told by its words'
// hue alone is one a glance down the glyph column passes over.
const GLYPH_CLASS: Record<Tone, string> = {
  spine: "text-text-dim",
  dim: "text-text-dim",
  fail: "text-danger",
  wait: "text-accent-ink",
  warn: "text-warn",
  danger: "text-danger",
};

/** The detail's element id, for the fold that opens it. */
const detailId = (key: string): string => `pulse-detail-${key}`;

export function PulseRow({
  item,
  subject,
  heading,
  continues = false,
  name,
  underDay = false,
  expanded,
  hasDoor,
  onOpen,
  onToggle,
}: {
  item: PulseItem;
  /** What the row is about, whether or not it is drawn here. */
  subject?: string;
  /** The subject, said on this row: a run's first, and every twelfth after. */
  heading?: string;
  /** The run goes on: the subject's column stays, blank. */
  continues?: boolean;
  /** The author's name, resolved by the workspace; never the key. */
  name?: string;
  /** The row stands under its day's divider: past the hour, its time of day. */
  underDay?: boolean;
  expanded: boolean;
  hasDoor: boolean;
  onOpen: () => void;
  onToggle: () => void;
}) {
  const ws = useWorkspace();
  const Glyph = item.icon;
  const iso = isoOf(item.at);
  const words = (
    <>
      {(heading !== undefined || continues) && (
        <span title={heading} className={cn("w-[24%] max-w-56 min-w-28 shrink-0 truncate", item.gone ? "text-text-dim" : "font-medium text-text")}>
          {/* Blank to the eye where the run goes on; still the row's subject to a reader who cannot see the column. */}
          {heading ?? <span className="sr-only">{subject}</span>}
        </span>
      )}
      {/* The author's name, not their key. `Avatar` is a colour and two
          letters; a hex string beside it is not a second identifier, it is
          noise the reader has to skip on every row. */}
      {name && <span className="shrink-0 text-text-dim">{name}</span>}
      <span title={item.text} className={`min-w-0 flex-1 truncate ${TONE_CLASS[item.tone]}`}>{item.text}</span>
    </>
  );
  const line = "flex min-w-0 flex-1 items-baseline gap-2 rounded-control px-1 py-1 text-left";
  return (
    <div data-feed-row="" className="rounded-control">
      <div className="flex h-row w-full items-center gap-2 px-2 text-xs">
        {item.detail ? (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={expanded ? detailId(item.key) : undefined}
            aria-label={foldWords(item.text, expanded)}
            className="anim inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-control text-text-dim hover:bg-surface-2 hover:text-text"
          >
            <ICON.collapsed size={13} aria-hidden className={cn("anim", expanded && "rotate-90")} />
          </button>
        ) : (
          <span aria-hidden className="w-6 shrink-0" />
        )}
        {/* The author's initials come from their name, never their key: a hex pair is no one's face. */}
        {item.author ? <Avatar id={item.author} name={name} photo={ws.photoOf(item.author)} size={16} /> : <span aria-hidden className="w-4 shrink-0" />}
        <span aria-hidden className={`flex w-3.5 shrink-0 justify-center ${GLYPH_CLASS[item.tone]}`}>{Glyph && <Glyph size={13} />}</span>
        {hasDoor ? (
          <button type="button" data-feed-door="" onClick={onOpen} className={`anim ${line} hover:bg-surface-2`}>
            {words}
          </button>
        ) : (
          <p className={line}>{words}</p>
        )}
        <RelativeTime at={item.at} underDay={underDay} className="w-14 shrink-0 text-right" />
      </div>
      {expanded && item.detail && (
        <dl id={detailId(item.key)} className="mr-2 mb-1 ml-21.5 space-y-1.5 rounded-control border border-border bg-surface px-3 py-2">
          {/* The moment, whole: the row's cell says an age or a time of day, and its tooltip is a pointer's. */}
          {iso !== null && (
            <div>
              <dt className="text-2xs font-semibold text-text-dim">{t("pulse-pulse-row-when")}</dt>
              <dd className="tnum text-2xs text-text">
                <time dateTime={iso}>{absolute(item.at)}</time>
              </dd>
            </div>
          )}
          {item.detail.map((f) => (
            <div key={f.label}>
              <dt className="text-2xs font-semibold text-text-dim">{f.label}</dt>
              {/* `pre-wrap`, because evidence and a rejected result's output
                  are the two things here that were written with newlines in
                  them and mean less without. */}
              <LinkedText as="dd" className="text-2xs whitespace-pre-wrap break-words text-text" text={f.value} />
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
