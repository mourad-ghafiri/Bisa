/**
 * The setup gate (16 — The setup gate): what the platform needs before it
 * can work — git, a coding harness and its three core agents: the
 * Decision-Making Agent, the General Agent and the Workflow Agent, in the
 * order the node checks them — read from `GET /readiness` and put in front of
 * everything until every check is ready. Each missing check says what is
 * wrong, shows this platform's official install lines to copy and the page
 * they come from, opens the Settings tab or the Agents page where it is
 * fixed by hand, and offers the one-click fixes the node vouches for. The
 * gate installs nothing and runs no command.
 *
 * Three modes (`setupModel.gateMode`): nothing while ready or unknown; a
 * banner over Settings and Agents, which stay usable so the fixes can be
 * made; the modal everywhere else — an `alertdialog` nobody can dismiss
 * (no close, Escape held), since there is nothing to do in the app without
 * what it asks for. It reads again on `settings_changed`, after a fix, on
 * *Check again*, when the node comes back, and every twenty seconds while
 * something is missing or the checks could not be read (`useReadiness.ts`).
 *
 * The dialog is what to do next (`setupModel.gateRows`): a check that can be
 * acted on is a card — what is wrong, how it is installed, its fixes, its
 * door; a ready check, and an agent's check that waits on a harness nobody
 * has installed yet, is one line. One primary (`gatePrimary`): the first
 * card's first fix, or *Check again* in the foot when that card's thing is
 * installed outside the app. Every other fix is a default button; the cards
 * are groups inside the panel, never bordered cards inside a bordered card.
 *
 * The banner is a row of the frame (`App.tsx` mounts the gate under the top
 * bar): a box after the frame would be laid out below the window.
 */

import * as A from "@radix-ui/react-alert-dialog";
import { useRef, useState } from "react";
import { api } from "../api";
import { navigate } from "../router";
import type { Readiness, ReadinessFix } from "../types";
import { Button, Chip, ErrorNote, ICON, useToast } from "../ui";
import { errorFields, log } from "../log";
import { BODY, FOOTER, HEADER, OVERLAY, PANEL } from "../ui/dialogLayout.mjs";
import { useSurface } from "../ui/openSurfaces";
import { Coded, InstallHint } from "./InstallHint";
import { homeRoute } from "./navOrderStore";
import { bannerWords, doorLabel, doorTarget, fixBody, gateMode, gatePrimary, gateRows, offeredFixes, otherHarnessWords, platformOf, progressWords, rereadWords, setupHome, type GateRow } from "./setupModel.mjs";
import { useReadiness } from "./useReadiness";
import { t } from "../i18n/l10n.mjs";

/** A check with nothing to do about it right now: ready, or waiting on a harness. One line, and no door. */
function CheckLine({ row }: { row: GateRow }) {
  const { check, words } = row;
  const Glyph = ICON[words.icon];
  return (
    <section aria-label={check.title} className="flex min-w-0 items-center gap-2 px-3">
      <Glyph size={14} aria-hidden className="shrink-0 text-text-dim" />
      <span className="shrink-0 text-sm font-medium text-text">{check.title}</span>
      <Chip tone={words.tone}>{words.word}</Chip>
      {/* What a ready check found; a held one's advice could not be followed yet, so it is not said. */}
      {!row.held && (
        <span className="min-w-0 truncate text-2xs text-text-dim">
          <Coded text={check.detail} />
        </span>
      )}
    </section>
  );
}

function CheckCard({ row, platform, first, onFixed }: { row: GateRow; platform: string; /** The dialog's one primary is this card's first fix. */ first: boolean; onFixed: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const { check, words } = row;
  const Glyph = ICON[words.icon];
  const door = doorTarget(check.door);
  const fixes = offeredFixes(check);
  const fix = async (f: ReadinessFix) => {
    const body = fixBody(f);
    if (!body) return;
    setBusy(f.label);
    try {
      if (body.kind === "settings") await api.setSettings("workspace", body.set);
      else await api.patchAgent(body.id, body.body);
      toast.ok(t("shell-setup-gate-done", { f: f.label }));
      onFixed();
    } catch (e) {
      log.warn("setup", "a fix did not go through", { fix: f.label, ...errorFields(e) });
      toast.error(t("shell-setup-gate-could", { f: f.label }));
    } finally {
      setBusy(null);
    }
  };
  return (
    <section aria-label={check.title} className="flex flex-col gap-3 rounded-control bg-surface-2/50 p-3">
      {/* What the check is and where it stands, tight; what to do about it, a step below. */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Glyph size={14} aria-hidden className="shrink-0 text-text-dim" />
          <span className="text-sm font-medium text-text">{check.title}</span>
          <Chip tone={words.tone}>{words.word}</Chip>
        </div>
        <p className="max-w-measure text-2xs leading-relaxed text-text-dim">
          <Coded text={check.detail} />
        </p>
      </div>
      {check.hint && <InstallHint hint={check.hint} platform={platform} />}
      {/* The lines are one harness's; any other will do, and its lines are behind the door below. */}
      {otherHarnessWords(check) && <p className="max-w-measure text-2xs leading-relaxed text-text-dim">{otherHarnessWords(check)}</p>}
      {fixes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {fixes.map((f, i) => (
            <Button key={f.label} size="sm" variant={first && i === 0 ? "primary" : "default"} disabled={busy !== null} onClick={() => void fix(f)}>
              {busy === f.label ? "…" : f.label}
            </Button>
          ))}
        </div>
      )}
      {door && (
        <div>
          <Button size="sm" variant="default" onClick={() => navigate(door.route, door.search)}>
            {doorLabel(check.door)}
          </Button>
        </div>
      )}
    </section>
  );
}

/**
 * The docked line over Settings and Agents while something is missing: a row
 * of the frame under the top bar, in the kit's warn roles (`ui/Note.tsx`: the
 * wash, the plain edge, `text` ink — a status colour never carries alpha).
 */
function Banner({ readiness, checking, onCheck }: { readiness: Readiness; checking: boolean; onCheck: () => void }) {
  return (
    <div role="status" className="flex shrink-0 items-center gap-2 border-b border-border bg-warn-soft px-3 py-1.5 text-2xs text-text">
      <ICON.warn size={12} aria-hidden className="shrink-0 text-warn" />
      <span className="shrink-0 font-semibold">{t("shell-setup-gate-setup-incomplete")}</span>
      <span className="min-w-0 truncate">{bannerWords(readiness)}</span>
      <span className="ml-auto flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" className="text-text" disabled={checking} onClick={onCheck}>
          {checking ? t("shell-node-overlay-checking") : t("shell-setup-gate-check-again")}
        </Button>
        <Button size="sm" variant="default" onClick={() => navigate(setupHome(homeRoute()))}>
          {t("shell-setup-gate-back-setup")}
        </Button>
      </span>
    </div>
  );
}

/**
 * Where the keyboard lands when the gate opens: the foot's "Check again" —
 * the one control here that writes nothing — or the panel itself while a
 * check is in flight and that button cannot take focus. An alert dialog hands
 * its first focus to its Cancel, and the gate has none (nobody dismisses it):
 * left alone, nothing inside it was focused and Tab walked the page it covers.
 */
function takeFocus(panel: HTMLElement | null) {
  const again = panel?.querySelector<HTMLButtonElement>("footer button:not(:disabled)");
  (again ?? panel)?.focus({ preventScroll: true });
}

export function SetupGate({ screen }: { screen: string }) {
  const { readiness, error, checking, check } = useReadiness();
  const panel = useRef<HTMLDivElement>(null);
  const mode = gateMode({ ready: readiness?.ready, screen });
  useSurface(mode === "modal");
  const platform = platformOf(typeof navigator === "undefined" ? null : navigator);
  if (mode === "none" || !readiness) return null;
  if (mode === "banner") return <Banner readiness={readiness} checking={checking} onCheck={check} />;
  const primary = gatePrimary(readiness);
  return (
    <A.Root open>
      <A.Portal>
        <A.Overlay className={OVERLAY} />
        <A.Content
          ref={panel}
          tabIndex={-1}
          data-pane
          className={`${PANEL} max-w-2xl`}
          aria-modal
          onEscapeKeyDown={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            takeFocus(panel.current);
          }}
        >
          <header className={`${HEADER} flex items-center gap-2`}>
            <A.Title className="text-base font-semibold">{t("shell-setup-gate-before-start")}</A.Title>
            <Chip tone="warn">{progressWords(readiness)}</Chip>
          </header>
          <div className={`${BODY} flex flex-col gap-3`}>
            {/* What the gate is scrolls with the checks: pinned above them it took the room they need in a short window. */}
            <A.Description asChild>
              <p className="max-w-measure text-xs leading-relaxed text-text-dim">{t("shell-setup-gate-platform-needs-git-one-coding-harness")}</p>
            </A.Description>
            {error && <ErrorNote error={error} retry={check} />}
            {gateRows(readiness).map((row) =>
              row.draw === "card" ? (
                <CheckCard key={row.check.id} row={row} platform={platform} first={primary.kind === "fix" && primary.check === row.check.id} onFixed={check} />
              ) : (
                <CheckLine key={row.check.id} row={row} />
              ),
            )}
          </div>
          <footer className={`${FOOTER} items-center`}>
            <p className="mr-auto min-w-0 text-2xs leading-relaxed text-text-dim">{rereadWords()}</p>
            <Button variant={primary.kind === "check" ? "primary" : "default"} disabled={checking} onClick={check}>
              {checking ? t("shell-node-overlay-checking") : t("shell-setup-gate-check-again")}
            </Button>
          </footer>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
