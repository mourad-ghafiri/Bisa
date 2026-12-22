/**
 * The holder word alone — who a goal waits on — as a chip. One vocabulary
 * for Goals, the Inbox header, Teams and the omnibox, so "whose move is it"
 * reads the same everywhere. The word comes from the node (`Goal::holder` in
 * the core); the model words and tones it (`holderChip`) — a goal nobody
 * holds by how it ended: *Finished*, *Failed* with a glyph, *Closed* — and
 * this file only draws it.
 */
import { Chip, ICON, Tooltip, type Tone } from "../../ui";
import type { Holder, RunStrip } from "../../types";
import { failureWords, holderChip } from "./goalStripModel.mjs";

const TONE: Record<string, Tone> = {
  warn: "warn",
  accent: "accent",
  text: "neutral",
  "text-dim": "quiet",
  ok: "ok",
  danger: "danger",
};

export function HolderBadge({
  holder,
  strip,
  closed = false,
  mode,
}: {
  holder: Holder;
  strip?: RunStrip | null;
  /** A person closed the goal: its last word, whatever its run came to. */
  closed?: boolean;
  /** The goal's mode, as its row carries it: a design nobody draws is the person's to design. */
  mode?: string | null;
}) {
  const chip = holderChip(holder, strip, closed, mode);
  const drawn = (
    <Chip tone={TONE[chip.tone] ?? "quiet"} icon={chip.failed ? ICON.danger : undefined}>
      {/* A chip stands alone at the head of its row, so its word begins with a capital; the model keeps the word as it reads mid-sentence. */}
      <span className="inline-block first-letter:uppercase">{chip.label}</span>
    </Chip>
  );
  // Where a failed goal failed, in the kit's tooltip — the pointer's and the keyboard's, in the app's own look.
  const why = chip.failed ? failureWords(strip ?? undefined) : null;
  if (!why) return drawn;
  return (
    <Tooltip label={why}>
      <span className="inline-flex">{drawn}</span>
    </Tooltip>
  );
}
