/** Types for `documentSaveModel.mjs`. */
export type SaveState = "gone" | "conflict" | "saving" | "failed" | "unsaved" | "saved";
export type SaveHeld = "gone" | "conflict" | "saving" | "saved";
export function saveState(s: { gone?: boolean; conflict?: boolean; error?: boolean; saving?: boolean; dirty?: boolean }): SaveState;
export function saveStateTone(state: SaveState): "danger" | "dim";
export function saveHeld(state: SaveState): SaveHeld | null;
