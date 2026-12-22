/**
 * bisa.dev as it is committed (website/README.md): built from its sources
 * and nothing else; every page with one heading, its title, description,
 * canonical address, social tags and policy; every link and anchor
 * resolving; nothing loaded from another host; every image sized and
 * described; the sitemap and robots.txt in step with the pages; the palette
 * the platform's, the text legible on every surface; the budgets kept; the
 * slogan where it belongs; and none of the words the project does not say.
 * Run with `node --test scripts/website/site.test.mjs`.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BUDGET, README_SLIDESHOW, WEB_SHOT, imageSize, pageColours, paletteOffences, parseFragment, slideshowFrames } from "./websiteModel.mjs";
import { composite, contrast } from "../../desktop/src/theme/contrast.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const site = join(root, "website");
const read = (rel) => readFileSync(join(root, rel), "utf8");
const SITE = "https://bisa.dev/";
const SLOGAN = "A Decentralized Agentic IDE";
const REPO = /^repository = "([^"]+)"/m.exec(read("Cargo.toml").split("[workspace.package]")[1])[1];

/** Every page under website/, by its address. */
function pages() {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(join(site, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${e.name}` : e.name;
      if (e.isDirectory()) walk(rel);
      else if (e.name.endsWith(".html")) out.push({ file: rel, path: rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -"index.html".length)}` : `/${rel}`, html: readFileSync(join(site, rel), "utf8") });
    }
  };
  walk("");
  return out.sort((a, b) => a.path.localeCompare(b.path));
}
const PAGES = pages();
const page = (path) => PAGES.find((p) => p.path === path);
const meta = (html, attr, name) => new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`).exec(html)?.[1];
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");
const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

test("the site is what scripts/website/ builds — nothing edited by hand, nothing left behind", () => {
  const run = spawnSync(process.execPath, [join(root, "scripts/website/build.mjs"), "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  assert.deepEqual(PAGES.map((p) => p.path), ["/", "/404.html", "/download/", "/features/", "/harnesses/", "/security/"]);
});

test("every page has one heading, a title and a description of its own, its canonical address and the social tags", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const { path, html } of PAGES) {
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${path}: one h1`);
    assert.match(html, /^<!doctype html>\n<html lang="en"/, `${path}: a document in English`);
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
    assert.ok(title && title.length >= 10 && title.length <= 70, `${path}: a title of 10 to 70 characters — ${title}`);
    const description = meta(html, "name", "description");
    assert.ok(description && description.length >= 70 && description.length <= 170, `${path}: a description of 70 to 170 characters — ${description?.length}`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(/<link rel="canonical" href="([^"]+)">/.exec(html)?.[1], `${SITE}${path.slice(1)}`, `${path}: its canonical address`);
    for (const p of ["og:type", "og:title", "og:description", "og:url", "og:image", "og:image:width", "og:image:height", "og:image:alt"]) assert.ok(meta(html, "property", p), `${path}: ${p}`);
    assert.equal(meta(html, "property", "og:url"), `${SITE}${path.slice(1)}`);
    assert.equal(meta(html, "name", "twitter:card"), "summary_large_image");
    assert.ok(!/\sstyle="/.test(html), `${path}: no style attribute — the look is the stylesheet's`);
    for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) assert.ok(/^<script src="(\.\.?\/|\/)assets\/site\.js" defer>$|type="application\/ld\+json"/.test(tag), `${path}: one plain deferred script and no inline one — ${tag}`);
    const dupes = ids(html).filter((id, i, all) => all.indexOf(id) !== i);
    assert.deepEqual(dupes, [], `${path}: every id once`);
  }
  assert.equal(titles.size, PAGES.length, "every title its own");
  assert.equal(descriptions.size, PAGES.length, "every description its own");
  assert.match(page("/404.html").html, /<meta name="robots" content="noindex">/);
});

test("the home page says what Bisa is to a search engine — a site and a free application, with no rating nobody gave", () => {
  const { html } = page("/");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1);
  const [website, app] = blocks[0];
  assert.deepEqual(website, { "@context": "https://schema.org", "@type": "WebSite", name: "Bisa", url: SITE });
  assert.equal(app["@type"], "SoftwareApplication");
  assert.equal(app.applicationCategory, "DeveloperApplication");
  assert.deepEqual(app.offers, { "@type": "Offer", price: "0", priceCurrency: "USD" });
  assert.match(app.operatingSystem, /^macOS \d+(\.\d+)? or later$/);
  assert.equal(app.downloadUrl, `${REPO}/releases/latest`);
  for (const key of ["aggregateRating", "review", "reviews"]) assert.ok(!(key in app), `no ${key} — none exists`);
  for (const p of PAGES) assert.ok(!/aggregateRating|"@type":\s*"Review"/.test(p.html), `${p.path}: no rating or review — none exists`);
  for (const p of PAGES.filter((x) => x.path !== "/")) assert.ok(!p.html.includes("application/ld+json"), `${p.path}: the site's facts live on the home page alone`);
});

test("every link inside the site resolves to a page or a file — written from where the page stands, the 404 page's from the root — and every anchor to an id there", () => {
  /** The site's own address a link reaches from a page: `../download/#build` on /features/ → /download/#build. */
  const reach = (from, url) => new URL(url, `https://bisa.dev${from}`).pathname + new URL(url, `https://bisa.dev${from}`).hash;
  const exists = (address) => {
    const clean = address.split("#")[0];
    return clean.endsWith("/") ? existsSync(join(site, clean.slice(1), "index.html")) : existsSync(join(site, clean.slice(1)));
  };
  for (const { path, html } of PAGES) {
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|mailto:)/.test(url)) continue;
      if (url.startsWith("#")) {
        assert.ok(ids(html).includes(url.slice(1)), `${path}: ${url} names an id on the page`);
        continue;
      }
      if (path === "/404.html") assert.ok(url.startsWith("/"), `${path}: ${url} is root-absolute — the 404 page is served at any depth`);
      else assert.ok(!url.startsWith("/"), `${path}: ${url} is written from where the page stands, so the page reads whole from the disk too`);
      const address = reach(path, url);
      assert.ok(exists(address), `${path}: ${url} resolves (${address})`);
      if (address.includes("#")) {
        const [target, anchor] = address.split("#");
        const on = PAGES.find((p) => p.path === target);
        assert.ok(on && ids(on.html).includes(anchor), `${path}: ${url} names an id on ${target}`);
      }
    }
    for (const [, url] of html.matchAll(/href="(https:\/\/github\.com\/[^"]+)"/g)) assert.ok(url.startsWith(REPO), `${path}: a GitHub link is the declared repository's — ${url}`);
  }
});

test("nothing is loaded from another host: scripts, styles, icons, images and fonts are the site's own", () => {
  for (const { path, html } of PAGES) {
    assert.ok(!/<script[^>]+src="(https?:)?\/\//.test(html), `${path}: no script from elsewhere`);
    assert.ok(!/<link[^>]+href="(https?:)?\/\/[^"]+"[^>]*>/.test(html.replace(/<link rel="canonical"[^>]+>/, "")), `${path}: no stylesheet, icon or manifest from elsewhere`);
    assert.ok(!/<(img|source|iframe|video|audio)[^>]+src="(https?:)?\/\//.test(html), `${path}: no media from elsewhere`);
    assert.ok(!/<iframe/.test(html), `${path}: no frame`);
  }
  const css = read("website/assets/site.css");
  assert.ok(![...css.matchAll(/url\(\s*["']?([^"')]+)/g)].some((m) => /^(https?:)?\/\//.test(m[1])), "the stylesheet reaches nothing outside");
  assert.ok(!/@import/.test(css), "and imports nothing");
  const js = read("website/assets/site.js");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage/.test(js), "the script calls no one, sets no cookie and keeps nothing");
});

test("every image is described and sized, and every screenshot of the manifest has its place on a page", () => {
  const manifest = JSON.parse(read("website/screenshots/manifest.json"));
  const shots = manifest.shots.map((s) => s.id);
  assert.equal(new Set(shots).size, shots.length, "every screenshot named once");
  const all = PAGES.map((p) => p.html).join("\n");
  for (const { path, html } of PAGES) {
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /\salt="[^"]*"/, `${path}: ${tag} has an alt`);
      assert.match(tag, /\swidth="\d+"/, `${path}: ${tag} has a width`);
      assert.match(tag, /\sheight="\d+"/, `${path}: ${tag} has a height`);
    }
  }
  for (const id of shots) assert.ok(all.includes(`id="shot-${id}"`) || all.includes(`id="slide-${id}"`), `the screenshot ${id} has a place on the site`);
  for (const s of manifest.shots) assert.ok(s.alt && s.title && s.capture, `${s.id}: an alt, a title and what to capture`);
  for (const f of readdirSync(join(root, "website/screenshots"))) {
    if (["manifest.json", "placeholder.svg", "README.md"].includes(f) || f.startsWith(".")) continue;
    const m = /^(.+)\.(webp|jpg|png)$/.exec(f);
    assert.ok(m && shots.includes(m[1]), `website/screenshots/${f} is a screenshot the manifest names — the build leaves it out until it is`);
    // Made for the web: a visitor downloads every one of them as they scroll.
    const bytes = readFileSync(join(root, "website/screenshots", f));
    const size = imageSize(bytes);
    assert.ok(bytes.length <= BUDGET.screenshotWarn && size && size.width <= WEB_SHOT.width, `website/screenshots/${f} weighs ${Math.round(bytes.length / 1024)} KB at ${size?.width} px wide — run \`just website-shots\``);
  }
  for (const { path, html } of PAGES) {
    for (const [fig] of html.matchAll(/<figure class="shot[^"]*"[\s\S]*?<\/figure>/g)) {
      const shown = /<img /.test(fig);
      assert.equal(/class="window"/.test(fig), !shown, `${path}: a screenshot stands bare — it carries its own title bar — and only one still to come is outlined: ${fig.slice(0, 120)}`);
    }
  }
  const readme = read("README.md");
  // The overview under the slogan is required; the gallery and the IDE blocks are checked only where the README carries them.
  assert.ok(readme.includes("<!-- website:overview"), "README: the overview block under the slogan");
  for (const name of ["overview", "screenshots", "ide"].filter((n) => readme.includes(`<!-- website:${n}`))) {
    const block = readme.split(`<!-- website:${name}`)[1].split(`<!-- /website:${name} -->`)[0];
    assert.match(block, /<img src="/, `README: the ${name} block holds its screenshots`);
    for (const [, src] of block.matchAll(/<img src="([^"]+)"/g)) assert.ok(existsSync(join(root, src)), `README: ${src} is there — never a broken image`);
  }
  assert.ok(readme.indexOf("<!-- website:overview") > readme.indexOf("**A Decentralized Agentic IDE.**"), "README: the overview follows the slogan");
  // The README's slideshow is the website's opening: the same screens, in the same order, made from the screenshots that are here now.
  if (existsSync(join(root, README_SLIDESHOW.frames))) {
    const slides = parseFragment(read("scripts/website/pages/home.html"), "home.html").meta.slides;
    const weight = (id) => (existsSync(join(root, "website/screenshots", `${id}.webp`)) ? statSync(join(root, "website/screenshots", `${id}.webp`)).size : null);
    assert.deepEqual(JSON.parse(read(README_SLIDESHOW.frames)).frames, slideshowFrames(slides, weight), "the README's slideshow is behind its screens — run `just website-shots`");
    const overview = readme.split("<!-- website:overview")[1].split("<!-- /website:overview -->")[0];
    assert.ok(overview.includes(`<img src="${README_SLIDESHOW.image}"`), "README: the slideshow stands under the slogan");
  }
});

test("the sitemap lists exactly the pages to index, at their canonical addresses, and robots.txt names it", () => {
  const sitemap = read("website/sitemap.xml");
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
  const expected = PAGES.filter((p) => !p.html.includes('content="noindex"')).map((p) => `${SITE}${p.path.slice(1)}`).sort();
  assert.deepEqual(listed, expected);
  assert.ok(!/<priority>|<changefreq>/.test(sitemap), "nothing Google ignores");
  assert.match(read("website/robots.txt"), new RegExp(`^Sitemap: ${SITE}sitemap\\.xml$`, "m"));
});

/** The custom properties of the first block matching `selector` in the stylesheet. */
function tokens(css, opener) {
  const at = css.indexOf(opener);
  assert.ok(at >= 0, `${opener} is in the stylesheet`);
  const body = css.slice(at, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

test("the palette is the platform's — blues, cyans and the status hues, never purple — and every text is legible on every surface", () => {
  const css = read("website/assets/site.css");
  assert.deepEqual(paletteOffences(css), []);
  const light = tokens(css, ":root {");
  const dark = { ...light, ...tokens(css, "@media (prefers-color-scheme: dark) {\n  :root {") };
  for (const [scheme, t] of [["light", light], ["dark", dark]]) {
    const ground = t.page;
    const surfaces = { page: ground, surface: composite(t["color-surface"], ground), solid: t["color-surface-solid"] };
    for (const [name, under] of Object.entries(surfaces)) {
      for (const role of ["color-text", "color-text-dim", "brand-cyan-ink", "color-accent-ink"]) {
        const ratio = contrast(t[role], under);
        assert.ok(ratio >= 4.5, `${scheme}: ${role} on ${name} is ${ratio.toFixed(2)}:1, under 4.5`);
      }
    }
    assert.ok(contrast(t["color-accent-contrast"], t["color-accent"]) >= 4.5, `${scheme}: the primary button's words on its accent`);
  }
});

test("the site keeps its budgets: a stylesheet, a script and pages a visitor downloads at once", () => {
  assert.ok(statSync(join(site, "assets/site.css")).size <= BUDGET.css, "the stylesheet");
  const js = statSync(join(site, "assets/site.js")).size;
  assert.ok(js <= BUDGET.js, `the script, ${js} bytes`);
  for (const p of PAGES) assert.ok(Buffer.byteLength(p.html) <= BUDGET.page, `${p.path} weighs ${Buffer.byteLength(p.html)} bytes`);
});

test("the slogan opens the home page, names it, and closes every page — and the README says it too", () => {
  const { html } = page("/");
  assert.equal(text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1]).trim(), SLOGAN);
  assert.ok(/<title>[^<]*A Decentralized Agentic IDE[^<]*<\/title>/.test(html));
  for (const p of PAGES) assert.ok(p.html.includes(`<p>${SLOGAN}.</p>`), `${p.path}: the footer says it`);
  assert.ok(read("README.md").includes(`**${SLOGAN}.**`));
  // The name is not glossed and carries no second tagline: *bisa* already means *can*.
  for (const [where, words] of [...PAGES.map((p) => [p.path, text(p.html)]), ["README.md", read("README.md")]]) {
    assert.ok(!/Bisa can\b|in Indonesian|Whatever you want/i.test(words), `${where}: the name is explained, or the old tagline is back`);
  }
  // Where it runs today, and what comes next: three tiles of one shape — the macOS download, then Linux and Windows as disabled buttons wearing a badge.
  const platforms = /<div class="platforms">([\s\S]*?)<\/div>/.exec(html)?.[1] ?? "";
  const tiles = [...platforms.matchAll(/<(a|button) class="button ([^"]*)"([^>]*)>([\s\S]*?)<\/\1>/g)].map(([, tag, cls, attrs, inner]) => ({ tag, cls, attrs, inner, said: text(inner).trim() }));
  assert.deepEqual(tiles.map((t) => t.said), ["Download for macOS", "Coming soon to Linux", "Coming soon to Windows"], "each tile says what it offers, and a screen reader hears it whole");
  const [mac, ...soon] = tiles;
  assert.ok(mac.tag === "a" && mac.cls === "primary platform" && /href="[^"]*download\/"/.test(mac.attrs), "the one download");
  for (const t of soon) {
    assert.ok(t.tag === "button" && t.cls === "platform soon" && /type="button" disabled/.test(t.attrs) && t.inner.includes('<span class="platform-badge">Coming soon</span>'), `${t.said}: a disabled button wearing a badge`);
  }
});

test("the tour follows the app's sidebar, and its rail names every stop in that order", () => {
  const { html } = page("/");
  const order = ["inbox", "agents", "teams", "projects", "workflows", "goals", "pulse", "channels", "direct-messages", "settings", "more", "your-move"];
  assert.deepEqual([...html.matchAll(/<section class="tour[^"]*" id="([a-z-]+)" data-step="(\d+)"/g)].map((m) => [m[1], Number(m[2])]), order.map((id, i) => [id, i]));
  assert.deepEqual([...html.matchAll(/<a href="#([a-z-]+)" data-rail="(\d+)"/g)].map((m) => [m[1], Number(m[2])]), order.map((id, i) => [id, i]));
  for (const id of ["collaboration", "connectors", "notes", "drawing", "pets", "security", "decision-making", "addons"]) assert.ok(ids(html).includes(id), `the box holds ${id}`);
});

test("the served script is one plain script — no module, no import, nothing it fetches — so the site runs from the disk too", () => {
  const js = read("website/assets/site.js");
  assert.ok(js.startsWith("/* Built by scripts/website/build.mjs"), "built, and says so");
  assert.ok(!/^\s*(import|export)\b/m.test(js), "no module syntax");
  assert.ok(!existsSync(join(site, "assets/railModel.mjs")), "the rules are bundled, never served on their own");
  for (const p of PAGES) assert.ok(!/type="module"/.test(p.html), `${p.path}: no module script`);
});

test("the opening shows the app screen by screen", () => {
  const { html } = page("/");
  const hero = html.split('<section class="hero"')[1].split("</section>")[0];
  const slides = [...hero.matchAll(/<figure class="slide( is-missing)?" id="slide-([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)];
  assert.ok(slides.length >= 2, "a slideshow, not one screen");
  for (const [, missing, id, inner] of slides) {
    if (missing) assert.match(inner, new RegExp(`<code>website/screenshots/${id}\\.png</code>`), `the ${id} slide, still to come, names the file to add`);
    else assert.match(inner, /<img src="\.\/screenshots\//, `the ${id} slide is its screenshot`);
  }
  assert.ok(slides.some(([, missing, id]) => id === "ide" && !missing), "Projects has its slide: the IDE's own screenshot");
  assert.ok(!/slides-pause|slides-tabs|data-slide=/.test(hero), "the slideshow plays by itself — no Pause, no tabs");
  const js = read("website/assets/site.js");
  assert.ok(js.includes('"Previous screen"') && js.includes('"Next screen"'), "two arrows, back and on, named for a screen reader");
});

test("the site draws no screen of the app — the app is shown by its screenshots alone", () => {
  for (const { path, html } of PAGES) {
    for (const drawn of ['class="designer', 'class="capture', 'class="canvas', 'data-designer', 'data-capture']) assert.ok(!html.includes(drawn), `${path}: ${drawn} — a screen drawn on the site`);
  }
  const css = read("website/assets/site.css");
  for (const drawn of [".designer {", ".capture {", ".canvas {", ".node {"]) assert.ok(!css.includes(drawn), `the stylesheet styles ${drawn}`);
});

test("the site shows no command to type — the app is presented by its screens and its words", () => {
  for (const { path, html } of PAGES) {
    assert.ok(!/<pre\b/.test(html), `${path}: a block of commands`);
    assert.ok(!/data-copy|In a terminal</.test(html), `${path}: a command panel`);
  }
});

test("the site names no kinds — of a step, or of what a relay carries", () => {
  for (const { path, html } of PAGES) {
    const words = html.replace(/<script\b[\s\S]*?<\/script>/g, "").replace(/\sclass="[^"]*"/g, "");
    const said = /\bkinds?\b|1059/i.exec(words);
    assert.ok(!said, `${path}: says “${said?.[0]}” — ${said && words.slice(Math.max(0, said.index - 60), said.index + 40)}`);
  }
});

test("the agents and the teams of the catalog are each folded away under one line, never listed on the page", () => {
  const home = PAGES.find((p) => p.path === "/").html;
  for (const [what, list] of [["agent", 'class="gallery"'], ["team", 'class="teams"']]) {
    const fold = new RegExp(`<details class="more-list">\\s*<summary>Every ${what} in the catalog</summary>\\s*<(ul|div) ${list}`);
    assert.match(home, fold, `every ${what} of the catalog sits under its own fold`);
    assert.equal(home.split(list).length - 1, 1, `the ${what}s are listed once`);
  }
});

test("none of the words the project does not say", () => {
  const banned = /\b(autonomous|hands-off|telemetry|plugins?|whiteboard|triggers?|triggered|chats?)\b/i;
  // The hundred asks are people's own sentences, quoted from the scenarios guide as they are written.
  const ours = (html) => text(html.replace(/<div class="asks"[\s\S]*?<\/div>\n<p class="fine">[\s\S]*?<\/div>/, ""));
  const files = [...PAGES.map((p) => [p.path, ours(p.html)]), ["site.js", read("website/assets/site.js")], ["manifest", read("website/screenshots/manifest.json")]];
  for (const [name, body] of files) {
    assert.equal(banned.exec(body)?.[0], undefined, `${name} says a word the vocabulary refuses`);
    assert.ok(!/\b\d[\d,]* tests\b/.test(body), `${name}: no test count on a public page`);
    for (const m of body.matchAll(/\bsandboxed\b/gi)) assert.equal(body.slice(m.index, m.index + 15).toLowerCase(), "sandboxed frame", `${name}: only an addon's frame is called sandboxed`);
  }
});

test("a reading page's contents name every section of the page, in the page's order, and the page says where you are", () => {
  for (const path of ["/download/", "/features/", "/security/"]) {
    const { html } = page(path);
    const nav = /<nav class="toc" aria-labelledby="toc-title">([\s\S]*?)<\/nav>/.exec(html)?.[1];
    assert.ok(nav, `${path}: its contents`);
    assert.match(nav, /<p class="toc-title" id="toc-title">On this page<\/p>/, `${path}: the contents say what they are`);
    const linked = [...nav.matchAll(/<a href="#([a-z-]+)">([^<]+)<\/a>/g)].map((m) => m[1]);
    const sections = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(linked, sections, `${path}: every section linked, in order`);
    assert.ok(html.indexOf('<nav class="toc"') > html.indexOf('<div class="wrap page-body">'), `${path}: the contents stand in the page's body, where they can follow the reader`);
  }
  // The header marks the page with a mark of its own, never the hover's ground; on its own page Download steps back.
  const css = read("website/assets/site.css");
  assert.ok(!/\.nav a:hover,\s*\.nav a\[aria-current="page"\]/.test(css), "the current page and a hover are drawn apart");
  assert.match(css, /\.nav a\[aria-current="page"\],\n\.menu nav a\[aria-current="page"\] \{[^}]*text-decoration: underline;/);
  assert.match(css, /\.bar > \.button\[aria-current="page"\] \{/);
  assert.match(read("website/assets/site.js"), /setAttribute\("aria-current", "location"\)/, "the contents mark the section being read");
});

test("the hundred scenarios are folded by group, counted, and filtered with a count that is said", () => {
  const { html } = page("/features/");
  const block = /<div class="asks"[\s\S]*?<\/div>\n<p class="fine">/.exec(html)[0];
  const groups = [...block.matchAll(/<details class="more-list ask-group"><summary><span>([^<]+)<\/span><span class="count">(\d+)<\/span><\/summary><ul>([\s\S]*?)<\/ul><\/details>/g)];
  assert.ok(groups.length >= 8, "the scenarios stand in their groups");
  let total = 0;
  for (const [, name, count, rows] of groups) {
    const n = rows.split('<li class="ask ').length - 1;
    assert.equal(Number(count), n, `${name}: its count is its rows`);
    total += n;
  }
  assert.equal(total, 100);
  const chips = [...block.matchAll(/<button type="button" data-filter="([a-z-]+)" aria-pressed="(true|false)">([^<]+) <span class="count">(\d+)<\/span><\/button>/g)].map((m) => [m[1], Number(m[4])]);
  assert.deepEqual(chips.map((c) => c[0]), ["all", "runs", "with-you", "custom"]);
  assert.equal(chips[0][1], 100);
  assert.equal(chips.slice(1).reduce((sum, c) => sum + c[1], 0), 100, "the three needs add up to the hundred");
  for (const [filter, n] of chips.slice(1)) assert.equal(block.split(`<li class="ask t-${filter}"`).length - 1, n, `${filter}: the chip's count is its rows`);
  assert.match(block, /<div class="asks-filter" role="group" aria-label="[^"]+" hidden>/, "the filter is the script's: hidden until it runs");
  assert.match(block, /<p class="asks-shown" role="status" hidden><\/p>/, "what a filter shows is said, politely");
  // What a page hides stays hidden, whatever display a rule gives it.
  assert.match(read("website/assets/site.css"), /\[hidden\] \{\n  display: none !important;\n\}/);
});

test("Harnesses: the words are defined before the table, every row leads to its section, and the guard is said in three words", () => {
  const { html } = page("/harnesses/");
  assert.ok(html.indexOf('<dl class="terms">') > 0 && html.indexOf('<dl class="terms">') < html.indexOf('<table class="reach">'), "the legend stands above the table");
  for (const term of ["Judged", "Observed", "Not seen", "Conversations only"]) assert.ok(html.includes(`<dt>${term}</dt>`), `${term} is defined`);
  const body = /<table class="reach">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/.exec(html)[1];
  const rows = [...body.matchAll(/<tr><th scope="row"><a href="#([a-z0-9-]+)">([^<]+)<\/a><\/th><td>([\s\S]*?)<\/td>/g)];
  assert.equal(rows.length, body.split("<tr>").length - 1, "every row's name is a link");
  const sections = [...html.matchAll(/<section id="([a-z0-9-]+)" aria-labelledby/g)].map((m) => m[1]);
  for (const [, id, name, guard] of rows) {
    assert.ok(sections.includes(id), `${name} leads to a section of the page`);
    assert.match(guard, /^<strong>(Judged|Observed)<\/strong>/, `${name}: the guard's cell opens with its state`);
  }
  // One order: a harness's section comes where its row does.
  const order = [...new Set(rows.map((r) => r[1]))];
  assert.deepEqual(sections, order);
  for (const p of PAGES) assert.ok(!/\bunguarded\b|\bvetoe?[ds]?\b|\bguarded harness\b/i.test(text(p.html)), `${p.path}: the guard's reach is said as judged, observed or not seen`);
  assert.match(page("/security/").html, /href="\.\.\/harnesses\/"/, "Security's table points at this one");
  assert.match(html, /href="\.\.\/security\/#reach"/, "and this one at Security's");
});

test("the download page installs first, verifies from the security policy's own section, and ends on its door", () => {
  const { html } = page("/download/");
  const sections = [...html.matchAll(/<section id="([a-z-]+)"/g)].map((m) => m[1]);
  assert.equal(sections[0], "install");
  assert.ok(html.includes(`${REPO}/blob/main/SECURITY.md#verifying-a-download`), "the two commands are one click away");
  assert.ok(read("SECURITY.md").includes("\n## Verifying a download\n"), "and the heading the link names is there");
  const end = html.split('<section class="end-cta"')[1];
  assert.ok(end && end.includes(`href="${REPO}/releases/latest"`), "the closing block carries the download");
  assert.ok(!/without a word/.test(text(html)) && !/without a word/.test(read("docs/guide/getting-started.md").split("## First run")[0]), "macOS asks once on the first open: the page and the guide do not say otherwise");
  // The lost page's pet is drawn with no script, and the page offers the places a lost link most often meant.
  assert.match(read("website/assets/site.css"), /\.pet-lost \{[^}]*background-image: url\("moonrice\.webp"\);/);
  for (const to of ["docs", "CHANGELOG.md", "releases"]) assert.ok(page("/404.html").html.includes(`${REPO}/${to === "docs" ? "tree/main/docs" : to === "releases" ? "releases" : "blob/main/CHANGELOG.md"}`), `the lost page leads to ${to}`);
});

test("home: the questions are drawn open, the box's cards lead to their sections, and two stops share a row", () => {
  const { html } = page("/");
  const faq = html.split('<div class="faq">')[1].split("</div>")[0];
  assert.equal(faq.split("<details open>").length - 1, faq.split("<details").length - 1, "every answer is open");
  assert.match(faq, /<summary>What does decentralized mean here\?<\/summary>/, "the word in the slogan is explained once");
  const features = ids(page("/features/").html);
  const cards = [...html.split('<div class="box-grid">')[1].matchAll(/<h3><a class="arrow" href="\.\/features\/(?:#([a-z-]+))?">/g)].map((m) => m[1]);
  assert.ok(cards.length >= 8, "the cards are links");
  for (const id of cards.filter(Boolean)) assert.ok(features.includes(id), `a card leads to #${id}, a section of Features`);
  assert.equal(html.split('<div class="tour-pair">').length - 1, 2, "Pulse with Channels, Direct messages with Settings");
  assert.ok(!/class="button ghost"/.test(PAGES.map((p) => p.html).join("")), "one rank of second action: the secondary button");
});

test("a screenshot on a reading page carries its own sentence, and a link that leaves the site is marked", () => {
  const { html } = page("/features/");
  const figures = [...html.matchAll(/<figure class="shot" id="shot-[a-z-]+"><a class="shot-open" href="[^"]+"><img [^>]*alt="([^"]*)"[^>]*><span class="sr-only"> \(opens the screenshot at full size\)<\/span><\/a>(?:<figcaption aria-hidden="true">([^<]*)<\/figcaption>)?<\/figure>/g)];
  assert.equal(figures.length, html.split('<figure class="shot"').length - 1, "every screenshot's link says, after its description, that it opens the picture");
  assert.ok(figures.length >= 10);
  for (const [, alt, caption] of figures) assert.equal(caption, alt, "the caption is the picture's description, said once to a screen reader");
  assert.ok(!/<figcaption aria-hidden/.test(page("/").html), "the tour's pictures stand beside their own words");
  const css = read("website/assets/site.css");
  assert.match(css, /a\[href\^="http"\]::after \{/);
  for (const p of PAGES.filter((x) => x.path !== "/404.html")) {
    for (const [, href] of p.html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)) assert.ok(/^(https:\/\/|\.\.?\/|#|mailto:)/.test(href), `${p.path}: ${href} is the site's own address, or a full one the mark can see`);
  }
});

test("a table is named, reachable by keyboard where it scrolls, headed row by row, and never answers with a bare dash", () => {
  let tables = 0;
  for (const p of PAGES) {
    for (const [block, label] of p.html.matchAll(/<div class="table-wrap" role="region" aria-labelledby="([a-z-]+)" tabindex="0">[\s\S]*?<\/table>/g)) {
      tables += 1;
      assert.ok(ids(p.html).includes(label), `${p.path}: the table's box is named by #${label}`);
      assert.ok(new RegExp(`<caption id="${label}">|<table[^>]* aria-labelledby="${label}"`).test(block), `${p.path}: and the table by the same words`);
      const rows = block.split("<tbody>")[1].split("<tr>").slice(1);
      assert.ok(rows.length > 0);
      for (const row of rows) assert.ok(row.startsWith('<th scope="row">'), `${p.path}: a row begins with its header — ${row.slice(0, 60)}`);
    }
    assert.equal(p.html.split('<div class="table-wrap"').length - 1, [...p.html.matchAll(/<div class="table-wrap" role="region"/g)].length, `${p.path}: no table's box is left unnamed`);
    assert.ok(!/<td>\s*[—–-]\s*<\/td>/.test(p.html), `${p.path}: a cell says its "none" in a word`);
  }
  assert.equal(tables, 4);
  const js = read("website/assets/site.js");
  assert.match(js, /scrollWidth > wrap\.clientWidth\) wrap\.tabIndex = 0;\s*else wrap\.removeAttribute\("tabindex"\)/, "with the script, the box is a Tab stop only while it scrolls");
  const css = read("website/assets/site.css");
  assert.match(css, /@media \(max-width: 640px\) \{\n  th,\n  td \{\n    padding: 10px 12px;\n  \}\n\n  td code,\n  th code \{\n    white-space: normal;\n    overflow-wrap: anywhere;/, "on a phone a setting's key breaks rather than push a column out");
});

test("the small screen's menu says where you are, and the browser's bar wears the page's own colour", () => {
  for (const [path, word] of [["/features/", "Features"], ["/harnesses/", "Harnesses"], ["/security/", "Security"], ["/download/", "Download"]]) {
    const menu = /<details class="menu">[\s\S]*?<\/details>/.exec(page(path).html)[0];
    const current = [...menu.matchAll(/<a href="[^"]*" aria-current="page">([^<]+)<\/a>/g)].map((m) => m[1]);
    assert.deepEqual(current, [word], `${path}: the menu marks ${word}`);
  }
  assert.ok(!/<details class="menu">[\s\S]*?aria-current[\s\S]*?<\/details>/.test(page("/").html), "home is no entry of the menu");
  const colours = pageColours(read("website/assets/site.css"));
  for (const p of PAGES) {
    assert.ok(p.html.includes(`<meta name="theme-color" media="(prefers-color-scheme: light)" content="${colours.light}">`), `${p.path}: the light bar`);
    assert.ok(p.html.includes(`<meta name="theme-color" media="(prefers-color-scheme: dark)" content="${colours.dark}">`), `${p.path}: the dark bar`);
  }
  const css = read("website/assets/site.css");
  assert.match(css, /\.brand,\n  \.bar > \.button\.small \{\n    min-height: 44px;\n  \}\n\n  \.menu summary \{\n    width: 44px;\n    height: 44px;/, "the bar's controls are a thumb's size on a small screen");
  assert.match(css, /@media \(forced-colors: active\) \{[\s\S]*\.menu summary span::after,[\s\S]*background: CanvasText;/, "the menu's bars survive forced colours");
});

test("a long page gives a way back to its contents from every section, shown only where they are not beside the text", () => {
  for (const path of ["/download/", "/features/", "/security/"]) {
    const { html } = page(path);
    const sections = [...html.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.ok(sections.length >= 8);
    for (const [, id, inner] of sections) assert.ok(inner.trimEnd().endsWith('<p class="to-contents"><a href="#toc-title">Back to contents</a></p>'), `${path}#${id} ends on the way back`);
  }
  for (const path of ["/", "/harnesses/"]) assert.ok(!page(path).html.includes("to-contents"), `${path}: a page with no contents has no way back to them`);
  const css = read("website/assets/site.css");
  assert.match(css, /@media \(min-width: 1100px\) \{\n  \.to-contents \{\n    display: none;/);
  assert.match(css, /@media \(max-width: 1099\.98px\) \{\n  \.toc a \{\n    padding-block: 11px;/, "above the text, a row of the contents is a thumb's size");
});
