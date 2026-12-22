/**
 * A catalog sentence drawn with its marks (`inlineMarksModel.mjs`): code in
 * the mono face, emphasis and strong as themselves — never the ticks and
 * stars that carried them. For words the registry writes once for the CLI
 * and the desktop alike: a setting's help.
 */

import { inlineMarks } from "./inlineMarksModel.mjs";

export function Marked({ text }: { text: string | null | undefined }) {
  return (
    <>
      {inlineMarks(text).map((part, i) =>
        part.kind === "code" ? (
          <code key={i} className="font-mono">{part.text}</code>
        ) : part.kind === "strong" ? (
          <strong key={i} className="font-medium text-text">{part.text}</strong>
        ) : part.kind === "em" ? (
          <em key={i}>{part.text}</em>
        ) : (
          part.text
        ),
      )}
    </>
  );
}
