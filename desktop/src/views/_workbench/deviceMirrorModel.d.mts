/** Types for `deviceMirrorModel.mjs`, plain JavaScript so `node --test` reads it (ide/19). */

import type { DeviceKind, Mark } from "../../types";
import type { DeviceVerb } from "../../shell/devicesStoreModel.mjs";

export declare const FRAME_MS: number;
export declare const ERROR_MS: number;
export declare const MAX_ERRORS: number;

export interface MirrorBox {
  clientWidth: number;
  clientHeight: number;
  naturalWidth: number;
  naturalHeight: number;
}
export interface Cadence {
  poll: boolean;
  every: number;
  /** Why what is on screen is not the device's screen right now, or `null` while frames arrive. */
  reason: string | null;
  /** The device stopped answering — the one pause a person ends by asking again. */
  stopped: boolean;
}
export interface MirrorStatus {
  words: string;
  tone: "warn" | "quiet";
  /** Whether the strip writes the words, or they are only read out. */
  drawn: boolean;
}

export declare function mirrorCadence(facts: { up: boolean; awake: boolean; errors: number }): Cadence;
export declare function mirrorStatus(facts: { cadence: Pick<Cadence, "reason" | "stopped">; taking: boolean; inspecting: boolean; pending: boolean; hinted?: boolean; touched?: boolean }): MirrorStatus | null;
/** The two pictures a mirror swaps between: `held[front]` is the last frame that arrived. */
export interface MirrorPictures {
  readonly front: 0 | 1;
  readonly held: readonly [string | null, string | null];
}
export declare const NO_PICTURES: MirrorPictures;
export declare function shownPicture(pictures: MirrorPictures): string | null;
export declare function pictureSources(pictures: MirrorPictures, asked: string | null): [string | null, string | null];
export declare function frameArrived(pictures: MirrorPictures, slot: 0 | 1, frame: string): MirrorPictures;
export declare function drawnRect(box: MirrorBox): { left: number; top: number; width: number; height: number; scale: number } | null;
export declare function markFromDrag(start: { x: number; y: number }, end: { x: number; y: number }, box: MirrorBox): Mark | null;
export declare function markCss(mark: Mark, box: MirrorBox): { left: number; top: number; width: number; height: number } | null;
export declare function bootDoorWords(device: { name: string; kind: DeviceKind; state: string }, busy?: DeviceVerb | null): { title: string; hint: string; verb: string | null; waiting: boolean };
