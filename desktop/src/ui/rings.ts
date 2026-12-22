/**
 * The three rings the kit draws, named once so a cursor, a focus and a focused
 * pane never drift into four opacities of the same accent (ide/03).
 */

/** Keyboard focus, visible only when the keyboard put it there — the app's one focus ring. */
export const FOCUS_RING = "outline-none focus-visible:ring-1 focus-visible:ring-accent";
/**
 * The row the keyboard is on, in a tree or a list with a roving cursor —
 * drawn only while the list itself holds the focus (`in-focus`: the tree's
 * root is the focused element, its rows are `aria-activedescendant`s): a
 * neutral ring after a click, the whole accent when the keyboard brought the
 * focus in. The accent at half strength, worn whether or not the list had the
 * focus, was under 3:1 on every light ground and a second "you are here".
 */
export const CURSOR_RING = "in-focus:ring-1 in-focus:ring-inset in-focus:ring-text/25 in-focus-visible:ring-accent";
/** The pane that has focus among several. */
export const PANE_RING = "ring-1 ring-inset ring-accent/30";
