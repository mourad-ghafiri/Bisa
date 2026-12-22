/**
 * Long text folded to its first sentence, with one control to show the rest
 * (rendered as markdown) and fold it back. The words and the cut are
 * `foldModel.mjs`'s; this draws. A text that fits in one sentence has no
 * control at all — a chevron with nothing behind it is a lie.
 *
 * Remembered per `storeKey` when one is given (`collapsedStore`), so a thread
 * a person opened stays open across a refresh; local otherwise.
 *
 * `plain` shows the opened text as it was written — line breaks kept, nothing
 * rendered — for text whose own marks are part of it (an agent's prompt: its
 * `#`, `*` and `<tags>` are instructions, not formatting).
 */

import { useState } from "react";
import { cn } from "./cn";
import { ICON } from "./icons";
import { Markdown } from "./Markdown";
import { Tooltip } from "./Tooltip";
import { useCollapsed } from "./collapsedStore";
import { firstSentence, foldLabel, needsFold } from "./foldModel.mjs";

function Fold({ text, className, open, toggle, plain }: { text: string; className?: string; open: boolean; toggle: () => void; plain?: boolean }) {
  const foldable = needsFold(text);
  return (
    <div className={cn("flex min-w-0 items-start gap-1", className)}>
      {open && foldable ? (
        plain ? <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-text">{text}</p> : <Markdown text={text} className="min-w-0 flex-1" />
      ) : (
        <span className="min-w-0 flex-1 text-text" title={foldable ? undefined : text}>
          {firstSentence(text)}
        </span>
      )}
      {foldable && (
        <Tooltip label={foldLabel(open)}>
          <button
            type="button"
            aria-expanded={open}
            aria-label={foldLabel(open)}
            onClick={toggle}
            className="anim mt-px flex h-4 w-4 shrink-0 items-center justify-center rounded text-text-dim hover:bg-surface-2 hover:text-text"
          >
            {open ? <ICON.expanded size={11} aria-hidden /> : <ICON.collapsed size={11} aria-hidden />}
          </button>
        </Tooltip>
      )}
    </div>
  );
}

function StoredFold({ text, className, storeKey, plain }: { text: string; className?: string; storeKey: string; plain?: boolean }) {
  const [collapsed, toggle] = useCollapsed(storeKey, true);
  return <Fold text={text} className={className} open={!collapsed} toggle={toggle} plain={plain} />;
}

function LocalFold({ text, className, plain }: { text: string; className?: string; plain?: boolean }) {
  const [open, setOpen] = useState(false);
  return <Fold text={text} className={className} open={open} toggle={() => setOpen((o) => !o)} plain={plain} />;
}

export function FoldedText({ text, className, storeKey, plain }: { text: string; className?: string; storeKey?: string; plain?: boolean }) {
  return storeKey ? <StoredFold text={text} className={className} storeKey={storeKey} plain={plain} /> : <LocalFold text={text} className={className} plain={plain} />;
}
