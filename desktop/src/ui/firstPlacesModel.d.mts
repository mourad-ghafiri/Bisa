/** Types for `firstPlacesModel.mjs`. */
import type { Placement } from "./dockModel.mjs";

export type FirstPlaceId = "notes" | "draw" | "pet";
export const FIRST_GAP: number;
export const FIRST_ROW: readonly { readonly id: FirstPlaceId; readonly width: number }[];
export const FIRST_PLACES: Readonly<Record<FirstPlaceId, Placement>>;
export const BOTTOM_RIGHT_REACH: number;
