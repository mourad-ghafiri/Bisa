/**
 * Who a message that names nobody reaches — the chip a composer draws before
 * the addressed ones (`AddressTray`'s `lead`), in the IDE's conversation and
 * in a channel alike. It is not an addressee: it joins no mention and
 * persists nowhere; it says what the engine will do with silence
 * (`agentRailModel.addressee`, `channelAddressee`).
 *
 * The sentence is the chip's whole meaning, so it is said to a pointer (the
 * tooltip) and to a screen reader (the words beside the name), never by a
 * native title alone.
 */

import { ICON, Tooltip } from "../../ui";
import { t } from "../../i18n/l10n.mjs";

export function UnaddressedChip({ name }: { name: string }) {
  const words = t("studio-conversation-thread-unaddressed-message-reaches", { reaches: name });
  return (
    <Tooltip label={words}>
      <span className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full border border-border px-2 text-2xs text-text-dim">
        <ICON.agent size={11} aria-hidden />
        <span aria-hidden className="max-w-32 truncate">
          {name}
        </span>
        <span className="sr-only">{words}</span>
      </span>
    </Tooltip>
  );
}
