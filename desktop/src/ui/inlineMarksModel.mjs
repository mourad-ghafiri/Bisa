/**
 * The marks a catalog sentence carries, read into parts (`ui/Marked.tsx`).
 *
 * The settings registry's words are one catalog for two readers: the CLI
 * prints a help sentence as it is, where `` `npm run dev` `` reads as a
 * command; the desktop printed the same characters, ticks and stars and all,
 * as if they were the sentence. Three marks, and no more: backticks hold
 * code, said as written (a star or a bracket inside is the code's own);
 * stars that hug their words are emphasis, a pair of pairs is strong. A star
 * alone, a glob (`*.rs`), arithmetic and a tick nobody closed are what they
 * look like: text.
 *
 * Not Markdown: no blocks, no links, no nesting. A sentence is a sentence.
 */

const MARK = /`([^`\n]+)`|\*\*([^\s*](?:[^*\n]*[^\s*])?)\*\*|\*([^\s*](?:[^*\n]*[^\s*])?)\*/g;

/** Whether the character at `at` is part of a word, so a star beside it is not a mark. */
const wordAt = (text, at) => /\w/.test(text.charAt(at));

/**
 * @param {string | null | undefined} text
 * @returns {{kind: "text" | "code" | "em" | "strong", text: string}[]}
 */
export function inlineMarks(text) {
  const source = String(text ?? "");
  const parts = [];
  const say = (kind, words) => {
    if (!words) return;
    const last = parts[parts.length - 1];
    if (kind === "text" && last?.kind === "text") last.text += words;
    else parts.push({ kind, text: words });
  };
  let from = 0;
  MARK.lastIndex = 0;
  for (let m = MARK.exec(source); m; m = MARK.exec(source)) {
    const end = m.index + m[0].length;
    // Stars inside a word (`2*3*4`, `a*b*`) multiply and match; they do not stress. The whole run is
    // passed over: looking again one star in read `a**b**c` as an emphasis between two stray stars.
    if (m[1] === undefined && (wordAt(source, m.index - 1) || wordAt(source, end))) continue;
    say("text", source.slice(from, m.index));
    if (m[1] !== undefined) say("code", m[1]);
    else if (m[2] !== undefined) say("strong", m[2]);
    else say("em", m[3]);
    from = end;
  }
  say("text", source.slice(from));
  return parts;
}
