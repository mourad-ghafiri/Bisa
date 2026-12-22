/**
 * The doors under a tray of chips (ide/03 §Annotate, ide/18, ide/19): an
 * optional message, and the two doors the editor's selection toolbar has
 * too — **Send**, to the agent the chip beside it names (the request's own
 * agent where it has one and the workspace has it, else the project's
 * default, the General Agent unless the project says otherwise — chosen up
 * front so one click sends; another is one pick away on the same
 * `AgentPicker`, kept per kind of request), the request going to the
 * checkout's conversation with one chip per row, and the Agent pane
 * opening; and **Attach**, which puts the same chips in the pane's tray and
 * sends nothing. Either empties the draft; *Clear* does too, at once, with
 * the way back on its toast (`onClear`, the caller's `useTrayClear`). A send
 * remembers its agent for the document hand-offs that lead with the last
 * one used. A caller that knows how its rows read as plain words
 * (`harness`) gets a third door, **To a harness** (`HarnessHandoffMenu`):
 * the same request typed into a harness of the person's own, which keeps
 * the draft.
 *
 * The rows are the caller's — `AnnotationRows` for an annotated page,
 * `CaptureRows` for a device's screen — and so are the chips and **what
 * Send asks** (`TrayAsk`: the message, the tooltip, the toast, the agent it
 * leads with — an edit for an annotated page, a change or a review for a
 * capture): `AnnotationTray` and `CaptureTray` are the two wrappers. This
 * file draws and asks; it computes nothing.
 */

import { useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../api";
import type { ContextRef } from "../../types";
import { Button, ICON, TextInput, Tooltip, useToast } from "../../ui";
import { AgentPicker, useAgentChoice } from "../_work/AgentPicker";
import { attempt } from "../_work/useAsync";
import { attachContext } from "./agentPaneStore";
import { ensureConversation } from "./conversationsStore";
import { handOffWords } from "./conversationPaneModel.mjs";
import { fitsBudget } from "./contextChips.mjs";
import type { TrayAsk } from "./editorAgentModel.mjs";
import { HarnessHandoffMenu } from "./HarnessHandoffMenu";
import { rememberAgent } from "./rememberedAgent";
import { showRightPanel } from "./rightPanelStore";
import { t } from "../../i18n/l10n.mjs";

/** A secondary door's word, folded to its glyph where the doors' line is narrower than they fit in: off the line, still the door's name (the device bar's rule). */
const DOOR_WORD = "sr-only @lg:not-sr-only";

/** Nobody picked yet, for any kind of request. */
const NO_PICKS: Readonly<Record<string, string>> = Object.freeze({});

export function ContextTray({
  wid,
  pid,
  chips,
  count,
  message,
  onMessage,
  ask,
  noun,
  title,
  rows,
  lead,
  harness,
  onSent,
  onDone,
  onClear,
}: {
  wid: string;
  /** The project, for its default agent. */
  pid: string | null;
  /** One chip per row, in row order. */
  chips: readonly ContextRef[];
  count: number;
  message: string;
  onMessage: (next: string) => void;
  /** What Send asks: the message, the words around it, the agent it leads with — the caller's, whole. */
  ask: TrayAsk;
  /** The rows' noun, plural: *annotations*, *captures*. */
  noun: string;
  /** The tray's name, as assistive technology reads it: *Annotations*, *Captures* — the caller's own message, never the noun recased in code. */
  title: string;
  rows: ReactNode;
  /** What stands before the message, when the caller offers more than one request: a capture tray's two modes. */
  lead?: ReactNode;
  /**
   * The rows as a harness should read them (ide/18 §Annotating a page, ide/19
   * §Captures), when the caller can say — an annotation by its element, a
   * capture by its picture's path. Present, the tray offers **To a harness**
   * beside Attach.
   */
  harness?: { words: () => string } | null;
  /** The request landed in a conversation, as this agent. */
  onSent?: (landing: { id: string }, agentId: string) => void;
  /** The rows left the tray — sent or attached. */
  onDone: () => void;
  /** *Clear*: the rows go at once, and the caller offers the way back. */
  onClear: () => void;
}) {
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const scope = `workstream:${wid}`;
  const over = !fitsBudget([...chips]);
  // The request's own agent up front where the workspace has it, else the
  // project's default — the General Agent unless the project says otherwise
  // — and whatever the person picks on the chip after, kept per kind of
  // request: who was picked for a change says nothing of who reviews.
  const [picked, setPicked] = useState(NO_PICKS);
  const wanted = picked[ask.kind] ?? null;
  const { chosen } = useAgentChoice(pid, wanted, ask.prefers);

  // A request is only ever sent to a conversation — the one this checkout is
  // on, or a new one about it — never to a session the engine runs. The one
  // other place it can go is the person's own terminal, by their choice
  // (`HarnessHandoffMenu`), which is no session of the engine's.
  const send = () => {
    if (sending || count === 0 || over || !chosen || !pid) return;
    const agentId = chosen.id;
    rememberAgent(agentId);
    const agentName = chosen.name;
    setSending(true);
    let started = false;
    void attempt(
      async () => {
        const landing = await ensureConversation(wid, pid);
        started = landing.started;
        await api.postConversationMessage(landing.id, ask.body(agentId, [...chips]));
        onSent?.(landing, agentId);
      },
      (why) => {
        setSending(false);
        toast.error(why);
      },
      () => {
        setSending(false);
        toast.ok(started ? handOffWords(agentName, true) : ask.sent(agentName));
        onDone();
        showRightPanel("agents", scope);
      },
    );
  };

  const attach = () => {
    if (count === 0) return;
    for (const chip of chips) attachContext(chip, scope);
    toast.ok(count === 1 ? t("workbench-context-tray-attached-write-message-agent-panel") : t("workbench-context-tray-attached-write-message-agent-panel-2", { count, noun }));
    onDone();
  };

  // Where the doors have a line of their own, the two secondary ones fold to their glyphs in a pane too narrow for the line.
  const word = lead ? DOOR_WORD : undefined;
  // A floor under the message: in a narrow pane the doors wrap below it, and the field is never squeezed to a few letters.
  const field =<TextInput value={message} placeholder={t("workbench-context-tray-word-agent-optional")} aria-label={t("workbench-context-tray-message-send", { noun })} className="min-w-40 flex-1 basis-40 text-2xs" onChange={(e) => onMessage(e.target.value)} />;
  const doors = (
    <>
      {/* Who, then the act: one unit, so a narrow pane never wraps Send away from the agent it sends to. */}
      <span className="inline-flex items-center gap-2">
        <AgentPicker agentId={wanted} preferred={ask.prefers} pid={pid} onChoose={(agent) => setPicked((was) => ({ ...was, [ask.kind]: agent }))} disabled={sending} />
        {/* The hint while somebody can be sent to; with nobody, the button says why itself (`disabledReason`: a tip around a dead button is never seen). */}
        <Tooltip label={chosen ? ask.hint(chosen.name) : ""} active={Boolean(chosen)}>
          {/* Primary once there is something to send: an empty tray asks for nothing yet, and the note box's Add is the one act on screen. */}
          <Button size="sm" variant={count > 0 ? "primary" : "default"} disabled={count === 0 || over || sending || !chosen} disabledReason={chosen ? undefined : t("workbench-context-tray-no-agent-can-reached-from-workstream")} onClick={send}>
            <ICON.agent size={12} aria-hidden />{t("workbench-context-tray-send")}</Button>
        </Tooltip>
      </span>
      {harness && count > 0 && !over && <HarnessHandoffMenu wid={wid} noun={noun} words={harness.words} disabled={sending} wordClassName={word} />}
      <Tooltip label={t("workbench-context-tray-attach-them-agent-panel-nothing-sent")}>
        <Button size="sm" variant="ghost" disabled={count === 0 || over || sending} onClick={attach}>
          <ICON.attach size={12} aria-hidden /><span className={word}>{t("workbench-context-tray-attach")}</span></Button>
      </Tooltip>
      {count > 0 && (
        <Button size="sm" variant="ghost" disabled={sending} onClick={onClear}>{t("workbench-context-tray-clear")}</Button>
      )}
      {over && <span className="text-danger">{t("workbench-context-tray-over-64-kib-drop-one", { noun })}</span>}
    </>
  );

  return (
    <section aria-label={title} className="flex shrink-0 flex-col gap-1.5 border-t border-hairline px-3 py-2 text-2xs">
      {rows}
      {lead ? (
        // Two requests on offer: what is asked and the words for it are one line, the doors the next — the same at every width.
        <>
          <div className="flex flex-wrap items-center gap-2">
            {lead}
            {field}
          </div>
          <div className="@container flex flex-wrap items-center gap-2">{doors}</div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {field}
          {doors}
        </div>
      )}
    </section>
  );
}
