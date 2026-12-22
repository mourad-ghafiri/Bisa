/**
 * A list of words that is read, not edited: a workflow's tags, a filter's
 * branches, while their form cannot change.
 *
 * The editing controls draw each word as a button that removes it and a
 * line that adds the next; disabled, those were buttons at part ink and a
 * dead line still inviting a word. Read, the words are text — whole, at
 * full ink, a list a screen reader counts — and nothing invites an edit.
 * An empty list says so.
 */

import { cn } from "./cn";
import { t } from "../i18n/l10n.mjs";

export function ReadWords({ words, mono = false }: { words: readonly string[]; /** The words are the machine's — a glob, a topic, an id. */ mono?: boolean }) {
  if (words.length === 0) return <p className="text-xs text-text-dim">{t("ui-read-words-none")}</p>;
  return (
    <ul className="flex flex-wrap items-center gap-1">
      {words.map((word, i) => (
        <li key={`${i}:${word}`} className={cn("inline-flex h-5 max-w-full items-center rounded-full bg-surface-2 px-2 text-2xs text-text", mono && "font-mono")}>
          <span className="truncate">{word}</span>
        </li>
      ))}
    </ul>
  );
}
