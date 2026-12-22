/**
 * What a connector account's health reads as (03 § Connectors): the chip's
 * tone and words for a row, from the node's `AccountHealthView` on every
 * account row — what the last check found, kept for the engine's lifetime
 * and forgotten when the way in changes — the platform's own reason under a
 * failing row, and which accounts *Check all* dials. The facts are the
 * node's; this only puts them in words. No DOM, no fetch.
 */

import { t } from "../../i18n/l10n.mjs";

/**
 * The kit's tone for a health: fine, a refused credential (the person's to
 * fix), a platform that did not answer, or nothing asked yet.
 * @param {{state: string, check?: string | null} | null | undefined} health
 */
export function healthTone(health) {
  switch (health?.state) {
    case "ok":
      return "ok";
    case "failing":
      return health.check === "refused" ? "danger" : "warn";
    default:
      return "quiet";
  }
}

/**
 * The row's words: *connected (200)*, *refused (401)*, *unreachable*, the
 * connector names no check, or *not checked yet*. A check word this desktop
 * does not know — a newer node's — is said, never read as nothing.
 * @param {{state: string, check?: string | null, status?: number | null} | null | undefined} health
 * @param {string} [name] the connector's name
 */
export function healthWords(health, name = t("settings-connectors-platform")) {
  if (!health || health.state === "unknown") return t("settings-code-host-accounts-checked-yet");
  const status = health.status ? ` (${health.status})` : "";
  switch (health.check) {
    case "connected":
      return t("settings-connectors-health-connected", { status });
    case "refused":
      return t("settings-connectors-health-refused", { status });
    case "unreachable":
      return t("settings-connectors-health-unreachable");
    case "no_check":
      return t("settings-connectors-s-definition-names-check-operation-first", { name });
    case null:
    case undefined:
      // A health with no check word — a node that only says ok or failing —
      // reads by its state, never as a state this desktop does not know.
      return health.state === "ok" ? t("settings-connectors-health-connected", { status }) : t("settings-connectors-health-failing");
    default:
      return t("settings-connectors-check-answered-state-desktop-does-know", { state: String(health.check) });
  }
}

/**
 * The platform's own sentence under a failing row — already redacted by the
 * node — and nothing under a row that is fine or not yet checked.
 * @param {{state: string, reason?: string | null} | null | undefined} health
 */
export function healthDetail(health) {
  return health?.state === "failing" && health.reason ? health.reason : "";
}

/**
 * The accounts *Check all* dials for one connector: every account that can
 * answer — one with a secret set, or any account of a scheme that needs
 * none — of a connector that names a check operation. An account with no
 * secret yet would only be refused for want of one.
 * @param {import("../../types").ConnectorDetail} detail
 * @returns {{connector: string, account: string}[]}
 */
export function checkTargets(detail) {
  const def = detail?.connector;
  if (!def?.check) return [];
  const auth = def.auth;
  const scheme = typeof auth === "string" ? auth : (auth?.scheme ?? "none");
  return (detail.accounts ?? [])
    .filter((a) => scheme === "none" || (a.secrets_set ?? []).length > 0)
    .map((a) => ({ connector: def.id, account: a.id }));
}

/**
 * Whether a bus frame moves the connectors *list*: a definition or an
 * account changed. A check moves one account's health, which the list's
 * rows do not carry — the detail's do — so a check reloads no list, and
 * *Check all* over many accounts is not as many reads of the list.
 * @param {{type?: string} | null | undefined} payload
 */
export function listReloads(payload) {
  return payload?.type === "connectors_changed";
}

/**
 * Whether a bus frame moves one connector's detail — its definition, its
 * accounts, their health: a change anywhere, or a check of *this*
 * connector's account. Another connector's check is not this one's reload,
 * and no detail is read while none is chosen.
 * @param {{type?: string, connector?: string} | null | undefined} payload
 * @param {string | null | undefined} id the connector the detail is of
 */
export function detailReloads(payload, id) {
  if (!id || !payload) return false;
  if (payload.type === "connectors_changed") return true;
  return payload.type === "connector_checked" && payload.connector === id;
}

/** How many accounts *Check all* dials at once — the engine joins a second ask to a running check, so more buys nothing. */
export const CHECK_ALL_AT_ONCE = 4;

/**
 * What *Check all* says once it is done: nothing when every connector was
 * read, else how many could not be — their accounts were never dialled,
 * and their chips did not move for a reason the chips cannot show.
 * @param {{queued: number, unread: number}} tally the accounts queued, the connectors that could not be read
 */
export function checkAllSummary({ queued, unread }) {
  if (unread === 0) return null;
  return t("settings-connectors-check-all-unread", { unread, queued });
}

/** How many failing accounts *Check all*'s sentence names before it counts the rest. */
const NAMED_FAILURES = 4;

/**
 * *Check all*, once it is done, in one sentence: nothing when every account
 * answered as connected and every connector was read — the chips have said
 * it — else each account that did not, by its connector and its label and
 * what its row now reads, and how many connectors could not be read. One
 * summary, never a toast per account.
 * @param {{queued: number, unread: number, failed: readonly {connector: string, account: string, words: string}[]}} tally
 * @returns {string | null}
 */
export function checkAllReport({ queued, unread, failed }) {
  const parts = [];
  if (failed.length > 0) {
    const named = failed
      .slice(0, NAMED_FAILURES)
      .map((f) => t("settings-connectors-check-all-failed-one", { connector: f.connector, account: f.account, words: f.words }));
    const more = failed.length - named.length;
    if (more > 0) named.push(t("settings-connectors-check-all-failed-more", { more }));
    parts.push(t("settings-connectors-check-all-failed", { failed: failed.length, queued, list: named.join("; ") }));
  }
  const unreadWords = checkAllSummary({ queued, unread });
  if (unreadWords) parts.push(unreadWords);
  return parts.length > 0 ? parts.join(" ") : null;
}

/**
 * What *Check all* leaves on the page once it is done: how many accounts
 * answered as connected and how many did not. The toast names the ones that
 * did not and is gone in a moment, and a clean pass said nothing at all — a
 * button pressed with no visible end. Null when nothing was asked.
 * @param {{queued: number, failed: number}} tally
 * @returns {{tone: "ok" | "warn", text: string} | null}
 */
export function checkAllKept({ queued, failed }) {
  if (queued <= 0) return null;
  if (failed <= 0) return { tone: "ok", text: t("settings-connectors-check-all-kept-clean", { queued }) };
  return { tone: "warn", text: t("settings-connectors-check-all-kept-some", { answered: queued - failed, queued, failed }) };
}

/**
 * What the *Check all* button reads: its name, that it is reading which
 * accounts there are, or how far through them it is. A row's own check is
 * not this button's business and never relabels it.
 * @param {{phase: "idle" | "reading" | "checking", done: number, total: number}} pass
 */
export function checkAllLabel({ phase, done, total }) {
  if (phase === "reading") return t("settings-connectors-panel-check-all-reading");
  if (phase === "checking") return t("settings-connectors-check-all-progress", { done, total });
  return t("settings-connectors-panel-check-all");
}
