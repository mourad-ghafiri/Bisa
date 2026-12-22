/**
 * Direct messages — with people, and with your agents.
 *
 * An agent is a principal, so talking to one is the same act as talking to a
 * colleague: the same surface, the same composer. The header says plainly
 * what it runs on and who it answers, because an agent that stays silent for
 * a policy reason must not look broken.
 */

import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { href, navigate } from "../router";
import { useWorkspace } from "../shell/useWorkspaceData";
import { placeOf, useViewState } from "../shell/viewMemoryStore";
import { textValue } from "../shell/viewValuesModel.mjs";
import { settingsSearch } from "./_settings/settingsLink.mjs";
import { NEW_MESSAGE, onDoor } from "../shell/shortcuts";
import { unreadWords } from "../shell/workspaceLoadModel.mjs";
import {
  AgentPicker,
  Avatar,
  Button,
  Chip,
  CountBadge,
  Dialog,
  EmptyState,
  ErrorNote,
  ICON,
  MoreMenu,
  RelativeTime,
  ScreenBar,
  Skeleton,
  SkeletonRows,
  TextInput,
  useToast,
  WorkingDot,
} from "../ui";
import { dmHead, dmLabel, filterDms, latestWords, sortDms } from "./_studio/channelListModel.mjs";
import type { AgentDef, ChannelDef } from "../types";
import { audiencePrincipals, planSummary } from "../types";
import { Conversation, ConversationHeader } from "./_studio/Conversation";
import { UnreadRoom } from "./_studio/UnreadRoom";
import { useDirectMessageCandidates } from "./_studio/participants";
import { attempt, useAsync } from "./_work/useAsync";
import { readKey } from "./_work/keptReadsModel.mjs";
import { dmHeldWords, mayDeleteChannel } from "./_studio/channelDraftModel.mjs";
import { DeleteChannelDialog } from "./Channels";
import { useGonePlace } from "../shell/useGonePlace";
import { useHarnessLabels } from "../shell/useHarnesses";
import { t } from "../i18n/l10n.mjs";

/**
 * Who to open a conversation with.
 *
 * It matched on names alone — not descriptions, not tags — which is the
 * narrowest of the four predicates the app used to carry, on the one screen
 * where you are most likely to be looking for a *kind* of agent rather than a
 * name you already know. It now uses the same rows and the same search as
 * every other agent list.
 */
function NewMessageDialog({
  open,
  onClose,
  onOpened,
}: {
  open: boolean;
  onClose: () => void;
  onOpened: (id: string) => void;
}) {
  const toast = useToast();
  const candidates = useDirectMessageCandidates();
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setPicked([]);
  }, [open]);

  const start = async () => {
    if (!picked.length || busy) return;
    setBusy(true);
    const ok = await attempt(async () => {
      const { channel } = await api.openDm(picked);
      onOpened(channel.id);
    }, toast.error);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("screens-messages-new-message")}
      description={t("screens-messages-pick-people-agents-both-opening-same")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t("screens-channels-cancel")}</Button>
          <Button variant="primary" disabled={!picked.length || busy} disabledReason={dmHeldWords(picked, busy) ?? undefined} onClick={() => void start()}>
            {busy ? t("screens-messages-opening") : t("screens-messages-message-count", { n: picked.length })}
          </Button>
        </>
      }
    >
      <AgentPicker
        candidates={candidates}
        value={picked}
        onChange={setPicked}
        autoFocus
        label={t("screens-messages-people-agents")}
        placeholder={t("screens-messages-search-people-agents-name-role-tag")}
        listClassName="max-h-72"
        emptyTitle={t("screens-messages-nobody-message-yet")}
        emptyHint={t("screens-messages-install-agent-from-catalog-invite-someone")}
        emptyAction={
          <Button
            variant="ghost"
            onClick={() =>
              navigate({ name: "settings" }, settingsSearch("catalog-agent"))
            }
          >{t("screens-messages-open-catalog")}</Button>
        }
      />
    </Dialog>
  );
}

/** Where the list keeps its memory: the page's place, not a conversation's. */
const LIST_PLACE = placeOf({ name: "messages" });

/**
 * The Direct messages page: every direct channel as a row — who is in it
 * (the others' names, and the first one's face; never the stored name, which
 * is hex prefixes), an agent's harness as a dim word, when it last moved and
 * who said what last (`latest`, kept live by the bus), a working dot and the
 * **live** unread count. A recency list, the sidebar's order
 * (`channelListModel.sortDms`); one toolbar: the words, the count, *New
 * message*.
 */
function DmIndex({ onNew }: { onNew: () => void }) {
  const ws = useWorkspace();
  /** Why the list is unknown, when it could not be read: the node's absence in the frame's one sentence, else this list's own. */
  const unread = unreadWords(ws.degraded, ws.offline, "dms", t("screens-messages-could-not-read"));
  // The words typed are the page's memory: it comes back narrowed as it was left.
  const [search, setSearch] = useViewState(LIST_PLACE, "search", "", textValue);
  const entries = ws.dms;
  const { me, nameOf } = ws;
  const shown = useMemo(() => sortDms(filterDms(entries, search, me, nameOf)), [entries, search, me, nameOf]);

  return (
    <div className="flex h-full flex-col">
      {/* The screen's band (`ui/ScreenBar.tsx`): the name narrows the list; the count and *New message* last. */}
      <ScreenBar
        end={
          <>
            {/* No count of nothing; one *Clear filters* — the empty list's own, while it shows. */}
            {entries.length > 0 && <span className="tnum text-2xs text-text-dim">{t("screens-goals-words", { shown: shown.length, rows: entries.length })}</span>}
            {search.trim() !== "" && shown.length > 0 && (
              <Button size="sm" variant="ghost" onClick={() => setSearch("")}>{t("screens-agents-clear-filters")}</Button>
            )}
            <Button size="sm" variant="primary" onClick={onNew}>
              <ICON.add size={12} aria-hidden />{t("screens-messages-new-message")}</Button>
          </>
        }
      >
        <span className="relative">
          <ICON.search size={12} aria-hidden className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-text-dim" />
          <TextInput value={search} placeholder={t("screens-messages-search")} aria-label={t("screens-messages-search")} className="h-7 w-56 py-0 pl-7" onChange={(e) => setSearch(e.target.value)} />
        </span>
      </ScreenBar>
      {/* An `@container`: a row's harness shows by the list's width, not the window's. */}
      <div data-scroll-keep="list" className="@container min-h-0 flex-1 overflow-y-auto px-6 py-4">
        {/* Unread is unknown, never empty: before the workspace answers, the shape of the list; a read that failed, the reason and a way to ask again — as on Goals. */}
        {!ws.ready ? (
          <SkeletonRows rows={4} />
        ) : entries.length === 0 && unread !== null ? (
          <ErrorNote error={unread} retry={ws.refresh} />
        ) : entries.length === 0 ? (
          <EmptyState
            icon={ICON.dm}
            title={t("screens-messages-no-direct-messages")}
            hint={t("screens-messages-message-teammate-one-agents-agent-answers")}
            // A default button: the band above carries the screen's one primary, the same door.
            action={<Button onClick={onNew}>{t("screens-messages-new-message")}</Button>}
          />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={ICON.filter}
            title={t("screens-agents-nothing-matches")}
            hint={t("screens-messages-nothing-matches-name")}
            action={<Button variant="ghost" onClick={() => setSearch("")}>{t("screens-agents-clear-filters")}</Button>}
          />
        ) : (
          <div className="flex flex-col">
            {shown.map(({ channel, latest }) => {
              const head = dmHead(channel, me);
              const agent = ws.agentByPubkey(head);
              const label = dmLabel(channel, me, nameOf);
              const unread = ws.unread[channel.id] ?? 0;
              const busy = (ws.working[channel.id] ?? []).length > 0;
              const said = latestWords(latest, nameOf);
              return (
                <a key={channel.id} href={href({ name: "dm", id: channel.id })} className="anim flex min-h-row-lg min-w-0 items-center gap-3 rounded-control px-3 py-1.5 hover:bg-surface-2">
                  <Avatar id={head} name={agent?.name ?? nameOf(head)} photo={ws.photoOf(head)} size={28} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={`truncate text-sm text-text ${unread > 0 ? "font-semibold" : "font-medium"}`}>{label}</span>
                      {agent && <span className="hidden shrink-0 text-2xs text-text-dim @md:inline">{agent.harness}</span>}
                    </span>
                    <span className="truncate text-2xs text-text-dim">{said ?? t("screens-messages-nothing-said-yet")}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    {busy && <WorkingDot title={t("shell-sidebar-is-writing", { name: agent?.name ?? t("shell-sidebar-an-agent") })} />}
                    <CountBadge count={unread} tone="neutral" />
                    {/* A column of its own: the time stands at one x on every row. */}
                    <span className="w-9 shrink-0 text-right">{latest && <RelativeTime at={latest.at} />}</span>
                  </span>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Messages({ id }: { id?: string }) {
  const ws = useWorkspace();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useEffect(() => onDoor(NEW_MESSAGE, () => setCreating(true)), []);

  // Kept under the direct channel's key — another one's page never draws
  // this one's record while its own is on its way — and asked again when
  // the list loses or changes it, so one deleted in another window is found
  // gone here.
  const listed = ws.dms.some((entry) => entry.channel.id === id);
  const { data, loading, reload, error, missing } = useAsync(
    (s) => (id ? api.channel(id, s) : Promise.resolve(null)),
    [id, listed],
    { keep: readKey("dm", id) },
  );
  // A direct channel that is gone — deleted here or in another window — is
  // answered as none, and the place is forgotten (`useGonePlace`).
  useGonePlace(missing, id ? { name: "dm", id } : { name: "messages" });
  const channel: ChannelDef | null = data?.channel ?? null;

  const { agents, humans } = useMemo(() => {
    const audience = audiencePrincipals(channel);
    const byKey = new Map(ws.agents.map((a) => [a.pubkey, a]));
    const found: AgentDef[] = [];
    const people: string[] = [];
    for (const p of audience) {
      if (p === ws.me) continue;
      const a = byKey.get(p);
      if (a) found.push(a);
      else people.push(p);
    }
    return { agents: found, humans: people };
  }, [channel, ws.agents, ws.me]);

  const soloAgent = agents.length === 1 && humans.length === 0 ? agents[0]! : null;
  const harnessLabels = useHarnessLabels();
  const working = (id && ws.working[id]) || [];

  const dialog = (
    <NewMessageDialog
      open={creating}
      onClose={() => setCreating(false)}
      onOpened={(newId) => {
        ws.refresh();
        navigate({ name: "dm", id: newId });
      }}
    />
  );

  if (!id) {
    return (
      <>
        <DmIndex onNew={() => setCreating(true)} />
        {dialog}
      </>
    );
  }

  // A direct channel that could not be read is said, never drawn as one with nobody in it.
  if (error && !channel) return <UnreadRoom scope={id} error={error} retry={reload} />;

  if (loading && !channel) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="shrink-0 border-b border-border px-4 py-3">
          <Skeleton className="h-5 w-44" />
        </div>
        <SkeletonRows rows={6} className="p-3" />
      </div>
    );
  }

  const title = soloAgent
    ? soloAgent.name
    : // One name for a direct channel on every surface (`channelListModel.dmLabel`) — never the stored one, which is key prefixes.
      channel
      ? dmLabel(channel, ws.me, ws.nameOf)
      : t("screens-messages-direct-message");

  return (
    <>
      <Conversation
        scope={id}
        kind="dm"
        channel={channel}
        placeholder={soloAgent ? t("screens-messages-message", { soloAgent: soloAgent.name }) : t("screens-hosted-write-message")}
        emptyTitle={soloAgent ? t("screens-messages-talk", { soloAgent: soloAgent.name }) : t("screens-hosted-no-messages-yet")}
        emptyHint={
          soloAgent
            ? t("screens-messages-ask-something-will-do-work-here", { harness: soloAgent.harness, models: planSummary(soloAgent.models) })
            : undefined
        }
        header={
          <ConversationHeader
            icon={
              // One agent means the conversation *has* a face, and a face is
              // the strongest identifier there is. A group has none, so it
              // wears the concept's glyph instead of an identicon of an id
              // nobody recognises.
              soloAgent ? (
                <Avatar
                  id={soloAgent.pubkey}
                  name={soloAgent.name}
                  photo={soloAgent.photo}
                  size={26}
                />
              ) : (
                <ICON.dm size={18} aria-hidden className="text-text-dim" />
              )
            }
            title={title}
            subtitle={
              soloAgent
                ? // An agent that is switched off answers nobody: said here, where a person would wait for it, before what it runs on.
                  soloAgent.enabled === false
                  ? t("screens-messages-agent-disabled", { harness: harnessLabels[soloAgent.harness] ?? soloAgent.harness })
                  : t("screens-messages-agent-line", {
                      harness: harnessLabels[soloAgent.harness] ?? soloAgent.harness,
                      plan: planSummary(soloAgent.models),
                      answers: soloAgent.respond === "owner_only" ? "you" : "members",
                    })
                : t("screens-messages-other-others-private-group", { channel: Math.max(audiencePrincipals(channel).length - 1, 0), channel2: audiencePrincipals(channel).length - 1 })
            }
            chips={
              <>
                {working.length > 0 && <WorkingDot title={t("screens-channels-agent-writing-here")} />}
                {agents.length > 0 && !soloAgent && (
                  <Chip icon={ICON.agent}>{t("screens-messages-agents", { agents: agents.length })}</Chip>
                )}
              </>
            }
            actions={
              <>
                {soloAgent && (
                  <Button asChild size="sm">
                    <a href={href({ name: "agent", id: soloAgent.id })}>
                      <ICON.open size={13} aria-hidden />{t("screens-messages-open-agent")}</a>
                  </Button>
                )}
                {mayDeleteChannel(channel) && (
                  <MoreMenu
                    label={t("screens-messages-menu", { title })}
                    items={[{ label: t("screens-messages-delete-menu"), icon: ICON.delete, danger: true, onSelect: () => setDeleting(true) }]}
                  />
                )}
              </>
            }
          />
        }
      />
      {channel && mayDeleteChannel(channel) && (
        <DeleteChannelDialog
          open={deleting}
          channel={channel}
          name={title}
          onClose={() => setDeleting(false)}
          onDeleted={() => {
            ws.refresh();
            navigate({ name: "messages" });
          }}
        />
      )}
      {dialog}
    </>
  );
}
