/**
 * One control per settings kind (ide/13): a switch for a bool, a select for a
 * choice, a number box, a text box, JSON in a box for a structured value.
 * Shared by the registry panel in Settings (workspace and machine scope) and
 * the project cards in the Project IDE (project scope), so one setting is
 * drawn one way wherever it is edited.
 *
 * A switch and a choice commit as they move — one gesture, one value. A box
 * you type into keeps a draft and commits it on blur or Enter (Escape puts
 * the value back): a write per keystroke would write every half-typed value,
 * and a box disabled under its own write would lose the caret between
 * letters. What a draft commits is `settingDraftModel.mjs`'s.
 */

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { SettingDef } from "../../types";
import { NumberInput, SecretInput, Select, Switch, TextArea, TextInput } from "../../ui";
import { isSecretSetting } from "./networkModel.mjs";
import { committedValue, draftOf, structuredCommit, structuredDraftOf, structuredFollow } from "./settingDraftModel.mjs";
import { settingMeasure } from "./settingMeasureModel.mjs";
import { t } from "../../i18n/l10n.mjs";

/**
 * A number box with what it counts beside it: the unit its key names and
 * the range it is held to (`settingMeasureModel.mjs`). No words, no wrapper.
 */
function Measured({ words, children }: { words: string | null; children: ReactNode }) {
  if (!words) return <>{children}</>;
  return (
    <span className="flex items-center gap-2">
      {children}
      <span className="tnum text-2xs text-text-dim">{words}</span>
    </span>
  );
}

export function SettingControl({
  def,
  value,
  onChange,
  disabled,
  // A `Field` ties its hint to its child: the child is this component, so the id is handed on to the box.
  "aria-describedby": describedBy,
}: {
  def: SettingDef;
  value: unknown;
  onChange: (v: unknown) => void;
  disabled: boolean;
  "aria-describedby"?: string;
}) {
  const k = def.kind;
  const measure = settingMeasure(def);
  switch (k.type) {
    case "bool":
      return <Switch checked={Boolean(value)} onChange={onChange} label={def.label} disabled={disabled} />;
    case "integer":
      return (
        <Measured words={measure}>
          <NumberInput
            value={typeof value === "number" ? value : Number(value ?? k.min ?? 0)}
            min={k.min}
            max={k.max}
            disabled={disabled}
            className="w-32 tnum"
            aria-describedby={describedBy}
            onCommit={onChange}
          />
        </Measured>
      );
    case "number":
    case "text":
      return <DraftControl def={def} value={value} onChange={onChange} disabled={disabled} measure={measure} describedBy={describedBy} />;
    case "choice":
      return (
        <Select value={String(value ?? "")} disabled={disabled} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)}>
          {k.choices.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      );
    case "structured":
      return <StructuredControl value={value} onChange={onChange} disabled={disabled} describedBy={describedBy} />;
  }
}

/** A text, secret or decimal box: a draft, committed on blur or Enter. */
function DraftControl({
  def,
  value,
  onChange,
  disabled,
  measure,
  describedBy,
}: {
  def: SettingDef;
  value: unknown;
  onChange: (v: unknown) => void;
  disabled: boolean;
  measure: string | null;
  describedBy: string | undefined;
}) {
  const [draft, setDraft] = useState(() => draftOf(value));
  // The value moved under the box (a write landed, another window wrote it): the box follows.
  useEffect(() => setDraft(draftOf(value)), [value]);
  // Leaving by a chord (⌘K, a panel link) unmounts the box without a blur:
  // what was typed is committed then too, never dropped. An unchanged draft
  // commits nothing (`committedValue`).
  const latest = useRef({ draft, value, onChange, kind: def.kind });
  latest.current = { draft, value, onChange, kind: def.kind };
  useEffect(
    () => () => {
      const { draft: typed, value: held, onChange: write, kind } = latest.current;
      const next = committedValue(kind, typed, held);
      if (next !== undefined) write(next);
    },
    [],
  );
  const commit = () => {
    const next = committedValue(def.kind, draft, value);
    if (next === undefined) setDraft(draftOf(value));
    else onChange(next);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") {
      setDraft(draftOf(value));
    }
  };
  if (def.kind.type === "number") {
    return (
      <Measured words={measure}>
        <TextInput
          inputMode="decimal"
          value={draft}
          disabled={disabled}
          className="w-32 tnum"
          aria-describedby={describedBy}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={keys}
        />
      </Measured>
    );
  }
  // A proxy URL may carry a password in its userinfo: hidden as typed, the eye shows it (ide/13 §Secret fields).
  if (isSecretSetting(def.key)) return <SecretInput what={t("ui-secret-input-what-url")} value={draft} disabled={disabled} aria-describedby={describedBy} onChange={setDraft} onBlur={commit} onKeyDown={keys} />;
  return <TextInput value={draft} disabled={disabled} aria-describedby={describedBy} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={keys} />;
}

/**
 * JSON in a box: applied on blur when it parses, refused in place when it
 * does not. The box is its value's until somebody types in it — it follows a
 * write made elsewhere (the Keymap's table over `keymap.overrides`, a row's
 * Reset), and a blur that edited nothing writes nothing
 * (`settingDraftModel.structuredFollow` / `structuredCommit`).
 */
function StructuredControl({
  value,
  onChange,
  disabled,
  describedBy,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
  disabled: boolean;
  describedBy: string | undefined;
}) {
  const [draft, setDraft] = useState(() => {
    const seed = structuredDraftOf(value);
    return { text: seed, seed };
  });
  const [bad, setBad] = useState(false);
  // The value moved under the box: an untouched box follows, a draft stays.
  useEffect(() => {
    const next = structuredFollow(draft.text, draft.seed, value);
    if (next.text !== draft.text || next.seed !== draft.seed) setDraft(next);
    // Only the value's move asks; the draft is read as it stands then.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div>
      <TextArea
        value={draft.text}
        rows={4}
        disabled={disabled}
        className="font-mono text-2xs"
        aria-describedby={describedBy}
        aria-invalid={bad || undefined}
        onChange={(e) => {
          const text = e.target.value;
          setDraft((was) => ({ ...was, text }));
          setBad(false);
        }}
        onBlur={() => {
          const act = structuredCommit(draft.text, draft.seed, value);
          if (act.kind === "bad") setBad(true);
          else if (act.kind === "write") onChange(act.value);
        }}
      />
      {bad && (
        <p className="mt-1 text-2xs text-danger" role="alert">{t("settings-setting-control-json-nothing-saved")}</p>
      )}
    </div>
  );
}
