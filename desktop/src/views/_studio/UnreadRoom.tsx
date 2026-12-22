/**
 * A room that could not be read — a channel, a direct message: said, never
 * drawn as a conversation with nobody in it, where a post would reach
 * nothing.
 *
 * With the node away the reason is the frame's one sentence
 * (`nodeAwayWords`), not the transport's raw words a third time; with the
 * node answering it is the read's own failure. Words typed in the room's box
 * before are kept on this machine (`ui/Composer.tsx`), and the room says so
 * — nobody should wonder whether a half-written message went with the node.
 */

import { nodeAwayWords } from "../../shell/workspaceLoadModel.mjs";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { ErrorNote, hasComposerDraft } from "../../ui";
import { t } from "../../i18n/l10n.mjs";

export function UnreadRoom({ scope, error, retry }: { scope: string; error: string; retry: () => void }) {
  const ws = useWorkspace();
  return (
    <div className="flex flex-col gap-2 p-6">
      <ErrorNote error={ws.offline ? nodeAwayWords() : error} retry={retry} />
      {hasComposerDraft(scope) && <p className="text-2xs text-text-dim">{t("studio-unread-room-draft-kept")}</p>}
    </div>
  );
}
