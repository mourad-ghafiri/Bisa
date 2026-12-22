/**
 * The words of Settings › Connectors, pure over the node's answers:
 * `GET /connectors` (every definition with its operations and how many
 * accounts this machine holds), `GET /connectors/{cid}` (the definition
 * whole and its accounts — which secret fields are set and where they live,
 * never a value), a check's answer, an OAuth start, a validation. The panel
 * draws; this file decides what each row says and in what tone.
 */

import { t, tx } from "../../i18n/l10n.mjs";

/**
 * The secret fields each auth scheme holds — the core's
 * `AuthScheme::fields()`, mirrored here so the dialog asks for exactly what
 * the scheme uses. An OAuth2 account also takes a pasted `access_token` for
 * a platform whose token a person already holds; a `jwt` account holds the
 * private key the platform signs each request with. A `client_credentials`
 * account is its client's id and secret: the access token is the platform's
 * answer to those two, never typed. A key scheme's further keys are the
 * definition's own (`extra_keys`) — `secretFields` adds them.
 */
export const SECRET_FIELDS_BY_SCHEME = Object.freeze({
  none: [],
  api_key: ["api_key"],
  bearer: ["token"],
  basic: ["username", "password"],
  oauth2: ["client_id", "client_secret", "access_token"],
  jwt: ["private_key"],
  client_credentials: ["client_id", "client_secret"],
});

/**
 * The fields without which no call can be made — the core's
 * `AuthScheme::required()`, mirrored: what a row says is *still wanted*. An
 * OAuth2 client is its id alone; a PKCE client has no secret to ask for.
 */
export const REQUIRED_SECRETS_BY_SCHEME = Object.freeze({
  none: [],
  api_key: ["api_key"],
  bearer: ["token"],
  basic: ["username", "password"],
  oauth2: ["client_id"],
  jwt: ["private_key"],
  client_credentials: ["client_id", "client_secret"],
});

/**
 * The further keys a key scheme's definition names (`extra_keys`) — none
 * for a scheme known by its word alone, or one that names none.
 * @returns {{secret: string, label: string}[]}
 */
function extraKeys(auth) {
  if (!auth || typeof auth === "string" || auth.scheme !== "api_key") return [];
  return Array.isArray(auth.extra_keys) ? auth.extra_keys : [];
}

/**
 * Whether a key of a key scheme is sent as part of the address — a webhook's
 * shape (`place = { in = "path" }`), where the address is the secret: the
 * first key by the scheme's own place, a further key by its own. A scheme
 * known by its word alone says nothing of its place.
 */
export function keyInAddress(auth, field) {
  if (!auth || typeof auth === "string" || auth.scheme !== "api_key") return false;
  const place = field === "api_key" ? auth.place : extraKeys(auth).find((k) => k.secret === field)?.place;
  return place?.in === "path";
}

/** The fields a scheme cannot work without — every key of a key scheme. */
export function requiredSecrets(auth) {
  return [...(REQUIRED_SECRETS_BY_SCHEME[schemeWord(auth)] ?? []), ...extraKeys(auth).map((k) => k.secret)];
}

/** A scheme by the name a person knows it by. */
const SCHEME_LABEL = Object.freeze({
  none: t("settings-connectors-scheme-none"),
  api_key: t("settings-connectors-scheme-api-key"),
  bearer: t("settings-connectors-scheme-bearer"),
  basic: t("settings-connectors-scheme-basic"),
  oauth2: t("settings-connectors-scheme-oauth2"),
  jwt: t("settings-connectors-scheme-jwt"),
  client_credentials: t("settings-connectors-scheme-client-credentials"),
});

/** The scheme's name; one this desktop does not know — a newer node's — is said as the node said it. */
export function schemeLabel(auth) {
  const word = schemeWord(auth);
  return SCHEME_LABEL[word] ?? word;
}

/** The one word for each field, as a form labels it. */
export const SECRET_FIELD_LABEL = Object.freeze({
  api_key: t("settings-decisions-panel-api-key"),
  token: t("settings-code-host-panel-token-2"),
  username: t("settings-connectors-username-email"),
  password: t("settings-connectors-password-api-token"),
  client_id: t("settings-connectors-oauth-client-id"),
  client_secret: t("settings-connectors-oauth-client-secret"),
  access_token: t("settings-connectors-access-token-pasted-optional"),
  refresh_token: t("settings-connectors-refresh-token"),
  private_key: t("settings-connectors-private-key-pem"),
  app_key: t("settings-connectors-app-key"),
});

/**
 * The noun the secret input names a field by in its own sentences — *hidden;
 * press to type your token* — one message per field, never a label put
 * through `toLowerCase`, which a language with cased nouns does not survive.
 */
export const SECRET_FIELD_WHAT = Object.freeze({
  api_key: t("settings-connectors-what-api-key"),
  token: t("settings-connectors-what-token"),
  username: t("settings-connectors-what-username"),
  password: t("settings-connectors-what-password"),
  client_id: t("settings-connectors-what-client-id"),
  client_secret: t("settings-connectors-what-client-secret"),
  access_token: t("settings-connectors-what-access-token"),
  refresh_token: t("settings-connectors-what-refresh-token"),
  private_key: t("settings-connectors-what-private-key"),
  app_key: t("settings-connectors-what-app-key"),
});

/**
 * A field's label in the account's form: a further key's is the definition's
 * own — the platform's name for it — a first key the address carries is the
 * webhook's address, any other the desktop's word.
 */
export function secretLabel(auth, field) {
  const own = extraKeys(auth).find((k) => k.secret === field)?.label;
  if (own) return own;
  return keyInAddress(auth, field) ? t("settings-connectors-webhook-address") : (SECRET_FIELD_LABEL[field] ?? field);
}

/** The noun a sentence names a field by: a further key's own name, a webhook's address, else the desktop's noun. */
export function secretWhat(auth, field) {
  const own = extraKeys(auth).find((k) => k.secret === field)?.label;
  if (own) return own;
  return keyInAddress(auth, field) ? t("settings-connectors-what-webhook-address") : (SECRET_FIELD_WHAT[field] ?? field);
}

/**
 * The line under a secret field: what to paste, where it is kept. A PEM
 * block is pasted whole; a key the address carries is the address the
 * service handed over, whole — nobody should have to cut it; any other is
 * the keystore's sentence alone.
 */
export function secretHint(auth, field) {
  if (isMultilineSecret(field)) return t("settings-connectors-panel-paste-whole-pem-block-begin-end");
  if (keyInAddress(auth, field)) return t("settings-connectors-panel-paste-whole-address");
  return t("settings-connectors-panel-stored-keystore-machine-never-shown-back");
}

/**
 * The fields whose value spans lines — a PEM block — and so take a text area
 * rather than a one-line password box.
 */
const MULTILINE_SECRET_FIELDS = Object.freeze(["private_key"]);

/** Whether a secret field is entered across lines. */
export function isMultilineSecret(field) {
  return MULTILINE_SECRET_FIELDS.includes(field);
}

/** The scheme's word from a row's `auth` string or a definition's `auth` object. */
export function schemeWord(auth) {
  if (!auth) return "none";
  return typeof auth === "string" ? auth : (auth.scheme ?? "none");
}

/** The secret fields a scheme's account can hold — a key scheme's further keys after its first. */
export function secretFields(auth) {
  return [...(SECRET_FIELDS_BY_SCHEME[schemeWord(auth)] ?? []), ...extraKeys(auth).map((k) => k.secret)];
}

/** Whether a scheme needs an account at all. */
export function needsAccount(auth) {
  return schemeWord(auth) !== "none";
}

/** Whether *Connect* — the browser flow — applies. */
export function connectApplies(auth) {
  return schemeWord(auth) === "oauth2";
}

/**
 * The verbs of one account row: the one it shows — *Connect* while an OAuth
 * account holds no token, *Check* otherwise — and the rest, in the order the
 * row's menu lists them. A row of five buttons read as a toolbar; one verb
 * and a menu reads as a row. A connector that names no check offers none:
 * the row's verb is then its secrets.
 * @param {{ default: boolean, secrets_set: readonly string[] }} account
 * @param {boolean} oauth
 * @param {boolean} [hasCheck] whether the connector names a check operation
 * @returns {{ main: "connect" | "check" | "secrets", more: ("connect" | "secrets" | "check" | "default" | "forget")[] }}
 */
export function accountVerbs(account, oauth, hasCheck = true) {
  const connected = account.secrets_set.includes("access_token");
  const main = oauth && !connected ? "connect" : hasCheck ? "check" : "secrets";
  /** @type {("connect" | "secrets" | "check" | "default" | "forget")[]} */
  const more = [];
  if (oauth && connected) more.push("connect");
  if (main !== "secrets") more.push("secrets");
  if (hasCheck && main !== "check") more.push("check");
  if (!account.default) more.push("default");
  more.push("forget");
  return { main, more };
}

/**
 * Whether an account just added is checked at once: when *Check* is the
 * verb its row would show (`accountVerbs`) — the connector names a check,
 * and an OAuth account already holds its token. A row that opened on *Not
 * checked yet* asked the person to press the one button the form could
 * have pressed.
 * @param {{ default: boolean, secrets_set: readonly string[] }} account
 * @param {boolean} oauth
 * @param {boolean} hasCheck
 */
export function checksOnAdd(account, oauth, hasCheck) {
  return accountVerbs(account, oauth, hasCheck).main === "check";
}

/** The redirect URI a person registers at the platform, for a port. */
export function redirectUri(port) {
  return `http://127.0.0.1:${port}/connectors/oauth/callback`;
}

/**
 * Whether a connector is the person's own definition — `"local"` on the wire
 * — and not one installed from the catalog (`{ catalog: { slug } }`, the
 * wire's `Origin`). Only a person's own is edited or deleted here; the
 * catalog's is refreshed by the platform.
 * @param {import("../../types").Origin | null | undefined} origin
 */
export function isYours(origin) {
  return !(origin !== null && typeof origin === "object" && "catalog" in origin);
}

/** "from the catalog" or "yours". */
export function originWords(origin) {
  return isYours(origin) ? t("settings-connectors-yours") : t("settings-connectors-from-catalog");
}

/**
 * One definition's facts in a line: the scheme, the hosts, the operations
 * and how many write, the accounts.
 * @param {import("../../types").ConnectorRow | null | undefined} row
 */
export function connectorLine(row) {
  return connectorFacts(row).join(" · ");
}

/**
 * The same facts, each on its own — how it signs in, where it calls, what it
 * offers, the accounts here — so a screen can set them apart and a reader
 * hears four things, not one run of punctuation.
 * @param {import("../../types").ConnectorRow | null | undefined} row
 * @returns {string[]}
 */
export function connectorFacts(row) {
  if (!row) return [];
  const ops = row.operations ?? [];
  const writes = ops.filter((o) => o.writes).length;
  const opWords = t("settings-connectors-operation-operations-writes-write", { ops: ops.length, writes, flag: (writes > 0) ? "yes" : "no" });
  const accounts = row.accounts === 0 ? t("settings-connectors-account-here") : t("settings-connectors-account-accounts-here", { accounts: row.accounts });
  return [schemeLabel(row.auth), (row.hosts ?? []).join(", "), opWords, accounts];
}

/**
 * A catalog connector's row in the Catalog, before it is installed: how it
 * signs in and what it offers. Nothing for an entry that carries no such
 * facts — every kind but a connector.
 * @param {{auth: string, operations: number, writes: number} | null | undefined} facts
 */
export function catalogConnectorLine(facts) {
  if (!facts) return "";
  const ops = t("settings-connectors-operation-operations-writes-write", { ops: facts.operations, writes: facts.writes, flag: facts.writes > 0 ? "yes" : "no" });
  return `${schemeLabel(facts.auth)} · ${ops}`;
}

/**
 * The connectors a search leaves: every word of it found in what a person
 * knows a connector by — its name, its id, what it is, its tags, its hosts.
 * Nothing typed leaves them all.
 * @template {{id: string, name?: string, description?: string, tags?: readonly string[], hosts?: readonly string[]}} R
 * @param {readonly R[]} rows
 * @param {string} query
 * @returns {R[]}
 */
export function filterConnectors(rows, query) {
  const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...rows];
  return rows.filter((row) => {
    const hay = [row.name, row.id, row.description, ...(row.tags ?? []), ...(row.hosts ?? [])].filter(Boolean).join("\n").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/**
 * Whether a connector's card opens by itself: where this machine holds an
 * account, there is a health to see. The rest stay a line each — forty-nine
 * definitions are a list to scan, not forty-nine forms — and a card's detail
 * is read when it opens, never before.
 * @param {{accounts?: number}} row
 */
export function startsOpen(row) {
  return (row?.accounts ?? 0) > 0;
}

/**
 * The account rows: the default first, then by label.
 * @param {import("../../types").ConnectorAccountRow[] | null | undefined} accounts
 */
export function accountRows(accounts) {
  return [...(accounts ?? [])].sort((a, b) => Number(b.default) - Number(a.default) || a.label.localeCompare(b.label));
}

/**
 * Which secret fields an account holds and where they live — never a value.
 * @param {import("../../types").ConnectorAccountRow | null | undefined} row
 * @param {string | object} auth the connector's scheme — the definition's when it is read (a key scheme's further keys are named there), else its word
 * @returns {{tone: "ok" | "warn" | "quiet", text: string}}
 */
export function secretsLine(row, auth) {
  if (!row) return { tone: "quiet", text: "" };
  const where = row.token_source === "keyring" ? t("settings-code-host-accounts-os-keyring") : t("settings-connectors-file-under-identity");
  const set = row.secrets_set ?? [];
  // What the scheme cannot work without — never a field it merely accepts —
  // and each by the noun a person reads, never the wire's word.
  const wanted = requiredSecrets(auth);
  const nouns = (fields) => fields.map((f) => secretWhat(auth, f)).join(", ");
  if (set.length === 0) {
    return { tone: wanted.length === 0 ? "quiet" : "warn", text: wanted.length === 0 ? t("settings-connectors-secret-needed") : t("settings-connectors-secret-set-yet-wanted", { wanted: nouns(wanted) }) };
  }
  const missing = wanted.filter((f) => !set.includes(f));
  if (schemeWord(auth) === "oauth2") {
    const connected = set.includes("access_token");
    const words = connected ? t("settings-connectors-connected") : t("settings-connectors-client-set-connected-yet");
    // The refresh token is the flow's own: held or not, it is nothing a person set.
    const shown = set.filter((f) => f !== "refresh_token");
    return { tone: connected ? "ok" : "warn", text: t("settings-connectors-oauth-held", { words, held: nouns(shown), where }) };
  }
  // The token a client-credentials grant answers is the platform's, kept by the node: nothing a person set.
  const typed = schemeWord(auth) === "client_credentials" ? set.filter((f) => f !== "access_token") : set;
  const held = t("settings-connectors-held-where", { held: nouns(typed), where });
  return { tone: missing.length === 0 ? "ok" : "warn", text: missing.length > 0 ? t("settings-connectors-held-still-wanted", { held, missing: nouns(missing) }) : held };
}

/**
 * What an OAuth account knows about its token, in one line; `null` for a
 * scheme that has none.
 * @param {import("../../types").ConnectorAccountRow | null | undefined} row
 * @param {number} now unix seconds
 */
export function oauthLine(row, now) {
  const facts = row?.oauth;
  if (!facts) return null;
  // No token yet, nothing to say of one: *without an expiry* over an account never connected read as a token it held.
  if (!(row.secrets_set ?? []).includes("access_token")) return null;
  const scope = facts.scope ? t("settings-connectors-scope-tail", { scope: facts.scope }) : "";
  if (facts.expires_at === null || facts.expires_at === undefined) return t("settings-connectors-token-without-expiry", { scope });
  if (facts.expired || facts.expires_at <= now) return t("settings-connectors-token-expired-refreshed-next-call", { scope });
  const left = facts.expires_at - now;
  const words = left < 3600 ? t("settings-connectors-min", { left: Math.max(1, Math.round(left / 60)) }) : left < 86400 ? t("settings-connectors-hours", { left: Math.round(left / 3600) }) : t("settings-connectors-days", { left: Math.round(left / 86400) });
  return t("settings-connectors-token-good", { words, scope });
}

/**
 * A check's answer as a line — the toast *Check* shows; the row's standing
 * words are `connectorHealthModel`'s, from the node's health. `null` before
 * the check.
 * @param {import("../../types").AccountCheck | null | undefined} check
 * @param {string} name the connector's name
 * @returns {{tone: "ok" | "warn" | "danger" | "quiet", text: string}}
 */
export function checkLine(check, name = t("settings-connectors-platform")) {
  if (!check) return { tone: "quiet", text: t("settings-code-host-accounts-checked-yet") };
  const status = check.status ? ` (${check.status})` : "";
  switch (check.state) {
    case "connected":
      return { tone: "ok", text: t("settings-connectors-connected-answered", { name, status }) };
    case "refused":
      return { tone: "danger", text: t("settings-connectors-refused-credential-set-secrets-again-connect", { name, status, reason: check.reason, flag: (check.reason) ? "yes" : "no" }) };
    case "unreachable":
      return { tone: "warn", text: t("settings-connectors-did-answer-answer", { name, reason: check.reason, flag: (check.reason) ? "yes" : "no" }) };
    case "no_check":
      return { tone: "quiet", text: t("settings-connectors-s-definition-names-check-operation-first", { name }) };
    default:
      // A state this desktop does not know — a newer node's word — is said,
      // never read as nothing happened.
      return { tone: "warn", text: t("settings-connectors-check-answered-state-desktop-does-know", { state: String(check.state) }) };
  }
}

/** A held value as the text a form shows: a string as it is, anything else as its JSON. */
function shown(value) {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/**
 * What an account's form opens on: the label and each parameter as the text
 * a person edits — a value that is not a string shown as its JSON. With the
 * definition's parameters (`declared`), only those: what the account holds
 * and the definition no longer asks for is not a field of the form
 * ([`strayParams`]).
 * @param {import("../../types").ConnectorAccountRow | null | undefined} account
 * @param {readonly {name: string}[] | null} [declared] the definition's parameters, once read
 * @returns {{label: string, values: Record<string, string>}}
 */
export function accountDraft(account, declared = null) {
  const names = declared ? new Set(declared.map((p) => p.name)) : null;
  return {
    label: account?.label ?? "",
    values: Object.fromEntries(
      Object.entries(account?.params ?? {})
        .filter(([k]) => !names || names.has(k))
        .map(([k, v]) => [k, shown(v)]),
    ),
  };
}

/**
 * What an account holds that its connector's definition no longer declares
 * — a parameter a refreshed built-in dropped, or an edit of a custom one
 * removed. The node refuses to save an account that still names one, so the
 * form says them and a save lets go of them; before this, such an account
 * could not be edited at all. Nothing before the definition is read.
 * @param {import("../../types").ConnectorAccountRow | null | undefined} account
 * @param {readonly {name: string}[] | null | undefined} declared
 * @returns {{name: string, value: string}[]}
 */
export function strayParams(account, declared) {
  if (!account || !declared) return [];
  const names = new Set(declared.map((p) => p.name));
  return Object.entries(account.params ?? {})
    .filter(([k]) => !names.has(k))
    .map(([name, v]) => ({ name, value: shown(v) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The required parameters a form leaves blank, by the name the form shows —
 * what holds *Save*, and what it says is missing.
 * @param {Record<string, string> | null | undefined} values
 * @param {readonly {name: string, label?: string, required?: boolean}[] | null | undefined} params
 * @returns {string[]}
 */
export function missingRequired(values, params) {
  return (params ?? []).filter((p) => p.required && (values?.[p.name] ?? "").trim() === "").map((p) => p.label || p.name);
}

/**
 * The body of `PUT /connectors/{cid}/accounts`, by name: the account's id
 * when one is edited (`null` adds one), the label, the parameters that hold
 * something, and the secret fields that were typed — one left blank keeps
 * what is stored, so it is not sent; no secret typed, no `secrets` key.
 *
 * A parameter the account holds as something other than a string — a
 * number, a switch — and that was not retyped is sent back **as it was
 * held**: the form shows it as text, and an edit that only set a secret must
 * not turn `8443` into `"8443"`.
 * @param {{label: string, values: Record<string, string>, secrets: Record<string, string | undefined>}} draft
 *
 * With the definition's parameters (`declared`), only those are sent: one the
 * definition no longer declares would have the node refuse the whole save.
 * @param {import("../../types").ConnectorAccountRow | null | undefined} account the account being edited, or null
 * @param {readonly {name: string}[] | null} [declared] the definition's parameters, once read
 * @returns {import("../../types").NewConnectorAccount}
 */
export function accountBody(draft, account, declared = null) {
  const held = account?.params ?? {};
  const names = declared ? new Set(declared.map((p) => p.name)) : null;
  /** @type {Record<string, unknown>} */
  const params = {};
  for (const [name, typed] of Object.entries(draft.values ?? {})) {
    if (names && !names.has(name)) continue;
    if (typeof typed !== "string" || typed.trim() === "") continue;
    const was = held[name];
    params[name] = was !== undefined && typeof was !== "string" && JSON.stringify(was) === typed ? was : typed;
  }
  const secrets = typedSecrets(draft.secrets);
  /** @type {import("../../types").NewConnectorAccount} */
  const body = { id: account?.id ?? null, label: (draft.label ?? "").trim(), params };
  if (Object.keys(secrets).length > 0) body.secrets = secrets;
  return body;
}

/** The secret fields a person typed something into, by name — a blank one keeps what is stored. */
export function typedSecrets(secrets) {
  return Object.fromEntries(Object.entries(secrets ?? {}).filter(([, v]) => typeof v === "string" && v.trim() !== ""));
}

/**
 * Whether the account form may be saved: a label, no write on its way, and
 * the connector's definition read — until it is, the form cannot show the
 * parameters the connector asks for, and an account saved without them is
 * one the first call refuses.
 * A required parameter left blank holds it too (`missing`, `missingRequired`).
 * @param {{label: string, busy: boolean, definitionRead: boolean, missing?: readonly string[]}} state
 */
export function maySaveAccount({ label, busy, definitionRead, missing = [] }) {
  return !busy && definitionRead && label.trim() !== "" && missing.length === 0;
}

/** The registry key of the loopback port the OAuth callback listens on — a machine setting. */
export const OAUTH_PORT_KEY = "connectors.oauth.port";

/**
 * The callback port as the node resolves it, or `null` until the resolved
 * settings are read: the redirect URI is something a person copies into
 * another platform's console, so it is never said from a guess.
 * @param {readonly {key: string, value: unknown}[] | null | undefined} resolved
 * @returns {number | null}
 */
export function oauthPort(resolved) {
  const value = resolved?.find((s) => s.key === OAUTH_PORT_KEY)?.value;
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

/** The toast when Save found problems: how many, and where they are shown. */
export function saveRefusedWords(count) {
  return count === 1 ? t("settings-connectors-saved-one-problem-listed-below") : t("settings-connectors-saved-problems-listed-below", { count });
}

/** The blurb beside *Connect*, for an OAuth2 scheme, naming the redirect URI the node resolves for a port. */
export function connectWords(port) {
  return connectUriWords(redirectUri(port));
}

/** The same blurb over the redirect URI a started flow registered — the one the platform must match while the flow is open. */
export function connectUriWords(uri) {
  return t("settings-connectors-register-own-oauth-client-platform-redirect", { port: uri });
}

/**
 * A connection started for an account: the consent page's URL, the redirect
 * the node registered, when the flow expires, and the row as it stood — so
 * the browser's landing is read as a change to the row, and *Connect again*
 * on an account that already holds a token is not read as landed before it
 * began. `browserFailed` marks a browser that could not open: the URL is
 * then shown to copy.
 * @param {import("../../types").OAuthStart} start
 * @param {import("../../types").ConnectorAccountRow} account
 * @returns {import("./connectorsModel.d.mts").PendingFlow}
 */
export function pendingFlow(start, account) {
  return {
    account: account.id,
    code: "",
    url: start.url,
    redirectUri: start.redirect_uri,
    expiresAt: typeof start.expires_at === "number" ? start.expires_at : null,
    browserFailed: false,
    before: {
      secrets_set: [...(account.secrets_set ?? [])],
      expiresAt: account.oauth?.expires_at ?? null,
      scope: account.oauth?.scope ?? null,
      health: account.health?.state ?? "unknown",
    },
  };
}

/**
 * Whether the browser landed since the flow began: the account's row now
 * holds a token it did not, the tokens were issued anew — a moved expiry or
 * scope — or the reconnect forgot the account's health, which the node does
 * on every connection. An unchanged row says nothing landed.
 * @param {import("./connectorsModel.d.mts").PendingFlow} flow
 * @param {import("../../types").ConnectorAccountRow | null | undefined} row
 */
export function flowLanded(flow, row) {
  if (!flow || !row || row.id !== flow.account) return false;
  if (!(row.secrets_set ?? []).includes("access_token")) return false;
  if (!flow.before.secrets_set.includes("access_token")) return true;
  if ((row.oauth?.expires_at ?? null) !== flow.before.expiresAt) return true;
  if ((row.oauth?.scope ?? null) !== flow.before.scope) return true;
  return flow.before.health !== "unknown" && (row.health?.state ?? "unknown") === "unknown";
}

/**
 * The connections still open, of those a card holds — one per account —
 * against the accounts as they now read: a flow that landed, one whose time
 * ran out and one whose account is gone each leave, said by the account's
 * label (its id where the account is gone). Nothing moved, the same object
 * back, so the card's state does not churn.
 * @param {Record<string, import("./connectorsModel.d.mts").PendingFlow>} flows by account id
 * @param {readonly import("../../types").ConnectorAccountRow[]} accounts
 * @param {number} now unix seconds
 * @returns {{flows: Record<string, import("./connectorsModel.d.mts").PendingFlow>, landed: string[], expired: string[], gone: string[]}}
 */
export function flowsSettled(flows, accounts, now) {
  /** @type {Record<string, import("./connectorsModel.d.mts").PendingFlow>} */
  const open = {};
  const landed = [];
  const expired = [];
  const gone = [];
  for (const [id, flow] of Object.entries(flows ?? {})) {
    const row = accounts.find((a) => a.id === id);
    if (!row) gone.push(id);
    else if (flowLanded(flow, row)) landed.push(row.label);
    else if (flowExpired(flow, now)) expired.push(row.label);
    else open[id] = flow;
  }
  const moved = landed.length + expired.length + gone.length > 0;
  return { flows: moved ? open : flows, landed, expired, gone };
}

/** Whether the flow's lifetime has passed: the node has forgotten it, and a code pasted now is refused. */
export function flowExpired(flow, now) {
  return Boolean(flow) && flow.expiresAt !== null && now >= flow.expiresAt;
}

/**
 * The line under the paste box: how long a pasted code is still taken, or
 * that the flow expired and *Connect* starts another; nothing for a flow
 * with no lifetime said.
 * @param {import("./connectorsModel.d.mts").PendingFlow} flow
 * @param {number} now unix seconds
 */
export function flowWords(flow, now) {
  if (!flow || flow.expiresAt === null) return "";
  if (flowExpired(flow, now)) return t("settings-connectors-flow-expired-start-again");
  return t("settings-connectors-flow-code-taken-for", { left: Math.max(1, Math.ceil((flow.expiresAt - now) / 60)) });
}

/**
 * Whether the pasted code may be sent: a flow open and not expired,
 * something typed, and no write on its way — Enter during one sends
 * nothing twice.
 * @param {{flow: import("./connectorsModel.d.mts").PendingFlow | null, busy: boolean, now: number}} state
 */
export function mayPaste({ flow, busy, now }) {
  return Boolean(flow) && !busy && !flowExpired(flow, now) && flow.code.trim() !== "";
}

/**
 * The toast after an account was edited: *saved* when the label or a
 * parameter moved — with the secret fields typed, when any — and the
 * secrets' own words, or *Nothing changed.*, when only they could have.
 * @param {import("../../types").NewConnectorAccount} body what was sent
 * @param {import("../../types").ConnectorAccountRow | null | undefined} account as it stood
 */
export function savedWords(body, account) {
  const fields = Object.keys(body?.secrets ?? {});
  const sorted = (o) => JSON.stringify(Object.fromEntries(Object.entries(o ?? {}).sort(([a], [b]) => a.localeCompare(b))));
  const moved = (body?.label ?? "").trim() !== (account?.label ?? "").trim() || sorted(body?.params) !== sorted(account?.params);
  if (!moved) return secretsSetWords(fields);
  const label = (body?.label ?? "").trim();
  return fields.length === 0 ? t("settings-connectors-account-saved", { label }) : t("settings-connectors-account-saved-secrets", { label, fields: fields.join(", ") });
}

/**
 * The validation that still applies to the text in the editor: the node's
 * word about *this* text, and nothing once a character moved — *Valid.*
 * never stands over a definition the node has not read.
 * @param {{text: string, validation: import("../../types").ConnectorValidation} | null | undefined} seen
 * @param {string} text
 */
export function validationFor(seen, text) {
  return seen && seen.text === text ? seen.validation : null;
}

/**
 * The line shown before any round trip when an edited definition renamed
 * itself: the node writes under the id in the path and refuses a body
 * naming another, so a rename is a new connector, not an edit. Nothing for
 * a new definition, or an id that stands.
 * @param {string | null | undefined} initialId the id the editor opened on
 * @param {{id?: unknown} | null | undefined} def the definition as typed
 */
export function renamedProblem(initialId, def) {
  if (!initialId || !def || def.id === undefined || def.id === initialId) return null;
  return t("settings-connectors-id-cannot-change", { from: initialId, to: String(def.id) });
}

/**
 * Whether *Edit* may open the definition editor: no write on its way, and
 * the definition read — an Edit pressed while the read fails would arm a
 * dialog that pops on a later reload.
 * @param {{busy: boolean, definitionRead: boolean}} state
 */
export function mayEditDefinition({ busy, definitionRead }) {
  return !busy && definitionRead;
}

/**
 * Why *Delete…* is not offered, or null when it is. The node refuses to
 * delete a definition an account still names; a danger dialog that ends in
 * that refusal asked a question it already knew the answer to. What the
 * window can see — the accounts on this machine — is said at the door. A
 * workflow step that names the connector is the node's to refuse: the
 * window holds no list of them.
 * @param {readonly unknown[] | null | undefined} accounts this machine's accounts for the connector
 * @returns {string | null}
 */
export function deleteHeldBy(accounts) {
  const n = accounts?.length ?? 0;
  return n > 0 ? t("settings-connectors-delete-held-by-accounts", { n }) : null;
}

/** The problems of a definition, one line each; empty when it validates. */
export function problemLines(validation) {
  if (!validation) return [];
  return (validation.problems ?? []).map((p) => (p.field ? `${p.field}: ${tx(p.text)}` : tx(p.text)));
}

/**
 * A definition typed as JSON. `ok` with the value when it parses to an
 * object; the parser's words otherwise.
 * @param {string} text
 * @returns {{ok: true, value: object} | {ok: false, error: string}}
 */
export function parseDefinition(text) {
  try {
    const value = JSON.parse(text);
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ok: false, error: t("settings-connectors-definition-json-object") };
    return { ok: true, value };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** The keys of a definition (`ConnectorDefinition`), in the order the editor shows them: every field of the record but the two the store stamps. */
export const DEFINITION_KEYS = Object.freeze(["id", "name", "description", "tags", "base_url", "hosts", "insecure_tls", "auth", "params", "operations", "check"]);

/**
 * The definition the editor opens on for a connector installed here: the
 * record's own fields **by name** — never its origin or the moment it was
 * made, which the store stamps, nor anything a record may come to carry that
 * a definition does not. A field the record leaves out is left out.
 * @param {Record<string, unknown>} connector a `Connector` record
 */
export function definitionOf(connector) {
  return Object.fromEntries(DEFINITION_KEYS.filter((key) => connector?.[key] !== undefined).map((key) => [key, connector[key]]));
}

/** The skeleton a custom definition starts from. */
export function emptyDefinition() {
  return {
    id: "my-service",
    name: t("settings-connectors-my-service"),
    description: t("settings-connectors-what-platform-one-sentence"),
    tags: ["ops"],
    base_url: "https://api.example.com",
    hosts: ["api.example.com"],
    auth: { scheme: "bearer" },
    params: [],
    operations: [
      {
        id: "ping",
        name: t("settings-connectors-ping"),
        description: t("settings-connectors-answers-service-s-status"),
        method: "get",
        path: "/status",
        params: [],
        output: { select: null },
        writes: false,
      },
    ],
    check: "ping",
  };
}

/** The toasts. */
export function addedWords(label) {
  return t("settings-connectors-added-set-secrets-then-press-check", { label });
}
export function defaultWords(label) {
  return t("settings-connectors-default-account", { label });
}
export function connectedWords(label) {
  return t("settings-connectors-connected-tokens-keystore", { label });
}
export function secretsSetWords(fields) {
  return fields.length === 0 ? t("settings-connectors-nothing-changed") : t("settings-connectors-set-sent-once-never-displayed", { fields: fields.join(", ") });
}
export function forgottenWords(label) {
  return t("settings-connectors-forgotten-every-secret-held", { label });
}
export function openedWords() {
  return t("settings-connectors-browser-opening-platform-s-consent-page");
}
