/** One field of a record, as a line. */
export interface OutputLine {
  label: string;
  value: string;
}

/** A step's output as the row draws it: text, or a record's lines with the raw record behind them. */
export type OutputView = { text: string; lines: OutputLine[]; raw: null } | { text: null; lines: OutputLine[]; raw: string };

/** The output as the row draws it, or `null` when the step produced none. */
export declare function outputView(output: unknown): OutputView | null;
