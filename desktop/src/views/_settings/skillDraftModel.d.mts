/** A required field of a skill's draft. */
export type SkillField = "name" | "id" | "description" | "markdown";

/** The required fields still blank, in the form's order; spaces are blank. */
export declare function skillMissing(draft: { id: string; name: string; description: string; markdown: string }): SkillField[];

/** Enough to send: nothing required is blank. */
export declare function skillDraftReady(draft: { id: string; name: string; description: string; markdown: string }): boolean;
