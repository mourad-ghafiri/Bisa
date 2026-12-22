/** Types for `devicesModel.mjs`, plain JavaScript so `node --test` reads it (ide/19). */

import type { DeviceKind, DeviceState, MobileDevelopmentProblem, MobileDevice } from "../../types";
import type { DeviceVerb } from "../../shell/devicesStoreModel.mjs";

export declare function deviceById(devices: readonly MobileDevice[], id: string): MobileDevice | null;
export declare function deviceKey(device: MobileDevice): string;
export declare function deviceForTab(devices: readonly MobileDevice[], key: string): MobileDevice | null;
export declare function tabKeyFor(tabs: readonly string[], device: MobileDevice): string;
export declare function isUp(device: MobileDevice): boolean;
export declare function isBootable(device: MobileDevice): boolean;
export declare function platformAllows(platforms: string, platform: string): boolean;
export declare function deviceIcon(device: MobileDevice): "device" | "simulator";
export declare function kindWord(kind: DeviceKind): string;
export declare function stateWord(state: DeviceState): string;
export declare function busyWord(verb: DeviceVerb): string;
export declare function deviceFacts(device: MobileDevice): string;
export declare function deviceTitle(device: MobileDevice): string;
export declare function deviceNote(device: MobileDevice): string | null;
export declare function deviceStanding(device: MobileDevice, facts: { running: boolean; busy?: DeviceVerb | null }): string;
export declare function problemLine(problem: MobileDevelopmentProblem): string;
export declare function actDoneWords(verb: DeviceVerb, name: string): string | null;
export declare function actFailedWords(verb: DeviceVerb, name: string): string;
export declare function busyRefusal(name: string, verb: DeviceVerb): string;

export interface DeviceMenuItem {
  id: string;
  label: string;
  /** A second line: what the label does not say, or why the item is held. */
  hint?: string;
  icon: string;
  disabled?: boolean;
  danger?: boolean;
  separatorBefore?: boolean;
  /** What type-ahead matches: a device row's device, by name. */
  typeahead?: string;
}
export interface DeviceMenu {
  main: DeviceMenuItem & { hint: string };
  items: DeviceMenuItem[];
}
export declare function deviceMenu(facts: {
  platforms: string;
  devices: readonly MobileDevice[];
  problems?: readonly MobileDevelopmentProblem[];
  /** Why the list could not be read, or `null`. */
  failed?: string | null;
  /** The device tabs open here, by key. */
  tabs: readonly string[];
  /** The device ids with a run terminal live. */
  running: readonly string[];
  /** The act under way per device id. */
  busy?: Readonly<Record<string, DeviceVerb>>;
  /** Why nothing can be run or booted here, or `null`. */
  held?: string | null;
}): DeviceMenu;
export declare function launcherName(facts: { main: string; up: number; root?: string | null }): string;
