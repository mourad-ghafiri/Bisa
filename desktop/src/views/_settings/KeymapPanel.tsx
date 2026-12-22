/**
 * The keymap (ide/15): a preset and your overrides, both Machine settings, so
 * it is a file you can copy. Every command with its scope and chord, one
 * table per scope with a filter over labels, ids and chords; record a new
 * chord on a row — a bare `Enter`, `F2` or `Delete` included — and a chord
 * another command already holds in that scope is refused by name, never
 * stored twice: the refusal is said under the row and the recording goes on,
 * until a free chord, Esc or Cancel. The words are `keymapPanelModel.mjs`'s.
 */

import { Fragment, useEffect, useState } from "react";
import { api } from "../../api";
import { Button, ConfirmDialog, ErrorNote, Field, KeyHint, Pending, Select, TextInput, ToneLine, failureText, useToast } from "../../ui";
import { isMac, keyLabel } from "../../ui/KeyHint";
import { PRESETS, WHENS, bindingsIn, chordFromEvent, conflictFor, filterBindings, resolveKeymap } from "../../shell/keymapModel.mjs";
import type { Binding, Keymap } from "../../shell/keymapModel.mjs";
import { presetName, rowDoors, scopeWords } from "./keymapPanelModel.mjs";
import { reloadKeymap } from "../../shell/shortcuts";
import { useAsync } from "../_work/useAsync";
import { pendingRows, phase } from "./loadModel.mjs";
import { t } from "../../i18n/l10n.mjs";

export function KeymapPanel() {
  const toast = useToast();
  const settings = useAsync((s) => api.settingsResolved(null, s), []);
  const get = (k: string) => settings.data?.settings.find((x) => x.key === k)?.value;
  const preset = typeof get("keymap.preset") === "string" ? (get("keymap.preset") as string) : "default";
  const overrides = (get("keymap.overrides") as Record<string, string> | undefined) ?? {};
  const [keymap, setKeymap] = useState<Keymap>(() => resolveKeymap(preset, overrides, isMac));
  const [recording, setRecording] = useState<string | null>(null);
  // The chord just pressed that another command holds: said under the row, while the recording goes on.
  const [clash, setClash] = useState<{ chord: string; other: string } | null>(null);
  const startRecording = (id: string) => {
    setClash(null);
    setRecording(id);
  };
  const stopRecording = () => {
    setClash(null);
    setRecording(null);
  };
  const [busy, setBusy] = useState(false);
  // Every chord a person recorded, gone in one press: asked first.
  const [clearing, setClearing] = useState(false);
  const [filter, setFilter] = useState("");
  // `settings.data` is the one fact: `preset` and `overrides` are read out of
  // it each render, and `overrides` is a fresh object while the setting is
  // unset — following it would resolve the keymap on every render.
  useEffect(() => setKeymap(resolveKeymap(preset, overrides, isMac)), [settings.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (values: Record<string, unknown>, did: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.setSettings("machine", values, null);
      toast.ok(did);
      settings.reload();
      void reloadKeymap();
    } catch (e) {
      toast.error(failureText("settings", "keymap-panel-failed", e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!recording) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        stopRecording();
        return;
      }
      const chord = chordFromEvent(e, isMac);
      if (!chord) return;
      const other = conflictFor(keymap, recording, chord);
      if (other) {
        // Kept recording: the next chord pressed may be free, and a toast that ended it cost a second Record.
        setClash({ chord, other: keymap.bindings.find((b) => b.id === other)?.label ?? other });
        return;
      }
      stopRecording();
      void save({ "keymap.overrides": { ...overrides, [recording]: chord } }, t("settings-keymap-panel-now-means", { chord, recording: keymap.bindings.find((b) => b.id === recording)?.label ?? recording }));
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // `save` is a plain function remade every render; the listener is re-hung on the facts it reads.
  }, [recording, keymap, overrides]); // eslint-disable-line react-hooks/exhaustive-deps

  const unbind = (b: Binding) => void save({ "keymap.overrides": { ...overrides, [b.id]: "" } }, t("settings-keymap-panel-unbound", { b: b.label }));
  const reset = (b: Binding) => {
    const next = { ...overrides };
    delete next[b.id];
    void save({ "keymap.overrides": next }, t("settings-keymap-panel-back-preset", { b: b.label }));
  };

  const row = (b: Binding) => {
    const doors = rowDoors(b, recording);
    return (
    <Fragment key={b.id}>
    <tr className="border-t border-hairline align-baseline">
      <td className="py-1.5 pr-3 text-text">
        {b.label}
        <span className="ml-2 font-mono text-text-dim">{b.id}</span>
        {/* A command's note is a sentence of its own, under its name — between the name and the id it pushed the id four lines down. */}
        {b.note && <span className="mt-0.5 block max-w-measure text-text-dim">{b.note}</span>}
      </td>
      <td className="py-1.5 pr-3">
        {doors.cancel ? (
          // As short as a chord, and never wrapping: the chord column keeps its place while a row records.
          <span className="whitespace-nowrap text-accent-ink">{t("settings-keymap-panel-press-new-chord-esc-cancels")}</span>
        ) : b.chord ? (
          <span className="inline-flex items-center gap-1">
            <KeyHint combo={b.chord} />
            {b.source === "override" && <span className="text-text-dim">{t("settings-keymap-panel-override")}</span>}
          </span>
        ) : (
          <span className="text-text-dim">{t("settings-keymap-panel-chord-unbound", { flag: b.source === "override" ? "yes" : "no" })}</span>
        )}
      </td>
      <td className="py-1.5 text-right">
        {doors.fixed ? (
          <span className="text-text-dim">{t("settings-keymap-panel-fixed")}</span>
        ) : (
          <span className="inline-flex gap-1">
            {doors.cancel && <Button size="sm" variant="ghost" onClick={stopRecording}>{t("settings-connectors-panel-cancel")}</Button>}
            {doors.record && <Button size="sm" variant="ghost" disabled={busy} onClick={() => startRecording(b.id)}>{t("settings-keymap-panel-record")}</Button>}
            {doors.unbind && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => unbind(b)}>{t("settings-keymap-panel-unbind")}</Button>
            )}
            {doors.reset && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => reset(b)}>{t("settings-appearance-panel-reset")}</Button>
            )}
          </span>
        )}
      </td>
    </tr>
    {/* The chord just pressed is another command's: said under the row, the table's whole width, while the row goes on recording. */}
    {doors.cancel && clash && (
      <tr>
        <td colSpan={3} className="pb-2">
          <ToneLine tone="danger" role="alert">{t("settings-keymap-panel-already-means-there-unbind-first-pick", { chord: keyLabel(clash.chord), other: clash.other })}</ToneLine>
        </td>
      </tr>
    )}
    </Fragment>
    );
  };

  const groups = WHENS.map((when) => ({ when, rows: filterBindings(bindingsIn(keymap, when), filter) })).filter((g) => g.rows.length > 0);

  // The table waits for the resolved settings: a preset drawn and then
  // rewritten chord by chord is worse than a moment of *reading the keymap…*.
  const state = phase(settings);
  if (state === "pending") return <Pending what={t("settings-load-keymap")} rows={pendingRows(t("settings-load-keymap"))} className="mb-4" />;
  if (state === "failed") return <ErrorNote error={settings.error ?? t("settings-keymap-panel-settings-read-refused")} retry={settings.reload} />;

  return (
    <section className="mb-4 rounded-card border border-border bg-surface p-3 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t("settings-keymap-panel-preset")} hint={t("settings-keymap-panel-default-keeps-what-app-has-always")}>
          <Select className="max-w-56" value={preset} onChange={(e) => void save({ "keymap.preset": e.target.value }, t("settings-keymap-panel-preset-2", { target: presetName(e.target.value) }))}>
            {PRESETS.map((p) => (
              <option key={p} value={p}>
                {presetName(p)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("settings-keymap-panel-find-command")} hint={t("settings-keymap-panel-what-does-id-chord")}>
          <TextInput className="w-72" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("settings-keymap-panel-rename-close-tab-mod-shift-f")} aria-label={t("settings-keymap-panel-filter-keymap")} />
        </Field>
        {Object.keys(overrides).length > 0 && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => setClearing(true)}>{t("settings-keymap-panel-clear-all-overrides")}</Button>
        )}
      </div>
      <p className="mt-2 max-w-measure text-2xs leading-relaxed text-text-dim">{t("settings-keymap-panel-chord-needs-modifier-except-enter-space")}</p>
      {keymap.warnings.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {keymap.warnings.map((w) => (
            <li key={w}><ToneLine as="span" tone="warn">{w}</ToneLine></li>
          ))}
        </ul>
      )}
      {groups.length === 0 && <p className="mt-3 text-2xs text-text-dim">{t("settings-keymap-panel-command-matches", { filter })}</p>}
      {groups.map((g) => {
        const words = scopeWords(g.when);
        return (
        <div key={g.when} className="mt-5">
          {/* An `h3`: the panel's title is the `h2`, and a level skipped is a heading a screen reader's outline cannot place. */}
          <h3 className="text-xs font-semibold text-text">
            {words.name}
            <span className="ml-2 text-2xs font-normal text-text-dim">{words.blurb}</span>
          </h3>
          <table className="mt-1 w-full text-2xs">
            <thead>
              <tr className="text-left text-text-dim">
                <th className="py-1 font-semibold">{t("settings-keymap-panel-command")}</th>
                <th className="py-1 font-semibold">{t("settings-keymap-panel-chord")}</th>
                <th className="py-1" />
              </tr>
            </thead>
            <tbody>{g.rows.map(row)}</tbody>
          </table>
        </div>
        );
      })}
      <ConfirmDialog
        open={clearing}
        onClose={() => setClearing(false)}
        title={t("settings-keymap-panel-clear-overrides-title")}
        danger
        confirmLabel={t("settings-keymap-panel-clear-overrides")}
        body={t("settings-keymap-panel-clear-overrides-body", { n: Object.keys(overrides).length })}
        onConfirm={() => void save({ "keymap.overrides": {} }, t("settings-keymap-panel-overrides-cleared"))}
      />
    </section>
  );
}
