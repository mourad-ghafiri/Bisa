export type ConnectorMarkShape = { kind: "glyph"; key: string; hex: string; path: string } | { kind: "letters"; letters: string };

export type MarkSide = "light" | "dark";

export declare const LETTERED_SLUGS: readonly string[];
export declare const MARK_GROUNDS: Readonly<Record<MarkSide, Readonly<{ darkest: number; lightest: number }>>>;
export declare const MARK_CONTRAST: number;
export declare const TWO_LETTERS_FROM: number;

export declare function catalogSlugOf(origin: unknown): string | null;
export declare function glyphOf(slug: string): string | null;
export declare function lettersOf(name: string | null | undefined): string;
export declare function tileOf(letters: string, size: number): { letters: string; fontSize: number };
export declare function markOf(origin: unknown, name: string | null | undefined): ConnectorMarkShape;
export declare function inkFor(hex: string | null | undefined, side: MarkSide): string | null;
