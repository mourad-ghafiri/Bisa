import type { AgentDef, ContextRef } from "../../types";

export interface ToolbarAnchors {
  start: { top: number; left: number } | null;
  end: { bottom: number; left: number } | null;
}

export declare const GENERAL_AGENT: string;
export declare function rangeLabel(path: string, start: number, end: number): string;
export declare function editContent(instruction: string, target: string): string;
export declare function askContent(question: string, target: string): string;
export declare function messageBody(input: {
  mode: "ask" | "edit";
  agentId: string;
  text: string;
  target: string;
  chips: readonly ContextRef[];
}): { content: string; mentions: string[]; context: ContextRef[] };
export declare function toolbarPlacement(input: {
  anchors: ToolbarAnchors;
  box: { width: number; height: number };
  bar: { width: number; height: number };
}): { top: number; left: number; above: boolean } | null;
export declare function agentChoices(
  agents: readonly AgentDef[],
  remembered: string | null | undefined,
  fallback: { id: string; name: string } | null,
): AgentDef[];
/** The wanted agent when it is among the choices, else the first choice, else null. */
export declare function chosenAgent<T extends { id: string }>(choices: readonly T[], wanted: string | null | undefined): T | null;
export declare function sentWords(mode: "ask" | "edit", agentName: string): string;
/** The pick, else the preferred agent when a workstream can address it, else the default. */
export declare function leadAgent(
  agents: readonly AgentDef[] | null | undefined,
  wanted: string | null | undefined,
  preferred: string | null | undefined,
  defaultId: string,
): string;

/**
 * What a tray's Send asks an agent for (ide/18, ide/19), as one value the
 * tray posts and says: an annotated page's edit (`editAsk`), a device
 * capture's change or review (`captureModel.mjs captureAsk`).
 */
export interface TrayAsk {
  /** The kind of request — a person's pick of an agent is kept per kind. */
  kind: string;
  /** The message posted to the agent, with the tray's chips. */
  body: (agentId: string, chips: readonly ContextRef[]) => { content: string; mentions: string[]; context: ContextRef[] };
  /** The Send tooltip, naming the agent. */
  hint: (agentName: string) => string;
  /** The toast once the message is away. */
  sent: (agentName: string) => string;
  /** The agent the request leads with while the person picked none — when a workstream can address it. */
  prefers: string | null;
}
export declare function editAsk(input: { content: string; target: string; about: string; noun: string }): TrayAsk;
