/** Types for `unsavedModel.mjs`. */

/** The set of forms holding unsaved edits, with `id` marked dirty or clean. */
export declare function markForm(forms: ReadonlySet<string>, id: string, dirty: boolean): ReadonlySet<string>;
/** The Settings panel an address opens, or null when the address is another screen's. */
export declare function panelOfAddress(hash: string): string | null;
/** Whether going from panel `from` to `to` — another panel, or out of Settings (`null`) — asks first. */
export declare function leaveAsks(forms: ReadonlySet<string>, from: string, to: string | null): boolean;
