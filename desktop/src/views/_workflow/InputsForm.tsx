/**
 * The inputs a run is started with, as fields.
 *
 * One control per declared input, chosen by kind: a text box, a number, a
 * switch, a choice, the assignee picker, a project select — every project
 * of the workspace — and, for an `account`, this machine's accounts of the
 * input's connector. What each may hold, what is sent and what the line
 * under a field says — a project given to a goal's work is attached to the
 * goal by the start (`home`) — is decided in `workflowForm.mjs`; this is
 * paint.
 *
 * What a host refused is said where the value goes: each field carries its
 * own error — the kit field's, in the danger ink and announced — and the
 * first field refused takes the focus, so a press that started nothing
 * never looks like a press that did nothing.
 */

import { useEffect, useRef } from "react";
import type { InputDef } from "../../types";
import { Checkbox, Field, Labelled, Select, TextInput } from "../../ui";
import { useWorkspace } from "../../shell/useWorkspaceData";
import { AssigneePicker } from "../_work/AssigneePicker";
import { useConnectorDetail } from "./useConnectors";
import { accountChoices, accountFieldNote, firstRefused, inputHint, strayAccountChoice, type InputValues, type RunHome } from "./workflowForm.mjs";
import { t } from "../../i18n/l10n.mjs";

/** What a `Field` hands the one control it wraps, and what the form says of a required one. */
type FieldAria = { "aria-describedby"?: string; "aria-invalid"?: boolean; "aria-required"?: boolean };

/** An `account` input: this machine's accounts of the input's connector, the default first. */
function AccountField({
  connector,
  value,
  disabled,
  onChange,
  ...aria
}: { connector: string | null; value: string; disabled?: boolean; onChange: (id: string) => void } & FieldAria) {
  const detail = useConnectorDetail(connector);
  const accounts = accountChoices(detail.data?.accounts);
  // A read that failed is said as such — never as a machine with no account.
  const note = accountFieldNote({ connector, loading: detail.loading, error: detail.error, count: accounts.length });
  // An account the input holds and this machine no longer has is named in the picker — and the picker stays usable, so it can be put right.
  const lost = strayAccountChoice(value, detail.data ? accounts : null);
  return (
    <>
      <Select value={value} disabled={disabled || (accounts.length === 0 && lost === null)} onChange={(e) => onChange(e.target.value)} {...aria}>
        <option value="">{t("workflow-inputs-form-pick-account")}</option>
        {lost !== null && <option value={value}>{lost}</option>}
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {t("workflow-connector-step-form-account-option", { label: a.label, default: a.isDefault ? "yes" : "no" })}
          </option>
        ))}
      </Select>
      {note && <p className={`mt-1 text-2xs ${note.tone === "danger" ? "text-danger" : "text-text-dim"}`}>{note.text}</p>}
    </>
  );
}

/**
 * One input's control, chosen by its kind, under its label — with the line
 * that says what stands (`inputHint`) and, when the host refused its value,
 * why. A required input says so to assistive technology as well as in words.
 */
function InputField({
  def,
  value,
  error,
  home,
  disabled,
  onChange,
}: {
  def: InputDef;
  value: unknown;
  error: string | undefined;
  home: RunHome;
  disabled?: boolean;
  onChange: (value: unknown) => void;
}) {
  const ws = useWorkspace();
  const label = def.label || def.name;
  const hint = inputHint(def, home);
  const required = def.required || undefined;
  const text = value === undefined || value === null ? "" : String(value);
  switch (def.kind) {
    case "bool":
      return <Checkbox label={label} hint={hint} error={error} checked={Boolean(value)} disabled={disabled} onChange={onChange} />;
    case "account":
      return (
        <Field label={label} hint={hint} error={error}>
          <AccountField connector={def.connector ?? null} value={text} disabled={disabled} aria-required={required} onChange={onChange} />
        </Field>
      );
    case "choice":
      return (
        <Field label={label} hint={hint} error={error}>
          <Select value={text} disabled={disabled} aria-required={required} onChange={(e) => onChange(e.target.value)}>
            <option value="">—</option>
            {(def.options ?? []).map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "assignee":
      // A picker is a search box and a list of buttons: a group under a caption, not one control inside a label.
      return (
        <Labelled label={label} hint={hint} error={error}>
          <AssigneePicker value={value ? [String(value)] : []} max={1} disabled={disabled} onChange={(next) => onChange(next[0] ?? "")} />
        </Labelled>
      );
    case "project":
      return (
        <Field label={label} hint={hint} error={error}>
          <Select value={text} disabled={disabled} aria-required={required} onChange={(e) => onChange(e.target.value)}>
            <option value="">{t("workflow-inputs-form-pick-project")}</option>
            {ws.projects.map((p) => (
              <option key={p.project.id} value={p.project.id}>
                {p.project.name}
              </option>
            ))}
          </Select>
        </Field>
      );
    case "number":
      return (
        <Field label={label} hint={hint} error={error}>
          <TextInput inputMode="decimal" className="w-40" value={text} disabled={disabled} aria-required={required} onChange={(e) => onChange(e.target.value)} />
        </Field>
      );
    default:
      return (
        <Field label={label} hint={hint} error={error}>
          <TextInput value={text} disabled={disabled} aria-required={required} onChange={(e) => onChange(e.target.value)} />
        </Field>
      );
  }
}

/** The first control of a field that can take the focus. */
const FOCUSABLE = "input:not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)";

export function InputsForm({
  inputs,
  values,
  errors,
  home,
  onChange,
  disabled,
  focusRefused = true,
}: {
  inputs: InputDef[];
  values: InputValues;
  /** A sentence per input the host refused, by name — a new object at each refusal. */
  errors: Record<string, string>;
  /** Whom the run is for: what giving it a project does is said under the field. */
  home: RunHome;
  onChange: (next: InputValues) => void;
  disabled?: boolean;
  /** Off while the host has a field of its own refused above these: that one takes the focus. */
  focusRefused?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  // The definitions as last drawn: a refetch hands a fresh array, and that is no refusal.
  const defs = useRef(inputs);
  defs.current = inputs;
  // A refusal moves the focus to the first field it names: what is wrong is
  // where the caret is, and a screen reader reads the field with its error.
  useEffect(() => {
    const name = focusRefused ? firstRefused(defs.current, errors) : null;
    if (name === null) return;
    for (const field of root.current?.querySelectorAll<HTMLElement>("[data-input]") ?? []) {
      if (field.dataset.input !== name) continue;
      field.querySelector<HTMLElement>(FOCUSABLE)?.focus();
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a refusal is a new `errors`; `focusRefused` is read as it stands then
  }, [errors]);
  if (inputs.length === 0) {
    return <p className="text-2xs text-text-dim">{t("workflow-inputs-form-workflow-takes-no-inputs")}</p>;
  }
  return (
    <div ref={root} className="flex flex-col gap-3">
      {inputs.map((i) => (
        <div key={i.name} data-input={i.name}>
          <InputField def={i} value={values[i.name]} error={errors[i.name]} home={home} disabled={disabled} onChange={(v) => onChange({ ...values, [i.name]: v })} />
        </div>
      ))}
    </div>
  );
}
