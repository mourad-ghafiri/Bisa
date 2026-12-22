/**
 * Devices, beside Browser (ide/19): the one button for the simulators,
 * emulators and phones this machine can reach and everything that puts the
 * checkout's Flutter app on one. The main click shows the device the app is
 * running on, else runs on the device that is up, else waits for one on its
 * way up, else boots a simulator or an emulator, else opens the setup. The
 * caret lists every device with its verbs by state — run, show, stop, boot,
 * shut down — each held one saying why on its second line, then the
 * platforms that could not be listed, then *Check the setup…*. The words
 * and the order are `devicesModel.mjs`'s; the node lists the devices and
 * composes the run line, so nothing here names a program or a path. Shown
 * only while mobile development is on here and the checkout holds a Flutter
 * app: the Settings panel is the door to both.
 *
 * The list, and which device has an act under way, are `devicesStore`'s —
 * one for every surface, so a boot pressed here holds the same device in a
 * document's bar and in Settings.
 */

import { api } from "../api";
import { useEngineEvents } from "../bus";
import { navigate } from "../router";
import { ICON, Menu, Tooltip, cn, sayFailure, useToast } from "../ui";
import type { MenuItem } from "../ui";
import { useAsync } from "../views/_work/useAsync";
import { busyRefusal, deviceById, deviceMenu, isUp, launcherName, tabKeyFor } from "../views/_workbench/devicesModel.mjs";
import { DEFAULT_PLATFORMS, ENABLED_KEY, PLATFORMS, PLATFORMS_KEY } from "../views/_settings/mobileDevelopmentSettingsModel.mjs";
import { settingsSearch } from "../views/_settings/settingsLink.mjs";
import { useDevices } from "./devicesStore";
import { boolOf, choiceOf } from "./settingsModel.mjs";
import { mobileDevelopmentRunSession, mobileDevelopmentRunSessions } from "./terminalsModel.mjs";
import { useDeviceActs } from "./useDeviceActs";
import { useResolvedSettings } from "./useResolvedSettings";
import { openTerminalIn, useTerminals, writeToTerminalTab } from "./useTerminals";
import { t } from "../i18n/l10n.mjs";

export function DeviceLauncher({
  wid,
  label,
  openDevices,
  onOpenDevice,
  disabledReason,
  className,
  wordClassName,
}: {
  wid: string;
  label?: string | null;
  /** The keys of the device documents open in this root (`devicesModel.deviceKey`). */
  openDevices: readonly string[];
  /** Open (or show) a device's document beside the code, by its tab's key. */
  onOpenDevice: (key: string) => void;
  disabledReason?: string | null;
  className?: string;
  /** Classes for the word beside the glyph — `TerminalLauncher`'s, for a host that folds to glyphs. */
  wordClassName?: string;
}) {
  const toast = useToast();
  const actOn = useDeviceActs();
  const { resolved } = useResolvedSettings(null);
  const enabled = boolOf(resolved, ENABLED_KEY, false);
  const platforms = choiceOf(resolved, PLATFORMS_KEY, PLATFORMS, DEFAULT_PLATFORMS);
  // A read that failed keeps the last answer (`useAsync`): the button does
  // not leave the header because the node was away for a moment.
  const flutter = useAsync<boolean | null>((s) => (enabled ? api.workstreamMobileDevelopment(wid, s).then((r) => r.flutter) : Promise.resolve(null)), [wid, enabled]);
  const { devices, problems, refused, error, busy } = useDevices(enabled);
  const { sessions } = useTerminals();
  useEngineEvents((e) => {
    if (e.payload.type === "file_changed" && e.payload.id === wid && e.payload.path.endsWith("pubspec.yaml")) flutter.reload();
  });
  const running = mobileDevelopmentRunSessions(sessions, wid).map((s) => s.mobileDevelopment?.device ?? "").filter(Boolean);
  const menu = deviceMenu({ platforms, devices, problems, failed: refused === "failed" ? error : null, tabs: openDevices, running, busy, held: disabledReason ?? null });

  const act = async (item: string) => {
    const [verb, id] = item.includes(":") ? [item.slice(0, item.indexOf(":")), item.slice(item.indexOf(":") + 1)] : [item, ""];
    const device = id ? deviceById(devices, id) : null;
    if (verb === "check") {
      navigate({ name: "settings" }, settingsSearch("mobile-development"));
      return;
    }
    if (!device) return;
    if (verb === "run") {
      openTerminalIn({ scope: "workstream", id: wid, label: device.name, mobileDevelopment: { device: device.id } });
      onOpenDevice(tabKeyFor(openDevices, device));
    } else if (verb === "view") {
      onOpenDevice(tabKeyFor(openDevices, device));
    } else if (verb === "stop") {
      const run = mobileDevelopmentRunSession(sessions, wid, device.id);
      if (run) await writeToTerminalTab(run.key, "q").catch((e: unknown) => toast.error(sayFailure("devices", t("shell-device-launcher-could-not-stop"), e)));
    } else if (verb === "booting") {
      // Pressed again while it comes up: said, not asked of the node twice.
      toast.info(busyRefusal(device.name, "boot"));
    } else if (verb === "boot" || verb === "shutdown") {
      const after = await actOn(device, verb);
      // The device a boot answered — an emulator's id is another once it is up.
      if (after && verb === "boot") onOpenDevice(tabKeyFor(openDevices, after));
    }
  };

  if (!enabled || flutter.data !== true) return null;
  const items: MenuItem[] = menu.items.map((item) => ({
    label: item.label,
    hint: item.hint,
    icon: (ICON as Record<string, typeof ICON.device>)[item.icon],
    disabled: item.disabled,
    separatorBefore: item.separatorBefore,
    danger: item.danger,
    typeahead: item.typeahead,
    onSelect: () => void act(item.id),
  }));
  const upCount = devices.filter(isUp).length;
  // A device on its way up holds the main click without taking the focus
  // from it: the button stays where the keyboard is, and a press is answered.
  const waiting = menu.main.id.startsWith("booting:");
  return (
    <span className={cn("inline-flex items-center", className)}>
      <Tooltip label={menu.main.hint}>
        <button
          type="button"
          disabled={menu.main.disabled && !waiting}
          aria-disabled={waiting || undefined}
          onClick={() => void act(menu.main.id)}
          aria-label={launcherName({ main: menu.main.label, up: upCount, root: label ?? null })}
          className={cn(
            "anim inline-flex h-7 items-center gap-1.5 rounded-l-control border border-r-0 border-border px-2 text-xs text-text-dim disabled:opacity-45",
            waiting ? "opacity-45" : "hover:bg-surface-2 hover:text-text",
          )}
        >
          <ICON.simulator size={12} aria-hidden />
          <span className={wordClassName}>{t("shell-device-launcher-devices")}</span>
          {upCount > 0 && <span className="tnum text-text">{upCount}</span>}
        </button>
      </Tooltip>
      <Menu
        label={t("shell-device-launcher-run-device-boot-one-check-setup")}
        items={items}
        trigger={
          <span className="anim inline-flex h-7 items-center rounded-r-control border border-border px-1 text-text-dim hover:bg-surface-2 hover:text-text">
            <ICON.expanded size={12} aria-hidden />
          </span>
        }
      />
    </span>
  );
}
