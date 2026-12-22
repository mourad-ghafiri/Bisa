/**
 * Agents: your staff, not a config table.
 *
 * An agent here is a definition — a prompt bound to a harness, a model,
 * skills and MCP servers, with its own keypair so its work is signed as
 * itself. The live roster and its memory are consequences of that, shown
 * beside it rather than on separate screens.
 *
 * A fresh workspace opens with **exactly two** of them — `general-agent` and
 * `workflow-agent`, the platform's own — and the other definitions live in the Catalog
 * until somebody installs one. Teams, skills and the catalog each used to be
 * a tab here, which made this screen four screens wearing one title; they are
 * their own destinations now, and what is left is agents: the roster, the
 * running sessions, and the detail pane. The roster is browsed rather than
 * scrolled once it grows — a tag filter built from its own categories,
 * composing with a text search that narrows within whatever the filter left —
 * and neither control mutates the list it filters, so a refetch lands in
 * place and nothing loses its scroll position.
 *
 * Deleting one asks first. Nothing is removed while something still points at
 * it, and the node's refusal names what — so the screen asks the same question
 * before offering the button, and shows the holders instead of a control whose
 * only possible outcome is a red toast.
 *
 * The three core agents sit **above both controls**, pinned and unfilterable —
 * the General Agent, then the Workflow Agent (`addressModel.coreAgents`),
 * then the Decision-Making Agent. The first two hold a record — a key, a
 * prompt, a conversation — and their definitions carry no tags on purpose: a
 * filter that can hide the agents you can always reach is a filter that can
 * strand you, so the filtering here is written over the rest of the roster
 * and cannot see them. Neither offers Delete or Disable — absent rather than
 * greyed — and the detail pane says why. The third holds no record: it judges
 * where a decision point asks it, so its card is drawn from
 * `GET /decisions/status` and opens Settings › Decision Making.
 *
 * An agent's skills and MCP servers are **ids** into a shared library and a
 * local registry. They are resolved here for display, and an id that resolves
 * to nothing is shown as a dangling reference rather than dropped — see
 * {@link AttachedRefs}.
 *
 * The roster's search, the tags picked and where each tab was scrolled are
 * the screen's memory (`shell/viewMemoryStore`), kept under the roster's
 * place whichever agent is open beside it — so the roster comes back as it
 * was left. The editor and the dialogs start empty, as every form does.
 */

import { filterByTagsAndWords } from "../ui/tagSearchModel.mjs";
import { useReloadOnReconnect } from "../ui/useReloadOnReconnect";
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { api } from "../api";
import { useEngineEvents } from "../bus";
import { href, navigate, useSearchValue } from "../router";
import { stopSession } from "../shell/sessionsStore";
import { useSettledSessions } from "../shell/useSettledSessions";
import { stopWords } from "../shell/sessionRosterModel.mjs";
import { useViewScroll } from "../shell/useViewScroll";
import { useWorkspace } from "../shell/useWorkspaceData";
import { useHarnessLabels, useInstalledHarnesses } from "../shell/useHarnesses";
import { originIndex, originOf } from "../shell/sessionOriginModel.mjs";
import { boardLabel } from "./_work/types";
import { placeOf, useViewState } from "../shell/viewMemoryStore";
import { textValue } from "../shell/viewValuesModel.mjs";
import { settingsPath, settingsSearch } from "./_settings/settingsLink.mjs";
import { coreChip, coreLine, movesStatus } from "./_settings/decisionsModel.mjs";
import type { AgentDef, SessionRow } from "../types";
import { isCoreAgent } from "../types";
import { coreAgents, rosterable } from "./_studio/addressModel.mjs";
import { agentActivity, agentPurpose, answerPlace, asksDelete, detailStacked, harnessMissing, noHarnessInstalled, paneFocus, respondsTo, rosterBar, runningCount, stillStopping, switchOf } from "./rosterModel.mjs";
import { holdsGatePolicy } from "./_work/usageModel.mjs";
import { useHeldAnswer } from "./_work/useHeldAnswer";
import {
  AnimatedList,
  Avatar,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  CopyText,
  CountBadge,
  EmptyState,
  ErrorNote,
  FoldedText,
  ICON,
  MoreMenu,
  NO_TAG_FILTER,
  Note,
  RelativeTime,
  Section,
  SessionMark,
  SessionStateChip,
  sessionState,
  SkeletonRows,
  Spinner,
  ScreenBar,
  Tabs,
  TagChips,
  TagFilterBar,
  TextInput,
  Tooltip,
  parseTagFilter,
  useToast,
  type TagFilterState,
} from "../ui";
import { AgentEditor } from "./_work/AgentEditor";
import {
  AttachedRefs,
  AttachSelect,
  DeleteButton,
  DeleteDialog,
  MCP_REGISTRY_NOTE,
  resolveRefs,
  SKILL_BUDGET,
  SKILL_RULE,
  UsageRows,
  useMcpRegistry,
  useSkillLibrary,
  useUsage,
  type Library,
} from "./_work/LibraryRefs";
import { useEffortSetting } from "./_work/EffortPicker";
import { ModelHealthBadges, useModelHealth } from "./_work/ModelPlanEditor";
import { answeredBy, healthOf, strategyOf, weightWords } from "./_work/modelPlanModel.mjs";
import { effortWords, effortsFor, planEfforts, resolveEffort } from "./_work/effortModel.mjs";
import {
  CORE_AGENT_LOCKED,
  CORE_AGENT_PERMANENT,
  CORE_AGENT_PURPOSE,
  OriginChip,
} from "./_work/Origin";
import { RecallPanel } from "./_work/RecallPanel";
import { readKey } from "./_work/keptReadsModel.mjs";
import { attempt, useAsync } from "./_work/useAsync";
import { t } from "../i18n/l10n.mjs";
import { rich } from "../i18n/rich";
import { AbsentRecord } from "./_work/AbsentRecord";

/** Where the screen keeps its memory: the roster's place, whichever agent is open beside it. */
const PLACE = placeOf({ name: "agents" });

/**
 * The harness an agent runs on, by its name as every other surface says it
 * (its id where the name is not known yet) — and, on a machine that has
 * harnesses but not this one, said as *not installed* in the warn tone
 * (`rosterModel.harnessMissing`): the card looked the same as one that can
 * run, and a message to it got no answer.
 */
function HarnessChip({ harness }: { harness: string }) {
  const labels = useHarnessLabels();
  const installed = useInstalledHarnesses();
  const label = labels[harness] ?? harness;
  if (harnessMissing(installed, harness)) return <Chip tone="warn" icon={ICON.warn}>{t("studio-participants-not-installed", { harness: label })}</Chip>;
  return <Chip>{label}</Chip>;
}

/** A card's open button by its agent — where focus returns when the pane it opened closes. */
const cardId = (id: string) => `agent-card-${id}`;

function AgentCard({
  a,
  selected,
  activity,
  onOpen,
  onMessage,
  onEdit,
  onSwitch,
  switching,
  onDelete,
}: {
  a: AgentDef;
  selected: boolean;
  /** What it is doing now — its loudest session at work or waiting on somebody (`rosterModel.agentActivity`); `null` at rest. */
  activity: SessionRow["state"] | null;
  onOpen: () => void;
  onMessage: () => void;
  onEdit: () => void;
  /** Disable or enable it — absent on a core agent, as Delete is. */
  onSwitch?: () => void;
  /** The switch is out: its entry is held until the node answers. */
  switching?: boolean;
  /**
   * Absent on the core agent, and absent rather than disabled: a menu entry
   * that exists only to refuse you is worse than no entry.
   */
  onDelete?: () => void;
}) {
  const flip = onSwitch ? switchOf("agent", a) : null;
  return (
    // The open card is where you are, not something asking for you: the kit's selected ground and neutral
    // edge, never the accent — and said to a screen reader (`aria-current`). A column at full height, so two
    // cards of one row end level whatever their descriptions run to.
    <Card selected={selected} className="flex h-full flex-col">
      <div className="mb-2 flex items-start gap-2">
        <button id={cardId(a.id)} type="button" aria-current={selected ? "true" : undefined} onClick={onOpen} className="group flex min-w-0 flex-1 items-start gap-2 text-left">
          <Avatar id={a.pubkey} name={a.name} photo={a.photo} size={28} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-medium underline-offset-2 group-hover:underline">{a.name}</span>
              <OriginChip origin={a.origin} id={a.id} />
              {!a.enabled && <Chip tone="warn">{t("screens-agents-disabled")}</Chip>}
              {/* At work, or waiting on somebody: its session's own chip, as the Running tab says it. At rest, nothing. */}
              {activity && <SessionStateChip state={activity} />}
            </span>
            <span className="mt-0.5 line-clamp-2 text-2xs text-text-dim">{agentPurpose(a)}</span>
          </span>
        </button>
        <MoreMenu
          vertical
          label={t("screens-agents-actions", { a: a.name })}
          items={[
            { label: t("screens-inbox-open"), icon: ICON.forward, onSelect: onOpen },
            { label: t("screens-agents-message"), icon: ICON.dm, onSelect: onMessage },
            // One act, one name: on a core agent the page's own verb, since its definition is not what is edited.
            { label: isCoreAgent(a) ? t("screens-agents-harness-models") : t("screens-agents-edit-definition"), icon: ICON.edit, onSelect: onEdit },
            ...(flip && onSwitch
              ? [{ label: switching ? flip.doing : flip.label, icon: flip.on ? ICON.pause : ICON.play, disabled: switching, onSelect: onSwitch }]
              : []),
            ...(onDelete
              ? [
                  {
                    label: t("screens-agents-delete-2"),
                    icon: ICON.delete,
                    danger: true,
                    separatorBefore: true,
                    onSelect: onDelete,
                  },
                ]
              : []),
          ]}
        />
      </div>

      {/* One foot: what it runs on and carries, then the card's verb. The harness is the agent's identity,
          so it keeps a (neutral) chip; the counts are meta, read as plain words; the model chain is the
          page's, where there is room to read it — on a card it was a line cut short, twenty times over. */}
      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <HarnessChip harness={a.harness} />
        {a.skills.length > 0 && (
          <span className="text-2xs text-text-dim">{t("screens-agents-skill-count", { skills: a.skills.length })}</span>
        )}
        {a.mcps.length > 0 && <span className="text-2xs text-text-dim">{t("screens-agents-mcp", { mcps: a.mcps.length })}</span>}
        <TagChips tags={a.tags ?? []} max={3} />
        {/* A per-card action, so it is a default button: a primary in every card of a list is a screen of
            loud bars with no single ask among them. Named with its agent: a roster is twenty-five buttons
            that all read "Message". */}
        <Button size="sm" className="ml-auto" aria-label={t("screens-agents-message-named", { name: a.name })} onClick={onMessage}>
          <ICON.dm size={13} aria-hidden />
          {t("screens-agents-message")}
        </Button>
      </div>
    </Card>
  );
}

/**
 * The Decision-Making Agent's card — the third core agent, drawn under the
 * General Agent and the Workflow Agent and wearing the chip they wear. It
 * judges: a decision point asks it a typed question and gets an answer with
 * how sure it is. It holds no record — no key, no prompt, no conversation —
 * so the card has nothing to message or edit and opens Settings › Decision
 * Making, where who answers for it, and whether it is on, is set. Its name
 * and description are `GET /decisions/status`'s; the line under them is
 * `decisionsModel.coreLine`'s, so this card and that panel never disagree on
 * whether it is on.
 */
function DecisionMakingAgentCard() {
  const status = useAsync((s) => api.decisionsStatus(s), [], { keep: readKey("agents", "decisions") });
  // Switched on, moved to another provider, a judgement recorded: the card follows, as the panel does.
  const { reload } = status;
  useEngineEvents((e) => {
    if (movesStatus(e.payload)) reload();
  });
  useReloadOnReconnect(reload);
  const open = () => navigate({ name: "settings" }, settingsSearch("decision-making"));
  const chip = coreChip(status.data);
  const line = coreLine(status.data, status.error);
  return (
    <Card>
      <button type="button" onClick={open} className="group mb-2 flex w-full min-w-0 items-start gap-2 text-left">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-text-dim">
          <ICON.decisions size={14} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium underline-offset-2 group-hover:underline">{status.data?.agent.name ?? t("screens-agents-decision-making-agent")}</span>
            <Chip>{t("work-origin-platform-agent")}</Chip>
          </span>
          <span className="mt-0.5 line-clamp-2 text-2xs text-text-dim">
            {status.data?.agent.description ?? t("screens-agents-model-judges-place-place-s-own")}
          </span>
        </span>
      </button>
      {/* Where it stands — the panel's own word in a chip, then what the chip does not say: who answers, or
          why it cannot. One line, the model id never broken at its hyphen; the whole line in the tooltip when
          a narrow column cuts it. A status that leaves nothing to add draws its chip alone. */}
      <div className="mb-2 flex min-w-0 items-center gap-2">
        {chip && (
          <Chip tone={chip.tone} className="shrink-0">
            {chip.word}
          </Chip>
        )}
        {(line || !status.data) && (
          <span className="min-w-0 truncate text-2xs text-text-dim" title={line || undefined}>
            {line || t("screens-agents-reading")}
          </span>
        )}
      </div>
      {/* Its door, said: it holds no record to message or edit, so the one thing to do with it is set it up. */}
      <Button size="sm" onClick={open}>
        <ICON.settings size={13} aria-hidden />
        {t("screens-agents-decision-making-settings")}
      </Button>
    </Card>
  );
}

/**
 * The plan as the engine will walk it, with what the engine currently knows
 * about each model beside it.
 *
 * This is where "why is it running on its second choice?" gets an answer: a
 * cooling model is not dropped from the plan, it is demoted to the end of the
 * order, and the badge says how long is left.
 */
function ModelPlanSummary({ a }: { a: AgentDef }) {
  const { rows } = useModelHealth();
  const models = a.models?.models ?? [];
  const def = strategyOf(a.models);
  const strategy = def.value;

  // How hard each model works (06 §Effort), fitted to what it takes on this
  // harness — until the harness has answered, the level as it was asked.
  const harness = useAsync((s) => api.models(a.harness, s), [a.harness], { keep: readKey("harness-models", a.harness) });
  const answered = answeredBy(a.harness, harness.data, harness.error);
  const known = answered !== null;
  const { setting, origin } = useEffortSetting(null);
  const effortOf = (model: string | null, own: unknown) =>
    effortWords(resolveEffort(null, own, a.models?.effort, setting), { available: model === null ? planEfforts(answered, a.models) : effortsFor(answered, model), known, origin });

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-2xs text-text-dim">
        {rich("screens-agents-label-explain", { label: <span className="font-medium">{def.label}</span> }, { explain: def.explain })}
      </p>
      <p className="text-2xs text-text-dim">
        {rich("screens-agents-label-explain", { label: <span className="font-medium">{t("screens-agents-effort")}</span> }, { explain: effortOf(null, null).hint })}
      </p>
      {models.length === 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 rounded-control bg-surface-2/50 px-2 py-1.5">
          <span className="font-mono text-2xs text-text-dim">{t("screens-agents-default", { harness: a.harness })}</span>
          <ModelHealthBadges row={healthOf(rows, a.harness, null)} />
          <span className="text-2xs text-text-dim">{t("screens-agents-no-models-pinned-so-there-nothing")}</span>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-hairline rounded-control border border-border">
          {models.map((m, i) => {
            const effort = effortOf(m.model, m.effort);
            return (
              <li
                key={m.model}
                className="flex flex-wrap items-center gap-1.5 px-2 py-1"
              >
                <span className="tnum w-5 shrink-0 text-right text-2xs text-text-dim">{i + 1}.</span>
                <span
                  className={`min-w-0 flex-1 truncate font-mono text-2xs ${
                    m.enabled === false ? "text-text-dim line-through" : ""
                  }`}
                >
                  {m.model}
                </span>
                {strategy === "weighted" && <Chip>{weightWords(m.weight)}</Chip>}
                {strategy === "auto_route" && m.suited_for && (
                  <Chip>{t("screens-agents-best", { suited_for: m.suited_for })}</Chip>
                )}
                {/* The level this model runs at, or Auto; the sentence that says who decided on hover. */}
                {effort.label && (
                  <Chip title={effort.hint}>
                    {effort.label}
                  </Chip>
                )}
                <ModelHealthBadges row={healthOf(rows, a.harness, m.model)} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * One reference list — skills or MCP servers — resolved against its library.
 *
 * Writes go through `PATCH /agents/{id}` with the whole list rather than the
 * per-id attach and detach routes, matching {@link AgentEditor}: both lists
 * are ordered, and one request cannot leave an agent half-changed.
 */
function AgentRefs({
  title,
  ids,
  library,
  attachLabel,
  emptyLibrary,
  note,
  locked,
  onChange,
}: {
  title: string;
  ids: string[];
  library: Library;
  attachLabel: string;
  /** What to say when the library itself holds nothing — not a bare zero. */
  emptyLibrary: ReactNode;
  /** A rule this particular list holds, under the entries. */
  note?: ReactNode;
  /**
   * The list cannot be written. The core agent's skills and MCP servers are
   * fixed, and the store refuses a changed list by name — so offering an
   * Attach control here would be offering a click whose only possible outcome
   * is a red toast, and inviting somebody to fill the library for it would
   * be an invitation the next line takes back. Why is said once, at the
   * page's head.
   */
  locked?: boolean;
  /** Writes the whole list, and answers the list the node then holds — `null` when it refused. */
  onChange: (next: string[]) => Promise<string[] | null>;
}) {
  const [busy, setBusy] = useState(false);
  // What the node answered this list's last write stands until the roster is
  // read again: a second attach, pressed before that read lands, is built
  // from the answer — never from the list as it was before the first.
  const [held, hold] = useHeldAnswer<string[], string[]>(ids);
  const shown = held ?? ids;
  const entries = useMemo(() => resolveRefs(shown, library.entries), [shown, library.entries]);

  const run = (next: string[]) => {
    setBusy(true);
    void onChange(next)
      .then((answered) => {
        if (answered) hold(answered);
      })
      .finally(() => setBusy(false));
  };

  return (
    <Section
      level={3}
      title={shown.length ? `${title} (${shown.length})` : title}
      action={
        locked ? null : (
          <AttachSelect
            library={library.entries}
            attached={shown}
            label={attachLabel}
            busy={busy}
            onAttach={(id) => run([...shown, id])}
          />
        )
      }
    >
      <div className="flex flex-col gap-1.5">
        {library.loading && library.entries.length === 0 ? (
          // Resolving against a library that has not arrived would mark every
          // id unresolved for a frame, which is a lie about the agent.
          <Spinner />
        ) : library.error && library.entries.length === 0 ? (
          <ErrorNote error={library.error} retry={library.reload} />
        ) : library.entries.length === 0 && shown.length === 0 && !locked ? (
          <p className="text-2xs text-text-dim">{emptyLibrary}</p>
        ) : shown.length === 0 ? (
          <p className="text-2xs text-text-dim">{t("screens-agents-carries-none")}</p>
        ) : (
          <AttachedRefs
            entries={entries}
            busy={busy}
            onDetach={locked ? undefined : (id) => run(shown.filter((v) => v !== id))}
          />
        )}
        {note && <p className="text-2xs text-text-dim">{note}</p>}
      </div>
    </Section>
  );
}

function AgentDetail({
  a,
  skills,
  mcps,
  usage,
  heading,
  onMessage,
  onEdit,
  onSwitch,
  switching,
  onDelete,
  onClose,
}: {
  a: AgentDef;
  skills: Library;
  mcps: Library;
  /** Asked at the screen, so this pane and the dialog read one answer. */
  usage: ReturnType<typeof useUsage>;
  /** The page's name: it takes focus when its card is picked (`rosterModel.paneFocus`). */
  heading: Ref<HTMLHeadingElement>;
  onMessage: () => void;
  onEdit: () => void;
  onSwitch: () => void;
  switching: boolean;
  onDelete: () => void;
  /** Close the page; focus goes back to the card that opened it. */
  onClose: () => void;
}) {
  const toast = useToast();
  const { refresh } = useWorkspace();
  const core = isCoreAgent(a);
  const flip = switchOf("agent", a);
  // What it is for, in its own words; a core agent with none says what the core agents are.
  const purpose = (a.description ?? "").trim() || (core ? CORE_AGENT_PURPOSE : "");
  // What still points at it — the delete dialog's own answer, on the page too.
  const holders = usage.refs ?? [];
  /** One list written whole; the agent the node answers is what the list then draws. */
  const patchRefs = async (patch: { skills: string[] } | { mcps: string[] }): Promise<AgentDef | null> => {
    let answered: AgentDef | null = null;
    await attempt(() => api.patchAgent(a.id, patch), toast.error, (res) => {
      answered = res.agent;
      // A list written at once answers, as the editor's save does.
      toast.ok(t("work-agent-editor-agent-updated"));
      refresh();
    });
    return answered;
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex items-start gap-2">
          <Avatar id={a.pubkey} name={a.name} photo={a.photo} size={32} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
              {/* Takes focus when its card is picked, so the next Tab is this page's first verb. */}
              <h2 ref={heading} tabIndex={-1} className="truncate rounded-control text-lg font-semibold tracking-tight">{a.name}</h2>
              <OriginChip origin={a.origin} id={a.id} />
              {!a.enabled && <Chip tone="warn">{t("screens-agents-disabled")}</Chip>}
            </div>
            {/* What it is for comes first, at full ink; who it answers is the meta under it. */}
            {purpose && <p className="mt-1 max-w-measure text-xs leading-relaxed text-text">{purpose}</p>}
            <p className="mt-1 text-2xs text-text-dim">{a.enabled ? respondsTo(a) : t("screens-agents-disabled-pane")}</p>
          </div>
          <Tooltip label={t("screens-agents-close-page")}>
            <Button size="icon" variant="ghost" aria-label={t("screens-agents-close-named", { name: a.name })} onClick={onClose}>
              <ICON.close size={14} aria-hidden />
            </Button>
          </Tooltip>
        </div>

        {(a.tags ?? []).length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            <TagChips tags={a.tags ?? []} />
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {/* Message first: it is what most visits to an agent are for, and the card beside it already offered it. */}
          <Button size="sm" onClick={onMessage}>
            <ICON.dm size={12} aria-hidden />
            {t("screens-agents-message")}
          </Button>
          {/* A verb wears its glyph, so it reads as a button and never as a heading. */}
          <Button size="sm" variant="ghost" onClick={onEdit}>
            <ICON.edit size={12} aria-hidden />
            {core ? t("screens-agents-harness-models") : t("screens-agents-edit-definition")}
          </Button>
          {/* No Delete and no Disable on the core agent, and neither of them
              rendered greyed out: a control that exists only to refuse you is
              worse than no control, so the sentence below stands in for both.
              Every other agent gets whichever control its usage earns — a red
              Delete when nothing points at it, and a way to see the holders
              when something does. */}
          {flip && (
            <Button size="sm" variant="ghost" disabled={switching} onClick={onSwitch}>
              {flip.on ? <ICON.pause size={12} aria-hidden /> : <ICON.play size={12} aria-hidden />}
              {switching ? flip.doing : flip.label}
            </Button>
          )}
          {!core && <DeleteButton usage={usage} onOpen={onDelete} />}
        </div>

        {/* Said once for the whole page: the lists below print no second "fixed". */}
        {core && <p className="mt-2 max-w-measure text-2xs leading-relaxed text-text-dim">{CORE_AGENT_PERMANENT} {CORE_AGENT_LOCKED}</p>}
      </Card>

      {a.system_prompt.trim() !== "" && (
        <Section level={3} title={t("screens-agents-instructions")}>
          {/* Its prompt as written — its own marks are part of it — folded to the first sentence until asked for. */}
          <FoldedText plain text={a.system_prompt} className="max-w-measure text-xs leading-relaxed" />
        </Section>
      )}

      <Section level={3} title={t("screens-agents-model-plan")} action={<HarnessChip harness={a.harness} />}>
        <ModelPlanSummary a={a} />
      </Section>

      <AgentRefs
        title={t("screens-agents-skills")}
        ids={a.skills}
        library={skills}
        attachLabel={t("screens-agents-attach-skill")}
        emptyLibrary={t("screens-agents-skill-library-empty", { rule: SKILL_RULE })}
        note={a.skills.length > 0 ? SKILL_BUDGET : undefined}
        locked={core}
        onChange={async (next) => (await patchRefs({ skills: next }))?.skills ?? null}
      />

      <AgentRefs
        title={t("screens-agents-mcp-servers")}
        ids={a.mcps}
        library={mcps}
        attachLabel={t("screens-agents-attach-server")}
        emptyLibrary={
          <>
            {MCP_REGISTRY_NOTE}{" "}
            <a
              href={href({ name: "settings" }, settingsSearch("mcp"))}
              className="text-accent-ink underline underline-offset-2"
            >{t("screens-agents-open-settings")}</a>
            .
          </>
        }
        locked={core}
        onChange={async (next) => (await patchRefs({ mcps: next }))?.mcps ?? null}
      />

      {/* What uses it: until now only the body of a delete the node would refuse. */}
      {holders.length > 0 && (
        <Section level={3} title={t("screens-agents-used-by", { n: holders.length })}>
          <UsageRows usage={holders} remedy={false} />
        </Section>
      )}

      <Section
        level={3}
        title={t("screens-agents-recall")}
        action={<span className="text-2xs text-text-dim">{t("screens-agents-only-can-read")}</span>}
      >
        <RecallPanel agent={a.id} />
      </Section>

      {/* Identity's small print closes the page: above the verbs it pushed them a line down, and wrapped at 1024. */}
      <div className="flex flex-wrap items-center gap-2">
        <CopyText value={a.pubkey} label={`${a.pubkey.slice(0, 12)}…`} />
        <span className="text-2xs text-text-dim">{t("screens-agents-own-key-work-signed-itself")}</span>
      </div>
    </div>
  );
}

function Sessions() {
  const toast = useToast();
  // The roster is the presence store's: seeded once, moved by `session_state`
  // — as the tabs say it, so a harness whose tab exited reads ended here as
  // on the rail.
  const sessions = sessionState.sortRows(useSettledSessions());
  const [aborting, setAborting] = useState<SessionRow | null>(null);
  // The sessions an abort is on its way for: each one's button is latched
  // until the row has left, reads ended, or the node refused — a second
  // press cannot ask twice.
  const [asked, setAsked] = useState<string[]>([]);
  const stopping = stillStopping(asked, sessions.filter((s) => sessionState.isStoppable(s.state)));
  // Who a session is and what it is for, in the window's own names: its goal by title, its agent by name, its channel by name.
  const ws = useWorkspace();
  const harnessLabels = useHarnessLabels();
  const index = useMemo(
    () => originIndex({ workstreams: ws.workstreams, projects: ws.projects, goals: ws.goals.map((g) => ({ id: g.id, label: boardLabel(g) })), agents: ws.agents, channels: ws.channels, dms: ws.dms, nameOf: ws.nameOf }, harnessLabels),
    [ws.workstreams, ws.projects, ws.goals, ws.agents, ws.channels, ws.dms, ws.nameOf, harnessLabels],
  );
  // Live rows first; what settled — done, failed, aborted, parked — under its own heading, so the tab reads as its name.
  const live = sessions.filter((s) => sessionState.isLive(s.state));
  const settled = sessions.filter((s) => !sessionState.isLive(s.state));

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={ICON.harness}
        title={t("screens-agents-nothing-running")}
        hint={t("screens-agents-sessions-appear-while-agent-working-goal")}
        action={
          <Button variant="primary" onClick={() => navigate({ name: "goals" })}>{t("screens-agents-see-all-goals")}</Button>
        }
      />
    );
  }

  const renderRow = (s: SessionRow) => {
          // Who, what for, where it opens — the one reading every surface shares.
          const words = originOf(s, index);
          const link = words.door ? href(words.door) : null;
          // A gate is answered on the Inbox row it lives under; anything else that waits on you, where it was asked.
          const answer = answerPlace(s, words.door);
          return (
            <div className="flex flex-col gap-1 rounded-control border border-border px-2 py-1.5">
              <div className="flex items-center gap-2">
                <SessionMark state={s.state} />
                <SessionStateChip state={s.state} />
                <Chip>{words.title}</Chip>
                <span className="text-2xs text-text-dim">{words.kindWord}</span>
                {link ? (
                  // A place in this app, so an ordinary link — as Teams' goal rows are — never a door out of the window.
                  <a href={link} className="min-w-0 truncate text-2xs text-text underline decoration-text-dim underline-offset-2 hover:decoration-text">
                    {words.origin}
                  </a>
                ) : (
                  <span className="min-w-0 truncate text-2xs text-text-dim">{words.origin}</span>
                )}
                {/* Since the session began — not since its state last moved. */}
                <RelativeTime at={s.started} className="ml-auto shrink-0" />
                {/* A per-row action: default, so a list of waiting sessions is not a column of primaries. */}
                {/* Every session waiting on the person keeps its door; a gate opens its own Inbox row. */}
                {answer && (
                  <Button
                    size="sm"
                    aria-label={t("screens-agents-answer-named", { who: words.title })}
                    onClick={() => ("door" in answer ? navigate(answer.door) : navigate({ name: "inbox" }, answer.inbox ? { item: answer.inbox } : undefined))}
                  >{t("screens-agents-answer")}</Button>
                )}
                {sessionState.isStoppable(s.state) && (
                  <Button size="sm" variant="danger" disabled={stopping.includes(s.id)} aria-label={t("screens-agents-abort-named", { who: words.title })} onClick={() => setAborting(s)}>
                    {stopping.includes(s.id) ? t("screens-agents-aborting") : t("screens-agents-abort")}
                  </Button>
                )}
              </div>
              {/* The rail's rule (`liveChildren`): a sub-agent that finished has left; one that failed stays to be read. */}
              {sessionState.liveChildren(s).length > 0 && (
                <ul className="flex flex-col gap-0.5 pl-5 text-2xs">
                  {sessionState.liveChildren(s).map((c) => (
                    <li key={c.id} className="flex items-center gap-2">
                      <ICON.subagent size={11} aria-hidden className="shrink-0 text-text-dim" />
                      <SessionMark state={c.state} />
                      <span>{c.name}</span>
                      <span className="text-text-dim">{sessionState.label(c.state)}</span>
                      {c.description && <span className="truncate text-text-dim">{c.description}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
  };

  return (
    <>
      {/* Sessions start and end while this list is on screen, which is the one
          case the animated list is for: a row that simply appears is
          indistinguishable from a row you had not noticed. */}
      {live.length > 0 && settled.length > 0 && <h3 className="text-2xs font-medium text-text-dim">{t("screens-agents-live")}</h3>}
      {live.length > 0 && <AnimatedList className="flex flex-col gap-1.5" items={live} keyOf={(s) => s.id} render={renderRow} />}
      {settled.length > 0 && (
        <>
          <h3 className="mt-3 text-2xs font-medium text-text-dim">{t("screens-agents-settled")}</h3>
          <AnimatedList className="flex flex-col gap-1.5" items={settled} keyOf={(s) => s.id} render={renderRow} />
        </>
      )}
      <ConfirmDialog
        open={aborting !== null}
        onClose={() => setAborting(null)}
        title={t("screens-agents-abort-session")}
        danger
        confirmLabel={t("screens-agents-abort")}
        body={
          <>
            {/* Which one: the session by who it is and what it is at work on, as its row says it. */}
            {aborting && (
              <p className="mb-1.5 font-medium text-text">
                {t("screens-agents-abort-which", { who: originOf(aborting, index).title, what: originOf(aborting, index).origin })}
              </p>
            )}
            {t("screens-agents-aborted-terminal-session-cannot-revived-whatever")}
          </>
        }
        onConfirm={() => {
          if (!aborting) return;
          const id = aborting.id;
          setAsked((ids) => (ids.includes(id) ? ids : [...ids, id]));
          // The store's one door: a row the node no longer has is dropped, and said — never an error for a session that had ended.
          void attempt(
            () => stopSession(id),
            (message) => {
              // Refused: the button is the person's again.
              setAsked((ids) => ids.filter((v) => v !== id));
              toast.error(message);
            },
            ({ how, ended }) => {
              // The row says the rest; the toast speaks only of what else the stop did.
              const said = stopWords(how, "", ended);
              if (said) toast.ok(said);
            },
          );
        }}
      />
    </>
  );
}

/** Stable accessor — {@link TagFilterBar} keys its facets on the list, not on this. */
const tagsOfAgent = (a: AgentDef): string[] => a.tags ?? [];

export default function Agents({ id }: { id?: string }) {
  const toast = useToast();
  const [tabParam, setTab] = useSearchValue("tab");
  const tab = tabParam === "sessions" ? "sessions" : "agents";

  const { agents, refresh, ready, offline } = useWorkspace();
  /** The harnesses installed here, or `null` until known: what says an agent cannot run. */
  const installed = useInstalledHarnesses();
  const { data: harnessData } = useAsync((s) => api.harnesses(s), [], { keep: readKey("agents", "harnesses") });
  // Both libraries are read once for the whole screen: the roster resolves
  // every agent's ids against them, and the editor picks from the same lists.
  const skills = useSkillLibrary();
  const mcps = useMcpRegistry();

  const [editing, setEditing] = useState<AgentDef | null>(null);
  const [creating, setCreating] = useState(false);
  // The id a delete was asked of — never a bare yes (`asksDelete`).
  const [deleting, setDeleting] = useState<string | null>(null);
  const [query, setQuery] = useViewState(PLACE, "search", "", textValue);
  const [tagFilter, setTagFilter] = useViewState<TagFilterState>(PLACE, "tags", NO_TAG_FILTER, parseTagFilter);
  // One scrollport shows two tabs: each is kept under its own name, and put
  // back when it is the one shown — and once the roster is read, which is
  // when there is something to scroll.
  const root = useRef<HTMLDivElement>(null);
  useViewScroll(root, `${PLACE}#${tab}:${ready ? "read" : "reading"}`, PLACE);

  const selected = id ? (agents.find((a) => a.id === id) ?? null) : null;
  // What is going, for the tab's count and each card's chip: the roster the Running tab draws.
  const sessions = useSettledSessions();
  const running = runningCount(sessions);

  // A pick in a narrow screen: the detail is stacked under the roster, out of
  // sight, so it is brought into view — the nearest edge, the least movement.
  // Beside the roster it is already in view and nothing moves. Only a pick
  // moves it: the place the screen opens on is `useViewScroll`'s to put back.
  // Focus follows the pick (`paneFocus`): the pane comes after the whole
  // roster in the reading order, so its name takes focus when a card opens
  // it, and the card gets focus back when the pane closes under it.
  const rosterCol = useRef<HTMLDivElement>(null);
  const detailCol = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const picked = useRef(id);
  useEffect(() => {
    const was = picked.current;
    const move = paneFocus(was, id, document.activeElement === document.body);
    picked.current = id;
    if (move === "card" && was) document.getElementById(cardId(was))?.focus({ preventScroll: true });
    if (move !== "pane") return;
    const detail = detailCol.current;
    if (detail && detailStacked(rosterCol.current?.getBoundingClientRect(), detail.getBoundingClientRect())) detail.scrollIntoView({ block: "nearest" });
    heading.current?.focus({ preventScroll: true });
  }, [id]);

  // The core agents are lifted out of the roster before either control sees
  // them, which is the only way to guarantee no filter can hide one. Checking
  // it inside the predicate would work until somebody added a second condition.
  const cores = useMemo(() => coreAgents(agents), [agents]);
  const rest = useMemo(() => rosterable(agents), [agents]);
  const bar = rosterBar({ ready, offline, others: rest.length });

  // Asked at the screen so the detail pane's control and the delete dialog
  // read one answer rather than running the same question twice. The core
  // agent is never the subject: it cannot be deleted at all, so asking what
  // points at it would be a request whose answer nothing reads.
  const deletable = selected !== null && !isCoreAgent(selected) ? selected : null;
  const usage = useUsage("agent", deletable?.id ?? null);

  // The two controls compose: the tag filter narrows the roster, the search
  // narrows within whatever it left. Facets are built from the whole roster,
  // so a tag you have selected cannot disappear from under you as you type.
  const roster = useMemo(
    () => filterByTagsAndWords(rest, tagFilter, query, (a) => a.tags, (a) => [a.name, a.id, a.description]),
    [rest, query, tagFilter],
  );

  /** Open (or reuse) the DM with an agent and go there. */
  const openDm = (a: AgentDef) =>
    void attempt(async () => {
      const { channel } = await api.openDm([a.pubkey]);
      navigate({ name: "dm", id: channel.id });
    }, toast.error);

  // The agents a switch is out for: each one's control is held until the node answers.
  const [switching, setSwitching] = useState<string[]>([]);
  /** Disable or enable one agent: `enabled` alone, on the record as it stands. */
  const flip = (a: AgentDef) => {
    const turn = switchOf("agent", a);
    if (!turn || switching.includes(a.id)) return;
    setSwitching((ids) => [...ids, a.id]);
    void attempt(() => api.patchAgent(a.id, turn.body), toast.error, () => {
      toast.ok(turn.done);
      refresh();
    }).finally(() => setSwitching((ids) => ids.filter((id) => id !== a.id)));
  };

  /** Select an agent and ask to delete it, from wherever the row was. */
  const askDelete = (a: AgentDef) => {
    // Selecting first is what puts the usage check on this agent; the dialog
    // opens on its "checking" body and fills in when the answer lands.
    if (a.id !== id) navigate({ name: "agent", id: a.id });
    setDeleting(a.id);
  };

  return (
    <div ref={root} className="flex h-full flex-col">
      {/* No <h1>: the shell's top chrome already names the screen, and a
          second title on the page is the thing this wave is removing. */}
      <ScreenBar
        tabs={
          <Tabs
            bare
            tabs={[
              { id: "agents", label: t("screens-agents-definitions") },
              // How many are going: a fact, never a call — quiet, as the Inbox's source counts are.
              { id: "sessions", label: t("screens-agents-running"), badge: running > 0 ? <CountBadge count={running} tone="quiet" /> : undefined, count: running },
            ]}
            active={tab}
            onChange={setTab}
          />
        }
        end={
          tab === "agents" && bar.acts ? (
            <>
              {bar.listed && (
                <>
                  <span className="tnum text-2xs text-text-dim">{t("screens-agents-words", { roster: roster.length, rest: rest.length })}</span>
                  <Tooltip label={t("screens-agents-re-read-roster")}>
                    <Button size="icon" variant="ghost" onClick={refresh} aria-label={t("screens-agents-refresh-roster")}>
                      <ICON.refresh size={14} aria-hidden />
                    </Button>
                  </Tooltip>
                </>
              )}
              {/* The catalog's agents, ready to install — Settings › Catalog › Agents — beside the screen's one primary.
                  Both stand on an empty roster too (`rosterBar`): the empty state's own doors sit under the core cards. */}
              <Tooltip label={t("screens-agents-catalog-hint")}>
                <Button size="sm" onClick={() => navigate({ name: "settings" }, settingsSearch("catalog-agent"))}>
                  <ICON.catalog size={12} aria-hidden />
                  {t("screens-agents-catalog")}
                </Button>
              </Tooltip>
              <Button size="sm" variant={bar.listed ? "primary" : "default"} onClick={() => setCreating(true)}>{t("screens-agents-new-agent")}</Button>
            </>
          ) : null
        }
      >
        {tab === "agents" && bar.listed && (
          <TextInput
            value={query}
            placeholder={t("screens-agents-search-roster")}
            aria-label={t("screens-agents-search-roster-2")}
            className="h-7 w-full max-w-64 py-0"
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
      </ScreenBar>

      {/* A size container, as on Teams: list and detail split by this screen's room, not the window's. */}
      <div data-scroll-keep={`tab:${tab}`} className="@container min-h-0 flex-1 overflow-y-auto p-6">
        {tab === "sessions" ? (
          <Sessions />
        ) : !ready ? (
          <SkeletonRows rows={6} />
        ) : offline ? (
          <ErrorNote error={offline} retry={refresh} />
        ) : (
          <div className="grid gap-6 @2xl:grid-cols-[1.3fr_1fr]">
            {/* A size container, as on Teams: the roster splits by this column's width. */}
            <div ref={rosterCol} className="@container flex min-w-0 flex-col gap-2">
              {/* No harness, no agent that can run: said once, at the head, with the door to where one is installed. */}
              {noHarnessInstalled(installed) && (
                <Note tone="warn" door={{ label: t("shell-setup-open-settings-path", { path: settingsPath("harnesses") }), onClick: () => navigate({ name: "settings" }, settingsSearch("harnesses")) }}>
                  {t("screens-agents-no-harness-installed")}
                </Note>
              )}
              {cores.length > 0 && (
                <div className="mb-4 flex flex-col gap-2">
                  {/* The roster's own grid: three full-width cards stood between the band and the person's first agent. */}
                  <div className="grid gap-2 @xl:grid-cols-2">
                  {cores.map((core) => (
                    <AgentCard
                      key={core.id}
                      a={core}
                      selected={core.id === id}
                      activity={agentActivity(sessions, core.id)}
                      onOpen={() =>
                        navigate(core.id === id ? { name: "agents" } : { name: "agent", id: core.id })
                      }
                      onMessage={() => openDm(core)}
                      onEdit={() => setEditing(core)}
                    />
                  ))}
                  <DecisionMakingAgentCard />
                  </div>
                  <p className="max-w-measure text-2xs leading-relaxed text-text-dim">{t("screens-agents-three-core-agents-pinned-above-filters")}</p>
                </div>
              )}

              {rest.length === 0 ? (
                <EmptyState
                  icon={ICON.agent}
                  title={t("screens-agents-no-other-agents-yet")}
                  hint={t("screens-agents-agent-definitions-catalog-installing")}
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Button
                        variant="primary"
                        onClick={() =>
                          navigate({ name: "settings" }, settingsSearch("catalog-agent"))
                        }
                      >{t("screens-agents-open-catalog")}</Button>
                      <Button onClick={() => setCreating(true)}>{t("screens-agents-write-one-yourself")}</Button>
                    </div>
                  }
                />
              ) : (
                <>
                  <TagFilterBar
                    items={rest}
                    tagsOf={tagsOfAgent}
                    value={tagFilter}
                    onChange={setTagFilter}
                  />

                  {roster.length === 0 ? (
                    <EmptyState
                      icon={ICON.agent}
                      title={t("screens-agents-nothing-matches")}
                      hint={t("screens-agents-no-agent-roster-matches-search-tags")}
                      action={
                        <Button
                          onClick={() => {
                            setQuery("");
                            setTagFilter(NO_TAG_FILTER);
                          }}
                        >{t("screens-agents-clear-filters")}</Button>
                      }
                    />
                  ) : (
                    <AnimatedList
                      className="grid gap-2 @xl:grid-cols-2"
                      items={roster}
                      keyOf={(a) => a.id}
                      render={(a) => (
                        <AgentCard
                          a={a}
                          selected={a.id === id}
                          activity={agentActivity(sessions, a.id)}
                          onOpen={() =>
                            navigate(a.id === id ? { name: "agents" } : { name: "agent", id: a.id })
                          }
                          onMessage={() => openDm(a)}
                          onEdit={() => setEditing(a)}
                          onSwitch={() => flip(a)}
                          switching={switching.includes(a.id)}
                          onDelete={() => askDelete(a)}
                        />
                      )}
                    />
                  )}
                </>
              )}
            </div>

            {/* Beside the roster the detail stays in view as the roster scrolls — the
                list ran past two screens while the detail fit in a third of one —
                with a scroll of its own when it is the taller. Stacked under a
                narrow roster it scrolls with the page, as before. */}
            <div ref={detailCol} className="min-w-0 @2xl:sticky @2xl:top-0 @2xl:max-h-[calc(100vh-11rem)] @2xl:self-start @2xl:overflow-y-auto">
              {selected ? (
                <AgentDetail
                  // One page per agent: a pick mounts a new name for focus to land on, and nothing of the last agent's lingers.
                  key={selected.id}
                  a={selected}
                  skills={skills}
                  mcps={mcps}
                  usage={usage}
                  heading={heading}
                  onMessage={() => openDm(selected)}
                  onClose={() => navigate({ name: "agents" })}
                  onEdit={() => setEditing(selected)}
                  onSwitch={() => flip(selected)}
                  switching={switching.includes(selected.id)}
                  onDelete={() => setDeleting(selected.id)}
                />
              ) : id && ready ? (
                // The roster is read and does not hold it: the node is asked for that one agent, and what it says is what is drawn.
                <AbsentRecord
                  key={id}
                  id={id}
                  what={t("screens-agents-the-agent")}
                  read={(aid, s) => api.agent(aid, s)}
                  onHere={refresh}
                  gone={
                    <Card>
                      <p className="text-xs font-medium">{t("screens-agents-agent-not-here")}</p>
                      <p className="mt-1 text-2xs text-text-dim">{rich("screens-agents-nothing-answers-to-id", { id: <code className="font-mono">{id}</code> })}</p>
                      <div className="mt-2">
                        <Button size="sm" onClick={() => navigate({ name: "agents" })}>{t("screens-teams-back-list")}</Button>
                      </div>
                    </Card>
                  }
                />
              ) : (
                // Nothing picked yet: an open door, never a box — the roster beside it is the action.
                <EmptyState icon={ICON.agent} title={t("screens-agents-pick-agent")} hint={t("screens-agents-definition-skills-servers-references-memory-show")} action={null} className="py-16" />
              )}
            </div>
          </div>
        )}
      </div>

      <AgentEditor
        open={creating || editing !== null}
        agent={editing}
        harnesses={harnessData?.harnesses ?? []}
        skills={skills}
        mcps={mcps}
        onClose={() => {
          setCreating(false);
          setEditing(null);
        }}
        onSaved={refresh}
      />

      {/* Mounted only with a deletable agent in hand, so `remove` cannot be
          called without an id — and never for the core agent. */}
      {deletable && (
        <DeleteDialog
          open={asksDelete(deleting, deletable)}
          title={t("screens-agents-delete", { deletable: deletable.name })}
          name={deletable.name}
          usage={usage}
          consequence={t("screens-agents-definition-keypair-removed-work-already-signed")}
          note={holdsGatePolicy(usage.refs) ? t("screens-agents-agent-s-own-key-gate-policy") : undefined}
          remove={() => api.deleteAgent(deletable.id)}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            toast.ok(t("screens-agents-agent-deleted"));
            if (id === deletable.id) navigate({ name: "agents" });
            refresh();
          }}
        />
      )}
    </div>
  );
}
