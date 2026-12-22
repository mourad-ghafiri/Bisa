/** Types for `trayClearModel.mjs`, plain JavaScript so `node --test` reads it. */

/** A tray's rows, by kind. */
export type TrayKind = "annotations" | "captures";

export declare const TRAY_UNDO: string;
export declare const KEPT_NOTE: string;
export declare function clearedWords(kind: TrayKind, count: number): string;
export declare function waitingInIdeWords(count: number): string | null;
