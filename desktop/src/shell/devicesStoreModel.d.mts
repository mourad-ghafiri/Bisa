/** Types for `devicesStoreModel.mjs`, plain JavaScript so `node --test` reads it (ide/19). */

import type { MobileDevelopmentProblem, MobileDevice } from "../types";

export type DeviceVerb = "boot" | "shutdown" | "show";

export interface DevicesState {
  readonly devices: readonly MobileDevice[];
  /** The platforms whose tool could not be asked, each with its sentence. */
  readonly problems: readonly MobileDevelopmentProblem[];
  /** A list was answered — what is shown is the node's. */
  readonly read: boolean;
  /** The node has answered once, with a list or a refusal. */
  readonly settled: boolean;
  /** A read is out. */
  readonly reading: boolean;
  /** The last answer was a refusal: mobile development is off, or the read failed. */
  readonly refused: "off" | "failed" | null;
  /** The refusal's reason, for a person. */
  readonly error: string | null;
  /** The act under way per device id. */
  readonly busy: Readonly<Record<string, DeviceVerb>>;
}

export declare const EMPTY_DEVICES: DevicesState;

export declare class DeviceBusyError extends Error {
  constructor(id: string, verb: DeviceVerb);
  readonly id: string;
  /** The act under way. */
  readonly verb: DeviceVerb;
}

export declare function wantsRead(state: DevicesState): boolean;

export interface DevicesStore {
  get(): DevicesState;
  subscribe(listener: () => void): () => void;
  refresh(): Promise<void>;
  run(id: string, verb: DeviceVerb): Promise<MobileDevice>;
  /** A surface starts reading the list; answers the door it leaves by. */
  attach(): () => void;
}

export declare function createDevicesStore(doors: {
  list: () => Promise<{ devices: MobileDevice[]; problems?: MobileDevelopmentProblem[] | null }>;
  act: (verb: DeviceVerb, id: string) => Promise<MobileDevice>;
  words: (error: unknown) => string;
  off: (error: unknown) => boolean;
  /** Listen for a change to the devices; answers the door it stops by. */
  follow?: (changed: () => void) => () => void;
}): DevicesStore;
