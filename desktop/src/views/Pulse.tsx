/**
 * Pulse — everything happening across the platform, as sentences, newest
 * first, narrowed to one concept by a tab: All · Workspace · Goals ·
 * Workflows · Projects · Channels · Agents · Node.
 *
 * **One feed, one renderer.** The node keeps an activity index of every
 * fact — a journal fact, a message, an engine fact — and serves it a page
 * at a time by keyset (`GET /pulse?concept=&before=&before_seq=`); every
 * row carries its payload verbatim and `activity.ts` words it with the same
 * function a live frame gets, so a row reads the same the moment it happens
 * and after a reload. The screen never invents a row from a frame: the
 * node says each row of the feed as it lands (`{stream: "pulse"}`, with the
 * concept it is filed under), and a frame is a **nudge** to read the head
 * page again — one read for a burst — merged by `seq`. A happening the
 * journal and the engine both recorded is held as two rows and drawn as one.
 *
 * **Lazy.** The list draws a window; when the window comes within a few
 * rows of the end of what is loaded and the last page said there is more,
 * the next page is asked for — one in flight at a time, aborted on a
 * concept change. No button, no end but the feed's.
 *
 * **Left as it stood.** What was loaded is kept for the window, a concept
 * at a time, so coming back draws it at once and reads the head behind it.
 * The rows opened, how far the feed was read and where it was scrolled are
 * the screen's memory (`shell/viewMemoryStore`): after a restart the feed is
 * read again that far — ten pages at most — and the list is put back on the
 * row it stood on. The place is a row, never pixels (`VirtualList`'s
 * `keepAnchor`): the feed grows at its head.
 *
 * **What it could not read.** A head that could not be read says so once:
 * in danger over nothing, as a plain line over rows that are held — they
 * are the last read, not a broken feed. An older page that failed says so
 * under the last row, where the reader is. *Refresh* turns while it reads
 * and says what it found.
 *
 * **What is new.** The moment of the newest row is kept when the person
 * leaves a feed; the rows that landed since stand above one line.
 *
 * The rules — the concepts and their words, when a page is wanted, how one
 * joins, the dividers, subjects and tail, the door a row opens — are
 * `_pulse/pulseModel.mjs`, tested; this file paints.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, api } from "../api";
import { usePulseEvents } from "../bus";
import { useReloadOnReconnect } from "../ui/useReloadOnReconnect";
import { pulseLine } from "../activity";
import { errorFields, log } from "../log";
import { navigate, useSearchValue } from "../router";
import { useWorkspace } from "../shell/useWorkspaceData";
import { NEW_GOAL, fire } from "../shell/shortcuts";
import { placeOf, useViewState, viewState } from "../shell/viewMemoryStore";
import { countValue, wordsOf } from "../shell/viewValuesModel.mjs";
import { nodeAwayWords } from "../shell/workspaceLoadModel.mjs";
import type { PulseCursor, PulseRow as PulseRowDto } from "../types";
import { Button, DayDivider, EmptyState, ErrorNote, ICON, Note, ScreenBar, Separator, SkeletonRows, Tabs, Tooltip, VirtualList, useTokenPx } from "../ui";
import { parseAnchor, type Anchor } from "../ui/anchorModel.mjs";
import { failureWords } from "../ui/failureModel.mjs";
import { tabPanelProps } from "../ui/tabsPanelModel.mjs";
import { onFeedKeys } from "./_pulse/feedKeys";
import { useThingNames } from "./_pulse/useThingNames";
import { PulseRow, type PulseItem } from "./_pulse/PulseRow";
import { CONCEPTS, NUDGE_MS, PAGE, arrivedCount, bandStands, conceptWords, cursorOf, depthOf, headNote, heldFeed, itemOf, joinHead, linkOf, mergePage, nudgeOf, parseConcept, parseDepth, refreshedWords, sameCursor, wantsDepth, wantsMore, withDividers, withTail } from "./_pulse/pulseModel.mjs";
import type { Concept } from "./_pulse/pulseModel.mjs";
import { readKey } from "./_work/keptReadsModel.mjs";
import { keepRead, keptRead } from "./_work/keptReadsStore";
import { parseOpened, toggled } from "./_work/openedModel.mjs";
import { scopeKindOf } from "./_studio/inboxModel.mjs";
import { t } from "../i18n/l10n.mjs";

/**
 * The rows loaded, as the node sent them, and the tail's cursor: what the screen holds, and what the window
 * keeps of a concept. Rows, not sentences: a row is worded when it is drawn, with the workspace's names as they
 * are then (`useThingNames`).
 */
interface Feed {
  items: PulseRowDto[];
  next: PulseCursor | null;
}

/** A feed as the screen holds it: with the concept it is of, and whether its head is still being read. */
interface Held {
  concept: Concept;
  feed: Feed;
  loading: boolean;
}

const EMPTY_FEED: Feed = { items: [], next: null };
/** Where the screen keeps its memory. */
const PLACE = placeOf({ name: "pulse" });
/** No row opened: what the screen begins with. */
const NONE_OPENED: ReadonlySet<string> = new Set();
/** The names a concept's depth, its place in the list and what was seen of it are kept under. */
const depthName = (concept: Concept): string => `depth:${concept}`;
const anchorName = (concept: Concept): string => `anchor:${concept}`;
const seenName = (concept: Concept): string => `seen:${concept}`;
/** The feed's element: the tabs' panel. */
const PANEL = "pulse-feed";
/** How long *Refresh* turns at least: a read is often quicker than the eye. */
const REFRESH_SEEN_MS = 500;
/** The moment of the newest row the person had seen of a feed when they last left it, or nothing. */
const seenOf = (concept: Concept): number | undefined => countValue(viewState.read(PLACE, seenName(concept)));

/** The line under what landed since the person last looked: a *new* marker, so the accent's. */
function NewLine() {
  return (
    <div className="flex items-center gap-2 px-3 py-1">
      <Separator decorative={false} className="flex-1 bg-accent" />
      <span className="text-2xs font-semibold text-accent-ink">{t("pulse-pulse-new-above")}</span>
      <Separator decorative={false} className="flex-1 bg-accent" />
    </div>
  );
}

export default function Pulse() {
  // A row is the density token's height (`--spacing-row`), so the Compact setting tightens the feed like every other list.
  const rowPx = useTokenPx("--spacing-row", 36);
  const ws = useWorkspace();
  const [rawConcept, setRawConcept] = useSearchValue("concept");
  const concept: Concept = parseConcept(rawConcept);
  // What the window kept of this concept: drawn at once, read again behind.
  const feedKey = readKey("pulse", concept);
  // The rows and the tail's cursor move together (`pulseModel.joinHead`), with
  // the concept they are of and whether its head was read: one state.
  const [state, setState] = useState<Held>(() => {
    const kept = keptRead<Feed>(feedKey);
    return { concept, feed: kept ?? EMPTY_FEED, loading: kept === undefined };
  });
  // Another tab is another feed: what is drawn is its own — what the window
  // kept of it, or nothing — derived here, in the render that changed the
  // tab, so the last tab's rows are never on screen under this one's name.
  const mine = state.concept === concept;
  const feed = mine ? state.feed : (keptRead<Feed>(feedKey) ?? EMPTY_FEED);
  const loading = mine ? state.loading : keptRead<Feed>(feedKey) === undefined;
  const { items: rows, next } = feed;
  const names = useThingNames();
  // A stored row as the screen draws it (`pulseModel.itemOf`), in the words its fact gets everywhere.
  const items = useMemo<PulseItem[]>(() => rows.map((row) => itemOf(row, pulseLine(row, names))), [rows, names]);
  // What is held now, for a page that lands between two renders.
  const held = useRef(feed);
  const hold = useCallback(
    (next: Feed) => {
      held.current = next;
      keepRead(feedKey, next);
      setState({ concept, feed: next, loading: false });
    },
    [feedKey, concept],
  );
  // The concept on screen, for a read that lands after the tab moved: it is not this feed's.
  const shown = useRef(concept);
  shown.current = concept;
  // The read that failed, its words, and whether it failed because the node is away: *Retry* repeats that read — the head, or the older page that was asked for.
  const [failed, setFailed] = useState<{ read: "head" | "older"; message: string; away: boolean } | null>(null);
  // What the person had seen of this feed when they came to it: read once a tab, kept as they leave it.
  const [seen, setSeen] = useState<{ concept: Concept; since: number | undefined }>(() => ({ concept, since: seenOf(concept) }));
  const since = seen.concept === concept ? seen.since : seenOf(concept);
  // *Refresh* in flight, and what the last one found — said in a status line, since a read with nothing new changes nothing else.
  const [refreshing, setRefreshing] = useState(false);
  const [said, setSaid] = useState("");
  const [opened, setOpened] = useViewState<ReadonlySet<string>>(PLACE, "opened", NONE_OPENED, parseOpened, wordsOf);
  /** The page in flight, if any — one at a time; a concept change aborts it. */
  const inFlight = useRef<AbortController | null>(null);
  const range = useRef<[number, number]>([0, 0]);
  const nudge = useRef<number | null>(null);
  /** How many rows the feed is being read back to — after a restart; 0 once it is that deep, or when the window kept it. */
  const depth = useRef(0);

  const channelKind = useCallback((id: string): "channel" | "dm" | null => scopeKindOf(id, ws.channels, ws.dms), [ws.channels, ws.dms]);

  /**
   * The head page, read fresh: what is shown is replaced where the page covers it and kept below.
   * `restart` lets go of what is held first — the feed moved as no join by `seq` can follow.
   */
  const loadHead = useCallback(
    async (signal?: AbortSignal, restart = false): Promise<boolean> => {
      try {
        const page = await api.pulse(concept, null, PAGE, signal);
        if (signal?.aborted || shown.current !== concept) return false;
        const rows = page.rows;
        // Read from the ref, not in an updater: the join is said in the log, and an updater says nothing.
        const before = restart ? EMPTY_FEED : held.current;
        const joined = joinHead({ shown: before.items, page: rows, next: cursorOf(page), tail: before.next });
        if (joined.restarted) log.info("pulse", "more landed than a page holds: the feed starts over from its head", { concept, rows: rows.length });
        // The head grows for as long as the workspace moves: what is held is bounded below what the window draws.
        hold(heldFeed({ items: joined.items, next: joined.next }, range.current[1]));
        setFailed(null);
        return true;
      } catch (e) {
        if (signal?.aborted) return false;
        log.warn("pulse", "the head page could not be read", { concept, ...errorFields(e) });
        setFailed({ read: "head", away: e instanceof ApiError && e.offline, message: failureWords(t("screens-pulse-could-not-load-pulse"), e).text });
        return false;
      } finally {
        if (!signal?.aborted) setState((s) => (s.concept === concept && s.loading ? { ...s, loading: false } : s));
      }
    },
    [concept, hold],
  );

  /** The page after the last, when the window is near the end. */
  const loadMore = useCallback(async () => {
    // Asked from where the feed stands now, not from where a render saw it.
    const asked = held.current.next;
    if (asked === null || inFlight.current) return;
    const ac = new AbortController();
    inFlight.current = ac;
    try {
      const page = await api.pulse(concept, asked, PAGE, ac.signal);
      if (ac.signal.aborted) return;
      // The feed started over, or was cut, while the page was on its way: it
      // is a page of a feed that is gone, and appending it would leave a hole.
      if (!sameCursor(asked, held.current.next)) {
        log.info("pulse", "an older page landed after the feed moved: let go", { concept });
        return;
      }
      hold({ items: mergePage(held.current.items, page.rows, "older"), next: cursorOf(page) });
      setFailed((was) => (was?.read === "older" ? null : was));
    } catch (e) {
      if (ac.signal.aborted) return;
      log.warn("pulse", "an older page could not be read", { concept, ...errorFields(e) });
      setFailed({ read: "older", away: e instanceof ApiError && e.offline, message: failureWords(t("screens-pulse-could-not-load-older-activity"), e).text });
    } finally {
      if (inFlight.current === ac) inFlight.current = null;
    }
  }, [concept, hold]);

  // A concept is its own feed: what the window kept of it, else nothing —
  // never what was loaded for another. Kept, it is as deep as it was left;
  // read afresh, it is read back as far as the memory says.
  useEffect(() => {
    inFlight.current?.abort();
    inFlight.current = null;
    const kept = keptRead<Feed>(feedKey);
    const begins = kept ?? EMPTY_FEED;
    held.current = begins;
    setState((s) => (s.concept === concept ? s : { concept, feed: begins, loading: kept === undefined }));
    setFailed(null);
    depth.current = kept ? 0 : (parseDepth(viewState.read(PLACE, depthName(concept))) ?? 0);
    const ac = new AbortController();
    void loadHead(ac.signal);
    return () => ac.abort();
  }, [loadHead, feedKey, concept]);

  // Live: a frame is a nudge to read the head again, never a row of its own.
  // The node says a row once it can be read, so the read finds it. A burst
  // is one read: the first frame starts the wait, the rest ride it — and if
  // any of them asked to start over, the read starts over.
  const startOver = useRef(false);
  const nudgeHead = useCallback(
    (restart = false) => {
      startOver.current ||= restart;
      if (nudge.current !== null) return;
      nudge.current = window.setTimeout(() => {
        nudge.current = null;
        const restarting = startOver.current;
        startOver.current = false;
        void loadHead(undefined, restarting);
      }, NUDGE_MS);
    },
    [loadHead],
  );
  useEffect(() => () => window.clearTimeout(nudge.current ?? undefined), []);
  usePulseEvents((frame) => {
    // The frame names the row's own concept — a run of the workspace's step
    // is the Workflows', whatever its payload looks like — and its moment.
    const asks = nudgeOf(concept, frame, held.current.items);
    if (asks !== "none") nudgeHead(asks === "restart");
  });
  // What a node did at boot — the steps it resumed or failed, the questions
  // it withdrew — is in the feed and was said by no frame this window heard.
  useReloadOnReconnect(() => nudgeHead());

  // What the person had seen is read as a tab is come to, and kept as it is
  // left: the moment of the newest row held then. The cleanup runs before
  // the next tab's feed is taken up, so what is held is still this one's.
  useEffect(() => {
    setSeen((s) => (s.concept === concept ? s : { concept, since: seenOf(concept) }));
    return () => {
      const newest = held.current.items[0]?.at;
      if (newest !== undefined) viewState.keepQuietly(PLACE, seenName(concept), newest);
    };
  }, [concept]);

  const slots = useMemo(() => withDividers(items, { since }), [items, since]);
  // Under the last row: an older page on its way, the one that failed, or the feed's beginning.
  const failedOlder = failed?.read === "older";
  const drawn = useMemo(() => withTail(slots, { next, failedOlder }), [slots, next, failedOlder]);
  // Nothing to draw and a page still to ask for: the feed goes on behind
  // rows this build cannot draw, and is being read — never *nothing happened*.
  const readingOn = slots.length === 0 && next !== null && failed === null;

  // The window moved: near the end, ask for the next page.
  const onRange = useCallback(
    (_first: number, last: number) => {
      range.current = [_first, last];
      if (wantsMore({ last, total: drawn.length, next, inFlight: inFlight.current !== null })) void loadMore();
    },
    [drawn.length, next, loadMore],
  );
  // A page landed and the window is still near the end — or the feed is not
  // yet as deep as it was left: ask again.
  useEffect(() => {
    const [, last] = range.current;
    const flying = inFlight.current !== null;
    if (wantsMore({ last, total: drawn.length, next, inFlight: flying }) || wantsDepth({ loaded: items.length, wanted: depth.current, next, inFlight: flying })) void loadMore();
  }, [drawn.length, items.length, next, loadMore]);

  // How far the feed is read is kept for a restart — never while it is
  // still being read back that far, or a quit in the middle would keep less.
  useEffect(() => {
    if (!mine || loading) return;
    if (wantsDepth({ loaded: items.length, wanted: depth.current, next, inFlight: false })) return;
    depth.current = 0;
    viewState.keepQuietly(PLACE, depthName(concept), depthOf(items.length) || null);
  }, [mine, loading, items.length, next, concept]);

  // Where the list stands, as a row: read once by the list when it mounts, written as the person scrolls.
  const anchor = useMemo(
    () => ({
      read: () => parseAnchor(viewState.read(PLACE, anchorName(concept))),
      write: (at: Anchor | null) => void viewState.keepQuietly(PLACE, anchorName(concept), at),
    }),
    [concept],
  );

  const toggle = (key: string) => setOpened((prev) => toggled(prev, key));

  // *Refresh* reads the head again, turns for long enough to be seen, and says what it found.
  const refresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    setSaid("");
    const before = held.current.items;
    const [read] = await Promise.all([loadHead(), new Promise<void>((done) => window.setTimeout(done, REFRESH_SEEN_MS))]);
    setRefreshing(false);
    if (read) setSaid(refreshedWords(arrivedCount(before, held.current.items)));
  }, [refreshing, loadHead]);

  const words = conceptWords(concept);
  const tabs = CONCEPTS.map((c) => {
    const w = conceptWords(c);
    return { id: c, label: w.label, icon: ICON[w.icon], fold: w.fold };
  });
  // The node away is known whether or not a read was tried; a read that failed for it says the same.
  const away = ws.offline ?? (failed?.away ? nodeAwayWords() : null);
  const note = headNote({ offline: away, failure: failed?.read === "head" ? failed.message : null, held: slots.length > 0 });
  const retry = () => void (failed?.read === "older" ? loadMore() : loadHead());
  const reading = loading || readingOn;
  // The band stands over something to filter: *All* with nothing drawn is its state alone.
  const stands = bandStands(concept, reading ? 0 : slots.length);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {stands && (
        <ScreenBar
          tabs={<Tabs bare className="flex-1" label={t("screens-pulse-concepts")} panel={PANEL} tabs={tabs} active={concept} onChange={(id) => setRawConcept(id === "all" ? null : id)} />}
          end={
            <>
              <Tooltip label={t("screens-pulse-read-again-from-node")}>
                <Button size="icon" variant="ghost" aria-label={t("screens-pulse-refresh")} aria-busy={refreshing} onClick={() => void refresh()}>
                  <ICON.refresh size={14} aria-hidden className={refreshing ? "motion-safe:animate-spin" : undefined} />
                </Button>
              </Tooltip>
            </>
          }
        />
      )}
      <p role="status" className="sr-only">
        {said}
      </p>

      {/* The tabs' panel while the band stands; arrows walk its rows (`feedKeys`). */}
      <div {...(stands ? tabPanelProps(PANEL, concept) : {})} onKeyDown={onFeedKeys} className="flex min-h-0 flex-1 flex-col">
      {note && (
        <div className="px-6 pt-3">
          {note.tone === "danger" ? <ErrorNote error={note.words} retry={retry} /> : <Note door={{ label: t("ui-card-retry"), onClick: retry }}>{note.words}</Note>}
        </div>
      )}

      {reading ? (
        // Collapsed rows are all the same height, so the placeholder can
        // promise the real shape rather than an indeterminate spin.
        <SkeletonRows rows={12} className="px-6 py-2" />
      ) : (
        <VirtualList
          // Keyed by the concept: another tab is another list, with its own place.
          key={concept}
          keepAnchor={anchor}
          label={t("screens-pulse-feed")}
          items={drawn}
          // The estimate, not a contract: an open row is as tall as what it
          // has to say, and `measure` is what lets the list know.
          rowHeight={rowPx}
          measure
          className="min-h-0 flex-1 px-4"
          keyOf={(s) => (s.slot === "row" ? s.item.key : s.key)}
          onRange={onRange}
          // While a read failed and nothing was ever drawn, the note above is
          // the whole story: an empty state beside it would say *nothing
          // happened*, which nobody knows.
          empty={
            note ? null : (
              <div className="p-4">
                <EmptyState
                  icon={ICON[words.icon]}
                  title={words.empty}
                  hint={words.hint}
                  action={
                    concept === "all" ? (
                      <Button variant="primary" onClick={() => fire(NEW_GOAL)}>{t("screens-goals-new-goal")}</Button>
                    ) : (
                      <Button variant="ghost" onClick={() => setRawConcept(null)}>{t("screens-inbox-show-everything")}</Button>
                    )
                  }
                />
              </div>
            )
          }
          render={(slot) =>
            slot.slot === "day" ? (
              <DayDivider at={slot.at} level={2} />
            ) : slot.slot === "new" ? (
              <NewLine />
            ) : slot.slot === "tail" ? (
              slot.kind === "reading" ? (
                <SkeletonRows rows={3} className="px-2 py-1" />
              ) : slot.kind === "failed" ? (
                <div className="px-2 py-2">
                  <Note door={{ label: t("ui-card-retry"), onClick: () => void loadMore() }}>{away ?? failed?.message}</Note>
                </div>
              ) : (
                <p className="px-3 py-3 text-center text-2xs text-text-dim">{t("pulse-pulse-begins-here")}</p>
              )
            ) : (
              <PulseRow
                item={slot.item}
                subject={slot.subject}
                heading={slot.heading}
                continues={slot.continues}
                underDay
                name={slot.item.author ? ws.nameOf(slot.item.author) : undefined}
                expanded={opened.has(slot.item.key)}
                hasDoor={linkOf(slot.item.source, channelKind, slot.item.gone) !== null}
                onOpen={() => {
                  const door = linkOf(slot.item.source, channelKind, slot.item.gone);
                  if (door) navigate(door);
                }}
                onToggle={() => toggle(slot.item.key)}
              />
            )
          }
        />
      )}
      </div>
    </div>
  );
}
