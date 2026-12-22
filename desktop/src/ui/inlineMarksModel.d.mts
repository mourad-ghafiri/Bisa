/** One run of a sentence: plain words, or words under one of the three marks. */
export interface MarkedPart {
  kind: "text" | "code" | "em" | "strong";
  text: string;
}

/** A catalog sentence's marks, read: backticks hold code, hugging stars stress, a pair of pairs is strong. */
export declare function inlineMarks(text: string | null | undefined): MarkedPart[];
