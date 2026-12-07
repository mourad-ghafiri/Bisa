/**
 * What the person hid from the project rail, as facts.
 *
 * Hidden is one machine-scoped `rail.hidden` setting — a view preference like
 * `rail.order`, never a field on the synced project record — of shape
 * `{ projects: [id…], sections: [under…] }`. A section is named by the
 * `under` the rail gives its heading (`group:<name>`, `goal:<id>`,
 * `workflow:<id>`), so the three tabs hide by one rule. Hiding stops and
 * closes nothing: the rail lists what is hidden under its own *Hidden*
 * heading (`projectRailModel.railRows`), where each thing is shown again.
 *
 * These helpers read the setting whatever it holds and produce the next value
 * after a click; a click that changes nothing answers the same object.
 */

import { t as tr } from "../../i18n/l10n.mjs";

/** The *Hidden* heading's fold key — folded until opened, unlike every other heading. */
export const HIDDEN_FOLD_KEY = "rail.hidden";

/** How many of each the setting keeps: past it the first ones hidden give way. */
export const MAX_HIDDEN = 500;

/** What a heading that names something is filed under: a group, a goal, a workflow. */
const NAMED = Object.freeze(["group:", "goal:", "workflow:"]);

function isNamed(under) {
  return typeof under === "string" && NAMED.some((prefix) => under.startsWith(prefix) && under.length > prefix.length);
}

function words(list, keep) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const w of list) if (typeof w === "string" && w && keep(w) && !out.includes(w)) out.push(w);
  return out;
}

/** The hidden project ids, in the order they were hidden. @param {unknown} hidden */
export function hiddenProjects(hidden) {
  return words(hidden?.projects, () => true);
}

/** The hidden headings, by what each folds. @param {unknown} hidden */
export function hiddenSections(hidden) {
  return words(hidden?.sections, isNamed);
}

/** Whether anything at all is hidden. @param {unknown} hidden */
export function anyHidden(hidden) {
  return hiddenProjects(hidden).length > 0 || hiddenSections(hidden).length > 0;
}

/** The list a target is kept in and its word there; null for what cannot be hidden. */
function placeOf(target) {
  if (target?.kind === "project" && typeof target.id === "string" && target.id) return { list: "projects", word: target.id, read: hiddenProjects };
  if (target?.kind === "section" && isNamed(target.under)) return { list: "sections", word: target.under, read: hiddenSections };
  return null;
}

function base(hidden) {
  return hidden && typeof hidden === "object" && !Array.isArray(hidden) ? hidden : {};
}

/** @param {unknown} hidden @param {{kind: "project", id: string} | {kind: "section", under: string} | null | undefined} target */
export function isHidden(hidden, target) {
  const place = placeOf(target);
  return !!place && place.read(hidden).includes(place.word);
}

/** The setting with `target` hidden; the same object when it already was, or cannot be. */
export function hide(hidden, target) {
  const place = placeOf(target);
  if (!place) return hidden;
  const list = place.read(hidden);
  if (list.includes(place.word)) return hidden;
  return { ...base(hidden), [place.list]: [...list, place.word].slice(-MAX_HIDDEN) };
}

/** The setting with `target` shown again; the same object when it was not hidden. */
export function show(hidden, target) {
  const place = placeOf(target);
  if (!place) return hidden;
  const list = place.read(hidden);
  if (!list.includes(place.word)) return hidden;
  return { ...base(hidden), [place.list]: list.filter((w) => w !== place.word) };
}

/**
 * The eye a rail row carries: *hide* where the row is listed, *show* where
 * the row is the hidden thing itself, nothing for a row inside a hidden
 * section (it comes back with its heading) or one that names nothing.
 * @param {object | null | undefined} row a rail row
 * @returns {{act: "hide" | "show", target: object} | null}
 */
export function eyeOf(row) {
  if (!row || row.hidden === "within") return null;
  const act = row.hidden === "itself" ? "show" : "hide";
  if (row.kind === "project" && row.project?.id) return { act, target: { kind: "project", id: row.project.id, label: row.project.name ?? "" } };
  if ((row.kind === "group" || row.kind === "goal") && isNamed(row.under)) return { act, target: { kind: "section", under: row.under, label: row.label ?? "" } };
  return null;
}

/**
 * The setting after a group is renamed: a group's identity is its name, so a
 * hidden one stays hidden under the new one. The same object when the group
 * was not hidden or the names match.
 */
export function renameGroup(hidden, old, next) {
  const from = `group:${old}`;
  const to = `group:${next}`;
  const sections = hiddenSections(hidden);
  if (old === next || !sections.includes(from) || !isNamed(to)) return hidden;
  return { ...base(hidden), sections: words(sections.map((s) => (s === from ? to : s)), () => true) };
}

/**
 * The setting without the groups nobody has any more — so a group made later
 * under an old name does not start hidden. A goal or a workflow that is gone
 * still heads its section, and a project id is never used twice: both stay.
 * The same object when nothing goes, or when there is no list to judge by.
 * @param {unknown} hidden @param {readonly string[] | null | undefined} groups every group name in the workspace
 */
export function prune(hidden, groups) {
  if (!Array.isArray(groups)) return hidden;
  const sections = hiddenSections(hidden);
  const kept = sections.filter((s) => !s.startsWith("group:") || groups.includes(s.slice("group:".length)));
  return kept.length === sections.length ? hidden : { ...base(hidden), sections: kept };
}

/** What is said once a thing was hidden or shown again. @param {"hide" | "show"} act @param {string} name */
export function hiddenWords(act, name) {
  return act === "show" ? tr("workbench-project-rail-hidden-back", { name }) : tr("workbench-project-rail-hidden-now", { name });
}

/**
 * The eye's words: its name on the row — the tip and what a screen reader
 * says, naming the thing — and the same verb in the row's menu, where the
 * row is already named.
 * @param {{act: "hide" | "show", target: {label: string}}} eye
 * @returns {{label: string, menu: string}}
 */
export function eyeWords(eye) {
  const name = eye.target.label;
  return eye.act === "show"
    ? { label: tr("workbench-project-rail-hidden-show", { name }), menu: tr("workbench-project-rail-hidden-show-menu") }
    : { label: tr("workbench-project-rail-hidden-hide", { name }), menu: tr("workbench-project-rail-hidden-hide-menu") };
}

/** The word on the toast's one button once a thing was hidden. */
export const UNDO_WORD = tr("workbench-project-rail-hidden-undo");

/** What the *Hidden* heading says of itself: the tip over it, and its count's. @param {number} count */
export function hiddenHeadingWords(count) {
  return { tip: tr("workbench-project-rail-hidden-tip"), count: tr("workbench-project-rail-hidden-count", { count }) };
}

/**
 * Whether a fold starts folded: the *Hidden* heading does — what a person
 * hid stays out of sight until asked for — and no other heading of the rail.
 * @param {string} key a fold key
 */
export function foldedAtFirst(key) {
  return key === HIDDEN_FOLD_KEY;
}

/**
 * Whether two values of the setting hide the same things — how the rail
 * knows the store has caught up with what it wrote.
 * @param {unknown} a @param {unknown} b
 */
export function sameHidden(a, b) {
  const same = (x, y) => x.length === y.length && x.every((w, i) => w === y[i]);
  return same(hiddenProjects(a), hiddenProjects(b)) && same(hiddenSections(a), hiddenSections(b));
}

/**
 * Whether the write the rail holds can be let go. The rail draws the value
 * it last wrote until the store says the same — or until the store reads
 * *anything* after the node took the write (`since`: what the store held at
 * that moment, null until then), which is then the node's word and may be
 * another window's. A read that answers while the write is still out proves
 * nothing — it may have left before the write landed — and lets nothing go.
 * @param {{value: unknown, since: unknown} | null} written the write in hand, if any
 * @param {unknown} stored the setting as the store has it
 */
export function settled(written, stored) {
  if (!written) return true;
  return sameHidden(written.value, stored) || (written.since !== null && stored !== written.since);
}
