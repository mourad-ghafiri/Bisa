/**
 * What the person hid from the rail, and the **one writer** of it
 * (`rail.hidden`, machine scope — `railHiddenModel`).
 *
 * A click answers at once: the rail draws the value it just wrote until the
 * settings store says the same, or reads anything after the node took the
 * write (`railHiddenModel.settled`), so a hide does not wait for the node's
 * round trip — and two hides in a row are each made from what the one before
 * wrote, never from a store that has not caught up, which would lose the
 * first. Once the node took a write the settings are read again here, so the
 * hold ends on a read that left after it and never on one that raced it; the
 * bus's `settings_changed` asks for the same read. What the act is said with waits for the node's
 * answer (`written`), as every other act of the rail does: a write the node
 * refuses is said as the failure it is, alone, and let go — the rail falls
 * back to what the store holds.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../../api";
import { settingOf } from "../../../shell/settingsModel.mjs";
import { failureText, useToast } from "../../../ui";
import { settled } from "../railHiddenModel.mjs";
import type { RailHidden, WrittenHidden } from "../railHiddenModel.mjs";

export function useRailHidden(
  resolved: readonly { key: string; value: unknown }[] | null,
  /** Read the settings again — the store's own door (`useResolvedSettings`). */
  reload: () => void,
): {
  /** What is hidden, as the rail draws it now. */
  hidden: RailHidden;
  /**
   * Write the next value, made from the current one; a change that changes
   * nothing writes nothing. `written` runs once the node took the write.
   */
  change: (next: (now: RailHidden) => RailHidden, written?: () => void) => void;
} {
  const toast = useToast();
  const stored = useMemo(() => settingOf(resolved ?? [], "rail.hidden", {}) as RailHidden, [resolved]);
  const [written, setWritten] = useState<WrittenHidden | null>(null);
  // The store's value, and the write in hand, as they stand when an answer arrives.
  const storedNow = useRef(stored);
  storedNow.current = stored;
  const inHand = useRef<WrittenHidden | null>(null);
  inHand.current = written;

  const hidden = written ? written.value : stored;
  const hiddenNow = useRef(hidden);
  hiddenNow.current = hidden;

  /** Let the write in hand go once the store has caught up with it. */
  const release = useCallback(() => {
    const held = inHand.current;
    if (held && settled(held, storedNow.current)) {
      inHand.current = null;
      setWritten(null);
    }
  }, []);
  useEffect(release, [release, stored, written]);

  const change = useCallback(
    (next: (now: RailHidden) => RailHidden, onWritten?: () => void) => {
      const value = next(hiddenNow.current);
      if (value === hiddenNow.current) return;
      const write: WrittenHidden = { value, since: null };
      hiddenNow.current = value;
      inHand.current = write;
      setWritten(write);
      api.setSettings("machine", { "rail.hidden": value }).then(
        () => {
          onWritten?.();
          // A later write took over: this answer is about a value nobody draws.
          if (inHand.current !== write) return;
          const taken: WrittenHidden = { value, since: storedNow.current };
          inHand.current = taken;
          setWritten(taken);
          reload();
        },
        (e: unknown) => {
          toast.error(failureText("workbench", "project-rail-failed", e));
          if (inHand.current !== write) return;
          inHand.current = null;
          setWritten(null);
        },
      );
    },
    [toast, reload],
  );

  return { hidden, change };
}
