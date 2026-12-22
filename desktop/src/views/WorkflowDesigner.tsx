/**
 * One workflow, on the canvas.
 *
 * Palette on the left, canvas in the middle, and on the right one column with
 * a rail of three icon tabs at the screen's edge — **Properties** (the
 * `Inspector`: the selected step's forms, or the workflow's own), **Agent**
 * (`WorkflowAgentPane`: the conversations about this workflow, where the
 * Workflow Agent answers unnamed, reads, validates and saves it) and
 * **Runs** (`WorkflowRunsPane`: its runs in the workspace) — resizable,
 * remembered (`designerPanelStore`), a step picked on the canvas showing
 * Properties. The header's arrow is the door back to Workflows. The
 * document is a `designerSession` (bodies in a bounded undo history, the
 * revision on the stored base): every edit is a new body, validation follows
 * the cursor, and a save is a revision after `workflow.autosave.delay_ms` of
 * quiet. A save never loses a keystroke — what was typed while it was in
 * flight is still there, still unsaved — and undo never resends a stale
 * revision.
 *
 * A conflict is a choice, not a reload: when somebody saved first, a banner
 * offers *Keep mine on top of theirs* and *Take theirs*, and nothing is sent
 * until the person picks. A workflow a goal is running right now is
 * **read-only** until that run finishes (`used_by[].live`): the canvas and
 * the inspector refuse edits, the palette is off, and nothing autosaves.
 *
 * Every workflow here is stored: *New workflow* in the library creates a
 * draft on the node — one start, by hand — and opens it, so the Agent pane
 * and the conversations are there from the first second. A workflow that
 * begins on events wears its On/Off in the header (`ListeningSwitch`): it
 * hears its start events only once a person turns it On, and while it is
 * On its listeners say when each next comes due and give a hook start its
 * calls and its secret.
 * The screen is keyed by its route (`App.tsx`), so opening another workflow
 * is another designer: this one unmounts and its autosave flushes the last
 * edits on the way out. What it was left on comes back with it, in this
 * window and after a restart: the step it had picked and where its canvas
 * looked (`designerMemoryStore`, kept through the view memory under the
 * workflow's place), where the palette and the properties were scrolled,
 * and the Agent pane's conversation, kept per workflow on the machine
 * (`WorkflowAgentPane`) — every door back here opens a bare
 * `#/workflows/<id>`. The workflow is drawn from what the window last read
 * of it while the node is read behind: a newer revision is stood on when it
 * lands (`designerSession.caughtUp`), and a workflow that is gone is left
 * for the library (`useGonePlace`). While it is dirty it is a *dirty
 * source* of the editor registry, so the quit question counts it and the
 * close flow saves it like a document.
 *
 * The screen does not name itself: the shell's chrome renders the `<h1>`,
 * and this header names the workflow.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { useEngineEvents } from "../bus";
import { href, navigate, setSearch, useSearchValue } from "../router";
import { useGonePlace } from "../shell/useGonePlace";
import { useKeymap } from "../shell/useKeymap";
import { useViewScroll } from "../shell/useViewScroll";
import { placeOf } from "../shell/viewMemoryStore";
import { chordFor } from "../shell/keymapModel.mjs";
import type { ListenerView, NewWorkflowBody, Problem, Workflow } from "../types";
import { Button, Chip, ConfirmDialog, EmptyState, ErrorNote, ICON, IconRail, MoreMenu, PageHeader, ResizeHandle, SkeletonRows, Tooltip, chordLabel, cn, useStoredSize, useToast, type MenuItem } from "../ui";
import { railAnchor } from "../ui/iconRailModel.mjs";
import { attempt, useAsync } from "./_work/useAsync";
import { readKey } from "./_work/keptReadsModel.mjs";
import { forgetRead, keepRead } from "./_work/keptReadsStore";
import { retiredWords } from "./_work/retireModel.mjs";
import { RetireDialog } from "./_work/RetireDialog";
import { registerDirtySource } from "./_workbench/editorRegistry";
import { WorkflowAgentPane } from "./_workflow/WorkflowAgentPane";
import { WorkflowRunsPane } from "./_workflow/WorkflowRunsPane";
import { PANE_COMMAND, PANEL_PARAM, PANES, isPane, panelTabs, type DesignerPane } from "./_workflow/designerPanelModel.mjs";
import { pressDesignerPane, revealSelection, showDesignerPane, useDesignerPanel } from "./_workflow/designerPanelStore";
import { designerMemoryOf, moveKeptScroll, rememberCanvasViewport, rememberSelectedStep } from "./_workflow/designerMemoryStore";
import { readOnlyReason } from "./_workflow/inspectorModel.mjs";
import { keptSelection, propertiesScrollName, stepSelection, storedSelection, type Selection } from "./_workflow/selectionModel.mjs";
import { useWorkflowVerbs } from "./_workflow/WorkflowCard";
import { HeldSignals } from "./_workflow/HeldSignals";
import { ListeningSwitch } from "./_workflow/ListeningSwitch";
import { movesListeningOf } from "./_workflow/listeningModel.mjs";
import { liveGoals, runBlocked } from "./_workflow/workflowVerbs.mjs";
import { movesRunCount } from "./_workflow/workflowRunsModel.mjs";
import { ConnectorIndexProvider } from "./_workflow/connectorIndex";
import { Designer } from "./_workflow/Designer";
import { Inspector } from "./_workflow/Inspector";
import { Palette } from "./_workflow/Palette";
import { canRedoEdit, canUndoEdit, caughtUp, definitionBody, dirty, edit, keepMine, landedSelection, openWithMine, parked, present, putBody, redoEdit, remoteLoaded, rowBehind, statusLine, takeTheirs, undoEdit, type Session, remoteAction } from "./_workflow/designerSession.mjs";
import { parkDesign, takeParkedDesign } from "./_workflow/parkedDesignsStore";
import { addStep, onlyItsStart } from "./_workflow/workflowGraph.mjs";
import { fitColumns } from "./_workbench/ideColumnsModel.mjs";
import { useAutosave } from "./_workflow/useAutosave";
import { useDesignerSettings } from "./_workflow/useDesignerSettings";
import { useLiveValidation } from "./_workflow/useLiveValidation";
import { catalogSlugOf } from "./_workflow/cardHelpers";
import { errorFields, log } from "../log";
import { t } from "../i18n/l10n.mjs";
import { rich } from "../i18n/rich";

const PANEL_KEY = "bisa.workflow.panel.width";
const PANEL_DEFAULT = 380;
const PANEL_MIN = 300;
const PANEL_MAX = 720;
/** The palette's column with its words (`w-40`). */
const PALETTE_WIDTH = 160;

export default function WorkflowDesigner({ id }: { id: string }) {
  const toast = useToast();
  const settings = useDesignerSettings();
  const place = placeOf({ name: "workflow", id });
  const workflowRead = readKey("workflow", id);
  const { data, error, loading, reload, missing, at } = useAsync((s) => api.workflow(id, s), [id], { keep: workflowRead });
  // The node says there is no such workflow — it went while the app was
  // closed, or the link was wrong: what the window kept of it is no longer
  // its answer, and a place the person had been on is left for the library.
  useEffect(() => {
    if (missing) forgetRead(workflowRead);
  }, [missing, workflowRead]);
  useGonePlace(missing, { name: "workflow", id });
  // While it is On, its listeners: when each next comes due, a hook's calls and its secret.
  const since = data?.listening?.since ?? null;
  const heard = useAsync<ListenerView[]>((s) => (since === null ? Promise.resolve([]) : api.workflowListeners(id, s)), [id, since]);
  const listeners = heard.data ?? [];
  // The session opens once the stored workflow has loaded.
  const [session, setSession] = useState<Session | null>(null);
  // Where this designer was left, read once: the screen is keyed by its
  // route, so `id` never changes under it.
  const [memory] = useState(() => designerMemoryOf(id));
  // What is picked — a step, a flow, several, or nothing — the one value the
  // canvas and the panel share (`selectionModel.mjs`); a step is what the
  // memory keeps of it, as the bare id it always wrote.
  const [selected, setSelected] = useState<Selection>(() => stepSelection(memory.selected));
  useEffect(() => rememberSelectedStep(id, storedSelection(selected)), [id, selected]);
  // A step just added — by the palette's click, a drop, a duplicate: the
  // canvas brings it into view. One counter, so the asks never race.
  const [reveal, setReveal] = useState<{ id: string; nonce: number } | null>(null);
  const revealStep = useCallback((added: string) => setReveal((r) => ({ id: added, nonce: (r?.nonce ?? 0) + 1 })), []);
  const [retiring, setRetiring] = useState<"archive" | "delete" | null>(null);
  const [unarchiving, setUnarchiving] = useState(false);
  const [panelWidth, setPanelWidth] = useStoredSize(PANEL_KEY, PANEL_DEFAULT, { min: PANEL_MIN, max: PANEL_MAX });
  // The right panel — Properties or Agent, open or closed — is the machine's
  // furniture (`designerPanelStore`). A link may name a pane (`?panel=agent`,
  // a conversation's door): read once, shown, and taken off the address.
  const panel = useDesignerPanel();
  // The palette, the canvas and the column share the row as the Project
  // IDE's columns do (`ideColumnsModel.fitColumns`): past the canvas's least,
  // the column gives way to its own least, then the palette folds to its
  // glyphs — while the window is that narrow, never in the stored width.
  const [rowEl, setRowEl] = useState<HTMLDivElement | null>(null);
  const [rowWidth, setRowWidth] = useState(0);
  useEffect(() => {
    if (!rowEl) return;
    setRowWidth(rowEl.getBoundingClientRect().width);
    const ro = new ResizeObserver((entries) => setRowWidth(entries[0]?.contentRect.width ?? 0));
    ro.observe(rowEl);
    return () => ro.disconnect();
  }, [rowEl]);
  // The pane rail's column (`IconRail`, w-10) never moves.
  const fit = fitColumns({ total: rowWidth, fixed: 40, rail: PALETTE_WIDTH, railMin: PALETTE_WIDTH, railOpen: true, right: panelWidth, rightMin: PANEL_MIN, rightOpen: panel.open });
  const paletteCompact = fit.railFolded;
  const [panelParam] = useSearchValue(PANEL_PARAM);
  useEffect(() => {
    if (!panelParam) return;
    if (isPane(panelParam)) showDesignerPane(panelParam);
    // Replaced, never pushed: Back from here leaves the designer rather than
    // landing on the `?panel=` address that would send it back again.
    setSearch({ [PANEL_PARAM]: null }, { replace: true });
  }, [panelParam]);
  const pane: DesignerPane = panel.tab;
  // A step picked on the canvas — a click, a palette add, a drop — shows its
  // properties: the column opens on Properties if it was elsewhere. The step
  // remembered from the last visit is no new pick: the pane the person left
  // open — the Agent's, mid-conversation — stays.
  const revealed = useRef(selected);
  useEffect(() => {
    if (revealed.current === selected) return;
    revealed.current = selected;
    revealSelection(selected);
  }, [selected]);
  const keymap = useKeymap();

  // The screen is keyed by its route, so `id` never changes under it.
  // `useAsync` keeps the previous answer while the next loads, so the load
  // is opened only once it is the route's — and once: a re-read after a
  // save or a remote change goes through the session (`remoteLoaded`),
  // never over the person's edits. The one answer taken after the first is
  // the node's own, when the session was opened on what the window had kept
  // of the last visit (`at` is null until the node answers): what moved
  // while the person was away is stood on when it lands (`caughtUp`).
  const openedOn = useRef<"kept" | "read" | null>(null);
  useEffect(() => {
    if (!data || data.workflow.id !== id) return;
    const was = openedOn.current;
    if (was === "read" || (was === "kept" && at === null)) return;
    openedOn.current = at === null ? "kept" : "read";
    // A head parked by the last visit that left in conflict is taken back, once: a conflict to settle on the stored copy.
    if (was === null) setSession((s) => (s && s.base.id === id ? s : openWithMine(data.workflow, data.problems, takeParkedDesign(id))));
    else setSession((s) => (s ? caughtUp(s, data.workflow, data.problems) : s));
  }, [data, id, at]);
  // The window keeps the workflow as the session last confirmed it, so the
  // next visit is drawn on what was saved here, not on what was read first.
  const confirmed = session?.base ?? null;
  const confirmedProblems = session?.problems;
  useEffect(() => {
    if (!confirmed || !data || data.workflow.id !== confirmed.id || confirmed.revision <= data.workflow.revision) return;
    keepRead(workflowRead, { ...data, workflow: confirmed, problems: confirmedProblems ?? data.problems });
  }, [confirmed, confirmedProblems, data, workflowRead]);
  // A save of the designer's own moved the stored workflow: the row — what
  // it starts on, what turning On and *Run…* ask, whether it runs in the
  // workspace — is read again, so the header's switch and the menu's verbs
  // say what was just drawn. Once per revision: the session moves at every
  // keystroke, and a read asked again at each would give up the one in
  // flight before it could land.
  const rowAsked = useRef<number | null>(null);
  useEffect(() => {
    if (!rowBehind(data, session)) return;
    const revision = session?.base.revision ?? null;
    if (rowAsked.current === revision) return;
    rowAsked.current = revision;
    reload();
  }, [data, session, reload]);
  // The palette and the properties come back where they were scrolled. Two
  // roots, so the Agent pane between them is left to itself — a thread's
  // place is the thread's own to keep — and each is drawn once the workflow
  // is: what is on screen changes then, and the scroll is put back then.
  const paletteRoot = useRef<HTMLDivElement>(null);
  const propertiesRoot = useRef<HTMLDivElement>(null);
  const drawn = session ? "drawn" : "reading";
  useViewScroll(paletteRoot, `${place}#${drawn}`, place);
  useViewScroll(propertiesRoot, `${place}#${drawn}:${panel.open ? pane : "closed"}:${propertiesScrollName(selected)}`, place);

  // Retired under this screen — here, from the CLI, from another desktop:
  // a deletion leaves once; an archive re-reads, and the chip says so.
  const left = useRef(false);
  const leave = useCallback(
    (words: string) => {
      if (left.current) return;
      left.current = true;
      auto.abandon();
      toast.ok(words);
      navigate({ name: "workflows" });
    },
    // `auto` is stable for the life of the screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [toast],
  );
  useEngineEvents((e) => {
    // Turned On or Off — here, from the CLI — or a start event that could not start its run: the switch reads again.
    if (movesListeningOf(e, `workspace:${id}`)) {
      reload();
      heard.reload();
    }
    // A run of it started or ended — in the workspace, or a goal's: the row's
    // counts moved, and with them the menu's verbs and the freeze.
    if (movesRunCount(e, id)) reload();
    // What a fact about workflows means here is the session's to say (`remoteAction`).
    const action = remoteAction(session, e.payload);
    if (action === "ignore" || !session?.base) return;
    const wfid = session.base.id;
    if (action === "leave") {
      leave(t("screens-workflow-designer-workflow-deleted"));
      return;
    }
    void api
      .workflow(wfid)
      .then((row) => setSession((s) => (s ? remoteLoaded(s, row.workflow, row.problems) : s)))
      .catch((e: unknown) => {
        // The next event, or the next save, asks again — but the log knows
        // the base stayed stale, so a 409 on that save has its cause.
        log.warn("designer", action === "remark" ? "could not reload a workflow whose mark changed" : "could not reload a workflow another writer changed", { ...errorFields(e), workflow: wfid });
      });
    if (action === "remark") reload();
  });

  // What a restarted node turned off, resumed or ended reaches the row and
  // its listeners by no frame: both reads are made again when the bus comes
  // back (`useAsync`).

  const validate = useCallback(
    (v: NewWorkflowBody, s: AbortSignal) => api.validateWorkflow(definitionBody(v), s).then((r) => r.problems),
    [],
  );
  const body = session ? present(session) : null;
  // A picked step the workflow no longer has — an agent's save took it, or
  // it was remembered from before — is no pick; a flow cut is none either.
  useEffect(() => {
    if (!body) return;
    const kept = keptSelection(selected, body);
    if (kept !== selected) setSelected(kept);
  }, [body, selected]);
  const live = useLiveValidation(body, validate);
  const problems: Problem[] = live.problems ?? session?.problems ?? [];
  // A save the node could not read says why beside the list too: the
  // validator has not judged this body either.
  const unreadable = live.error ?? (session?.status === "rejected" ? session.failure : null);

  // A goal running this workflow right now freezes it: no edit lands, and
  // none is saved — not the one made before the freeze either, which stays
  // unsaved and counted as such until the run is over.
  const liveOn = liveGoals(data?.used_by);
  const running = liveOn.length;
  const auto = useAutosave(session, setSession, {
    update: (wfid, b, revision, o) => api.putWorkflow(wfid, putBody(b, revision), undefined, o),
    fetchStored: async (wfid) => (await api.workflow(wfid)).workflow,
    delay: settings.autosaveDelayMs,
    frozen: running > 0,
  });
  const frozen = running > 0;
  // The run verbs — *Run…*, *Stop every run*, *Restart every run* — the
  // same items and dialogs the library card carries.
  const runVerbs = useWorkflowVerbs(data ?? null, reload);
  // A new body, or a function of the body as it stands when the edit lands — what a field's commit on its way out needs.
  const change = (next: NewWorkflowBody | ((body: NewWorkflowBody) => NewWorkflowBody), token: string | null = null) => {
    // A frozen designer says why, every time, rather than dropping the edit without a word.
    if (frozen) {
      toast.error(readOnlyReason(true, { runningIn: running })?.reason ?? "");
      return;
    }
    // Stamped with the selection, so an undo lands where the person was; a typed burst is one entry.
    setSession((s) => (s ? edit(s, typeof next === "function" ? next(present(s)) : next, Date.now(), { selection: selected, token }) : s));
  };
  // Undo and redo move the session as it stands when the key lands — never
  // a copy from the render the key was seen in, which a save settling in
  // between would make stale — and the selection follows where it landed.
  const step = (dir: "undo" | "redo") => {
    setSession((s) => {
      if (!s) return s;
      const next = dir === "undo" ? undoEdit(s, Date.now(), selected) : redoEdit(s, Date.now(), selected);
      return next.history === s.history ? s : next;
    });
  };
  // The header's problem count is the door to the list: nothing picked, Properties shown, and the list — the page's first section while there is any — in view.
  const [problemsAsked, setProblemsAsked] = useState(0);
  const showProblems = () => {
    setSelected(null);
    showDesignerPane("properties");
    setProblemsAsked((n) => n + 1);
  };
  useEffect(() => {
    if (problemsAsked === 0) return;
    // After the page is drawn and its kept scroll put back.
    const frame = requestAnimationFrame(() => propertiesRoot.current?.querySelector("[data-problems]")?.scrollIntoView({ block: "nearest" }));
    return () => cancelAnimationFrame(frame);
  }, [problemsAsked]);
  // Where the last undo or redo landed (`landedSelection`), read from the session it left.
  const landed = session ? landedSelection(session) : null;
  useEffect(() => {
    if (landed != null) setSelected(landed as Selection);
  }, [landed]);
  // Left in conflict or rejected, the person's own head is parked for the
  // next visit: no save on the way out would carry it.
  const sessionRef = useRef(session);
  sessionRef.current = session;
  useEffect(
    () => () => {
      const body = parked(sessionRef.current);
      if (body) parkDesign(id, body);
    },
    [id],
  );
  const isDirty = session ? dirty(session) : false;
  const saving = session?.status === "saving";

  // While dirty, the designer counts as an unsaved document: the quit
  // question names it and the close flow saves it before the window goes.
  const dirtyRef = useRef(isDirty);
  dirtyRef.current = isDirty;
  useEffect(
    () =>
      registerDirtySource(`workflow:${id}`, {
        dirty: () => dirtyRef.current,
        save: () => auto.flush(),
      }),
    [id, auto],
  );

  const menu: MenuItem[] = useMemo(
    () => [
      // A conflict blocks every save until the person picks an exit, and a
      // save in flight is the one being waited for, so the item says so by
      // being disabled rather than doing nothing.
      { label: t("screens-workflow-designer-save-now"), icon: ICON.ok, onSelect: () => void auto.flush(), disabled: !isDirty || saving || session?.status === "conflict" },
      // Run…, On and Off are on the header here — the button and the switch (`ListeningSwitch`) — never a second door in the menu.
      ...runVerbs.items.filter((item) => item.verb !== "run" && item.verb !== "turn_on" && item.verb !== "turn_off").map((item, i) => (i === 0 ? { ...item, separatorBefore: true } : item)),
      // The conversations about this workflow, with the Workflow Agent or
      // anyone: the Agent pane, opened on its list.
      {
        label: t("screens-workflow-designer-conversations-about-workflow"),
        icon: ICON.dm,
        onSelect: () => {
          showDesignerPane("agent");
          setSearch({ conversations: "1" });
        },
      },
      ...(session?.base.archived
        ? [{ label: t("screens-workflow-designer-unarchive-2"), icon: ICON.archive, separatorBefore: true, onSelect: () => setUnarchiving(true) }]
        : [{ label: t("screens-workflow-designer-archive-workflow"), icon: ICON.archive, separatorBefore: true, onSelect: () => setRetiring("archive") }]),
      {
        label: t("screens-workflow-designer-delete-workflow"),
        icon: ICON.delete,
        danger: true,
        onSelect: () => setRetiring("delete"),
      },
    ],
    [auto, isDirty, saving, session?.base.archived, session?.status, runVerbs.items],
  );

  // Still loading, or loaded but not yet this route's: the skeleton, never
  // *not found* for the length of a fetch.
  if (!session && (loading || (data && data.workflow.id !== id))) {
    return (
      <div className="p-6">
        <SkeletonRows rows={6} className="max-w-2xl" />
      </div>
    );
  }
  // Gone, however much of it the window had kept: said in the catalog's words with the way back, never a designer on nothing.
  if (missing) {
    return (
      <EmptyState
        icon={ICON.workflow}
        title={t("screens-workflow-designer-not-here")}
        hint={t("screens-workflow-designer-not-here-hint")}
        action={
          <Button size="sm" onClick={() => navigate({ name: "workflows" })}>
            <ICON.back size={12} aria-hidden />
            {t("screens-workflow-designer-back-to-workflows")}
          </Button>
        }
      />
    );
  }
  // A read that failed: the node's sentence and Retry.
  if (!session || !body) {
    return (
      <div className="p-6">
        <ErrorNote error={error ?? t("screens-goal-detail-not-found")} retry={reload} />
      </div>
    );
  }
  const base: Workflow = session.base;
  const slug = catalogSlugOf(base.origin);
  const used = data?.used_by ?? [];
  const theirs = session.conflict?.theirs ?? null;
  // The rail's tabs: Properties, Agent, Runs, each with its chord beside its name.
  const tabs = panelTabs({ open: panel.open, tab: pane }).map((tab) => {
    const chord = chordFor(keymap, PANE_COMMAND[tab.id]);
    return {
      id: tab.id,
      icon: ICON[tab.icon as keyof typeof ICON] as typeof ICON.workflow,
      label: tab.label,
      tooltip: chordLabel(tab.label, chord),
      showing: tab.showing,
    };
  });
  // Run… on the surface, whatever the panel shows: the row's own verb — the stored workflow is what runs — or why it is not offered.
  const runDoor = runVerbs.items.find((item) => item.verb === "run");
  // A new workflow is only its Start: the canvas says the next act.
  const firstStep = !frozen && onlyItsStart(body);

  const screen = (
    <div className="flex h-full min-h-0 flex-col" data-designer-screen>
      <PageHeader
        className="shrink-0 items-center border-b border-border px-3 py-2"
        icon={ICON.workflow}
        back={{ label: t("screens-workflow-designer-back-to-workflows"), onClick: () => navigate({ name: "workflows" }) }}
        title={body.name || t("screens-workflow-designer-untitled-workflow")}
        subtitle={body.description || undefined}
        meta={
          <>
            {/* What a person acts on first: whether it can run, and whether the last edit is saved. */}
            {problems.length > 0 ? (
              // The count is the door to the list.
              <Tooltip label={t("screens-workflow-designer-show-problems")}>
                <button type="button" className="rounded-full" data-problems-door onClick={showProblems}>
                  <Chip tone="danger" icon={ICON.warn}>
                    {t("workflow-workflow-card-problem-s", { problems: problems.length })}
                  </Chip>
                </button>
              </Tooltip>
            ) : (
              <Chip tone="ok" icon={ICON.ok}>{t("screens-workflow-designer-runs")}</Chip>
            )}
            <span className={`text-2xs ${session.status === "failed" || session.status === "rejected" || session.status === "conflict" ? "text-danger" : "text-text-dim"}`}>
              {statusLine(session)}
            </span>
            {session.status === "failed" && (
              <Button size="sm" variant="ghost" onClick={() => void auto.flush()}>{t("screens-workflow-designer-retry")}</Button>
            )}
            {/* The facts behind it, quiet words in one group: its revision, where it came from, who points at it. */}
            <span className="flex min-w-0 items-center gap-2 text-2xs text-text-dim">
              <span className="tnum">{t("workflow-goal-workflow-tab-rev", { revision: base.revision })}</span>
              {slug ? (
                <span className="inline-flex min-w-0 items-center gap-1">
                  <ICON.template size={11} aria-hidden className="shrink-0" />
                  <span className="truncate">{t("screens-workflow-designer-installed-from", { slug })}</span>
                </span>
              ) : (
                <span>{t("screens-workflows-yours")}</span>
              )}
              {used.length > 0 && <span className="tnum">{t("screens-workflow-designer-used", { used: used.length })}</span>}
            </span>
          </>
        }
        actions={
          <>
            {/* What its events hold for a person to read, while it listens. */}
            {data && <HeldSignals host={{ workflow: id }} listening={Boolean(data.listening)} onChanged={heard.reload} />}
            {data && <ListeningSwitch row={data} listeners={listeners} onChanged={reload} />}
            {data && (
              <Button size="sm" disabled={!runDoor} disabledReason={runBlocked(data) ?? undefined} onClick={runDoor?.onSelect} data-run-door>
                <ICON.run size={12} aria-hidden />
                {runVerbs.verbs.run?.label ?? t("workflow-workflow-verbs-run")}
              </Button>
            )}
            <MoreMenu label={t("screens-workflow-designer-workflow-actions")} items={menu} className="h-7 w-7" />
          </>
        }
      />

      {theirs && (
        // A choice that waits on the person now: the summons, not an alarm.
        <div className="flex flex-wrap items-center gap-2 border-b border-accent/40 bg-accent-soft px-3 py-1.5 text-2xs text-accent-ink">
          <ICON.warn size={13} aria-hidden />
          <span className="font-medium">{t("screens-workflow-designer-somebody-saved-revision", { theirs: theirs.revision, mine: base.revision })}</span>
          <span className="text-text-dim">{t("screens-workflow-designer-nothing-saved-until-choose")}</span>
          <Button size="sm" variant="primary" className="ml-auto" onClick={() => setSession((s) => (s ? keepMine(s) : s))}>{t("screens-workflow-designer-keep-mine-top-theirs")}</Button>
          <Button size="sm" onClick={() => setSession((s) => (s ? takeTheirs(s) : s))}>{t("screens-workflow-designer-take-theirs")}</Button>
        </div>
      )}
      {/* A goal's run of it freezes the library copy until it finishes; the
          goal is where that run stops or restarts, so each is a link to it.
          A run of the workspace runs its own copy and freezes nothing. */}
      {frozen && !theirs && (
        // It informs and asks nothing, so it is neutral: the accent is for what waits on you.
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-2/70 px-3 py-1.5 text-2xs text-text">
          <ICON.run size={13} aria-hidden className="text-text-dim" />
          <span className="text-text-dim">
            {rich(
              "screens-workflow-designer-running-in-goals-read-only",
              {
                lead: (inner) => <span className="font-medium text-text">{inner}</span>,
                goals: liveOn.map((g, i) => (
                  <span key={g.id}>
                    {i > 0 ? t("screens-workflow-designer-list-separator") : ""}
                    <a href={href({ name: "goal", id: g.id })} className="underline underline-offset-2 hover:text-text">
                      {g.label || g.id}
                    </a>
                  </span>
                )),
              },
              { n: running },
            )}
          </span>
        </div>
      )}
      {runVerbs.dialogs}

      <div ref={setRowEl} className="flex min-h-0 flex-1">
        {/* The root the palette's scroll is kept from; it draws no box of its own. */}
        <div ref={paletteRoot} className="[display:contents]">
        <aside data-scroll-keep="palette" className={cn("shrink-0 overflow-y-auto border-r border-border", paletteCompact ? "w-12 px-1.5 py-2" : "w-40 p-2")}>
            <h3 className={paletteCompact ? "sr-only" : "mb-2 px-2 pt-1 text-sm font-semibold text-text"}>{t("screens-workflow-designer-steps")}</h3>
            <Palette
              compact={paletteCompact}
              disabled={frozen}
              disabledReason={readOnlyReason(frozen, { runningIn: running })?.reason}
              onAdd={(kind) => {
                const { wf, id: added } = addStep(body, kind);
                change(wf);
                setSelected(stepSelection(added));
                revealStep(added);
              }}
            />
            {!paletteCompact && <p className="mt-3 px-2 text-2xs leading-relaxed text-text-dim">{t("screens-workflow-designer-palette-hint")}</p>}
          </aside>
        </div>

        <div className="relative min-w-0 flex-1">
          <Designer
            value={body}
            problems={problems}
            selected={selected}
            onSelect={setSelected}
            onChange={change}
            onUndo={() => step("undo")}
            onRedo={() => step("redo")}
            canUndo={canUndoEdit(session)}
            canRedo={canRedoEdit(session)}
            settings={settings}
            readOnly={frozen}
            onRefuse={(reason) => toast.error(reason)}
            reveal={reveal}
            onReveal={revealStep}
            startViewport={memory.viewport}
            onViewport={(v) => rememberCanvasViewport(id, v)}
          />
          {firstStep && (
            // One quiet line while the flow is only its Start, clear of the canvas's own tools, with the door to the agent that can draft the rest.
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-14" data-first-step>
              <p className="pointer-events-auto flex max-w-[26rem] flex-wrap items-center gap-x-2 gap-y-1.5 rounded-control border border-border bg-surface px-3 py-2 text-xs text-text-dim shadow-sm">
                <span className="min-w-0 flex-[1_1_14rem]">{t("screens-workflow-designer-first-step")}</span>
                <Button size="sm" onClick={() => showDesignerPane("agent")}>
                  <ICON.agent size={12} aria-hidden />
                  {t("screens-workflow-designer-ask-agent")}
                </Button>
              </p>
            </div>
          )}
        </div>

        {/* The rail is drawn last and read first: the tabs come before the panel they switch, in the tab order and to assistive technology. */}
        <IconRail className="order-last" label={t("workflow-designer-panel-rail")} items={tabs} anchor={railAnchor(PANES, { open: panel.open, tab: pane })} onPress={pressDesignerPane} />
        {/* The column, when open: Properties, Agent or Runs. The rail stays either way. */}
        {panel.open && (
          <>
            {/* The handle drags from the width drawn now — the fitted one on a narrow window — never from a stored width the row is not showing. */}
            <ResizeHandle side="left" size={fit.right ?? panelWidth} min={PANEL_MIN} max={PANEL_MAX} defaultSize={PANEL_DEFAULT} onSize={setPanelWidth} label={t("workflow-designer-panel-resize")} />
            <aside className="flex min-h-0 shrink-0 flex-col border-l border-border" style={{ width: fit.right ?? panelWidth }} role="tabpanel" aria-label={tabs.find((tab) => tab.id === pane)?.label}>
              {pane === "agent" ? (
                <WorkflowAgentPane workflow={base} frozen={frozen} />
              ) : pane === "runs" && data ? (
                <WorkflowRunsPane row={data} onChanged={reload} />
              ) : (
                // Each step's properties are kept under the step's own name: another step's form is another page.
                <div ref={propertiesRoot} className="flex min-h-0 flex-1 flex-col">
                  <div data-scroll-keep={propertiesScrollName(selected)} className="relative min-h-0 flex-1 overflow-y-auto">
                    <Inspector
                      value={body}
                      selected={selected}
                      problems={problems}
                      unreadable={unreadable}
                      onChange={change}
                      onSelect={setSelected}
                      readOnly={frozen}
                      host={{ workflow: id }}
                      listeners={listeners}
                      why={{ runningIn: running, saidAbove: frozen && !theirs }}
                      onRenamed={(from, to) => moveKeptScroll(place, propertiesScrollName(stepSelection(from)), propertiesScrollName(stepSelection(to)))}
                    />
                  </div>
                </div>
              )}
            </aside>
          </>
        )}
      </div>

      {retiring && (
        <RetireDialog
          kind="workflow"
          id={base.id}
          name={body.name}
          wanted={retiring}
          open
          onClose={() => setRetiring(null)}
          onRetired={(done, choices) => {
            const said = retiredWords("workflow", choices.thing, done.terminated, done.ended);
            if (choices.thing === "delete") leave(said);
            else {
              toast.ok(said);
              reload();
            }
          }}
        />
      )}
      <ConfirmDialog
        open={unarchiving}
        onClose={() => setUnarchiving(false)}
        title={t("screens-workflow-designer-unarchive", { body: body.name })}
        confirmLabel={t("screens-workflow-designer-unarchive-2")}
        body={t("screens-workflow-designer-returns-library-pickers-goal-may-point")}
        onConfirm={() => {
          setUnarchiving(false);
          if (!base) return;
          void attempt(() => api.archiveWorkflow(base.id, false), toast.error, () => toast.ok(t("screens-workflow-designer-workflow-unarchived")));
        }}
      />
    </div>
  );
  // One read of the connectors installed here for the whole screen: every step drawn under it — a canvas card, the Properties header, a door — asks it which mark it wears.
  return <ConnectorIndexProvider>{screen}</ConnectorIndexProvider>;
}
