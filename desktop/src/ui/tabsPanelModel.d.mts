/** A tab's id, from its panel's. */
export declare function tabId(panel: string, id: string): string;
/** What the caller's panel element wears: its id, its role, and the tab that names it. */
export declare function tabPanelProps(panel: string, active: string): { id: string; role: "tabpanel"; "aria-labelledby": string };
