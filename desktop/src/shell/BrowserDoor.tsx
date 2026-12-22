/**
 * A screen's Browser button (ide/18): the one door to the embedded browser
 * on every conversation's, goal's and workflow's header. The main click
 * shows or hides the Details pane's Browser occupant beside this screen —
 * pressed while it shows — and the button carries the count of open tabs
 * and a live dot while an agent is browsing in one, so a pane closed by
 * mistake is one click away and never a mystery. The caret lists every
 * open tab (the ones at home here first, the busy ones marked), *New tab*,
 * *Close the pane* and *Close every tab* — which, with more than one tab
 * open, asks first and counts the tabs an agent is working in and the ones
 * kept out of sight (`closeAllAsk`). The words and the order are
 * `browserDoorModel.mjs`'s; which tabs are busy is
 * `browserActivityStore.ts`'s. Nothing outside the desktop shell, or with
 * the browser off.
 */

import { useState } from "react";
import { ConfirmDialog, ICON, Menu, Tooltip, WorkingDot, cn } from "../ui";
import type { MenuItem } from "../ui";
import { useAux } from "./AuxPane";
import { useBusyBrowserTabs } from "./browserActivityStore";
import { openBrowserPane, toggleBrowserPane } from "./browserDoors";
import { closeAllAsk, doorMenu, doorWords } from "./browserDoorModel.mjs";
import { useBrowserPrefs } from "./browserPrefsStore";
import { useBrowserPlaces } from "./browserPlaces";
import { whereWords } from "./browserPlacesModel.mjs";
import { PERSON, browserLabel } from "./browsersModel.mjs";
import type { BrowserHome } from "./browsersModel.mjs";
import { canOpenBrowser, closeBrowserTab, openBrowserIn, useBrowsers } from "./useBrowsers";
import { t } from "../i18n/l10n.mjs";

export function BrowserDoor({ home = null, className }: { home?: BrowserHome | null; className?: string }) {
  const aux = useAux();
  const { sessions, active } = useBrowsers();
  const busy = useBusyBrowserTabs();
  const places = useBrowserPlaces();
  useBrowserPrefs();
  // Closing every tab is asked about once it would take more than one.
  const [asking, setAsking] = useState(false);
  if (!canOpenBrowser()) return null;
  const showing = aux.kind === "browser";
  const words = doorWords({ count: sessions.length, busy: busy.length, showing });
  const items: MenuItem[] = doorMenu({
    tabs: sessions.map((s) => ({ key: s.key, label: browserLabel(s), home: s.home, where: whereWords(s, places), busy: busy.includes(s.key), headless: s.headless })),
    here: home,
    active,
    showing,
  }).map((item) => ({
    label: item.label,
    icon: (ICON as Record<string, typeof ICON.page>)[item.icon],
    danger: item.danger,
    separatorBefore: item.separatorBefore,
    onSelect: () => act(item.id),
  }));
  const closeAll = () => {
    for (const s of sessions) closeBrowserTab(s.key);
  };
  const ask = closeAllAsk({ count: sessions.length, busy: busy.length, headless: sessions.filter((s) => s.headless).length });
  const act = (id: string) => {
    if (id.startsWith("tab:")) openBrowserPane(id.slice(4));
    else if (id === "new") openBrowserPane(openBrowserIn({ home, by: PERSON }));
    else if (id === "hide") aux.close();
    else if (id === "close-all") {
      if (ask) setAsking(true);
      else closeAll();
    }
  };
  const pressed = showing ? "border-border bg-selected text-text" : "border-border text-text-dim hover:bg-surface-2 hover:text-text";
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Tooltip label={words.hint}>
        <button type="button" aria-pressed={showing} onClick={() => toggleBrowserPane(aux, home)} className={cn("anim inline-flex h-7 items-center gap-1.5 rounded-l-control border border-r-0 px-2 text-xs font-medium", pressed)}>
          <ICON.page size={13} aria-hidden />
          {words.label}
          {words.count > 0 && <span className="tnum">{words.count}</span>}
          {busy.length > 0 && <WorkingDot title={t("shell-browser-door-agent-browsing")} />}
        </button>
      </Tooltip>
      <Menu
        label={t("shell-browser-door-browser-s-tabs")}
        items={items}
        trigger={
          <span className={cn("anim inline-flex h-7 items-center rounded-r-control border px-1", pressed)}>
            <ICON.expanded size={12} aria-hidden />
          </span>
        }
      />
      <ConfirmDialog
        open={asking && ask !== null}
        onClose={() => setAsking(false)}
        title={ask?.title ?? ""}
        body={ask?.body ?? ""}
        confirmLabel={ask?.confirm}
        danger
        onConfirm={() => {
          setAsking(false);
          closeAll();
        }}
      />
    </span>
  );
}
