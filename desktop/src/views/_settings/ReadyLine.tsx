/**
 * A readiness said in two parts: a chip of a word or two — in its tone, with
 * the tone's glyph, so the state is never colour alone — and the sentence
 * that says where and why, beside it and wrapping at the measure.
 *
 * The sentence is never inside the chip: a chip does not wrap, and a
 * sentence set in one ran out of its card, and out of the window, at 1024.
 * The words are the panel's model's (`decisionsModel.readyLine`,
 * `securityRules.readinessLine`).
 */

import { Chip, ICON } from "../../ui";

interface Line {
  tone: "ok" | "warn" | "danger" | "quiet";
  /** The chip's word; none while nothing is known yet. */
  word: string | null;
  text: string;
}

/** The glyph a tone wears; a quiet state has none. */
const GLYPH = { ok: ICON.ok, warn: ICON.warn, danger: ICON.warn, quiet: undefined } as const;

export function ReadyLine({ line }: { line: Line }) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
      {line.word && (
        <Chip tone={line.tone} icon={GLYPH[line.tone]} className="shrink-0">
          {line.word}
        </Chip>
      )}
      <p className="max-w-measure min-w-0 flex-1 basis-48 text-2xs leading-relaxed text-text-dim">{line.text}</p>
    </div>
  );
}
