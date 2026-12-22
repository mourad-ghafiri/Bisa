/** Types for `workflowCardModel.mjs`. */
import type { WorkflowRow } from "../../types";
import type { WorkflowVerbs } from "./workflowVerbs.mjs";

export type CardTone = "quiet" | "accent" | "danger" | "ok";
export interface CardStatus {
  tone: CardTone;
  /** A name in `ICON`. */
  icon: string;
  words: string;
  /** A run of it goes — in the workspace, or a goal's: the dot pulses. */
  live: boolean;
}
/** The mark beside the state line while it listens: *On*, or *Paused*. */
export interface OnMark {
  words: string;
  tone: "ok" | "warn";
}
export type CardMenuId = "open" | "run" | "turn_on" | "turn_off" | "restart" | "stop" | "delete";
export interface CardMenuItem {
  id: CardMenuId;
  label: string;
  danger?: boolean;
  separatorBefore?: boolean;
}
export declare function cardStatus(row: WorkflowRow): CardStatus;
export declare function onMark(row: WorkflowRow | null | undefined): OnMark | null;
/** The catalog's templates by slug, for a card to say where it came from by name. */
export declare function templateNames(entries: readonly { slug: string; name: string }[] | null | undefined): Map<string, string>;
/** Who uses the workflow, by kind — or `null` when nothing does. */
export declare function usedWords(usedBy: readonly { kind: string }[] | null | undefined): string | null;
export declare function cardMeta(row: WorkflowRow, names?: ReadonlyMap<string, string>): string[];
export declare function cardMenu(verbs: WorkflowVerbs): CardMenuItem[];
