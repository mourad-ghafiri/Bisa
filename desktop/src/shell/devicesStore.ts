/**
 * The devices this machine can reach (ide/19), read from the node once and
 * again on every `mobile_development_changed` frame — one list every surface shares:
 * the Devices button, a device document's strip tab and bar, Settings. The
 * node lists them (`GET /mobile-development/devices`) and filters by the platforms that
 * are on; the rules — the list is followed while someone reads it, a read
 * asked during a read is read again, a refusal is not a list, one device
 * takes one act at a time — are `devicesStoreModel.mjs`'s. This file hands
 * that store the node's doors and the bus, and is the one door a surface
 * boots a device, shuts it down or shows its window through.
 */

import { useEffect, useSyncExternalStore } from "react";
import { ApiError, api } from "../api";
import { subscribe as subscribeBus } from "../bus";
import { useReloadOnReconnect } from "../ui/useReloadOnReconnect";
import type { MobileDevice } from "../types";
import { failureReason } from "../ui/failure";
import { createDevicesStore } from "./devicesStoreModel.mjs";
import type { DeviceVerb, DevicesState } from "./devicesStoreModel.mjs";

export type { DeviceVerb, DevicesState } from "./devicesStoreModel.mjs";
export { DeviceBusyError } from "./devicesStoreModel.mjs";

const store = createDevicesStore({
  list: () => api.mobileDevelopmentDevices(),
  act: (verb, id) => (verb === "boot" ? api.mobileDevelopmentDeviceBoot(id) : verb === "shutdown" ? api.mobileDevelopmentDeviceShutdown(id) : api.mobileDevelopmentDeviceShow(id)),
  words: (e) => failureReason("devices", "the devices could not be listed", e), // for the log
  // The list's one 409: the switch. A platform that is off is not asked at all.
  off: (e) => e instanceof ApiError && e.status === 409,
  // A device booted by an agent, a platform turned off, a setting written —
  // each is a `mobile_development_changed` frame, and every surface draws one list.
  follow: (changed) =>
    subscribeBus({ stream: "engine" }, (f) => {
      if (f.stream === "engine" && f.payload.payload.type === "mobile_development_changed") changed();
    }),
});

/** Read the list again — one request at a time, and never an answer taken before the ask. */
export function refreshDevices(): Promise<void> {
  return store.refresh();
}

/**
 * Boot a device, shut it down or bring its window forward — the one door,
 * so a device is busy on every surface at once. Answers the device it
 * became (an emulator's id changes when it boots), after the list was read;
 * rejects with `DeviceBusyError` while another act is under way on it.
 */
export function runOnDevice(id: string, verb: DeviceVerb): Promise<MobileDevice> {
  return store.run(id, verb);
}

/**
 * The devices, as a subscription. `load` says whether this surface wants
 * the list read at all — a strip with no device tab asks the node nothing.
 * A surface that starts reading follows the bus with the others, and asks
 * when it is the first in, when nothing has answered yet, and again after a
 * refusal: the switch may have been turned on since (`store.attach`).
 */
export function useDevices(load = true): DevicesState {
  const snapshot = useSyncExternalStore(store.subscribe, store.get, store.get);
  useEffect(() => (load ? store.attach() : undefined), [load]);
  // What a restarted node forgot, and what moved while it was away, reaches
  // the list by no frame: every surface that reads the devices reads again.
  useReloadOnReconnect(() => {
    if (load) void refreshDevices();
  });
  return snapshot;
}
