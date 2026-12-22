/**
 * The coding agents this machine can actually run.
 *
 * Model lists come from the harness itself. An empty list means *unknown*,
 * never *unsupported* — so it says so, rather than implying the harness has
 * no models and quietly stopping you from typing one.
 */

import { api } from "../../api";
import type { HarnessRow, ModelInfo } from "../../types";
import { Button, Card, Chip, Dot, EmptyState, ErrorNote, ICON, Pending, ReadLine, Section, Tooltip, harnessMark } from "../../ui";
import { InstallHint } from "../../shell/InstallHint";
import { platformOf } from "../../shell/setupModel.mjs";
import { HarnessUsageLine, UsageToggle } from "../../shell/HarnessUsageLine";
import { useAsync } from "../_work/useAsync";
import { pendingRows, phase, readWords } from "./loadModel.mjs";
import { harnessGuardWords } from "./securityRules.mjs";
import { t } from "../../i18n/l10n.mjs";

interface Probed {
  harnesses: HarnessRow[];
  models: Record<string, ModelInfo[] | null>;
}

/** null = the probe failed or returned nothing; we do not pretend otherwise. */
async function probe(signal: AbortSignal): Promise<Probed> {
  const { harnesses } = await api.harnesses(signal);
  const installed = harnesses.filter((h) => h.installed);
  const pairs = await Promise.all(
    installed.map(async (h) => {
      try {
        const r = await api.models(h.id, signal);
        return [h.id, r.models.length > 0 ? r.models : null] as const;
      } catch {
        return [h.id, null] as const;
      }
    }),
  );
  return { harnesses, models: Object.fromEntries(pairs) };
}

function Row({ h, models }: { h: HarnessRow; models: ModelInfo[] | null | undefined }) {
  const guard = harnessGuardWords(h);
  const Mark = harnessMark(h.id);
  return (
    <Card>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Dot tone={h.installed ? "ok" : "neutral"} title={h.installed ? t("settings-harnesses-panel-is-installed") : t("settings-harnesses-panel-installed-2")} />
        <Mark size={14} tone="brand" aria-hidden className="shrink-0" />
        <span className="text-xs font-medium whitespace-nowrap">{h.label}</span>
        <Chip tone="neutral">{h.tier}</Chip>
        {/* Whether the Tool & Commands Guard can stop a call before it runs — Settings › Security says the same. */}
        <Tooltip
          label={
            h.tool_guard
              ? t("settings-harnesses-panel-harness-asks-node-before-tool-runs")
              : t("settings-harnesses-panel-harness-runs-under-own-sandbox-only")
          }
        >
          <span>
            <Chip tone={guard.tone} icon={h.tool_guard ? ICON.guard : undefined}>
              {guard.text}
            </Chip>
          </span>
        </Tooltip>
        <span className="tnum ml-auto truncate text-2xs text-text-dim">
          {h.version ?? (h.installed ? t("settings-harnesses-panel-is-installed") : (h.detail ?? t("settings-harnesses-panel-installed-2")))}
        </span>
        {h.installed && <UsageToggle harness={h.id} />}
      </div>

      {/* What the account has left — the same line the harness rows carry, read only while shown. */}
      {h.installed && <HarnessUsageLine harness={h.id} className="mt-1.5" />}

      {h.installed ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {models === undefined ? (
            <span className="text-2xs text-text-dim">{t("settings-harnesses-panel-asking")}</span>
          ) : models ? (
            models.slice(0, 6).map((m) => (
              <Chip key={m.id} tone="neutral" title={m.id}>
                {m.label ?? m.id}
              </Chip>
            ))
          ) : (
            <span className="text-2xs text-text-dim">{t("settings-harnesses-panel-does-list-models-type-one-hand")}</span>
          )}
          {models && models.length > 6 && (
            <span className="text-2xs text-text-dim">{t("settings-harnesses-panel-more-models", { more: models.length - 6 })}</span>
          )}
        </div>
      ) : h.install ? (
        // How it is installed: the lines, the check and the sign-in the setup gate shows (16 — The setup gate).
        <div className="mt-1.5">
          <InstallHint hint={h.install} platform={platformOf(typeof navigator === "undefined" ? null : navigator)} />
        </div>
      ) : (
        // A preset or a custom descriptor carries a bare hint and no official lines; one with neither
        // says so, with what to do — a row that only said *not installed* led nowhere.
        <p className="mt-1.5 max-w-measure text-2xs leading-relaxed text-text-dim">{h.install_hint ?? t("settings-harnesses-panel-no-lines")}</p>
      )}
    </Card>
  );
}

export function HarnessesPanel() {
  const probed = useAsync(probe, []);
  const { data, error, reload } = probed;

  // The probe runs every harness's `--version`: the first answer is a
  // `Pending` where the rows go; a re-read keeps the rows and says so.
  const state = phase(probed);
  if (state === "pending") return <Pending what={t("settings-harnesses-panel-harnesses")} rows={pendingRows(t("settings-harnesses-panel-harnesses"))} />;
  if (state === "failed") return <ErrorNote error={error ?? t("settings-harnesses-panel-probe-refused")} retry={reload} />;
  const status = readWords({ what: t("settings-harnesses-panel-harnesses"), refreshing: probed.refreshing, error, at: probed.at, data }, Date.now() / 1000);

  const rows = data?.harnesses ?? [];
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={ICON.harness}
        title={t("settings-harnesses-panel-harnesses-found")}
        hint={t("settings-harnesses-panel-install-claude-code-codex-opencode-any")}
        action={<Button onClick={reload}>{t("settings-harnesses-panel-probe-again")}</Button>}
      />
    );
  }

  const installed = rows.filter((h) => h.installed);
  const missing = rows.filter((h) => !h.installed);

  return (
    <div className="flex flex-col gap-6">
      <ReadLine words={status} busy={probed.refreshing} onReload={reload} reloadLabel={t("settings-harnesses-panel-probe-again")} />
      {/* One *Check again*, the read line's above: the section said it a second time. */}
      <Section title={t("settings-harnesses-panel-available", { installed: installed.length })}>
        {installed.length === 0 ? (
          <p className="max-w-measure text-2xs leading-relaxed text-text-dim">{t("settings-harnesses-panel-none-installed")}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {installed.map((h) => (
              <Row key={h.id} h={h} models={data?.models[h.id]} />
            ))}
          </div>
        )}
      </Section>

      {missing.length > 0 && (
        <Section title={t("settings-harnesses-panel-installed", { missing: missing.length })}>
          <div className="flex flex-col gap-2">
            {missing.map((h) => (
              <Row key={h.id} h={h} models={undefined} />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
