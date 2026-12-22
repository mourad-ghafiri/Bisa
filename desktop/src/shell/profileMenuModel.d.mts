export type ProfileItem = "identity" | "settings" | "update" | "about";
export declare const PROFILE_ITEMS: readonly ProfileItem[];
/** The entries offered: only Identity waits for the workspace. */
export declare function profileItems(ready: boolean): ProfileItem[];
