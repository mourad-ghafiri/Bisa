/** The unit a setting's key names in its last word (`…delay_ms` → `ms`), or null. */
export declare function settingUnit(key: string): "ms" | "secs" | "hours" | "days" | "lines" | "tokens" | null;

/** The words beside a number setting's box — its unit, then the range it is held to — or null. */
export declare function settingMeasure(def: { key: string; kind: { type: string; min?: number; max?: number } }): string | null;
