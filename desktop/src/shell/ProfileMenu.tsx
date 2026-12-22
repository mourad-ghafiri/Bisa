/**
 * The person, at the far right of the top chrome: their identicon as a
 * button, and under it the three things that are about them rather than
 * about the work — **Identity** (the Settings panel with their keys) and
 * **Settings** — then, past a separator, the two about the app: **Update**
 * (whether a newer release is out) and **About Bisa** (the versions). The
 * one destination that used to sit under the sidebar's seven, moved out of
 * the work's way.
 *
 * Before the workspace has answered, and while the node is away, the person
 * glyph stands in the same place, so the bar never jumps — and the menu
 * still opens: Settings, Update and About are the app's own and need no
 * node; only Identity waits for the workspace (`profileMenuModel`).
 */

import { useState } from "react";
import { navigate } from "../router";
import { Avatar, ICON, Menu, Tooltip } from "../ui";
import type { MenuItem } from "../ui";
import { settingsSearch } from "../views/_settings/settingsLink.mjs";
import { AboutDialog } from "./AboutDialog";
import { UpdateDialog } from "./UpdateDialog";
import { useChord } from "./useKeymap";
import { profileItems, type ProfileItem } from "./profileMenuModel.mjs";
import { useWorkspace } from "./useWorkspaceData";
import { nodeAwayWords } from "./workspaceLoadModel.mjs";
import { t } from "../i18n/l10n.mjs";

export function ProfileMenu() {
  const ws = useWorkspace();
  const settingsChord = useChord("settings");
  const [about, setAbout] = useState(false);
  const [update, setUpdate] = useState(false);
  const ready = Boolean(ws.info);
  const entries: Record<ProfileItem, MenuItem> = {
    identity: { label: t("shell-profile-menu-identity"), icon: ICON.identity, onSelect: () => navigate({ name: "settings" }, settingsSearch("identity")) },
    settings: { label: t("shell-keymap-settings"), icon: ICON.settings, shortcut: settingsChord, onSelect: () => navigate({ name: "settings" }) },
    update: { label: t("shell-profile-menu-update"), icon: ICON.update, separatorBefore: true, onSelect: () => setUpdate(true) },
    about: { label: t("shell-profile-menu-about-bisa"), icon: ICON.info, onSelect: () => setAbout(true) },
  };
  const items = profileItems(ready).map((id) => entries[id]);
  // A node that is away is said in the frame's one sentence; *Connecting…* is only the first load.
  const tip = ready ? t("shell-profile-menu-you") : ws.offline ? nodeAwayWords() : t("shell-profile-menu-connecting");
  return (
    <>
      <Menu
        label={t("shell-profile-menu-words")}
        items={items}
        trigger={
          <Tooltip label={tip}>
            <span
              aria-label={t("shell-profile-menu-words")}
              className="anim flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-surface-2"
            >
              {ws.me ? <Avatar id={ws.me} name={ws.nameOf(ws.me)} photo={ws.photoOf(ws.me)} size={20} /> : <ICON.person size={14} aria-hidden className="text-text-dim" />}
            </span>
          </Tooltip>
        }
      />
      <UpdateDialog open={update} onClose={() => setUpdate(false)} />
      <AboutDialog open={about} onClose={() => setAbout(false)} />
    </>
  );
}
