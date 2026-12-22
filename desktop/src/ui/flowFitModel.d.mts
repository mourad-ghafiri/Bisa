/** Types for `flowFitModel.mjs`, plain JavaScript so `node --test` reads it. */

/** A node's box on the canvas, in the picture's own units. */
export interface FitRect {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface FitBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface FitPane {
  width: number;
  height: number;
}
/** `whole` asks for the library's own fit; otherwise the viewport to set. */
export type OpeningView = { whole: true } | { whole: false; x: number; y: number; zoom: number };

export declare const OPEN_FLOOR: number;
export declare const OPEN_CEILING: number;
export declare const FIT_PADDING: number;
export declare const OPEN_MARGIN: number;
export declare function boundsOf(rects: readonly FitBox[] | null | undefined): FitBox | null;
export declare function wholeZoom(bounds: FitBox | null | undefined, pane: FitPane | null | undefined): number | null;
export declare function readingStart<R extends FitBox>(rects: readonly R[] | null | undefined): R | null;
export declare function openingView(input?: { rects?: readonly FitRect[] | null; pane?: FitPane | null; openOn?: string | null }): OpeningView;
