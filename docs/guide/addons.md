# Addons

An **addon** is a small window that floats over the app — a clock, the machine's load, the weather,
a game, a sticky note, a media player, a bug hunt over the whole app — written as a folder of HTML, CSS and JavaScript. Eighteen ship with the
platform; anyone can write one. This page is for the person who installs them and for the developer
who writes one. The model and the walls are [18 — Addons](../architecture/18-addons.md); every method
the library offers is [the addon API](../reference/addon-api.md).

---

## Using addons

**Settings › Catalog › Addons** is where they live. **From the catalog** lists the built-ins not yet
installed — *Install* opens a review that names, in plain words, everything the addon asks for
(*Read the machine's load*, *Fetch from the internet, only these hosts: api.open-meteo.com…*), and
only then installs it: a built-in lands on, granted what it declared, because the platform wrote it
and you just read the list. **Installed** shows every addon here — running or off, built in or
imported — with its switch, one switch per permission it declares, and *Remove*.

**Import an addon** brings in one of your own, or somebody else's: the folder picker, then the
platform reads the folder and names every problem before a byte is copied (a missing page, a file
a bundle may not carry, a host that is this machine — a manifest that will not parse at all, a
permission or a key spelled wrong among them, is refused as one sentence naming where). A clean folder
opens the same review — this time **nothing is granted** until you tick it, and *Turn it on at
once* is yours to choose.

Every running addon floats over the app at the pet's height: under the notes panel, under every
dialog. Drag it by its bar (or by the grip that appears on hover when it has no bar); resize it from
the bottom-right corner when its developer allowed that; close it with its ✕ when they allowed
that — a closed window is *put away*, not off, and the ✕ says so. Where a window stands is this
machine's memory, like the pet's; until you place one, windows open side by side from their corner,
clear of the docks and the pet, and start a second row when the first is full. A window you press — its bar, or anything inside it — comes in front of the others. From
the keyboard: with its grip focused the arrow keys move it, with its corner focused they resize it
(`Shift` for a longer step). While you are typing inside an addon, `⌘K` still opens the palette,
`⌘⇧X` still hides the layer, and `Esc` hands the keyboard back to the app. The palette has the
layer's switch, *Put … away* / *Show …* for each running addon, and *Addons in Settings*.

**The footer's Addons popover** — the addon glyph at the right of the footer, tinted while any
window shows, its tooltip *2 of 5 addons showing* — is the short way to everything above without
leaving the screen you are on. At the top, the layer's switch (`⌘⇧X`): off, every window is hidden
at once and nothing is forgotten. Under it, **every installed addon** in one list, running first:
its name, its state (*running · put away · off · files not on this machine*), an **eye** that shows
or puts away its window while it runs, and its **on/off switch** — the same switch as in Settings,
answered at once and put back with a word if the node refuses. Then *Reset positions*, which puts
every window back where its manifest opens it, and a door to Settings › Catalog › Addons. Switching
an addon on
from here brings its window back if it was put away: a person who turns an addon on wants to see it.

**The switch on this machine** — *Run addons on this machine* at the top of the panel
(`addons.enabled`) — hides every window and serves nothing while off; what each addon is and what it
was granted is kept. The footer follows it the moment it moves.

### The built-ins

Eighteen ship in the binary, each at the platform's own version. When the platform you run ships
one you installed at a different version, the workspace takes the new files at its next open and
keeps your switch and your grants (a permission
the new version no longer asks for is dropped; one it newly asks for is not granted until you tick it).

- **Clock** — one face at a time: analog (a dial with numerals and a sweeping second hand — a still
  one under reduced motion) or digital (tabular figures, am/pm, the date). The gear at the top-right
  appears on hover and opens the settings — the face, 24-hour, seconds, the date — in a small card;
  a click outside or `Esc` closes it. The choices are the addon's own store.
- **Tic-tac-toe** — you against the machine (it plays O; *Easy* picks a free cell, *Unbeatable* never
  loses), who starts alternating game by game, or *Two players* at one board; the tally is kept per
  mode; *New game* starts over.
- **Tetrominal**, **Linefeed** and **Linerun** — three terminal games, each a session: the prompt
  types `bisa play …`, a click on the screen and then the keys (arrows or `hjkl`; `p` pauses, `r`
  starts over, `m` mutes, `?` lists them — and pauses the run while the list is up), a status row
  that speaks like a shell, and the
  workspace's line — how many sessions run and, in the accent, how many need you — so you know when
  to leave. The best is kept in each addon's own store; the window resizes and the screen's type
  grows with it.
  - *Tetrominal* — falling blocks in a well drawn like an editor: the seven pieces in syntax
    colours, a gutter of line numbers that turns amber when the stack is high, hold and the next
    three, and a compile log beside the well for every line you clear (a quad, a back-to-back, a
    combo, a level). The seed is on the prompt: the same seed builds the same game.
  - *Linefeed* — a worm that is the code it eats: every token becomes its neck, so the body reads
    as a line of code. The same class in a row multiplies the points up to four, a comment ends the
    streak, a closing bracket that matches your latest opener pays ten, a semicolon banks two for
    every token since the last; the wall and your own body end it.
  - *Linerun* — a λ running along three lines of a file that scrolls ever faster: change line or
    hop four cells to dodge bugs, `NaN`s, `TODO:`s and comment walls (a hop clears a bug or a
    `NaN`, never a `TODO:` or a wall); `$` and `◆` pay by your streak, a token left behind ends it,
    passing a bug on the line beside — or landing right after one — is a near miss worth points,
    `!` doubles the points and the speed for forty cells. Every run is seeded (`r` a new seed, `R`
    the same again) and `┊` marks where your best run ended.
- **Sticky note** — as many notes as you like on one pad: a dot per note in the strip at the top,
  `+` for another, the count beside them; six papers (yellow, rose, mint, sky, lilac, stone) from the
  swatches; bold, italic, underline, bulleted and numbered lists and *clear formatting* from the
  toolbar that appears on hover (`⌘B`, `⌘I`, `⌘U` too); *Copy* puts the note's text on the clipboard;
  *Delete* asks once. A note holds 12 000 bytes of text and formatting — about 12 000 Latin letters,
  half that in a script whose letters take two bytes — and says *the note is full* at the cap;
  pasted text arrives as text. Each note is one key in the addon's store, under an index of them:
  a pad whose store did not answer is shown and never written to, and one whose index is lost is
  rebuilt from its notes, so a note is not lost to a bad start.
- **Weather** — a city you type, from Open-Meteo through the platform's broker, read again when the
  reading is fifteen minutes old while shown (showing the window again does not ask sooner); the
  place's name is a button that opens the form again. A refresh that fails keeps the reading and
  says when it was read.
- **Pomodoro** — focus and break, a ring that empties as the phase runs, a notice at each turn where
  you allowed one (and while *Addons* is on under Settings › Capabilities › System ›
  Notifications); the lengths
  behind a gear.
- **Stopwatch** — start, lap, reset; every lap numbered with its split and its total; *Reset* asks
  once when laps would go.
- **CPU, GPU, Memory, Disk** — one figure with its unit, a sparkline of the last sixty samples
  with its last point marked (Disk has none: a volume does not move by the second), a bar; GPU says
  once when the machine has no reader.
- **Needs you** — how many things wait on you, are under review, or are running; the first two are
  doors to the Inbox and the Goals.
- **Calculator** — four functions applied left to right as typed, `←` takes the last digit back,
  `=` again repeats the last operation; an entry holds fifteen digits; the keyboard works, and
  `Enter` on a focused key presses that key.
- **Bug hunt** — not a window but a see-through scene over the whole app: spiders, cockroaches,
  beetles, ants, flies, mosquitoes and crickets walk, dart, fly and hop over whatever you are doing
  while it keeps working — the more things are running, the more that crawl. A strip at the right
  (the left, or the bottom, where a browser tab covers the right)
  holds the tools (`1`–`6` pick one while hunting): pick a whip, a flyswatter, a slipper, a newspaper or a spray and the scene takes
  the pointer (*Hunt*); the tool is in your hand — it follows the pointer and strikes where you
  click; the whip's tip *is* the pointer, its lash lies back along the way you came and the hand
  rides at the far end, so a click cracks the tip on the spot — a hit splats, a blow frightens the
  insects near it, the spray slows and kills, the squeegee wipes as you drag; a streak within two
  seconds multiplies the points, *Combo!* at three and *On a roll!* at five, a best moved past is
  cheered, and now and then a golden insect worth ten times comes through, fast and skittish. A
  miss cracks or scratches the glass only while *Glass marks* (the strip's switch, `M`) is on — off
  by default, a miss is a puff of air. `Esc` or the *Work* switch hands the app the pointer back and the insects keep
  walking; the ✕ puts the scene away (the footer's Addons popover brings it back). Sound is on with
  a mute switch; *Calm*, *Busy* and *Swarm* set how many come; the insects keep off a browser tab,
  which paints over them. The two ways out stand first in the strip. While hunting the footer stays
  yours — its Addons control puts the scene away whatever the page is doing — and the pet sits
  under the scene.
- **Media player** — drop an audio or video file on it, *Open a file*, or paste a link: an `https://`
  media file plays in the window (sound as a scrolling spectrogram with a level meter, cold where it
  is quiet and warm where it is loud; video on the stage), and a YouTube URL — a watch page, a short
  link, a short, an embed — brings YouTube's own player over the stage, with YouTube's controls; the
  first time, a notice says so and links YouTube's Terms of Service and Google's Privacy Policy
  (YouTube loads and runs its player; Bisa uses its player API and sends it nothing else — no
  account, no key, and nothing of it is kept). Play, seek, volume, speed and loop from the transport
  or the keyboard (space, `←` `→` five seconds, `↑` `↓`, `m`, `l`, `/` for the link field); the last
  twenty sources sit under *Recent* — a file is not kept, so its line says to drop it again. A link
  whose host does not let the sound be read still plays, without the spectrum.
- **Unit converter** — length, mass and temperature; the swap between the pair turns the conversion
  around.

### What an addon can never do

Whatever you grant, an addon runs in a sandboxed frame with an origin of its own: it cannot see the
app, its token, your files, your messages or your agents, cannot open a window or a form, cannot
navigate anywhere but its own files, and cannot reach the internet itself — a `network` grant lets
it ask the platform to fetch from the hosts its manifest names, `https` only, never this machine,
and your `security.net.*` lists still win. What it may do is exactly the list you granted, each
line of which is one thing.

---

## Writing an addon

A folder:

```
my-addon/
  addon.json      the manifest
  index.html      the page (any name, named by `entry`)
  style.css
  main.js
  img/…           images, fonts, sounds — any file of an allowed kind
```

`addons/template/` in the repository is a working starter. The manifest:

```json
{
  "id": "acme.weather-pro",
  "name": "Weather Pro",
  "description": "What a person reads before installing it.",
  "version": "1.0.0",
  "author": "Acme",
  "homepage": "https://example.com/weather-pro",
  "repo": "https://github.com/acme/weather-pro",
  "license": "MIT",
  "tags": ["weather"],
  "window": {
    "width": 240, "height": 150,
    "min_width": 200, "min_height": 130, "max_width": 400, "max_height": 260,
    "resizable": true, "closable": true, "transparent": false,
    "frame": "bar", "default_dock": "bottom_right"
  },
  "permissions": [{ "network": { "hosts": ["api.open-meteo.com"] } }, "storage"],
  "entry": "index.html"
}
```

- **`id`** — lowercase letters, digits, `-`, `_`, `.`, `:`; up to 64, starting with a letter or a
  digit, never `..`, and never `state`. Namespace it (`acme.weather-pro`): a built-in's id is its
  catalog slug, and a folder claiming one is refused.
- **`version`** — `MAJOR.MINOR.PATCH`, with an optional `-pre` and `+build`; 200 characters at most.
- **`homepage`, `repo`** — `https://` only; shown, never fetched or cloned.
- **`window`** — every field but `width` and `height` may be left out; edges are 40 to 1600 px;
  `frame` is `bar` (a slim bar with the name, the grip and the ✕), `none` (a grip on hover) or
  `scene` (no window: the whole app under the chrome, see-through, never dragged or resized — its
  size, bounds and dock are ignored; the page asks for the pointer with `scene.mode` and names its
  solid regions with `scene.solid`, [the addon API](../reference/addon-api.md));
  `transparent` paints nothing behind your page, so your own `background: transparent` shows the
  app through it; `default_dock` is the corner it opens in — at the bottom it opens above the
  footer and a screen's message box, so a first opening never stands on where you answer; a window
  you moved stays where you left it.
- **`permissions`** — from the closed list: `platform_info`, `theme`, `system_load`,
  `workspace_summary`, `notify`, `clipboard_write`, `storage`, `network` (with `hosts`: `host[:port]`
  or `*.suffix`, at most 32, never this machine and never a private or link-local network — the
  same holds for a `media` permission's hosts), `open_url`, `navigate` (to one of the app's screens, which
  opens as the person left it — and opens nothing of its own: no browser tab), `media` (with
  `hosts` your page's own `<audio>` and `<video>` may play from — `*` for any `https://` host —
  and `youtube: true` to ask for YouTube's own player beside your window). Declare what you need and no more: the
  person sees the list before installing and grants each line on its own.

The page loads the library and your script:

```html
<script src="bisa-addon.js"></script>
<script src="main.js"></script>
```

`bisa-addon.js` is served by the platform at your addon's root — do not ship a copy (a bundle that
carries one is refused). Then:

```js
bisa.ready().then(function (hello) {
  document.documentElement.dataset.scheme = hello.theme.scheme;
  bisa.on("theme", (t) => (document.documentElement.dataset.scheme = t.scheme));
  if (bisa.granted("storage")) bisa.storage.get("city").then(({ value }) => …);
  bisa.on("visibility", ({ visible }) => { /* stop a clock nobody sees — under a browser tab; put away, the page is unloaded */ });
});
```

Every method is a promise that rejects with an `AddonError` — its `code` says why (`permission`,
`bad_params`, `rate_limited`, `quota`…) and its `message` is a sentence in the person's language, so
show it. Ask `bisa.granted(word)` before you ask for something, and say what the person would gain
by granting it.

**The rules a bundle keeps** (the platform names each one before a byte is copied): every file's
extension is one of `html css js mjs json svg png jpg jpeg gif webp ico woff woff2 ttf mp3 ogg wav
mp4 webm txt md`; no symlinks, no dotfiles, at most eight folders deep, 256 files, 2 MiB a file,
8 MiB in all; the entry page exists; no file is named `bisa-addon.js`, and no `addon.json` sits
among the files. Your page may load its own files and inline what it carries; it may not load a
remote script, fetch, open a frame or post a form — the platform's policy on every file says so, and
the frame's sandbox says it again. One declared permission widens one wall: `{media: {hosts,
youtube?}}` lets your page's own `<audio>` and `<video>` play from the `https://` hosts it names
(`*` for any) once the person granted it, and — with `youtube` — ask for YouTube's own player over a
box of your window ([the addon API](../reference/addon-api.md), `media.embed`); the platform shows
that player as a view of its own, so your page still opens no frame.

**Testing locally.** `bisa addon import ./my-addon --grant storage --enable` (or Settings ›
Catalog › Addons › *Import an addon*), then open the app: the window appears; the desktop's
diagnostic log (Settings › Node › Logging) records every refusal the bridge made — *a call was
refused*, with the addon, the method and the code. Edit, `bisa addon
remove acme.weather-pro`, import again — an installed bundle is a copy, never a link to your folder.

**Theme.** No permission is needed to follow the theme: `hello.theme.scheme` comes with every
ready and the `theme` event comes to every addon that listens. The `theme` permission is for the
one method that asks, `theme.get`. Follow it with a `[data-scheme="dark"]` block, and keep `prefers-reduced-motion` in
mind — a clock's second hand stops sweeping under it. A page whose window is `transparent` should
not declare `color-scheme: light dark`: the platform's frame is `color-scheme: light` — the scheme
of a page that declares none — and a page that disagrees is given an opaque backdrop.

**Hiding things.** An author `display` beats the browser's own `[hidden] { display: none }` — a
`<form hidden>` styled `display: flex` is shown regardless — so every page fences the attribute
first: `[hidden] { display: none !important; }`. An `<svg>` element has no `hidden` property at
all; switch faces or shapes with a `data-` attribute on a parent and a CSS rule, never `svg.hidden`.
The built-ins carry both rules and a test holds them.

**The testable half.** Rules with no DOM — a game's winner, a sanitiser, a conversion — belong in a
`logic.js` your page loads before `main.js`, written as `(function (root) { … root.MyAddon = api;
})(this)`: the page reads the global, and a Node test runs the file alone in a `vm`
(`desktop/src/scenarios/addonsLogic.test.mjs` does this for tic-tac-toe, the sticky note, the media player, Bug hunt and the three terminal games).
