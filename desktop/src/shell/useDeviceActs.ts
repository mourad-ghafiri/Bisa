/**
 * Boot a device, shut it down or bring its window forward, and say what
 * happened (ide/19) — the one way the Devices button, a device document and
 * Settings do it, so the three say the same words: what was done, what
 * failed and the node's reason, or — for a second press — what is already
 * under way on that device. The act itself is `devicesStore.runOnDevice`'s,
 * which holds one act per device across every surface.
 */

import type { MobileDevice } from "../types";
import { sayFailure, useToast } from "../ui";
import { actDoneWords, actFailedWords, busyRefusal } from "../views/_workbench/devicesModel.mjs";
import { DeviceBusyError, runOnDevice } from "./devicesStore";
import type { DeviceVerb } from "./devicesStore";

/** Answers the device it became, or `null` when the act did not happen — already said. */
export type DeviceAct = (device: Pick<MobileDevice, "id" | "name">, verb: DeviceVerb) => Promise<MobileDevice | null>;

export function useDeviceActs(): DeviceAct {
  const toast = useToast();
  return async (device, verb) => {
    try {
      const after = await runOnDevice(device.id, verb);
      const done = actDoneWords(verb, after.name);
      if (done) toast.ok(done);
      return after;
    } catch (e) {
      if (e instanceof DeviceBusyError) toast.info(busyRefusal(device.name, e.verb));
      else toast.error(sayFailure("devices", actFailedWords(verb, device.name), e));
      return null;
    }
  };
}
