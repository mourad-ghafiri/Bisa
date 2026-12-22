/**
 * A catalog kind's list: what it shows, what it counts, the word beside a
 * part of a plan and where an installed entry lives (`CatalogPanel.tsx`).
 *
 * The list counted what was "not installed" and could not show it; an
 * installed row led nowhere, still said what an install *would* bring and
 * listed itself among what it brings. The facts are here so the panel only
 * draws.
 */
import { t } from "../../i18n/l10n.mjs";
import { settingsSearch } from "./settingsLink.mjs";

/**
 * The rows a list shows — every entry the search and the tags left, or only
 * those not installed — and how many of them are not installed. The count
 * is over what the search left, so it follows the filter.
 * @template {{installed: boolean}} E
 * @param {readonly E[]} matched the kind's entries the search and the tags left
 * @param {"all" | "free"} show
 * @returns {{rows: readonly E[], free: number}}
 */
export function catalogList(matched, show) {
  const free = matched.filter((e) => !e.installed);
  return { rows: show === "free" ? free : matched, free: free.length };
}

/**
 * Where each kind's installed entry lives. An installed agent, team or
 * channel answers to the entry's slug as its id; a workflow's id is minted
 * at the install, so its library is the place; a skill, a connector and an
 * addon are kept in Settings.
 */
const HOME = {
  agent: (slug) => ({ route: { name: "agent", id: slug }, search: null }),
  channel: (slug) => ({ route: { name: "channel", id: slug }, search: null }),
  team: (slug) => ({ route: { name: "teams" }, search: { team: slug } }),
  workflow: () => ({ route: { name: "workflows" }, search: null }),
  skill: () => ({ route: { name: "settings" }, search: settingsSearch("skills") }),
  connector: () => ({ route: { name: "settings" }, search: settingsSearch("connectors") }),
  addon: () => ({ route: { name: "settings" }, search: settingsSearch("addons") }),
};

/**
 * The door an installed entry's row offers: the route and its search, or
 * null for a kind this build does not know.
 * @param {string} kind
 * @param {string} slug
 */
export function homeOf(kind, slug) {
  return Object.hasOwn(HOME, kind) ? HOME[kind](slug) : null;
}

/**
 * What an entry brings, in install order: its plan without the entry
 * itself, which is the plan's last.
 * @template E
 * @param {{entries: readonly E[]}} plan
 * @returns {E[]}
 */
export function planParts(plan) {
  return plan.entries.slice(0, -1);
}

/**
 * The word beside one part of a plan. Before the install it says what the
 * install will do with it; once the entry is installed, what is.
 * @param {{installed: boolean}} owner the entry whose plan it is
 * @param {{installed: boolean}} part
 */
export function planWord(owner, part) {
  if (owner.installed) return part.installed ? t("settings-catalog-panel-here") : t("settings-catalog-panel-not-here");
  return part.installed ? t("settings-catalog-panel-already-here") : t("settings-catalog-panel-will-created");
}
