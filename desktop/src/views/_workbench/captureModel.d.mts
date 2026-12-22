/** Types for `captureModel.mjs`, plain JavaScript so `node --test` reads it (ide/19). */

import type { AttachmentRef, ContextRef, Mark } from "../../types";
import type { TrayAsk } from "./editorAgentModel.mjs";

/** A rectangle in device pixels — the wire's own shape (`ContextRef::Capture.mark`). */
export type { Mark } from "../../types";
/** What a tray of captures asks for: the app changed, or the screen reviewed as it is. */
export type CaptureMode = "change" | "review";
export interface Capture {
  id: number;
  mark: Mark | null;
  note: string;
  shot: AttachmentRef;
  /** The picture's named copy on this machine — what a harness in a terminal opens; empty when none was said. */
  path: string;
  label: string;
  width: number | null;
  height: number | null;
}
export interface CaptureDraft {
  seq: number;
  captures: readonly Capture[];
  message: string;
  /** Absent reads as a change (`modeOf`). */
  mode?: CaptureMode;
}
export declare const UI_UX_DESIGNER: string;
export declare const CAPTURE_MODES: readonly CaptureMode[];
export declare const EMPTY_CAPTURE_DRAFT: CaptureDraft;
export declare function modeOf(draft: CaptureDraft | null | undefined): CaptureMode;
export declare function setCaptureMode(draft: CaptureDraft, mode: string): CaptureDraft;
export declare function clearedDraft(draft: CaptureDraft): CaptureDraft;
export declare function markWandName(count: number): string;
export declare function addCapture(
  draft: CaptureDraft,
  taken: { shot: AttachmentRef; path: string; mark: Mark | null; label: string; width?: number | null; height?: number | null },
  note: string,
): CaptureDraft;
export declare function beginRefusal(facts: { up: boolean; taking: boolean; pending: boolean }): "down" | "taking" | "pending" | null;
export declare function removeCapture(draft: CaptureDraft, id: number): CaptureDraft;
export declare function setCaptureMessage(draft: CaptureDraft, message: string): CaptureDraft;
export declare function markWords(mark: Mark | null): string;
export declare function captureLabel(n: number, c: Capture): string;
export declare function captureChip(device: string, label: string, shot: AttachmentRef, mark: Mark | null, note: string): ContextRef;
export declare function captureChips(device: string, label: string, captures: readonly Capture[]): ContextRef[];
export declare function capturesTarget(count: number, label: string): string;
export declare function capturesContent(words: string, count: number): string;
export declare function markBox(
  mark: Mark | null | undefined,
  natural: { width: number; height: number } | null | undefined,
): { left: number; top: number; width: number; height: number } | null;
export declare function modeLabel(mode: string): string;
export declare function captureQuestion(mode: string): { label: string; placeholder: string };
export declare function captureEmptyWords(mode: string): string;
export declare function captureRequest(mode: string, words: string, count: number, label: string): string;
export declare function captureAsk(input: { mode: string; message: string; count: number; label: string; noun: string }): TrayAsk;
export declare function capturesKey(scope: string, deviceId: string): string;
export declare function pendingKey(scope: string, deviceId: string): string;
