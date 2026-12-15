/**
 * The connector marks' rules (`connectorMarkModel.mjs`), held against what
 * they speak of: the built-in definitions on disk, the glyph data, and every
 * theme's real grounds. Run with
 * `node --test desktop/src/ui/connectorMarkModel.test.mjs`.
 *
 * - **A built-in is never undecided.** Every definition under
 *   `library/catalog/connectors/` wears a glyph or is named among the
 *   lettered ones — one or the other, and both lists name nothing else. A
 *   new built-in fails here until its mark is decided.
 * - **A glyph is one path on a 24-unit box**, with a six-digit colour.
 * - **A mark belongs to the catalog's own definition.** A person's connector
 *   wears letters whatever its id or its name says.
 * - **A brand colour is worn only where it can be seen**: at
 *   `MARK_CONTRAST` or more against every ground a theme draws on that side.
 *   Which brands lose their colour on each side is written out, so a theme
 *   edit or a new brand that moves the line is looked at, not found later.
 * - **The ink reaches the glyph.** The component hands the two inks down
 *   under the names the sheet reads, and the sheet is mounted — a renamed
 *   variable would draw every brand in the text colour and fail nothing else.
 * - **Every glyph is credited.** `NOTICES.md` names the set at the version
 *   the glyphs were read from, its licence, and each brand a glyph draws.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { composite, luminance, parseOklch } from "../theme/contrast.mjs";
import { CONNECTOR_MARK_PATHS, SIMPLE_ICONS_VERSION } from "./connectorMarkPaths.mjs";
import { LETTERED_SLUGS, MARK_CONTRAST, MARK_GROUNDS, TWO_LETTERS_FROM, catalogSlugOf, glyphOf, inkFor, lettersOf, markOf, tileOf } from "./connectorMarkModel.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const builtins = readdirSync(join(here, "../../../library/catalog/connectors"))
  .filter((f) => f.endsWith(".toml"))
  .map((f) => f.replace(/\.toml$/, ""))
  .sort();

const catalog = (slug) => ({ catalog: { slug } });

test("every built-in wears a glyph or is one of the lettered, never both, and neither list names anything else", () => {
  assert.ok(builtins.length >= 49, `only ${builtins.length} definitions were found`);
  for (const slug of builtins) {
    const glyph = glyphOf(slug);
    const lettered = LETTERED_SLUGS.includes(slug);
    assert.ok((glyph !== null) !== lettered, `${slug}: ${glyph === null ? "no mark was decided" : "a glyph and a letter at once"}`);
  }
  for (const slug of LETTERED_SLUGS) assert.ok(builtins.includes(slug), `${slug} is lettered and is no built-in`);
  const worn = new Set(builtins.map((slug) => glyphOf(slug)).filter((key) => key !== null));
  assert.deepEqual([...worn].sort(), Object.keys(CONNECTOR_MARK_PATHS).sort(), "a glyph no built-in wears, or a built-in pointing at none");
});

test("the lettered built-ins are the nine the icon set does not carry", () => {
  assert.deepEqual([...LETTERED_SLUGS].sort(), ["microsoft-teams", "monday", "onedrive", "outlook-calendar", "outlook-mail", "pipedrive", "sendgrid", "slack", "twilio"]);
});

test("a built-in whose slug is not the set's own wears the brand it calls", () => {
  assert.equal(glyphOf("github"), "github");
  assert.equal(glyphOf("google-sheets"), "googlesheets");
  assert.equal(glyphOf("facebook-pages"), "facebook");
  // Both of n8n's doors are n8n.
  assert.equal(glyphOf("n8n"), "n8n");
  assert.equal(glyphOf("n8n-webhook"), "n8n");
  assert.equal(glyphOf("slack"), null);
  assert.equal(glyphOf("acme-billing"), null);
  // A name every object carries is no slug.
  assert.equal(glyphOf("constructor"), null);
  assert.equal(glyphOf("toString"), null);
});

test("every glyph is one path on the set's box, with a six-digit colour and nothing else", () => {
  assert.match(SIMPLE_ICONS_VERSION, /^\d+\.\d+\.\d+$/);
  const entries = Object.entries(CONNECTOR_MARK_PATHS);
  assert.equal(entries.length, 39);
  for (const [key, glyph] of entries) {
    assert.match(key, /^[a-z0-9]+$/, key);
    assert.deepEqual(Object.keys(glyph).sort(), ["hex", "path"], key);
    assert.match(glyph.hex, /^[0-9A-F]{6}$/, `${key}: ${glyph.hex}`);
    // Path commands and numbers alone: no markup, no second path, nothing to run.
    assert.match(glyph.path, /^[Mm][MmZzLlHhVvCcSsQqTtAa0-9eE.,\s-]+$/, key);
  }
});

test("the origin's catalog slug is read, and anything else has none", () => {
  assert.equal(catalogSlugOf(catalog("zapier")), "zapier");
  assert.equal(catalogSlugOf("local"), null);
  assert.equal(catalogSlugOf(null), null);
  assert.equal(catalogSlugOf(undefined), null);
  assert.equal(catalogSlugOf({}), null);
  assert.equal(catalogSlugOf({ catalog: null }), null);
  assert.equal(catalogSlugOf({ catalog: { slug: 7 } }), null);
});

test("a catalog definition wears its glyph, with the brand's colour and path", () => {
  const mark = markOf(catalog("zapier"), "Zapier");
  assert.deepEqual(mark, { kind: "glyph", key: "zapier", hex: CONNECTOR_MARK_PATHS.zapier.hex, path: CONNECTOR_MARK_PATHS.zapier.path });
  assert.equal(markOf(catalog("n8n-webhook"), "n8n Webhook").key, "n8n");
});

test("a lettered built-in, a person's connector and an unknown slug wear letters", () => {
  assert.deepEqual(markOf(catalog("slack"), "Slack"), { kind: "letters", letters: "SL" });
  assert.deepEqual(markOf(catalog("outlook-mail"), "Outlook Mail"), { kind: "letters", letters: "OM" });
  // A built-in this window has never heard of: decided here, not guessed.
  assert.deepEqual(markOf(catalog("some-later-one"), "Some Later One"), { kind: "letters", letters: "SL" });
  assert.deepEqual(markOf("local", "Acme Billing"), { kind: "letters", letters: "AB" });
});

test("a person's connector never wears a brand's glyph, whatever it is called", () => {
  // The id is not asked at all: a definition written here under a built-in's slug is still theirs.
  assert.deepEqual(markOf("local", "GitHub"), { kind: "letters", letters: "GH" });
  assert.deepEqual(markOf(null, "Zapier"), { kind: "letters", letters: "ZA" });
  assert.deepEqual(markOf(undefined, "Stripe"), { kind: "letters", letters: "ST" });
});

test("letters are the first letters of the first two words, a hump starting a word", () => {
  assert.equal(lettersOf("Microsoft Teams"), "MT");
  assert.equal(lettersOf("OneDrive"), "OD");
  assert.equal(lettersOf("SendGrid"), "SG");
  assert.equal(lettersOf("Outlook Calendar"), "OC");
  assert.equal(lettersOf("acme-billing"), "AB");
  assert.equal(lettersOf("acme_billing v2"), "AB");
  assert.equal(lettersOf("  Order   desk  "), "OD");
  assert.equal(lettersOf("Three Word Name"), "TW");
  assert.equal(lettersOf("1Password"), "1P");
});

test("a name of one word wears its first two letters, so every tile of a size holds as many", () => {
  assert.equal(lettersOf("Slack"), "SL");
  assert.equal(lettersOf("Twilio"), "TW");
  assert.equal(lettersOf("Pipedrive"), "PI");
  // A dot joins — a domain is one word — and is no letter.
  assert.equal(lettersOf("monday.com"), "MO");
  assert.equal(lettersOf("a.b"), "AB");
  assert.equal(lettersOf("O'Brien"), "OB");
  assert.equal(lettersOf("n8n"), "N8");
  assert.equal(lettersOf("Écoute"), "ÉC");
  // A letter outside the basic plane is kept whole.
  assert.equal(lettersOf("𝒜cme"), "𝒜C");
  // One character is all there is.
  assert.equal(lettersOf("X"), "X");
});

test("the nine lettered built-ins are told apart by their letters", () => {
  // The first `name` of a definition is the connector's own; an operation's comes after it.
  const nameOf = (slug) => /^name = "([^"]+)"$/m.exec(readFileSync(join(here, "../../../library/catalog/connectors", `${slug}.toml`), "utf8"))[1];
  const names = builtins.filter((slug) => LETTERED_SLUGS.includes(slug)).map(nameOf);
  assert.equal(names.length, 9);
  const letters = names.map(lettersOf);
  assert.deepEqual([...letters].sort(), ["MO", "MT", "OC", "OD", "OM", "PI", "SG", "SL", "TW"]);
  assert.equal(new Set(letters).size, letters.length, "no two wear the same");
});

test("a tile holds both letters from 18px up and the first alone under that, in one letter size per side", () => {
  assert.equal(TWO_LETTERS_FROM, 18);
  assert.deepEqual(tileOf("MT", 18), { letters: "MT", fontSize: 8 });
  assert.deepEqual(tileOf("MT", 20), { letters: "MT", fontSize: 9 });
  assert.deepEqual(tileOf("MT", 16), { letters: "M", fontSize: 10 });
  assert.deepEqual(tileOf("MT", 14), { letters: "M", fontSize: 8 });
  // Never under the floor an avatar's initials keep.
  assert.deepEqual(tileOf("MT", 12), { letters: "M", fontSize: 8 });
  // The size is the side's, not the count's: a one-letter name sets as its neighbours do.
  assert.deepEqual(tileOf("X", 18), { letters: "X", fontSize: 8 });
  assert.deepEqual(tileOf("X", 14), { letters: "X", fontSize: 8 });
  // A letter outside the basic plane is one letter.
  assert.deepEqual(tileOf("𝒜C", 14), { letters: "𝒜", fontSize: 8 });
  assert.deepEqual(tileOf("", 18), { letters: "", fontSize: 8 });
});

test("a name with no letter or digit has no letters", () => {
  assert.equal(lettersOf(""), "");
  assert.equal(lettersOf("   "), "");
  assert.equal(lettersOf("—"), "");
  assert.equal(lettersOf(null), "");
  assert.equal(lettersOf(undefined), "");
  assert.deepEqual(markOf("local", ""), { kind: "letters", letters: "" });
});

test("a brand colour is kept where it reads and given up where it vanishes", () => {
  // GitHub's near-black: there on a light ground, gone on a dark one.
  assert.equal(inkFor("181717", "light"), "#181717");
  assert.equal(inkFor("181717", "dark"), null);
  // Mailchimp's yellow: the other way round.
  assert.equal(inkFor("FFE01B", "light"), null);
  assert.equal(inkFor("FFE01B", "dark"), "#FFE01B");
  // A colour in the middle is worn on both sides.
  assert.equal(inkFor("635BFF", "light"), "#635BFF");
  assert.equal(inkFor("635BFF", "dark"), "#635BFF");
  assert.equal(inkFor("FF4F00", "light"), "#FF4F00");
  assert.equal(inkFor("FF4F00", "dark"), "#FF4F00");
  // Pure black and pure white, the two ends.
  assert.equal(inkFor("000000", "dark"), null);
  assert.equal(inkFor("FFFFFF", "light"), null);
  assert.equal(inkFor("FFFFFF", "dark"), "#FFFFFF");
});

test("a colour that is no six-digit hex, or a side that is neither, wears the text colour", () => {
  assert.equal(inkFor("", "light"), null);
  assert.equal(inkFor("FFF", "dark"), null);
  assert.equal(inkFor("#181717", "light"), null);
  assert.equal(inkFor("GGGGGG", "light"), null);
  assert.equal(inkFor(null, "light"), null);
  assert.equal(inkFor("635BFF", "sepia"), null);
  assert.equal(inkFor("635BFF", undefined), null);
});

test("a lower-case colour is read and handed back as the set writes it", () => {
  assert.equal(inkFor("635bff", "light"), "#635BFF");
});

// ── against the themes ──────────────────────────────────────────────────

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** Every innermost block's custom properties: a theme block, in or out of an at-rule. */
function blocks(css) {
  return [...strip(css).matchAll(/([^{}]*)\{([^{}]*)\}/g)].map((m) => {
    const values = {};
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) values[d[1]] = d[2].trim();
    return { selector: m[1].trim().replace(/\s+/g, " "), values };
  });
}

const WALLPAPERS = { white: "oklch(1 0 0)", black: "oklch(0 0 0)" };
const themesDir = join(here, "../theme/themes");

/** Every ground a theme draws a mark on — page, card, raised card — with a glass family laid over both wallpapers. */
function grounds() {
  const out = { light: [], dark: [] };
  for (const file of readdirSync(themesDir).filter((f) => f.endsWith(".css"))) {
    for (const { selector, values } of blocks(readFileSync(join(themesDir, file), "utf8"))) {
      const bg = values["--color-bg"];
      if (!bg || !parseOklch(bg)) continue;
      const side = parseOklch(values["--color-text"]).l > 0.6 ? "dark" : "light";
      const glass = (parseOklch(bg).alpha ?? 1) < 1;
      for (const [wallpaper, under] of glass ? Object.entries(WALLPAPERS) : [["itself", bg]]) {
        const page = composite(bg, under);
        for (const role of ["bg", "surface", "surface-2"]) {
          const ground = role === "bg" ? page : composite(values[`--color-${role}`], page);
          out[side].push({ where: `${file} ${selector} ${role} over ${wallpaper}`, luminance: luminance(ground) });
        }
      }
    }
  }
  return out;
}

const GROUNDS = grounds();
const hexLuminance = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test("both sides have grounds, and the glass family is read over both wallpapers", () => {
  for (const side of ["light", "dark"]) {
    assert.ok(GROUNDS[side].length >= 15, `${side}: ${GROUNDS[side].length} grounds`);
    assert.ok(GROUNDS[side].some((g) => g.where.includes("over white")) && GROUNDS[side].some((g) => g.where.includes("over black")), side);
  }
});

test("every ground a theme draws lies inside the span the guard measures against, and the span is no wider than they need", () => {
  for (const side of ["light", "dark"]) {
    const { darkest, lightest } = MARK_GROUNDS[side];
    for (const g of GROUNDS[side]) {
      assert.ok(g.luminance >= darkest && g.luminance <= lightest, `${g.where}: ${g.luminance.toFixed(4)} is outside ${darkest}–${lightest}`);
    }
    const seen = GROUNDS[side].map((g) => g.luminance);
    assert.ok(Math.min(...seen) - darkest < 0.02, `${side}: the dark end ${darkest} is looser than the darkest ground ${Math.min(...seen).toFixed(4)}`);
    assert.ok(lightest - Math.max(...seen) < 0.02, `${side}: the light end ${lightest} is looser than the lightest ground ${Math.max(...seen).toFixed(4)}`);
  }
});

test("a colour that is kept stands off every real ground of its side by the floor", () => {
  assert.equal(MARK_CONTRAST, 1.6);
  for (const [key, { hex }] of Object.entries(CONNECTOR_MARK_PATHS)) {
    for (const side of ["light", "dark"]) {
      if (inkFor(hex, side) === null) continue;
      for (const g of GROUNDS[side]) {
        const r = ratio(hexLuminance(hex), g.luminance);
        assert.ok(r >= MARK_CONTRAST, `${key} #${hex} on ${g.where}: ${r.toFixed(2)}`);
      }
    }
  }
});

test("the brands that give up their colour are the ones that vanish, side by side", () => {
  const gaveUp = (side) => Object.entries(CONNECTOR_MARK_PATHS).filter(([, g]) => inkFor(g.hex, side) === null).map(([key]) => key).sort();
  // Too pale for a light ground.
  assert.deepEqual(gaveUp("light"), ["airtable", "intercom", "mailchimp", "n8n"]);
  // Too dark for a dark one.
  assert.deepEqual(gaveUp("dark"), ["confluence", "github", "notion", "sentry", "tiktok", "x", "zendesk"]);
});

test("no brand loses its colour on both sides", () => {
  for (const [key, { hex }] of Object.entries(CONNECTOR_MARK_PATHS)) {
    assert.ok(inkFor(hex, "light") !== null || inkFor(hex, "dark") !== null, key);
  }
});

test("the component hands both inks down under the names the sheet reads, and the sheet is mounted", () => {
  const component = readFileSync(join(here, "ConnectorMark.tsx"), "utf8");
  const sheet = readFileSync(join(here, "../theme/marks.css"), "utf8");
  const styles = readFileSync(join(here, "../styles.css"), "utf8");
  for (const side of ["light", "dark"]) {
    assert.ok(component.includes(`"--mark-${side}": inkFor(mark.hex, "${side}") ?? undefined`), `the component sets --mark-${side} from the guard, unset where the colour is given up`);
    assert.ok(sheet.includes(`var(--mark-${side}, var(--color-text))`), `the sheet reads --mark-${side} and falls back to the text colour`);
  }
  assert.ok(component.includes('"connector-mark shrink-0"'), "the glyph carries the class the sheet colours");
  // The side is decided as the tokens decide it: the resolved scheme, and the system's before any script has run.
  assert.match(sheet, /\.connector-mark \{\s*color: var\(--mark-light/, "light is the default");
  assert.match(sheet, /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-scheme="light"\]\) \.connector-mark \{\s*color: var\(--mark-dark/, "the system's dark side, unless the theme said light");
  assert.match(sheet, /:root\[data-scheme="dark"\] \.connector-mark \{\s*color: var\(--mark-dark/, "a theme resolved to dark");
  assert.ok(styles.includes('@import "./theme/marks.css";'), "the sheet is part of the page");
});

test("the notices name the set at the glyphs' version, its licence, and every brand a glyph draws", () => {
  const notices = readFileSync(join(here, "../../../NOTICES.md"), "utf8");
  assert.ok(notices.includes("## Simple Icons — CC0 1.0"), "the set and its licence have their section");
  assert.ok(notices.includes(`at version ${SIMPLE_ICONS_VERSION}`), "the version the glyphs were read from is the one said");
  assert.ok(notices.includes("Each name and logo is its owner's trademark."), "the trademark sentence stands");
  // A glyph's key is the brand's name without its spaces: `googlecalendar` is *Google Calendar*.
  const said = notices.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const key of Object.keys(CONNECTOR_MARK_PATHS)) assert.ok(said.includes(key), `${key} is named in NOTICES.md`);
  // And no lettered platform is credited to the set: it draws none of them.
  for (const name of ["Slack", "Twilio", "SendGrid", "Pipedrive"]) {
    assert.ok(notices.includes(name), `${name} is named among the platforms the set does not carry`);
  }
});
