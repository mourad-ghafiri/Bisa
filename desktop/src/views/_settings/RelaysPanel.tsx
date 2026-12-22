/**
 * Settings › Relays & sync (14-collaboration): the switch that turns the
 * wire on — off by default, nothing contacted until it is — the relays this
 * node talks through, each with its health as the pool measures it, a
 * check on any relay whether or not the wire is on, a reconnect, the
 * wire's counts, and the `sync.*` settings beside them.
 *
 * Relays are transport, never authority: they see ciphertext and a
 * recipient. The list is the `sync.relays` setting at the machine scope —
 * four public relays by default, read from the registry so this panel never
 * restates them — and a relay is added and removed on the list as it stands
 * (`POST` / `DELETE /sync/relays`, the node's one writer of it): written
 * back whole from this panel's copy, a relay a join had adopted a moment
 * before was undone. A running node hears it and connects at once. Every
 * word is `relayHealthModel.mjs`'s.
 */

import { useMemo, useState } from "react";
import { api } from "../../api";
import { useEngineEvents } from "../../bus";
import { useSettingsRegistry } from "../../shell/settingsStore";
import { useResolvedSettings } from "../../shell/useResolvedSettings";
import type { RelayCheck, SyncReport } from "../../types";
import { Button, Card, Chip, ConfirmDialog, CopyText, Dot, EmptyState, ErrorNote, Field, ICON, Pending, RelativeTime, Section, Switch, TextInput, ToneLine, useToast } from "../../ui";
import { attempt, useAsync } from "../_work/useAsync";
import { pendingRows, phase } from "./loadModel.mjs";
import { checkAbout, checkAllWords, checkStanding, checkWords, defaultRelays, healthFor, isDefaultList, relayEntry, relayProblem, relayTone, relayWords, syncSummary, wireMoved } from "./relayHealthModel.mjs";
import { RegistryPanel } from "./RegistryPanel";
import { t } from "../../i18n/l10n.mjs";
import { rich } from "../../i18n/rich";

const RELAYS_KEY = "sync.relays";
const ENABLED_KEY = "sync.enabled";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-control bg-surface-2/50 px-2 py-1.5">
      <div className="tnum text-sm">{value}</div>
      <div className="text-2xs text-text-dim">{label}</div>
    </div>
  );
}

export function RelaysPanel() {
  const toast = useToast();
  const { resolved, reload: reloadSettings } = useResolvedSettings(null);
  const registry = useSettingsRegistry();
  const sync = useAsync((s) => api.sync(s), []);
  const [url, setUrl] = useState("");
  const [check, setCheck] = useState<RelayCheck | null>(null);
  const [checking, setChecking] = useState(false);
  /** The last answer per configured relay — *Check* on a row, or *Check all* — with when it came and how the relay stood then: it is dropped once the relay's state moves (`checkStanding`). */
  const [rowChecks, setRowChecks] = useState<Record<string, { check: RelayCheck; connected: boolean; at: number }>>({});
  const [checkingRows, setCheckingRows] = useState<Set<string>>(new Set());
  const [removing, setRemoving] = useState<string | null>(null);
  // The list a person built goes back to the shipped one: asked first.
  const [resetting, setResetting] = useState(false);
  const [busy, setBusy] = useState(false);
  useEngineEvents((e) => {
    if (wireMoved(e.payload)) {
      sync.reload();
      reloadSettings();
    }
  });

  const relays: string[] = (() => {
    const v = (resolved ?? []).find((r) => r.key === RELAYS_KEY)?.value;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  })();
  const enabled = (resolved ?? []).find((r) => r.key === ENABLED_KEY)?.value === true;
  const defaults = useMemo(() => defaultRelays(registry.data?.settings ?? null), [registry.data]);
  const entry = relayEntry(url, relays);
  const addUrl = entry.ok ? entry.url : null;
  const report: SyncReport | null = sync.data ?? null;
  const summary = syncSummary(report);
  const healthOf = (u: string) => healthFor(report, u);

  /** One change to the list, made by the node on the list as it stands. */
  const change = async (edit: () => Promise<unknown>, done: string) => {
    setBusy(true);
    await attempt(edit, toast.error, () => {
      toast.ok(done);
      setUrl("");
      setCheck(null);
      reloadSettings();
      sync.reload();
    });
    setBusy(false);
  };

  const tryIt = async () => {
    if (!addUrl) return;
    setChecking(true);
    await attempt(() => api.checkRelay(addUrl), toast.error, setCheck);
    setChecking(false);
  };

  /** One relay tried once, on a throwaway connection — on or off. */
  const checkRow = async (u: string) => {
    setCheckingRows((s) => new Set(s).add(u));
    await attempt(() => api.checkRelay(u), toast.error, (r) =>
      setRowChecks((m) => ({ ...m, [u]: { check: r, connected: !!healthOf(u)?.connected, at: Date.now() / 1000 } })),
    );
    setCheckingRows((s) => {
      const next = new Set(s);
      next.delete(u);
      return next;
    });
  };
  const checkAll = async () => {
    await Promise.all(relays.map((u) => checkRow(u)));
  };
  const setEnabled = async (on: boolean) => {
    setBusy(true);
    await attempt(() => api.setSettings("machine", { [ENABLED_KEY]: on }), toast.error, () => {
      toast.ok(on ? t("settings-relays-panel-relays-3") : t("settings-relays-panel-relays-off"));
      reloadSettings();
      sync.reload();
    });
    setBusy(false);
  };

  const checked = checkWords(checkAbout(check, addUrl));
  const standing = (u: string) => checkStanding(rowChecks[u], healthOf(u));
  const allChecked = checkAllWords(relays.map((u) => standing(u)?.check).filter((c): c is RelayCheck => !!c));

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <Switch
          checked={enabled}
          disabled={busy || !resolved}
          onChange={(on) => void setEnabled(on)}
          label={t("settings-relays-panel-sync-over-relays")}
          hint={
            enabled
              ? t("settings-relays-panel-node-talks-relays-below-hosts-people")
              : t("settings-relays-panel-off-default-nothing-contacted-until-turn")
          }
        />
      </Card>

      <Section
        title={t("settings-relays-panel-relays", { relays: relays.length })}
        action={
          relays.length > 0 ? (
            <div className="flex items-center gap-1">
              {!isDefaultList(relays, defaults) && defaults.length > 0 && (
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => setResetting(true)}>{t("settings-relays-panel-reset-defaults")}</Button>
              )}
              <Button size="sm" disabled={checkingRows.size > 0} onClick={() => void checkAll()}>
                {checkingRows.size > 0 ? t("settings-mcp-panel-checking-2") : t("settings-mcp-panel-check-all")}
              </Button>
            </div>
          ) : undefined
        }
      >
        {allChecked && <ToneLine tone={allChecked.tone === "ok" || allChecked.tone === "danger" ? allChecked.tone : "warn"} className="mb-1.5">{allChecked.text}</ToneLine>}
        {relays.length === 0 ? (
          <EmptyState icon={ICON.sync} title={t("settings-relays-panel-relays-2")} hint={t("settings-relays-panel-alone-works-relay-all-add-one")} action={null} />
        ) : (
          <ul className="flex flex-col divide-y divide-hairline rounded-card border border-border bg-surface shadow-sm">
            {relays.map((r) => {
              const h = healthOf(r);
              const tone = relayTone(h);
              const kept = standing(r);
              const last = checkWords(kept?.check ?? null);
              const state = !report ? t("settings-relays-panel-read-yet") : `${tone.word}${relayWords(h) ? ` · ${relayWords(h)}` : ""}`;
              return (
                <li key={r} className="flex min-h-row-lg items-center gap-2 px-3 py-1.5">
                  <Dot tone={last ? (last.tone === "ok" ? "ok" : "danger") : tone.tone === "danger" ? "danger" : tone.tone === "warn" ? "warn" : tone.tone === "ok" ? "ok" : "neutral"} title={last ? last.text : tone.word} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-2xs">{r}</span>
                    <span className={`block truncate text-2xs ${last ? (last.tone === "ok" ? "text-text" : "text-danger") : "text-text-dim"}`}>
                      {last && kept ? (
                        // A check is a moment: said with its age, and gone once the relay's state moves.
                        <>
                          {last.text} · <RelativeTime at={kept.at} /> · {state}
                        </>
                      ) : (
                        state
                      )}
                    </span>
                    {/* Why it is not connected — whole, never truncated: the one line a person acts on. */}
                    {relayProblem(h) && <span className="block text-2xs text-danger">{relayProblem(h)}</span>}
                  </span>
                  <Button size="sm" disabled={checkingRows.has(r)} onClick={() => void checkRow(r)}>
                    {checkingRows.has(r) ? t("settings-mcp-panel-checking-2") : t("settings-mcp-panel-check")}
                  </Button>
                  <Button size="sm" variant="danger" disabled={busy} onClick={() => setRemoving(r)}>{t("settings-git-profiles-panel-remove-2")}</Button>
                </li>
              );
            })}
          </ul>
        )}

        <Card className="mt-3">
          <div className="flex flex-col gap-2">
            <Field label={t("settings-relays-panel-add-relay")} /* for the machine */ hint={entry.ok ? t("settings-relays-panel-any-public-nostr-relay-works-only") : entry.reason || "wss://relay.example.com"}>
              <TextInput
                value={url}
                spellCheck={false}
                placeholder="wss://relay.example.com" // for the machine
                onChange={(e) => {
                  setUrl(e.target.value);
                  setCheck(null);
                }}
              />
            </Field>
            {checked && <ToneLine tone={checked.tone === "ok" ? "ok" : "danger"}>{checked.text}</ToneLine>}
            <div className="flex gap-2">
              <Button disabled={!entry.ok || checking} onClick={() => void tryIt()}>
                {checking ? t("settings-mcp-panel-checking-2") : t("settings-mcp-panel-check")}
              </Button>
              <Button variant="primary" disabled={!addUrl || busy} onClick={() => addUrl && void change(() => api.addRelay(addUrl), t("settings-relays-panel-relay-added"))}>{t("settings-relays-panel-add")}</Button>
            </div>
          </div>
        </Card>
      </Section>

      <Section
        title={t("settings-relays-panel-wire")}
        action={
          <Button size="sm" disabled={!report?.running || !report.enabled} onClick={() => void attempt(() => api.reconnectRelays(), toast.error, () => sync.reload())}>
            <ICON.refresh size={12} aria-hidden />{t("settings-relays-panel-reconnect")}</Button>
        }
      >
        {phase(sync) === "failed" && <ErrorNote error={sync.error ?? t("settings-relays-panel-wire-read-refused")} retry={sync.reload} />}
        {phase(sync) === "pending" && <Pending what={t("settings-relays-panel-wire-2")} rows={pendingRows(t("settings-relays-panel-wire-2"))} />}
        {phase(sync) === "ready" && report && (
          <Card>
            <div className="mb-2 flex items-center gap-2">
              <Chip tone={summary.tone === "ok" ? "ok" : summary.tone === "danger" ? "danger" : "quiet"}>{!summary.running ? t("settings-relays-panel-pump") : summary.enabled ? t("settings-relays-panel-on") : t("settings-relays-panel-off")}</Chip>
              <span className="text-2xs text-text-dim">{summary.line}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <Stat label={t("settings-relays-panel-published")} value={report.published} />
              <Stat label={t("settings-relays-panel-ingested")} value={report.ingested} />
              <Stat label={t("settings-relays-panel-people-hosted-here")} value={report.people} />
              <Stat label={t("settings-relays-panel-workspaces-joined")} value={report.hosts} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-2xs text-text-dim">
              {report.last_catchup != null && (
                <span>{rich("settings-relays-panel-last-catch-up", { when: <RelativeTime at={report.last_catchup} /> })}</span>
              )}
            </div>
            {report.iroh_node_id && (
              <div className="mt-3 border-t border-hairline pt-3">
                <div className="mb-1 flex items-center gap-2">
                  <span className="text-2xs font-semibold text-text-dim">{t("settings-relays-panel-direct-transport")}</span>
                  <Chip tone="quiet">{t("settings-relays-panel-sessions", { iroh_peers_connected: report.iroh_peers_connected })}</Chip>
                </div>
                <CopyText value={report.iroh_node_id} label={`${report.iroh_node_id.slice(0, 16)}…`} />
                <p className="mt-1 max-w-measure text-2xs leading-relaxed text-text-dim">{t("settings-relays-panel-node-s-endpoint-id-peer-entered")}</p>
              </div>
            )}
          </Card>
        )}
      </Section>

      <RegistryPanel group="sync" omit={[RELAYS_KEY, ENABLED_KEY]} intro={t("settings-relays-panel-how-node-talks-how-often-catches")} />

      <ConfirmDialog
        open={resetting}
        onClose={() => setResetting(false)}
        title={t("settings-relays-panel-reset-relays-title")}
        danger
        confirmLabel={t("settings-relays-panel-reset-relays")}
        body={t("settings-relays-panel-reset-relays-body")}
        onConfirm={() => void change(() => api.resetRelays(), t("settings-relays-panel-default-relays-back"))}
      />
      <ConfirmDialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={t("settings-relays-panel-remove-relay")}
        danger
        confirmLabel={t("settings-relays-panel-remove-confirm")}
        body={t("settings-relays-panel-node-stops-publishing-reading-from-once")}
        onConfirm={() => {
          if (!removing) return;
          const target = removing;
          void change(() => api.removeRelay(target), t("settings-relays-panel-relay-removed"));
        }}
      />
    </div>
  );
}
