/**
 * How one thing is installed (16 — The setup gate): this platform's official
 * lines, each with a Copy button, how to check it landed, how to sign in
 * when the tool needs it, and the page the lines come from. One component
 * for the setup gate's cards and for Settings › Capabilities › Harnesses —
 * the page the gate's door opens — so the two cannot say different things.
 *
 * It installs nothing and runs no command: a line is copied, the page is
 * opened in the person's own browser (`openExternal`, never a link).
 */

import { openExternal } from "../api";
import type { InstallHint as Hint } from "../types";
import { Button, ICON, copyText, useToast } from "../ui";
import { codeSpans, commandsFor, linesCaption } from "./setupModel.mjs";
import { t } from "../i18n/l10n.mjs";
import { rich } from "../i18n/rich";

/** A sentence the node wrote, its backticked words drawn as code (`setupModel.codeSpans`). */
export function Coded({ text }: { text: string }) {
  return (
    <>
      {codeSpans(text).map((span, n) =>
        span.code ? (
          <code key={n} className="font-mono">
            {span.text}
          </code>
        ) : (
          span.text
        ),
      )}
    </>
  );
}

/** One official install line, with a Copy button. */
function CommandLine({ command }: { command: string }) {
  const toast = useToast();
  return (
    <div className="flex items-center gap-2 rounded-control bg-surface-2/50 py-1 pl-2.5 pr-1">
      <code className="min-w-0 flex-1 truncate font-mono text-2xs text-text" title={command}>
        {command}
      </code>
      {/* Named by its line: a page of install lines is otherwise one name, *Copy*, twenty times. */}
      <Button size="sm" variant="ghost" aria-label={t("shell-setup-gate-copy-line", { command })} onClick={() => void copyText(command).then((ok) => (ok ? toast.ok(t("shell-setup-gate-copied")) : toast.error(t("shell-setup-gate-clipboard-refused"))))}>
        <ICON.copy size={11} aria-hidden />
        {t("shell-setup-gate-copy")}
      </Button>
    </div>
  );
}

export function InstallHint({ hint, platform }: { hint: Hint; platform: string }) {
  const toast = useToast();
  const lines = commandsFor(hint, platform);
  const caption = linesCaption(lines.length);
  return (
    <div className="flex flex-col gap-1.5">
      {/* Two lines read as two steps; one is enough, and the caption says so. */}
      {caption && <p className="text-2xs leading-relaxed text-text-dim">{caption}</p>}
      {lines.map((c) => (
        <CommandLine key={c} command={c} />
      ))}
      {hint.verify && <p className="text-2xs leading-relaxed text-text-dim">{rich("shell-setup-gate-then-check-landed", { verify: <code className="font-mono">{hint.verify}</code> })}</p>}
      {hint.sign_in && <p className="text-2xs leading-relaxed text-text-dim">{rich("shell-setup-gate-sign", { how: <Coded text={hint.sign_in} /> })}</p>}
      <div>
        <Button size="sm" variant="ghost" onClick={() => void openExternal(hint.url).catch(() => toast.error(t("shell-setup-gate-browser-did-open")))}>
          <ICON.open size={11} aria-hidden />
          {t("shell-setup-gate-open-official-docs")}
        </Button>
      </div>
    </div>
  );
}
