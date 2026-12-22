/** Types for `floatingPanelModel.mjs`. */
export const NARROW_WINDOW: number;
export function openingWidth(base: number, min: number, viewport: number): number;
/** Where the focus stands: on nothing, in a dialog or a menu laid over the page, or on something else. */
export type Held = "nowhere" | "layer" | "elsewhere";
export const WAIT_LOOKS: number;
export function panelFocus(at: { was: boolean | null; now: boolean; within: boolean; held: Held }): "in" | "back" | "wait" | null;
export function panelFocusWait(held: Held, looks: number): "go" | "wait" | "drop";
export function panelEscape(at: { taken: boolean; maximized: boolean; inDocument: boolean }): "restore" | "close" | null;
