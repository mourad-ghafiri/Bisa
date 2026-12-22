/**
 * One conversation read whole, under a header that names it, says what it
 * is about with a door to that thing, and the verbs its record takes (13 —
 * Conversations). What an owner draws under its list once a conversation is
 * picked, and what the door route draws for a conversation nothing owns —
 * the node's, the workspace's. Its memory is its messages: the harness
 * keeps its own context, so nothing here compacts.
 *
 * The composer has what the IDE's has: the **addressee** — who an
 * unaddressed message reaches — as the pill at the head of the address tray,
 * and **Stop** beside *Send* while a turn runs (the roster's rows for this
 * conversation, `conversationPaneModel.turnSummary`). The pill reads the
 * engine's own order (`addressee`): the conversation's own agent when it has
 * one — the Workflow Agent in a conversation about a workflow — else the
 * workspace layer's `agents.default`, else the General Agent. It is
 * read-only here: a thread is no place to rewrite a workspace setting — `@`
 * names another agent for one message.
 */

import { useMemo } from "react";
import { openDrawing } from "../../draw/drawStore";
import { openNote } from "../../notes/notesStore";
import { href } from "../../router";
import { stopSession, useSessions } from "../../shell/sessionsStore";
import { stopWords } from "../../shell/sessionRosterModel.mjs";
import { settingOf } from "../../shell/settingsModel.mjs";
import { useResolvedSettings } from "../../shell/useResolvedSettings";
import { useWorkspace } from "../../shell/useWorkspaceData";
import type { ConversationOrigin, ConversationView } from "../../types";
import { Button, Chip, ICON, MoreMenu, Tooltip, WorkingDot, failureText, useToast } from "../../ui";
import { addressee } from "../_workbench/agentRailModel.mjs";
import { sessionsOf, turnSummary } from "../_workbench/conversationPaneModel.mjs";
import { GENERAL_AGENT } from "../_workbench/editorAgentModel.mjs";
import { Conversation, ConversationHeader } from "./Conversation";
import { useArchivedDoor, useConversationVerbs, useOriginNames } from "./ConversationRows";
import { originIcon, originWords, routeOf, threadSubtitle, titleOf } from "./conversationsModel.mjs";
import { UnaddressedChip } from "./UnaddressedChip";
import { t } from "../../i18n/l10n.mjs";

/**
 * The origin as a chip, a door to the thing when the thing has a screen —
 * or, for a drawing and a note, the overlay that shows it.
 */
function OriginDoor({ origin }: { origin: ConversationOrigin }) {
  const names = useOriginNames();
  const words = originWords(origin, names);
  const open = origin.kind === "drawing" ? () => openDrawing(origin.id) : origin.kind === "note" ? () => openNote(origin.id) : null;
  const route =
    origin.kind === "goal"
      ? href({ name: "goal", id: origin.id })
      : origin.kind === "workflow"
        ? href({ name: "workflow", id: origin.id })
        : origin.kind === "project"
          ? href({ name: "workbench", scope: "workstream", id: origin.id })
          : origin.kind === "workstream"
            ? href({ name: "workbench", scope: "workstream", id: origin.id })
            : null;
  const Icon = ICON[originIcon(origin.kind) as keyof typeof ICON] as typeof ICON.dm;
  const chip = (
    <Chip tone="quiet" icon={Icon}>
      {/* The model keeps the words as they read mid-sentence; a chip that stands alone capitalises its first letter (the Sentence Case Rule). */}
      <span className="inline-block first-letter:uppercase">{words}</span>
    </Chip>
  );
  // That the chip is a door is a tip the keyboard shows too, never a native title.
  if (open) {
    return (
      <Tooltip label={t("studio-conversation-thread-open", { words })}>
        <button type="button" onClick={open} className="anim inline-flex rounded-full hover:opacity-80">
          {chip}
        </button>
      </Tooltip>
    );
  }
  return route ? (
    <Tooltip label={t("studio-conversation-thread-open", { words })}>
      <a href={route} className="anim inline-flex rounded-full hover:opacity-80">
        {chip}
      </a>
    </Tooltip>
  ) : (
    chip
  );
}

export function ConversationThread({
  row,
  onChanged,
  onGone,
}: {
  row: ConversationView;
  /** The record moved — renamed, archived; the owner re-reads its list. */
  onChanged: () => void;
  /** The record was deleted; the owner clears its selection. */
  onGone: () => void;
}) {
  const ws = useWorkspace();
  const toast = useToast();
  const names = useOriginNames();
  const verbs = useConversationVerbs((what) => {
    if (what === "deleted") onGone();
    else onChanged();
  });
  const working = ws.working[row.id] ?? [];
  const workingNames = working.map((id) => ws.agents.find((a) => a.id === id)?.name ?? id);
  // Archived: read, not continued — the box closes, and the thread says so with the way back.
  const closed = useArchivedDoor(row, onChanged);
  // Who an unaddressed message reaches: the conversation's own agent when
  // it has one, else the workspace layer's `agents.default` (a conversation
  // nothing owns stands in no project), else the General Agent.
  const { resolved } = useResolvedSettings(null);
  const setting = settingOf(resolved ?? [], "agents.default", GENERAL_AGENT);
  const reaches = addressee(ws.agents, typeof setting === "string" && setting ? setting : GENERAL_AGENT, GENERAL_AGENT, row.origin.kind);
  const home = routeOf(row);
  // The conversation's turns, from the roster: what they add up to, and the
  // one *Stop* names — none while every turn is idle.
  const sessionRows = useSessions();
  const summary = useMemo(() => turnSummary(sessionsOf(sessionRows, row.id)), [sessionRows, row.id]);
  const stoppable = summary.stoppable;
  const stop = stoppable
    ? {
        onStop: () =>
          void stopSession(stoppable.id).then(
            ({ how, ended }) => toast.ok(stopWords(how, t("studio-conversation-thread-turn-stopped"), ended)),
            (e: unknown) => toast.error(failureText("studio", "conversation-thread-failed", e)),
          ),
      }
    : null;
  const addresseeChip = reaches && <UnaddressedChip name={reaches.name} />;
  return (
    <>
      <Conversation
        scope={row.id}
        kind="conversation"
        originKind={row.origin.kind}
        addressee={addresseeChip}
        stop={stop}
        activity={{ words: summary.activity }}
        closed={closed}
        placeholder={reaches ? t("studio-conversation-thread-ask-another-agent", { reaches: reaches.name }) : t("studio-conversation-thread-write-message")}
        emptyTitle={t("studio-conversation-thread-nobody-has-spoken-here-yet")}
        emptyHint={t("studio-conversation-thread-conversation-about-agent-answers-here-remembers", { names: originWords(row.origin, names) })}
        header={
          <ConversationHeader
            icon={<ICON.dm size={18} aria-hidden className="text-text-dim" />}
            title={titleOf(row)}
            subtitle={threadSubtitle(row)}
            chips={
              <>
                <OriginDoor origin={row.origin} />
                {/* The one mark for an agent at work, with who it is — as the sidebar and a channel's header draw it. */}
                {working.length > 0 && <WorkingDot title={t("studio-chat-writing-3", { names: workingNames.join(", "), n: workingNames.length })} />}
                {row.agents.map((a) => (
                  <Chip key={a} tone="neutral" icon={ICON.agent}>
                    {ws.agents.find((x) => x.id === a)?.name ?? a}
                  </Chip>
                ))}
              </>
            }
            actions={
              <>
                {home.route.name === "workbench" && (
                  <Button asChild size="sm">
                    <a href={href(home.route as Parameters<typeof href>[0], home.search ?? undefined)}>
                      <ICON.open size={13} aria-hidden />{t("studio-conversation-thread-open-ide")}</a>
                  </Button>
                )}
                {/* The header's menu wears the one dress a channel's does (`MoreMenu`). */}
                <MoreMenu label={t("studio-conversation-rows-conversation-actions")} items={verbs.items(row)} />
              </>
            }
          />
        }
      />
      {verbs.dialog}
    </>
  );
}
