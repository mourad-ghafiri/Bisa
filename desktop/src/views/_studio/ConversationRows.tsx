/**
 * A list of conversations (13 — Conversations), as every owner's surface
 * draws it — a goal's tab, a workflow's Agent pane, the drawers beside a note
 * or a drawing, the IDE's Agent pane (`ConversationsBar.tsx`): one row per
 * conversation — its name,
 * what it is about, who is in it, how much was said — the selected one
 * marked, and a menu with the verbs a record takes: rename, put away or
 * take back out, delete. The rows are the caller's, already ordered and
 * narrowed (`conversationsModel.mjs`); this file only paints.
 */

import { useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../api";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { Button, ConfirmDialog, Dialog, EmptyState, ICON, Menu, TextInput, Tooltip, WorkingDot, cn, useToast } from "../../ui";
import type { MenuItem } from "../../ui";
import type { ConversationView } from "../../types";
import { attempt, useAsync } from "../_work/useAsync";
import { deleteAsk, originWords, rowWords } from "./conversationsModel.mjs";
import { t } from "../../i18n/l10n.mjs";

/** The names an origin is said with, from what the workspace store holds and the workflow library. */
export function useOriginNames() {
  const ws = useWorkspace();
  const workflows = useAsync((s) => api.workflows({}, s), []);
  // A drawing's and a note's titles, for the chip that says what a
  // conversation is about — read the way the workflows are.
  const drawings = useAsync((s) => api.drawings("", s), []);
  const notes = useAsync((s) => api.notes("", s), []);
  return {
    drawing: (id: string) => (drawings.data?.drawings ?? []).find((d) => d.id === id)?.title ?? null,
    note: (id: string) => (notes.data?.notes ?? []).find((n) => n.id === id)?.title ?? null,
    goal: (id: string) => {
      const g = ws.goals.find((x) => x.id === id);
      return g?.title ?? g?.statement?.split("\n")[0]?.slice(0, 60) ?? null;
    },
    workflow: (id: string) => (workflows.data?.workflows ?? []).find((w) => w.workflow.id === id)?.workflow.name ?? null,
    project: (id: string) => ws.projects.find((p) => p.project.id === id)?.project.name ?? null,
    workstream: (id: string) => {
      const w = ws.workstreams.find((x) => x.workstream.id === id);
      if (!w) return ws.projects.find((p) => p.project.id === id)?.project.name ?? null;
      return w.workstream.name ?? (w.workstream.kind.kind === "worktree" ? w.workstream.kind.branch : w.workstream.kind.kind === "primary" ? t("studio-conversation-rows-main-tree") : null);
    },
  };
}

function RenameDialog({ row, onClose, onDone }: { row: ConversationView; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [title, setTitle] = useState(row.title ?? "");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const trimmed = title.trim();
    const ok = await attempt(() => api.patchConversation(row.id, { title: trimmed ? trimmed : null }), toast.error);
    setBusy(false);
    if (ok) {
      onDone();
      onClose();
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={t("studio-conversation-rows-name-conversation")}
      description={t("studio-conversation-rows-name-list-reads-leave-empty-go")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>{t("studio-conversation-rows-cancel")}</Button>
          <Button variant="primary" disabled={busy} onClick={() => void save()}>
            {busy ? t("studio-conversation-rows-saving") : t("studio-conversation-rows-save")}
          </Button>
        </>
      }
    >
      <TextInput
        autoFocus
        value={title}
        maxLength={120}
        placeholder={t("studio-conversation-rows-dark-mode-settings-screen")}
        onChange={(e) => setTitle(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") void save();
        }}
      />
    </Dialog>
  );
}

/**
 * What an archived conversation's thread says in place of taking a message:
 * that it is read, not continued, with the way back beside the words —
 * `null` for a live one. One rule for every surface that draws a
 * conversation's thread (the screen's, the IDE's pane, the Agent mode).
 */
export function useArchivedDoor(row: Pick<ConversationView, "id" | "archived"> | null | undefined, onChanged?: () => void): { note: string; door: { label: string; onClick: () => void } } | null {
  const toast = useToast();
  if (!row?.archived) return null;
  return {
    note: t("studio-conversation-thread-conversation-archived-take-back-out-continue"),
    door: {
      label: t("studio-conversation-rows-take-back-out"),
      onClick: () =>
        void attempt(
          () => api.patchConversation(row.id, { archived: false }),
          toast.error,
          () => {
            toast.ok(t("studio-conversation-rows-back-among-live-conversations"));
            onChanged?.();
          },
        ),
    },
  };
}

/** The verbs a conversation's record takes, for a row's menu or a header's. */
export function useConversationVerbs(onChanged?: (what: "renamed" | "archived" | "deleted") => void) {
  const toast = useToast();
  const [renaming, setRenaming] = useState<ConversationView | null>(null);
  // The record, its log and its rows go together and nothing brings them
  // back: the menu's verb opens the ask, the ask's own button tells the node.
  const [deleting, setDeleting] = useState<ConversationView | null>(null);
  const remove = (row: ConversationView) =>
    void attempt(
      () => api.deleteConversation(row.id),
      toast.error,
      () => {
        toast.ok(t("studio-conversation-rows-deleted-messages"));
        onChanged?.("deleted");
      },
    );
  const ask = deleting ? deleteAsk(deleting) : null;
  const items = (row: ConversationView): MenuItem[] => [
    { label: row.title ? t("studio-conversation-rows-rename") : t("studio-conversation-rows-name"), icon: ICON.edit, onSelect: () => setRenaming(row) },
    {
      label: row.archived ? t("studio-conversation-rows-take-back-out") : t("studio-conversation-rows-archive"),
      icon: ICON.archive,
      onSelect: () =>
        void attempt(
          () => api.patchConversation(row.id, { archived: !row.archived }),
          toast.error,
          () => {
            toast.ok(row.archived ? t("studio-conversation-rows-back-among-live-conversations") : t("studio-conversation-rows-archived-reads-message-will-not-go"));
            onChanged?.("archived");
          },
        ),
    },
    {
      label: t("studio-conversation-rows-delete"),
      icon: ICON.delete,
      danger: true,
      separatorBefore: true,
      onSelect: () => setDeleting(row),
    },
  ];
  const dialog: ReactNode = (
    <>
      {renaming && (
        <RenameDialog
          row={renaming}
          onClose={() => setRenaming(null)}
          onDone={() => {
            toast.ok(t("studio-conversation-rows-named"));
            onChanged?.("renamed");
          }}
        />
      )}
      {deleting && ask && (
        <ConfirmDialog
          open
          onClose={() => setDeleting(null)}
          onConfirm={() => remove(deleting)}
          title={ask.title}
          body={ask.body}
          confirmLabel={t("studio-conversation-rows-delete-confirm")}
          danger
        />
      )}
    </>
  );
  return { items, dialog };
}

export function ConversationRows({
  rows,
  selected,
  onSelect,
  onChanged,
  dense = false,
  empty,
}: {
  rows: readonly ConversationView[];
  selected: string | null;
  onSelect: (row: ConversationView) => void;
  /** A record moved through a row's menu; the caller re-reads its list. */
  onChanged?: (what: "renamed" | "archived" | "deleted") => void;
  /** The IDE's panel form: one line per row. */
  dense?: boolean;
  empty?: ReactNode;
}) {
  const ws = useWorkspace();
  const names = useOriginNames();
  const verbs = useConversationVerbs(onChanged);
  const agentName = (id: string) => ws.agents.find((a) => a.id === id)?.name ?? null;
  if (rows.length === 0) return <>{empty ?? <EmptyState icon={ICON.dm} title={t("studio-conversation-rows-no-conversations-yet")} hint={t("studio-conversation-rows-start-one-message-agent-about-what")} action={null} />}</>;
  return (
    <>
      <ul className={cn("flex flex-col", dense ? "gap-0" : "gap-1")} aria-label={t("studio-conversation-rows-conversations")}>
        {rows.map((row) => {
          const w = rowWords(row, { names, agentName });
          const active = row.id === selected;
          const busy = (ws.working[row.id] ?? []).length > 0;
          return (
            <li key={row.id} className="group flex items-stretch">
              {/* The whole name and what it is about, for a row cut short: a tip the keyboard shows too. */}
              <Tooltip label={`${w.title} — ${originWords(row.origin, names)}`}>
              <button
                type="button"
                aria-current={active ? "true" : undefined}
                onClick={() => onSelect(row)}
                className={cn(
                  "anim flex min-w-0 flex-1 flex-col gap-0.5 rounded-control px-2 text-left hover:bg-surface-2",
                  dense ? "py-1" : "py-1.5",
                  // The picked row is the selected ground, distinct from a hover.
                  active && "bg-selected",
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className={cn("min-w-0 truncate text-xs", active ? "font-semibold text-text" : "text-text")}>{w.title}</span>
                  {/* The one mark for an agent at work, as the sidebar and the channels draw it. */}
                  {busy && <WorkingDot title={t("studio-conversation-rows-agent-writing-here")} />}
                  {/* The number is the count's sign; its words are for whoever hears the row. */}
                  <span className="ml-auto shrink-0 text-2xs tnum text-text-dim">
                    <span aria-hidden>{row.message_count}</span>
                    <span className="sr-only">{w.count}</span>
                  </span>
                </span>
                {!dense && (
                  <span className="flex min-w-0 items-center gap-1 text-2xs text-text-dim">
                    <span className="truncate">{w.about}</span>
                    {w.agents && <span className="truncate">{t("studio-conversation-rows-dot-agents", { agents: w.agents })}</span>}
                    {row.archived && <span>{t("studio-conversation-rows-archived")}</span>}
                  </span>
                )}
              </button>
              </Tooltip>
              <Menu
                label={t("studio-conversation-rows-conversation-actions")}
                items={verbs.items(row)}
                trigger={
                  <span className="anim my-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-control text-text-dim opacity-0 hover:bg-surface-2 hover:text-text group-hover:opacity-100 focus:opacity-100">
                    <ICON.more size={13} aria-hidden />
                  </span>
                }
              />
            </li>
          );
        })}
      </ul>
      {verbs.dialog}
    </>
  );
}
