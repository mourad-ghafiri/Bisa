/**
 * The inputs a run is started with, as a form: initial values from the
 * definition's defaults, validation by kind, and the request the node takes.
 *
 * Plain `.mjs` with a `.d.mts` beside it, like `askModel.mjs`: what a start
 * form can get *wrong* — a required input left blank, a number that is not
 * one, a choice not in the list — is decided here where `node --test` can
 * reach it. The dialog is paint.
 */

import { t } from "../../i18n/l10n.mjs";

/** The value each input starts with: its default, else the kind's empty. */
export function initialValues(inputs) {
  const out = {};
  for (const i of inputs ?? []) {
    if (i.default !== undefined && i.default !== null) out[i.name] = i.default;
    else out[i.name] = i.kind === "bool" ? false : "";
  }
  return out;
}

/** Trim, and treat an all-whitespace string as absent. */
const text = (v) => (typeof v === "string" ? v.trim() : v);
const blank = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

/** The kinds whose value is picked among what is offered; the others are typed. */
const PICKED = new Set(["choice", "assignee", "project", "account"]);

/**
 * One sentence per input that is wrong, keyed by name. An empty object is a
 * form that may be sent. A required input left blank is told what to do
 * about it — *fill this in*, or *pick one* — never the hint's own
 * *Required.* a second time.
 */
export function validateInputs(inputs, values) {
  const errors = {};
  for (const i of inputs ?? []) {
    const v = values?.[i.name];
    if (blank(v)) {
      if (i.required) errors[i.name] = PICKED.has(i.kind) ? t("workflow-workflow-form-pick-first") : t("workflow-workflow-form-fill-first");
      continue;
    }
    switch (i.kind) {
      case "number":
        if (typeof v !== "number" && (typeof v !== "string" || !Number.isFinite(Number(v)) || v.trim() === "")) {
          errors[i.name] = t("workflow-workflow-form-number");
        }
        break;
      case "bool":
        if (typeof v !== "boolean") errors[i.name] = t("workflow-workflow-form-yes-no");
        break;
      case "choice":
        if (!(i.options ?? []).includes(String(v))) errors[i.name] = t("workflow-workflow-form-one-options");
        break;
      case "assignee":
        if (!/^(agent|team):[a-z0-9][a-z0-9_-]*$|^human:[0-9a-f]{64}$/.test(String(v))) {
          errors[i.name] = t("workflow-workflow-form-agent-id-team-id-human-64");
        }
        break;
      case "project":
        if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(String(v))) errors[i.name] = t("workflow-workflow-form-project-id");
        break;
      case "account":
        if (!/^[0-9A-HJKMNP-TV-Z]{26}$/.test(String(v))) errors[i.name] = t("workflow-workflow-form-account");
        break;
      default:
        break;
    }
  }
  return errors;
}

/**
 * The line under an input's field — the facts that stand whatever is typed:
 * whether it must be given, and for a project what picking one does — given
 * to a goal's work it is **attached to the goal by the start**, given to a
 * run in the workspace it is where the run's agents work and nothing is
 * attached. What is wrong with what was typed is not a word of this line:
 * it is the field's error (`validateInputs`), in its own ink.
 * @param {{kind?: string, required?: boolean} | null | undefined} def
 * @param {"goal" | "workspace"} home whom the run is for
 */
export function inputHint(def, home) {
  const parts = [def?.required ? t("workflow-workflow-form-required") : t("workflow-run-workflow-dialog-optional")];
  if (def?.kind === "project") parts.push(home === "workspace" ? t("workflow-inputs-form-project-run-works-there") : t("workflow-inputs-form-project-attached-by-start"));
  return parts.join(" ");
}

/**
 * The first input a refusal names, in the order the fields are drawn — the
 * one that takes the focus, so what is wrong is where the caret is. `null`
 * when nothing drawn was refused.
 * @param {readonly {name: string}[] | null | undefined} inputs
 * @param {Record<string, string> | null | undefined} errors
 * @returns {string | null}
 */
export function firstRefused(inputs, errors) {
  const found = (inputs ?? []).find((i) => errors?.[i.name]);
  return found ? found.name : null;
}

/**
 * The accounts an `account` input offers: this machine's accounts of the
 * input's connector, the connector's default first, each by its label.
 * @param {readonly {id: string, label: string, default?: boolean}[] | null | undefined} accounts
 * @returns {{id: string, label: string, isDefault: boolean}[]}
 */
export function accountChoices(accounts) {
  return [...(accounts ?? [])]
    .map((a) => ({ id: a.id, label: a.label || a.id, isDefault: a.default === true }))
    .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

/**
 * What the picker draws for an account the input holds and the machine does
 * not: the id, said as lost — so the select shows what is set, never *pick
 * one* over a value still written. Nothing for no value, for an account
 * that is here, or while the accounts are not read yet (`accounts` null).
 * @param {string} value the input's value — an account id, or empty
 * @param {readonly {id: string}[] | null} accounts
 * @returns {string | null}
 */
export function strayAccountChoice(value, accounts) {
  if (!value || accounts === null || accounts.some((a) => a.id === value)) return null;
  return t("workflow-inputs-form-account-not-here", { id: value });
}

/**
 * The line under an account input's picker: the read's failure when the
 * accounts could not be read, *no account of X yet* when the machine holds
 * none, nothing while the read is on its way or when it found some — never
 * *no account* over a read that failed.
 * @param {{connector: string | null, loading: boolean, error: string | null | undefined, count: number}} state
 * @returns {{tone: "danger" | "quiet", text: string} | null}
 */
export function accountFieldNote({ connector, loading, error, count }) {
  if (!connector) return null;
  if (error) return { tone: "danger", text: t("workflow-inputs-form-accounts-not-read", { error }) };
  if (loading) return null;
  if (count === 0) return { tone: "quiet", text: t("workflow-inputs-form-no-account-on-machine", { connector }) };
  return null;
}

/**
 * The body `POST /goals/{id}/run` takes: every input the definition declares,
 * typed by its kind, with blanks dropped so the node's defaults apply.
 */
export function toRequest(inputs, values) {
  const out = {};
  for (const i of inputs ?? []) {
    const v = values?.[i.name];
    if (blank(v)) continue;
    switch (i.kind) {
      case "number":
        out[i.name] = Number(v);
        break;
      case "bool":
        out[i.name] = Boolean(v);
        break;
      default:
        out[i.name] = text(v);
        break;
    }
  }
  return out;
}

/**
 * A name no input has, for a new row: `input`, `input-2`, `input-3`. Inside
 * the input-name grammar and readable in a template.
 */
export function nextInputName(inputs) {
  const taken = new Set((inputs ?? []).map((i) => i.name));
  if (!taken.has("input")) return "input";
  for (let n = 2; ; n++) {
    const name = `input-${n}`;
    if (!taken.has(name)) return name;
  }
}

/** The kinds an input may be, in the order the editor offers them. */
export const INPUT_KINDS = Object.freeze(["text", "number", "bool", "choice", "assignee", "project", "account"]);

/** An input kind in words, never its wire slug: `bool` is *Yes or no*. */
export function inputKindWords(kind) {
  switch (kind) {
    case "text":
      return t("workflow-workflow-form-kind-text");
    case "number":
      return t("workflow-workflow-form-kind-number");
    case "bool":
      return t("workflow-workflow-form-kind-bool");
    case "choice":
      return t("workflow-workflow-form-kind-choice");
    case "assignee":
      return t("workflow-workflow-form-kind-assignee");
    case "project":
      return t("workflow-workflow-form-kind-project");
    case "account":
      return t("workflow-workflow-form-kind-account");
    default:
      return String(kind ?? "");
  }
}

/** The grammar of a step's id and of an input's name: what a template can read. */
const ID_GRAMMAR = /^[a-z][a-z0-9_-]{0,31}$/;

/**
 * Why an id or a name as typed cannot be taken — `grammar` or `taken` — or
 * `null` when it may. The current value is never taken by itself.
 * @param {string} draft
 * @param {string} current
 * @param {(name: string) => boolean} taken
 */
export function idProblem(draft, current, taken) {
  if (!ID_GRAMMAR.test(draft)) return "grammar";
  if (draft !== current && taken(draft)) return "taken";
  return null;
}

/**
 * The reason, in words, a field shows under what was typed — and, once the
 * field has put the old value back (`kept`), that it did: a refused rename is
 * said where it was typed, never undone in silence.
 * @param {"grammar" | "taken" | null} problem
 * @param {"step" | "input"} what
 * @param {string | null} [kept]
 */
export function idProblemWords(problem, what, kept = null) {
  if (problem === null) return null;
  const why =
    problem === "grammar"
      ? t("workflow-step-common-form-z-0-9-starts-letter-32")
      : what === "input"
        ? t("workflow-input-defs-editor-another-input-has-name")
        : t("workflow-step-common-form-another-step-has-id");
  return kept === null ? why : t("workflow-workflow-form-kept", { why, kept });
}

/** A choice's options as the field shows them while it is not being typed in. */
export function optionsText(options) {
  return (options ?? []).join(", ");
}

/** The options a typed list means: split on commas, trimmed, blanks and repeats dropped. */
export function optionsFrom(text) {
  const out = [];
  for (const part of String(text ?? "").split(",")) {
    const o = part.trim();
    if (o && !out.includes(o)) out.push(o);
  }
  return out;
}
