export type HeldAsItLeaves = "nowhere" | "around" | "elsewhere";
export function givesFocusBack(at: { connected: boolean; held: HeldAsItLeaves }): boolean;
