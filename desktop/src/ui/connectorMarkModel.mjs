/**
 * Which mark a connector wears (`ConnectorMark.tsx`): its platform's own
 * glyph, or its letters. Plain `.mjs`, so `node --test` reads it.
 *
 * Three rules, each one a function here:
 *
 * - **A mark belongs to the catalog's definition, not to an id.** Only a
 *   connector installed from the catalog can wear a glyph, and it is found
 *   by the slug its origin names. A connector a person wrote wears letters
 *   whatever it is called — an id is theirs to choose, a built-in's slug
 *   included, and a brand's mark on a definition that is not the catalog's
 *   would say something untrue about where its requests go.
 * - **A brand the icon set does not carry is lettered, by name**
 *   (`LETTERED_SLUGS`). No logo is drawn here and none is taken from another
 *   source; `connectorMarkModel.test.mjs` holds every built-in to one list
 *   or the other, so a new one cannot ship undecided.
 * - **A glyph wears its brand's colour only where that can be seen**
 *   (`inkFor`): a colour that would vanish into the theme's ground — a
 *   near-black on a dark side, a pale yellow on a light one — is given up
 *   for the text colour around the mark. The colour itself is never
 *   shifted: it is the brand's, or it is not used.
 */

import { CONNECTOR_MARK_PATHS } from "./connectorMarkPaths.mjs";

/**
 * The built-ins whose slug is not the icon set's: each wears the brand it
 * calls. n8n's two doors — its API and its Webhook node — are both n8n.
 */
const GLYPH_OF_SLUG = Object.freeze({
  "facebook-pages": "facebook",
  "google-calendar": "googlecalendar",
  "google-docs": "googledocs",
  "google-drive": "googledrive",
  "google-sheets": "googlesheets",
  "google-tasks": "googletasks",
  "n8n-webhook": "n8n",
});

/**
 * The built-ins the icon set has no glyph for (Simple Icons, at the version
 * `connectorMarkPaths.mjs` names): they wear their letters.
 */
export const LETTERED_SLUGS = Object.freeze(["microsoft-teams", "monday", "onedrive", "outlook-calendar", "outlook-mail", "pipedrive", "sendgrid", "slack", "twilio"]);

const own = (record, key) => Object.prototype.hasOwnProperty.call(record, key);

/**
 * The catalog slug a connector was installed from, or `null` for one a
 * person wrote (`"local"`) and for anything that is not an origin.
 * @param {unknown} origin a `ConnectorRow`'s `origin`
 * @returns {string | null}
 */
export function catalogSlugOf(origin) {
  const slug = origin !== null && typeof origin === "object" ? origin.catalog?.slug : null;
  return typeof slug === "string" ? slug : null;
}

/**
 * The glyph a built-in's slug wears — a key of `CONNECTOR_MARK_PATHS` — or
 * `null` when it has none.
 * @param {string} slug
 * @returns {string | null}
 */
export function glyphOf(slug) {
  const key = own(GLYPH_OF_SLUG, slug) ? GLYPH_OF_SLUG[slug] : slug;
  return own(CONNECTOR_MARK_PATHS, key) ? key : null;
}

/** A word starts at a letter or a digit and runs on through dots and apostrophes: `monday.com` is one word. */
const WORD = /[\p{L}\p{N}][\p{L}\p{N}.'’]*/gu;
/** Inside a word, a capital after a small letter or a digit starts another: `OneDrive`, `SendGrid`. */
const HUMP = /(?<=[\p{Ll}\p{N}])(?=\p{Lu})/u;

/** What counts as a letter of a name: a dot or an apostrophe inside a word does not. */
const LETTER = /[\p{L}\p{N}]/u;

/**
 * A name's letters, in capitals: the first letter of its first two words, or
 * the first two letters of its only word — so every name long enough gives
 * two, a column of tiles sets in one size, and *Slack* (`SL`) is told from
 * *SendGrid* (`SG`). Empty when the name has no letter or digit.
 * @param {string | null | undefined} name
 * @returns {string}
 */
export function lettersOf(name) {
  const words = ((name ?? "").match(WORD) ?? []).flatMap((word) => word.split(HUMP));
  const picked = words.length > 1 ? words.slice(0, 2).map((word) => Array.from(word)[0]) : Array.from(words[0] ?? "").filter((ch) => LETTER.test(ch)).slice(0, 2);
  return picked.join("").toUpperCase();
}

/** From this side up a tile holds both letters; under it two would be too small to read. */
export const TWO_LETTERS_FROM = 18;
/** The smallest a tile's letter is drawn — the floor an avatar's initials keep. */
const LETTER_FLOOR = 8;

/**
 * What a tile of a given side draws: both letters from `TWO_LETTERS_FROM` up
 * and the first alone under it, at a letter size set by the side and never
 * by the count — tiles of one size read as one set.
 * @param {string} letters a name's letters (`lettersOf`)
 * @param {number} size the tile's side, in px
 * @returns {{ letters: string, fontSize: number }}
 */
export function tileOf(letters, size) {
  const both = size >= TWO_LETTERS_FROM;
  return {
    letters: both ? letters : (Array.from(letters)[0] ?? ""),
    fontSize: Math.max(LETTER_FLOOR, Math.round(size * (both ? 0.46 : 0.6))),
  };
}

/**
 * The mark a connector wears: its platform's glyph when it was installed
 * from the catalog and the set carries that brand, its letters otherwise.
 * @param {unknown} origin a `ConnectorRow`'s `origin`
 * @param {string | null | undefined} name the connector's name, for its letters
 * @returns {{ kind: "glyph", key: string, hex: string, path: string } | { kind: "letters", letters: string }}
 */
export function markOf(origin, name) {
  const slug = catalogSlugOf(origin);
  const key = slug === null ? null : glyphOf(slug);
  if (key === null) return { kind: "letters", letters: lettersOf(name) };
  const { hex, path } = CONNECTOR_MARK_PATHS[key];
  return { kind: "glyph", key, hex, path };
}

/**
 * The span of grounds a mark can stand on, per side, as WCAG relative
 * luminance: the page, a card and a raised card of every theme family, a
 * glass family laid over a white and over a black wallpaper — since what is
 * behind a translucent window is unknowable. The test reads every theme
 * file and holds each ground inside its span, and the span tight.
 */
export const MARK_GROUNDS = Object.freeze({
  light: Object.freeze({ darkest: 0.65, lightest: 1 }),
  dark: Object.freeze({ darkest: 0, lightest: 0.04 }),
});

/**
 * How far a brand's colour must stand off every ground of a side to be
 * worn, as a contrast ratio. Settled by looking at every glyph on every
 * ground: it is the floor of *can be seen*, under the 3:1 a step family's
 * ink holds — that ink is ours to set, and a brand's colour is not, so the
 * choice here is the colour as it is or none. The colours fall in two
 * groups with nothing near the line between them: the ones that vanish
 * (1.4 and under) and the ones that read (1.7 and over).
 */
export const MARK_CONTRAST = 1.6;

const HEX = /^[0-9a-f]{6}$/i;

/** WCAG relative luminance of six hex digits. */
function luminanceOf(hex) {
  const [r, g, b] = [0, 2, 4].map((at) => {
    const v = parseInt(hex.slice(at, at + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * The colour a glyph wears on one side: its brand's, as `#RRGGBB`, when
 * that stands off every ground there by `MARK_CONTRAST`; `null` — the text
 * colour around the mark — when it would not, or when the colour or the
 * side is not one.
 * @param {string | null | undefined} hex six hex digits, as the set writes a colour
 * @param {"light" | "dark"} side
 * @returns {string | null}
 */
export function inkFor(hex, side) {
  if (typeof hex !== "string" || !HEX.test(hex) || !own(MARK_GROUNDS, side)) return null;
  const { darkest, lightest } = MARK_GROUNDS[side];
  const l = luminanceOf(hex);
  // A colour inside the span has a ground it cannot be told from.
  const worst = l >= darkest && l <= lightest ? 1 : Math.min(ratio(l, darkest), ratio(l, lightest));
  return worst >= MARK_CONTRAST ? `#${hex.toUpperCase()}` : null;
}
