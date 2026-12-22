/**
 * Everything owed to a person on this goal — or on this run of the
 * workspace — in one band under the header: every open question and gate
 * as an answerable card — the very card the Inbox shows, so answering here
 * or there is one act, decided through each ask's own home. The node's
 * `needs_actions_for` feeds both, live gates or the asks rebuilt from the
 * run, so a question from a previous session shows here too. Hidden when
 * nothing is owed.
 *
 * How it stands is `yourMoveModel`'s to say: open over a tab that reads
 * downward, folded to its head — how many things wait, what the first one
 * asks, *Answer* — over one that needs its height whole, and wherever the
 * asks would take more than half of the scrollport. Folded, the cards stay
 * mounted: an answer half typed is not lost to a fold. The step list's
 * "decide it" opens it on the way (`scrollToYourMove`).
 *
 * It is sticky over the scrolling steps but no pane, so it frosts nothing: it
 * lays its own ground — `surface` over `bg`, the sheet's pair — so the rows
 * under it never read through it.
 */
import { useEffect, useRef, useState } from "react";
import type { InputDef, NeedsAction } from "../../types";
import { Button, ICON } from "../../ui";
import { NeedsActionCard } from "../_studio/NeedsAction";
import { namesAdoption } from "./proposalRouting.mjs";
import { bandFolded, bandHead, bandTall } from "./yourMoveModel.mjs";
import { prefersReducedMotion } from "../../shell/motion";
import { t } from "../../i18n/l10n.mjs";

const YOUR_MOVE_ATTR = "data-your-move";
/** What `scrollToYourMove` says to the band on its way: stand open. */
const OPEN_EVENT = "bisa:your-move-open";

export function YourMoveBand({
  actions,
  adoptInputs,
  onResolved,
  roomy = true,
}: {
  actions: NeedsAction[];
  /** The proposed workflow's inputs, asked for beside an adoption's Approve. */
  adoptInputs: InputDef[] | null;
  onResolved: () => void;
  /** The tab under the band reads downward and can spare the height (Progress); over any other the band stands folded until asked. */
  roomy?: boolean;
}) {
  const band = useRef<HTMLElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  // A person's word on the fold — `null` until they say one — and whether the open asks were measured too tall for the scrollport.
  const [said, setSaid] = useState<boolean | null>(null);
  const [tall, setTall] = useState(false);
  const owed = actions.length > 0;
  const folded = bandFolded({ said, roomy, tall });
  const head = bandHead(actions, folded);

  // Measured while the asks are in view: the band whole — its head and its asks, past its own cap —
  // against the scrollport it heads, as either changes size.
  useEffect(() => {
    const el = band.current;
    const asks = cards.current;
    const port = el?.parentElement;
    if (!owed || folded || !el || !asks || !port) return;
    const measure = () => setTall((was) => was || bandTall(el.scrollHeight, port.clientHeight));
    const ro = new ResizeObserver(measure);
    ro.observe(asks);
    ro.observe(port);
    return () => ro.disconnect();
  }, [owed, folded]);

  // The step list's "decide it": the band opens as it is brought into view.
  useEffect(() => {
    const el = band.current;
    if (!owed || !el) return;
    const open = () => setSaid(false);
    el.addEventListener(OPEN_EVENT, open);
    return () => el.removeEventListener(OPEN_EVENT, open);
  }, [owed]);

  if (!head) return null;
  return (
    <section
      ref={band}
      {...{ [YOUR_MOVE_ATTR]: "" }}
      aria-label={t("goal-your-move-band-move")}
      className="sticky top-0 z-10 max-h-[40vh] overflow-y-auto border-b border-accent/40 bg-bg"
    >
      <div className="bg-surface px-4 py-3">
        {/* Under the same cap as the step rows below it: on a wide window an ask is not a card twelve hundred pixels long over a list of nine hundred. */}
        <div className="max-w-4xl">
        <div className={`flex items-center gap-2 ${folded ? "" : "mb-2"}`}>
          <ICON.waiting size={13} aria-hidden className="shrink-0 text-accent-ink" />
          <h3 className="shrink-0 text-xs font-semibold text-accent-ink">{t("goal-your-move-band-move")}</h3>
          {head.counted && <span className="tnum shrink-0 text-2xs text-text-dim">{head.count}</span>}
          {/* Folded, the head says what is asked — the first ask's own words — so the band is never a bare count. */}
          {folded && <span title={head.line} className="min-w-0 truncate text-2xs text-text">{head.line}</span>}
          <Button size="sm" variant={folded ? "default" : "ghost"} className="ml-auto shrink-0" aria-expanded={!folded} onClick={() => setSaid(!folded)}>
            {folded ? t("goal-your-move-band-answer") : t("goal-your-move-band-fold")}
          </Button>
        </div>
        <div ref={cards} hidden={folded} className="flex flex-col gap-2">
          {actions.map((a, i) => (
            <NeedsActionCard
              key={a.gate_id ?? `durable:${a.step ?? i}`}
              action={a}
              inputs={namesAdoption(a.subject) ? (adoptInputs ?? []) : undefined}
              onResolved={onResolved}
            />
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}

/** Bring the band into view, open — the step list's "decide it" gesture; a jump, not a glide, for a person who asked for less motion. `nearest`: only what must move does — the band heads its scrollport, so that is its top — and no ancestor that cannot scroll is nudged. */
export function scrollToYourMove(): void {
  const el = document.querySelector(`[${YOUR_MOVE_ATTR}]`);
  el?.dispatchEvent(new Event(OPEN_EVENT));
  el?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
}
