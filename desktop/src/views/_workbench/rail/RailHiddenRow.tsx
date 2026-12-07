/**
 * The *Hidden* heading — the last of a tab that holds something the person
 * hid, and the way back to it (`projectRailModel.railRows`, `rail.hidden`):
 * the crossed eye, the word, who is working in what it holds — the marks a
 * heading wears, so nothing that needs the person goes silent by being
 * hidden — and how many things are hidden. Folded until opened; it only
 * folds, so it has no verbs of its own: each row under it carries the eye
 * that shows it again.
 */

import { CountBadge, ICON } from "../../../ui";
import type { TreeRowState } from "../../../ui";
import type { HiddenHeadingRow } from "../projectRailModel.mjs";
import { hiddenHeadingWords } from "../railHiddenModel.mjs";
import { headingSpacing, rowTreatment } from "../railStyleModel.mjs";
import { HeadingHarnesses } from "./RailHeadingRow";
import { RailRow } from "./RailRow";
import { RailGlyph, RailTwisty } from "./RailTwisty";

export function RailHiddenRow({
  row,
  rs,
  first,
  harnessLabels,
  onToggle,
}: {
  row: HiddenHeadingRow;
  rs: TreeRowState;
  /** The first row of the list wears no space above. */
  first: boolean;
  harnessLabels: Record<string, string>;
  onToggle: () => void;
}) {
  const words = hiddenHeadingWords(row.count);
  return (
    <RailRow rs={rs} treatment={rowTreatment({ kind: "hidden" })} className={headingSpacing(first) === "section" ? "mt-3" : undefined} title={words.tip} onClick={onToggle}>
      <RailTwisty open={!row.collapsed} onToggle={onToggle} />
      <RailGlyph className="text-text-dim">
        <ICON.eyeOff size={12} aria-hidden />
      </RailGlyph>
      <span className="min-w-0 flex-1 truncate text-2xs font-semibold">{row.label}</span>
      {row.harnesses.length > 0 && <HeadingHarnesses harnesses={row.harnesses} labels={harnessLabels} />}
      <CountBadge count={row.count} tone="quiet" title={words.count} />
    </RailRow>
  );
}
