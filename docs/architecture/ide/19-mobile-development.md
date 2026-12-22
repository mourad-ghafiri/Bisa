# 19 — Mobile Development: Flutter on the devices beside the code

The Project IDE develops Flutter apps for iOS and Android the way it develops for the web
([18](18-browser-and-servers.md)): the app runs on a **device** this machine can reach — the iOS
Simulator, an Android emulator, an Android phone plugged in — and the device's screen is **mirrored beside
the code**, in a document of its own; the person marks a spot on that screen and sends the capture
to an agent; the agent lists the devices, boots one, runs the app in a terminal and reads the
screen back through tools of its own. **Settings › Capabilities › Mobile Development** is the door
to all of it — off by default: on, it says what is installed, how to install the rest with the
official instructions, which platforms this machine develops for, and lets the person boot, shut
down and make simulators. A `mobile-developer` agent knows Flutter, the devices and the two stores;
the Workflow Agent reads one fact about this machine and stays universal.

The rules that decide the shape are the IDE's own ([01](01-trust-boundary.md)): the webview never
names a program or a path — the node probes the toolchain, lists the devices, captures a screen
and composes the one `flutter run` line; the Tauri shell runs that line through the login shell in
the checkout, as it runs the project's run command; nothing reaches an agent that is not a chip or
a tool's answer ([09](09-agents-in-the-ide.md)); and a tool list is a menu, not a permission — who
may ask is checked in the engine. Nothing here crosses a node: a toolchain, a simulator and a device
are facts about one machine, so no GEP kind is added ([09 — GEP](../09-protocol-gep.md)) — a
capture is an attachment, and it rides a message's context as a chip.

---

## What is on this machine

`crates/bisa-mobile-development` is the leaf that knows the programs — `flutter`, `xcrun simctl`, `xcodebuild`,
`adb`, `emulator`, `pod`, `java` — behind one port, `MobileDevelopmentTools`, with a `Real` implementation
and a `FakeMobileDevelopment` every test hands in. `EngineConfig.mobile_development` holds it, **`None` by default** like
`ssh` and `cli`: an engine nobody configured spawns nothing and answers *the mobile tools are not
available*; the node's CLI hands in `Real::default()`. Every program is run by absolute path, argv
only, with a null stdin, a hardened environment, a process group of its own and a budget after
which the child and everything it started are terminated; what a program writes is read up to a
cap. A program that keeps a window — `emulator -avd` — is started detached, watched until its
device is up, and reaped when it ends. `flutter run` is never spawned here: the app runs where a person watches it.

Where the programs are is resolved in one order (`resolve.rs`): the workspace's word
(`mobile_development.flutter.path`, `mobile_development.android.sdk`), then `PATH`, then the folders the official
installers use — `~/development/flutter`, `~/flutter`, `~/fvm/default`, `~/.pub-cache/bin`,
Homebrew's `bin`; the Android SDK from `ANDROID_HOME` or `ANDROID_SDK_ROOT`, read by name, else
Android Studio's `~/Library/Android/sdk` (`~/Android/Sdk` on Linux). A setting may be written with
`~`; one that names nothing is not passed over for another place — the examination says so
(`unusable_hints`). Nothing else of the environment is read.

The **toolchain** (`Toolchain`) is one examination with every part probed on its own, so a missing
Xcode says nothing about the Android SDK: Flutter's version and channel (`flutter --version
--machine`), Flutter's own doctor lines (`flutter doctor`, the category lines read into a state
each), Xcode's developer directory and version, the iOS simulator runtimes and device types
(`simctl list -j`), CocoaPods, the Android SDK folder with `adb`, the emulator and its images
(`emulator -list-avds`), Java. A question a program did not answer — it ran out of its time, it
could not be run — is named by its command line in `unanswered` (`flutter doctor`): a part absent
for that reason is not known to be missing.

The engine asks the machine **sparingly** (`mobile_development::MobileDevelopmentState`, the times
in `Budgets`, which `EngineConfig.mobile_development_budgets` hands in). **One examination runs at
a time**: a reader that arrives while one is under way waits on that one, so three screens and an
agent reading at once — or *Check again* pressed twice — ask the machine's tools once. An
examination that answered every question stands ten minutes; one that left a question unanswered
stands half a minute, so *Flutter's doctor timed out* is not the answer until the next *Check
again*. A reader waits **no longer than three minutes**: past that it is told the machine is
still being examined (503), the examination goes on, and its answer stands for the next reader. An
examination that fell over is said to whoever was waiting on it, and is never joined: the next
reader begins one of its own. *Check again* and any
`mobile_development.*` write forget what stood; a write also announces
`mobile_development_changed` twice — `what: toolchain` and `what: devices` — since a path or a
platform changed under both, and an examination begun before the write is neither joined nor kept:
it asked under other paths. Every examination announces `what: toolchain` when it ends.

The **devices** (`Device { id, name,
platform, kind, state, os, image }`) are the simulators `simctl` lists as available, what `adb devices -l`
sees — a running emulator named after its image, a phone by its model — and every emulator image
nobody started as a shut-down emulator, the ones that are up first. An emulator has two ids over
its life — its image's name while it is down, its `adb` serial while it runs — and `image` is what
says they are one device: a boot answers the device **under the id it runs as**, a shutdown under
its image's name again. A boot of a simulator that is down is `simctl boot` and `bootstatus -b`
(one that is up is answered as it stands); of an emulator, the image started detached and looked
for until `adb` lists it running — one that ends with a failure first is said at once. A shutdown
is `simctl shutdown`, or `adb emu kill` waited out of `adb`'s list. A screen is
`simctl io <udid> screenshot` into a file this call makes and removes, or `adb exec-out screencap
-p` — PNG for Android whatever was asked; a device that is not up is refused before any tool is
asked. One platform's tool failing is said beside the other platform's devices (`Listing.problems`),
never read as *no devices*: the engine answers `{devices, problems?}` — each problem the platform,
its sentence and the message behind it — and a device of a platform that could not be asked
answers **that failure**, not *no such device*. A platform that is off is not asked at all: a
machine that develops for iOS alone never starts `adb` for a list (`Platforms::only`); only a
device nobody lists makes the engine ask the other platform once, to tell *off* (409) from
*absent* (404).

A **mirror's frames read one listing**. A frame needs the device — its platform, its kind, its
state — and a listing costs two programs; a mirror asks for frames twice a second. So the engine
keeps the listing of the last two seconds (`Budgets::listing_ttl`) and a frame reads its device
from it, asking the machine only when the listing is older, does not hold the device, or a frame
of it just failed — the device may no longer be what the listing said. A boot, a shutdown, a
simulator made and a settings write forget it. A **capture** is never taken off a listing a
moment old: it asks the machine as it is now.

## The workspace's word

Five settings, all in the `mobile_development.*` group ([13](13-settings.md)): `mobile_development.enabled` (machine,
**off**) — the switch; `mobile_development.platforms` (machine, `both` · `ios` · `android`) — a device of a
platform that is off is not listed, not booted and not captured, and iOS is held off macOS with
the reason; `mobile_development.agents` (workspace or a project, `everyone` · `assigned` · `nobody`) — which
agents the mobile tools answer, *assigned* meaning the agents that carry the `flutter-development`
skill or the `ui-ux-design` skill (`mobile_development::assigned_by` — the one that builds the app
and the one that judges its screens), the General Agent and the Workflow Agent always; and the two
paths. The switch and the platforms are the machine's —
facts about this Mac that never sync.

`mobile_development::Access` reads them once per op, and `Access::refusal` says why an agent's request is
refused before anything runs: the switch (`OFF`), the policy against the agent (`NOBODY_MAY`,
`NOT_ASSIGNED`), the platform of the device it names (`PLATFORM_OFF`); no tools at all is
`NO_TOOLS`. **Whose word binds a session** is read as the embedded browser reads it
(`browser::project_of`): the project of the checkout a conversation is about, the project a
workflow step is placed in, the workspace's elsewhere — so a project that says *nobody* holds a
step running in it, whatever the workspace says. **Who is asking** is the agent the session
names, or the one its work item carries; a session **no agent can be resolved for** — a step
nobody is assigned to — is nobody's assignment: under *assigned* it is refused with
`NOT_ASSIGNED`, and it is never counted as one of the platform's own agents; under *everyone* it
asks like anyone. The routes are the person's: while the switch is off they answer 409 with the
sentence — except the status, read whether or not it is on, since what to install comes before
turning it on.

Every refusal and failure a person reads is a **message of the catalogue** with its arguments —
never an English sentence handed through. The crate hands reasons as values (`Refusal`, a failure's
`Detail`); `error_text::mobile_development` gives each its own `error-mobile-development-*` message
with the device's name and the wire's words for its kind and state as arguments, and a test holds
every one, for every kind and state, equal to what `Display` says. What a program itself printed
passes as it is.

## The routes and the tools

The node (`crates/bisa-node/src/mobile_development.rs`) answers `GET /mobile-development/status` (and `POST
/mobile-development/status/check` to examine again), `GET /mobile-development/devices`, `POST /mobile-development/devices/{id}/boot`
· `shutdown` · `show` · `look {scheme?, text_size?}`, `POST /mobile-development/simulators {name, devicetype, runtime}`, `GET
/mobile-development/devices/{id}/frame?format=` — the screen as image bytes for the mirror, `no-store`, never
kept — and `POST /mobile-development/devices/{id}/screenshot` — the screen stored as an attachment, answered
with the path of its named copy (`MobileDevelopmentShot`), the way a browser screenshot is. A checkout has
two more: `GET /workstreams/{wid}/mobile-development` says whether it holds a Flutter app (a `pubspec.yaml`
naming Flutter, and the `ios/` and `android/` folders beside it — the pubspec read as a regular
file and no more than a megabyte of it, so a pipe or a device under that name holds nothing up),
and `GET /workstreams/{wid}/mobile-development/run-command?device=` composes the one line a terminal runs —
`<flutter> run -d <id>`, the program quoted, in the checkout — for the **Tauri shell alone**: the
desktop's page never reads it and has no method for it. Nothing here runs on the threads that
answer requests: asking a program, reading a checkout, hashing and writing a capture are all
handed to the blocking pool.

A status tells what kind of failure it was: 503 for a node without the tools, a program that is
not installed and an examination still under way; 504 for a tool that did not answer in time; 502
for one that failed; 404 for a device nobody lists; 409 for the switch or a platform that is off;
400 for a call that makes no sense for the device — a phone booted, a shut-down simulator's
screen, an emulator's window, a phone's look. **Making a simulator** is held to the examination before `simctl`
is asked: a blank name, device type or runtime, an identifier this machine does not list and a
runtime it lists as unavailable are the caller's mistake (400) — a name (`iPhone 16`) is
`simctl`'s own to read, and an examination that left a question unanswered holds nothing back.

Agents get five tools on every menu (`crates/bisa-mcp/src/server.rs`, `Op::MobileDevelopment` in the intake):
`mobile_development_status`, `mobile_development_devices`, `mobile_development_boot`,
`mobile_development_screenshot` — answering a PNG's absolute path the agent reads with its own
tools, with no window open, in a goal that runs unattended as much as in a chat — and
`mobile_development_appearance`, which sets [the look of a device](#the-look-of-a-device). The status says every part its description names — the runtimes,
CocoaPods, `adb`, the emulator and its images, Java — a part that is absent as absent and a
question nobody answered as *not answered*; a listing says the image a running emulator is and a
platform that could not be listed; a boot answers the device **and the run line** — the Flutter
found here, the id the device runs as — or says no Flutter was found. The app itself is the
agent's to run: that line in a terminal, `r` to hot reload, never `-d chrome` — the guard refuses
the machine's browser ([11](../11-security.md)). What every session is told is one text,
`bisa_core::mobile_development::MOBILE_DEVELOPMENT_NOTE`, carried by a work item's first prompt and
a conversation's framing **only where the tools would answer that session**
(`mobile_development::would_answer`, read by `framing::mobile_development_note`): the node has the
tools, the switch is on, the workspace's word admits the session's agent, and its harness can call
the platform's tools at all. A session the tools would refuse is not told they are its own. The
MCP server's instructions carry one sentence always (`MOBILE_DEVELOPMENT_HINT`), since the server
cannot read the workspace's word.

The guard **asks** the person before a store submission and before every simulator is erased
(`store_submission`, `simulator_wipe`), each read as its tool writes it. A submission is `altool`,
`notarytool`, `iTMSTransporter`, a Gradle publish, and fastlane's `deliver`, `pilot`, `supply`,
`beta`, `release` and `upload_to_…` — bare, after one of fastlane's three platforms (`fastlane ios
release`, `fastlane mac release`, `fastlane android beta`), after `run`, and under `bundle exec`.
A wipe is `simctl erase all` or `delete all` however `simctl` was reached and whatever options of
its own stand before the verb (`xcrun --sdk iphonesimulator simctl erase all`, `simctl --set
<path> delete all`). The everyday lines — `flutter run`, `flutter test`, `flutter build ipa`,
`simctl boot`, `simctl erase <one device>`, `adb devices`, `pod install`, `open -a Simulator`, a
lane that submits nothing — fall through, and so does an Android app named by its package: `adb
shell am start -n com.android.chrome/…` names an app on the device, not this machine's browser.

### The look of a device

A screen is judged under more than one look: light and dark, and text at the size a person who
needs it larger has set. `mobile_development_appearance` — and `POST
/mobile-development/devices/{id}/look` for the person's side — sets either part or both on a
**simulator or an emulator that is up**, by the commands each platform's own tool documents and
no others (`Real::set_look`):

| Part | Wire | iOS simulator — `xcrun simctl ui <device> …` | Android emulator — `adb -s <serial> shell …` |
|---|---|---|---|
| `scheme` | `light` · `dark` | `appearance light` · `appearance dark` | `cmd uimode night no` · `cmd uimode night yes` |
| `text_size` | `default` | `content_size large` — Apple's default size | `settings put system font_scale 1.0f` |
| | `larger` | `content_size extra-extra-extra-large` — the largest standard size | `settings put system font_scale 1.3f` |
| | `largest` | `content_size accessibility-extra-extra-extra-large` — the largest there is | `settings put system font_scale 2.0f` — the 200% Android 14 scales to |

Three steps, because an iOS content size category and an Android font scale are not one unit
and the wire names neither: `default` puts a device back, `largest` is what a layout has to
survive, `larger` is the step between. A part left out is left as the device has it. **Nothing
is read first and nothing is put back**: the look stays on the device until it is set again, and
the tool says so, so an agent that turned a simulator dark says what it left it at. The answer is
the device and the parts that were asked — `{device, look}` — never a part nobody named, since
none was read.

Where each fact comes from, and what is not claimed:

- **iOS**: `xcrun simctl help ui` — Apple's own help for the command, on the machine — states
  `appearance [light | dark]` and `content_size [increment | decrement | desired_size]` with the
  twelve size names. That `large` is the default is Apple's
  [typography guidance](https://developer.apple.com/design/human-interface-guidelines/typography)
  (*Large (default)*).
- **Android, text**: `adb shell settings put system font_scale 1.2f` is the command Android's
  developer documentation gives for changing the text scale
  ([accessibility on TV](https://developer.android.com/training/tv/accessibility)) — a float,
  written with its `f`, which is the form used here; the setting is
  [`Settings.System.FONT_SCALE`](https://developer.android.com/reference/android/provider/Settings.System#FONT_SCALE);
  200% is the most [Android 14](https://developer.android.com/about/versions/14/features) says the
  system scales to. What an older Android does with 2.0 is not stated there and not claimed here.
- **Android, scheme**: Android's developer documentation does not give a command for night mode.
  `cmd uimode night [yes|no|auto|custom_schedule|custom_bedtime]` — *Set or read night mode* — is
  the `uimode` service's own help, in Android's source
  ([`UiModeManagerService.java`](https://android.googlesource.com/platform/frameworks/base/+/refs/heads/main/services/core/java/com/android/server/UiModeManagerService.java),
  its `Shell`), which also states what it prints once set: `Night mode: <mode>`. That line is
  read: a device that answers another mode did not take the one asked, and the call fails in
  the command's own words. A command that prints no such line is taken at its exit status.

What is refused, in words and before any program is asked (`look_refusal`, one rule for the real
tools and the fake): **a phone** — its look is its owner's to set on the phone — and **a device
that is not up**, which has no look to show yet. A look that names no part is refused before the
device is looked for (400; an agent is told what it may set), as is a word that is none of the
wire's. A tool's own refusal is a failure in its words (502); a part set before a later one
failed stays set, so the devices are announced (`mobile_development_changed`, `what: devices`)
whenever a tool was asked — and not when none was.

Left out, each for a reason: reading a device's current look (the tool sets, and says only what
it set); Increase Contrast, which `simctl ui` has and Android has no documented command for;
every size between the three steps; a phone of either platform.

## The Devices button

**Devices** sits beside **Browser** in the IDE's header on a checkout that holds a Flutter app,
while mobile development is on here (`shell/DeviceLauncher.tsx`; the words and the order are
`views/_workbench/devicesModel.mjs`'s). The main click is the one thing most worth doing: show the
device the app is running on; else run on the device that is up; else wait for one on its way up;
else boot a simulator or an emulator; else the setup. The caret lists every device of the platforms
that are on, up first, with its verbs by state — *Run on*, *Show*, *Stop the app on*, *Boot*,
*Shut down* — then what could not be listed, then *Check the setup…*, which opens the Settings
panel. An item that is held is **said, with its reason on a second line** (`MenuItem.hint`, the
kit's): a phone that is offline and what to do about it; an emulator that is there and not
answering, which is never booted over by its serial; a device with an act under way; *Shut down*
under a running app. A device to boot says its kind and state on that line, so two of one name are
told apart. *Run on* opens a terminal with the device named (`TerminalTarget.mobile`): the shell
asks the node for the run line, refuses a folder the node names outside the checkout, and runs
`sh -c <line>` through the login shell — a refusal is the node's own sentence, never one the shell
guessed from a status; the tab is labelled *flutter · <device>* and remembered as one across a
restart, and the store finds it again by workstream and device (`mobileDevelopmentRunSession`).
The count on the button is the devices that are up, and the button's accessible name starts with
the word on it (`launcherName`).

### One list, one busy device

The devices are read by **one store for every surface** — the button, a device document, its
strip tab, Settings (`shell/devicesStore.ts` over `devicesStoreModel.mjs`, which holds the rules
with no React and no client in them):

- **Followed while someone reads it, read when someone starts.** The bus is followed once for
  all of them (`mobile_development_changed`); the first surface in reads — nobody was following,
  so what is held may be from before a device booted or the switch was turned — and a later one
  only when nothing has answered yet or the last answer was a refusal.
- **A read asked for during a read is read again** — one request at a time, and never an answer
  taken before the ask.
- **A refusal is not a list.** *Off* — the list's one 409 — empties it; a failure keeps the last
  list and says why; a platform whose tool failed arrives beside the other's devices
  (`problems`), and each surface says it.
- **One device takes one act at a time**, whichever surface asks (`runOnDevice`, said through
  `shell/useDeviceActs.ts`): the busy device is busy everywhere, a second press says what is
  under way, an act answers once the list has been read — so nothing flips back to *Boot* for a
  device that is up — and one that failed frees the device and reads the list again.

## The device document

A device is a **document** of the workbench (`{ kind: "device", id }`), stored, saved with the
layout, and opened **beside the code**: a root with one pane and something in it is split and the
device takes the new half (`workbenchModel.openTabBeside`); a root already split, or with nothing
open, takes it like any document. Its strip tab wears the device's name, glyph and state from the
devices store, which is read only while a device tab is open. **The tab is its device's across a
boot**: it is kept under the device's key — its id, or an emulator's image, which its id leaves
when it boots (`devicesModel.deviceKey`, `deviceForTab`, `tabKeyFor`) — and the bar, the run
terminal and the mirror follow the id the node knows the device by now.

`views/_workbench/DeviceDoc.tsx` draws the bar — one row beside the code: its buttons' words fold
to their glyphs in a pane narrower than they fit in, each still the button's name, and the title
gives way before a button wraps (the OS left out, then the name shortened) — with the device and
where it stands, in a person's words: the act under way, *running the app*, *up*, or its state;
**Run**; **Reload**, **Restart**
and **Stop**, which type `r`, `R` and `q` into the run terminal found by workstream and device
(`writeToTerminalTab`, the one door to type into a terminal), held with *Run on this device
first* until there is one and until the shell has opened its terminal; **Window**, which brings
the Simulator forward; the camera's *Copy a screenshot* — through the kit's one door to the
clipboard (`ui/clipboard.ts`), which answers whether the picture landed —, *Save a screenshot
as…*, *Attach a screenshot to the Agent panel* (the camera's picture is a **screenshot**, the
page bar's word; a **capture** is a marked screen with its note), each row held with its reason
on its second line; the wand, with the captures waiting at its corner and in its name
(`markWandName`, the page wand's `WandCount`) — over the **mirror**: the node's frame, asked
again a few times a second (`FRAME_MS`, 500 ms) while the device is up and the window is awake —
**behind another window too**, since the app is touched in the Simulator's — slower after a
failure and stopped with a word after five (`deviceMirrorModel.mirrorCadence`). **The picture on
screen is always the last frame that arrived**: the mirror is two pictures, swapped — the next
frame loads in the one out of sight and takes the screen once it is whole (`pictureSources`,
`frameArrived`) — so a frame that fails and a mirror that pauses leave the last one drawn, never
a broken picture, and no frame is asked for before the mirror first polls. The mirror says **one
line about itself** (`mirrorStatus`, a polite live region): a capture being taken, a frame that
did not arrive, the window hidden, a device that stopped answering, with *Try again*; how to mark
is read out when the wand comes on and written only where the tray below is not already saying
it. A node that came back resumes
it, and frames that stopped ask the list whether the device is still there. A held button's
reason is the kit's to carry (`Button.disabledReason`): a wrapper the keyboard reaches, words a
screen reader reads. The device's whole title is a tip on the title itself, which takes the
focus.

The mirror is **watch-only**: a touch is made in the Simulator or emulator window, which *Window*
brings forward — a simulator cannot be told to tap, and one behaviour on both platforms beats a
tap on one. A press on the live picture is answered in words: for a few seconds the mirror's line
says it is a picture of the screen and where the app is touched (`mirrorStatus`'s `touched`). Where the mirror would be, a device that is shut down shows a boot door — waited for,
not pressed twice, while it boots, and no door for an emulator that is not answering —; one that
left, a word and *Look again*; a list that could not be read, its reason and a retry. **While
mobile development is off the document says so**, with a door to Settings, and asks the node
nothing: a tab left open is not a device that was unplugged.

## Captures

With the wand on, a drag over the mirror is a rectangle in device pixels — mapped through the
picture's drawn box under `object-fit: contain`, clamped to the screen (`markFromDrag`) — and a
click is the whole screen, which the strip under the picture also offers as a button: the
keyboard's path to a capture (a rectangle is drawn with a pointer). The screen is **captured at
that moment** (`POST …/screenshot`), since it changes under a running app, and the note box asks
its question — *what should change here*, or under a review *what to look at here*; each capture
becomes a numbered badge over the mirror and a line in the
tray (`captureModel.mjs`, `useDeviceCapture.ts`, `CaptureTray.tsx`). **A mark waits for its
note**: it is drawn dashed with the number it will take, a second one is not begun over it
(`beginRefusal`) — the press says so and leaves the keyboard in the note, and the held
whole-screen button says what waits first —, and the wand and
the waiting mark are the session's, under the tab's key, so a tab shown again still has them. The
captures already made stay in reach when the device goes down: they are pictures, not the device.

A capture is one chip kind across the wire:
`ContextRef::Capture { device, label, shot: AttachmentRef, mark?, note }` — framed for the agent
as `[capture] <label> · <device> · x 120, y 340 · 200×48`, the note and the file's name; the
transcript names the picture's path, made on demand from the attachment (`mobile_development::capture_path`),
and an image-taking harness receives the PNG itself, as it receives a photo. The same spot of the
same picture is one chip, its note the newer.

### What the tray asks for

The tray's doors are the annotation tray's, shared (`ContextTray.tsx`), and **what Send asks is
the caller's, as one value** (`TrayAsk` in `editorAgentModel`: the message, the tooltip, the
toast, the agent it leads with) — `editAsk` for an annotated page, `captureAsk` for a device's
captures; the shared tray draws and posts, and words nothing itself. A capture tray offers **two
requests**, both in sight before the message (a segmented control over `CAPTURE_MODES`):

- **Change this** — the agent changes the app's source for the marked spots, as noted, and the
  change is kept or undone in the conversation. The words name *the app's source*, never *the
  file*: a capture stands for no file.
- **Review this screen** — a design review of the screen as it is: what works, what does not and
  why, what to change, most important first — and **no file is edited**. It **leads with the
  UI/UX Designer** (`UI_UX_DESIGNER`, the catalog's slug, which is an installed catalog agent's
  id) when the workspace has it enabled and a checkout can address it, and with the project's
  default agent otherwise (`leadAgent`). Whoever the person picks on the chip is kept **per
  request**: who was picked for a change says nothing of who reviews.

What is asked is the draft's (`CaptureDraft.mode`, the session's, beside the captures): the
note's question, the empty tray's sentence, the request, the tooltip and the toast follow it, and
it outlives a send, an attach and *Clear* (`clearedDraft`) — the rows and the words leave, what
was being asked stays. Where a tray offers two requests, what is asked and the message are one
line and the doors the next, at every width; the agent chip and **Send** wrap as one.

**Send** posts to the checkout's conversation, one chip per capture; **Attach** puts the chips in
the Agent panel and sends nothing; *Clear* empties the tray at once, and its toast's *Undo* puts
the captures back (`useTrayClear`). **To a harness**
(`HarnessHandoffMenu`, [18](18-browser-and-servers.md) §Annotating a page) types the request into
a harness of the person's own, in a terminal — **only when they pick a row of its menu**; nothing
is typed on a mark, a note or a change of request, and terminal tabs are handed nothing else of
the platform's. A terminal reads a picture by its path, so the words (`captureHarnessWords`) are
the person's own, then the request — a change they keep or undo *by hand*, or the review —, a
short **design brief** (open each picture before the code; what leads the eye, spacing and
alignment, text size and contrast, touch targets, safe areas and system bars, the words; light
and dark, the largest text size), and one block per capture (`captureBlock`): the engine's own
first line for a capture, then the picture's path, then the note —

```text
[capture] iPhone 16 Pro · A1B2… · x 120, y 340 · 200×48
file: <the path of the picture's named copy>
The title is cut off at the largest text size
```

The path is the one the node answered the capture with (`MobileDevelopmentShot.path`), kept on
the capture for the session. The tray keeps its rows after this door, as the annotation tray
does.

### A capture, seen

On screen a capture's chip is a picture (`_studio/CapturePreview.tsx`): where another chip wears
a glyph it wears the capture small — the shared thumbnail a photo uses (`usePhotoThumb`), in a
box whose size never changes with what fills it — and its name opens the picture whole in a
popover, as the node holds it (`GET /attachments/{sha256}?as=image`): **the screen as it was when
it was marked**, which the mirror no longer shows, with the rectangle outlined where it was drawn
(`markBox`: the mark as shares of the picture's own size), the note and where. A line of the tray
is the same door, and so is the chip on a sent message. A picture this machine does not hold
shows the device's glyph, and the popover says so in words; a broken image is never drawn.

## Settings › Capabilities › Mobile Development

`views/_settings/MobileDevelopmentPanel.tsx` over `mobileDevelopmentSettingsModel.mjs`: the switch and the platforms
on one card — iOS held off macOS with the reason —; **the setup**, one row per component in the
order a person installs them — Flutter, Xcode, the iOS simulator runtime, CocoaPods, the Android
SDK with `adb` and the emulator, a virtual device, Java — each *found* with what was found, or
*missing* with the official guide's link and the command the person runs (shown whole, wrapped
between its words only, beside the button that copies it — never run by the platform), or *held*
with the reason when its side is off; then Flutter's
own doctor lines; *Check again* examines the machine now, and the last look is read again on the
window's focus and whenever the node says it examined the machine again — so a first read that
outlasted the page's own deadline mends itself. Xcode's command is the line Flutter's iOS setup
gives and Apple's page on Xcode components describes — select the Xcode that was installed, then
`xcodebuild -runFirstLaunch` — and not `xcode-select --install`, which installs the Command Line
Tools package (the three pages are named in the model, at `INSTALL`). **Devices** lists what the
machine can reach — the devices store's list, with a platform that could not be listed said
beside the other's — with *Boot*, *Shut down* and *Show* by kind and state: a device on its way
up, or there and not answering, has no verb; *Shut down* is held under a running app, with the
reason, as the Devices button holds it; the row with an act under way says which; each button is
named with its device. Then *Look again*, and *Create a simulator…* from a device type and a
runtime the status lists (a virtual Android device is made in Android Studio, the door says
where). **Which agents may use the devices** is the same three-way switch the browser has. The
two paths are the registry panel's under it. Every word of the panel is a message of its own
(`settings-mobile-development-*`).

## Agents

The catalog's **Mobile Developer** (`library/catalog/agents/mobile-developer.toml`) carries four
skills — `workstream-workflow`, `flutter-development` (the loop: status, devices, boot, `flutter
run` in a terminal, hot reload, screenshot, the two platforms kept in step, what the guard asks),
`app-store-publishing` and `google-play-publishing` (each a numbered procedure from the account to
the release, and an update; the submission the person's press) — and sits in *Engineering*. The
catalog cap is six skills, since every agent carries the browser's and the drawing skill beside up
to four of its own. The
`mobile-release` workflow template builds and runs on the devices here, checks, reviews, and puts
an **approval** before anything is submitted. The Workflow Agent is not told about mobile in its
prompt: its `GOAL` block gains one line — *Mobile: iOS and Android · Flutter 3.24 — mobile_development_devices
lists the simulators, emulators and phones here* — from the last examination, never a probe, and
only when the switch is on (`mobile_development::brief_line`); where the tools would not answer an
agent — the workspace says *nobody*, or the node has none — the line says so and names no tool.
The staff line for the Mobile Developer names Flutter, iOS, Android and the stores, which is how a
mobile goal reaches it.

### Design reaches the device

A screen in a mobile app is judged where it runs, as a page is: the catalog's **UI/UX Design**
skill ([06 § Skills](../06-agents-and-teams.md#skills)) has a device path beside the browser's.

- **The procedure.** *Look first* and *Verify* say how a mobile app is looked at —
  `mobile_development_devices`, `mobile_development_boot`, the app run as the Flutter skill says,
  then `mobile_development_appearance` for light, for dark and for the largest text with a
  `mobile_development_screenshot` after each, on each platform that is on. *When a tool refuses*
  covers the mobile tools refusing, a phone whose look is its owner's, and a session with no
  platform tools at all: judged from the source, and said in the report's first line.
- **The section.** *Native mobile*, read before the first edit of a mobile screen: the device
  look, the targets a finger finds, text that grows, safe areas and system bars, the navigation
  the platform owns, dark on a phone, what a screen reader hears, and what a screenshot cannot
  show. Every number is the platform's own — Apple's Human Interface Guidelines, Android's
  developer documentation, Flutter's API reference — with the page named beside it. It says
  what the tools do not do: they boot a device, set its look and capture it; they do not tap or
  type, so a screen past the one the app opens on is reached by the person.
- **Who is admitted.** Under `mobile_development.agents = assigned` a carrier of `ui-ux-design`
  is admitted as a carrier of `flutter-development` is — the UI/UX Designer, and the Developer,
  which carries the design skill too.
- **Who is told.** Where the workspace holds every agent to the skill (`design.agents`), the
  sentence a session reads names the device beside the browser
  (`bisa_core::design::DESIGN_NOTE_ON_DEVICE`) only where the mobile tools would answer that
  session — the rule the mobile note is said by (`mobile_development::would_answer`), so the two
  never disagree. A harness with no platform tools has the skill appended and is told it has none
  of the tools the skill names, of the browser or of a device.
- **The Mobile Developer comes with the skill and does not carry it.** Its six skills stay its
  six; its catalog file names `ui-ux-design` under `companions`, which an install and *Update
  from the catalog* bring with it. Its sessions read the skill with `skill_read`, sent there by
  the sentence above; the UI/UX Designer and the Design team speak of devices in their own words,
  and the Flutter skill sends its reader to the design skill for what a screen is judged by.

## Invariants

- The webview names a device's id and never a program or a path: the run line is the node's, run
  by the shell in the checkout — a folder the node names outside it is refused.
- Nothing runs on this machine's mobile tools unless the node was started with them; every test
  runs against `FakeMobileDevelopment`.
- The switch is off until this machine says otherwise; off, the routes refuse with the sentence,
  the launcher is not drawn, a device tab left open says the feature is off and asks the node
  nothing, and no session's prompt carries the note — the MCP
  server's one sentence (`MOBILE_DEVELOPMENT_HINT`) is said either way, since the server cannot read the switch.
- A session is told of the mobile tools only where they would answer it, and a refusal is decided
  by the word that binds it: its project's, then the workspace's. A session of no agent is nobody's
  assignment.
- A session is sent to a device by the design sentence only where the mobile tools would answer
  it, and a harness with no platform tools is never told a device's tools are its own.
- Under *assigned*, the skill that builds a mobile app and the skill that judges its screens both
  admit an agent, and nothing else does.
- The machine is examined by one examination at a time, and no reader is held past its budget.
- A device of a platform that is off is not listed, not booted, not captured — and its tools are
  not started for a list.
- A platform whose tool failed is said; it is never an empty list, and never *no such device*.
- A sentence a person reads is a message of the catalogue, with its arguments.
- A frame is never stored; a capture always is, and reaches an agent as a path, never bytes.
- A device's look is set by the commands its platform's own tool documents, on a simulator or an
  emulator that is up — never on a phone, never read first, never put back.
- The mirror asks for nothing while the window is hidden — and keeps running behind another
  window, where the app is touched —, and a device that stopped answering is said, not hammered.
- One device takes one act at a time across every surface, and the list a surface draws after an
  act is never one taken before it.
- A device's state and kind reach a person as words of the catalogue, never the wire's; a held
  control says why where the keyboard reads it.
- A mark waiting for its note is never replaced by the next one.
- The picture on a mirror is a frame that arrived whole — the last one, however the next fared.
- What a capture tray's Send asks is one value its model built: a change words the app's source
  and is kept or undone, a review edits no file, and the shared tray words neither.
- A review leads with the UI/UX Designer only where the workspace has it enabled and a checkout
  can address it; a person's pick always wins, and is kept per request.
- Nothing is typed into a terminal for a capture until the person picks that terminal, and what
  is typed names the picture by its path — never its bytes.
- A capture on screen is the node's own picture or the words that say it is not here — never a
  broken image, and its thumbnail's box never changes size.
- No GEP kind: a toolchain, a simulator and a device are one machine's facts.

## What is open

Known, written down, and not built by the pass that hardened this area (2026-11 to 2026-12).
Each is a limit of what the feature does today, said so that nobody reads a promise into the
page.

- **An iPhone plugged in is not listed.** iOS devices are read from `simctl` alone — the
  simulators. *A phone* on this page is an Android phone, read from `adb`: listed, its screen
  captured, never booted and its look never set. A device of a kind no tool here reads is refused
  in words — *… is a device: its screen is not captured from here*.
- **The tools do not tap or type.** An agent's five tools examine the machine, list the devices,
  boot one, capture a screen and set its look; the mirror is watch-only. A screen past the one the
  app opens on is reached by the person, in the Simulator's or the emulator's window, or by the
  app's own code — a route opened at launch, a test. Nothing here drives an app's interface, on
  either platform.
- **No tool reads a device's log.** What the app prints is in the *flutter · <device>* terminal
  the run line opened, the person's to read; an agent that runs the app in a terminal of its own
  reads its own run's output. There is no log route and no log tool: a crash that shows only in
  `logcat` or in the Simulator's log is fetched by hand.
- **iOS off macOS is held by the control, not by the key.** Settings holds *iOS* and *Both* with
  the reason on a machine that is not a Mac, and shows Android. `mobile_development.platforms`
  itself takes any of its three words on any machine — the CLI and the API write it — and the iOS
  side then reads as tools that are not installed: no Xcode, no simulators, and a listing that
  says what it could not ask.
- **A Flutter app is recognised at the checkout's root only.** `facts_of_tree` reads the
  `pubspec.yaml` in the checkout's root — a line `flutter:` or `sdk: flutter` — and takes the
  platforms from `ios/` and `android/` beside it. An app in a subfolder (a monorepo's
  `apps/mobile/`) gets no **Devices** button and no run line; a Flutter *package* or plugin,
  whose pubspec names Flutter too, is taken for an app; and nothing but Flutter is recognised —
  not a native Xcode or Gradle project, nor another framework's.
- **Skills are native files on Claude Code alone.** The Flutter skill and the design skill, with
  its *Native mobile* section, reach Claude Code as files in the platform's own folder; another
  harness that mounts the platform's servers gets the body and reads a section with `skill_read`;
  pi, omp and a custom harness get the whole text appended and none of the tools it names
  ([06 § Skills](../06-agents-and-teams.md#skills)). No other harness's own skills folder is
  written.
- **A capture typed into a harness is a path the harness must be able to open.** *To a harness*
  names the picture's named copy, which the node keeps outside the checkout; a harness that reads
  only inside its working folder cannot open it, and nothing is copied into the checkout for it.
- **A review is read from still pictures.** *Review this screen* sends the captures as they were
  marked: a pressed control, a scrolled list, motion and what a screen reader says are not in
  them, and the design skill's *Native mobile* section says what a screenshot cannot show.
- **A mark's picture is kept whether or not the mark is.** The screen is captured the moment a
  rectangle is drawn, before its note is typed, and stored as an attachment; cancelling the note
  drops the mark and leaves the picture. Attachments are content-addressed
  ([08](../08-persistence.md)) and nothing here deletes one.
- **What the shell itself refuses of a run is an English sentence.** *Run* opens the
  *flutter · <device>* terminal through the desktop's shell, which holds no catalogue
  ([17](../17-internationalisation.md)). A refusal of the node's comes through in the node's own
  words, a catalogue message; the shell's own four — a run asked outside a checkout, a run line it
  cannot read, a folder the node named outside the checkout or one that is not on this machine —
  are written in the shell, as its other terminals' are.
- **Settings shows a device's state; the Devices menu says why.** A row in Settings that has no
  verb — a device on its way up, one there and not answering — shows its kind and state alone.
  Why it cannot be used yet (*Plugged in and not answering: unlock it, and trust this computer*,
  an emulator still starting or stuck) is under the device's line in the **Devices** menu.

## Tests

| Invariant | Test |
|---|---|
| the parsers read each program's output on fixtures; the paths resolve in one order over a temp home; the run line is quoted; a PNG's size is read; a missing program is *not installed*; the fake records every call and moves a device it boots | `crates/bisa-mobile-development/src/*` unit tests |
| the mobile note names every tool, the run line and the one licence to stop, and says which platforms; the five keys hold their kinds and scopes; a capture round-trips as `kind: capture` with or without its mark | `crates/bisa-core/src/mobile_development.rs`, `settings.rs`, `message.rs` tests |
| a store submission and a simulator wipe are asked — fastlane's lane after its platform, after `run` and under Bundler; `simctl` behind `xcrun`'s options, its own options and its own path; the everyday Flutter, simulator and adb lines fall through, a lane that submits nothing and one simulator erased among them; `flutter run -d chrome` is the browser refusal, by a path, an option's value and a later line, and an Android package's name is not | `crates/bisa-security/src/builtin.rs` tests |
| no tools is said as such and off is said first; nobody and unassigned are refused and the skill is the assignment; a platform that is off hides its devices and refuses booting one, and a boot announces the devices changed; the toolchain is examined once until *Check again* or a `mobile_development.*` write; a screenshot is stored as an attachment and answered by path; the run line names the resolved Flutter and the checkout; the designer reads a `Mobile:` line only when the feature is on | `crates/bisa-engine/tests/it/mobile_development.rs`, `src/mobile_development.rs` unit tests, `src/framing.rs` tests |
| under *assigned* a carrier of the design skill is admitted and told of the tools, an agent with neither skill is refused in words that name both; the design sentence names the device only where the mobile tools would answer — the switch, the policy — and a harness with no platform tools is told it has none; the catalog's Mobile Developer comes with the design skill, does not carry it, and reads the device's sentence | `crates/bisa-engine/tests/it/mobile_development.rs`, `tests/it/design.rs`, `src/mobile_development.rs` unit tests, `crates/bisa-core/src/design.rs` tests |
| installing the Mobile Developer brings the design skill it does not carry, *Update from the catalog* brings it back, and the agent's record keeps its six; the skill's device path, its refusals and its *Native mobile* section are held, with the designer's and the Flutter skill's words | `crates/bisa-store/tests/it/catalog.rs`, `src/catalog.rs` bundle tests |
| a step placed in a project is held to that project's word; a session of no agent is refused under *assigned* and never counted as the General Agent; the prompt note is said only where the tools would answer — the harness, the policy, the project, a node without the tools — and the designer's line names no tool that would refuse; a step's first prompt carries the note under *everyone*, and not for a step nobody is assigned to under *assigned*, under *nobody*, or on a harness with no platform tools | `crates/bisa-engine/tests/it/mobile_development.rs`, `src/mobile_development.rs` unit tests |
| readers at once share one examination, two presses of *Check again* included; one that left a question unanswered does not stand for long; a reader waits no longer than the budget and the examination goes on; a settings write is announced and an examination begun before it is not kept; a tool that falls over is said and the next reader begins again — also when it fell after its reader stopped waiting; a simulator is created while the examination is still under way | `crates/bisa-engine/tests/it/mobile_development.rs` |
| a mirror's frames share one listing, read again after a failure, a change and a moment; a capture asks the machine now; one platform is asked alone and a platform that failed is said, by the list and by a device of it; a simulator of parts this machine does not list is refused before `simctl` is asked; a boot answers the run line of the device it became; a pubspec is a regular file read up to its bound | `crates/bisa-engine/tests/it/mobile_development.rs`, `src/mobile_development.rs` unit tests |
| every refusal and every failure's detail is a catalogue message that says what `Display` says, for every kind and state; the refusals a model hears and a person reads are one sentence | `crates/bisa-engine/src/error_text.rs`, `src/mobile_development.rs` unit tests; `crates/bisa-mobile-development/src/lib.rs` tests |
| through the binary, with the switch as a first launch leaves it: every route of the person's but the status refuses with the sentence, an agent's four tools that reach a device, through the real MCP server, refuse with it, and no session's prompt names the tools — the journey never turns the switch on and never reads the status, since the machine it runs on is not a test's to examine | the journey `crates/bisa-cli/tests/it/e2e/a_folder_served_and_a_browser_asked.rs`, its third test |
| every mobile route is 503 without the tools and 409 while off; the status, the devices, a boot, a capture and a made simulator read the fake; a frame is image bytes that are never cached; a Flutter checkout is recognised and its run line is the Flutter in the checkout | `crates/bisa-node/tests/it/mobile_development.rs`, `routes.rs` |
| a tool's failure is told by status with its sentence and its message — 504, 502, 400, a listing's `problems`, a simulator refused before `simctl`; a status still under examination is a 503 and the next read has it | `crates/bisa-node/tests/it/mobile_development.rs` |
| a device's look is set part by part, a part left out left alone, announced whenever a tool was asked and not otherwise; a look that names nothing, a device that is down, a phone, a device nobody lists and a platform that is off are each said; an agent sets one by the wire's words, a word that is none of them said back before any device is listed, under the same word on who may ask | `crates/bisa-engine/tests/it/mobile_development.rs` |
| a device's look over HTTP: 200 with the parts asked, 400 for a body that names no part, a word that is none of them, an unknown field, a phone and a device that is down, 404, 409 before the body is read, and a tool's own 502 · 503 · 504 | `crates/bisa-node/tests/it/mobile_development.rs` |
| every session holds the five mobile tools and the reference names them; a look that was set says its parts and nothing of running; the words an agent reads name the toolchain, the devices and the screen to read; the examination's words say every part the description names and what was not answered; a listing says the image and what could not be listed; a boot says the engine's run line or that no Flutter was found | `crates/bisa-mcp/src/server.rs` tests, `tests/it/intake.rs`, `tests/it/docs.rs` |
| the Mobile Developer carries four skills the catalog ships, six principles, a home in a team; the `mobile-release` template starts at `build` and loops from the tests and the verdict; every `snake_case` word in the new prose is a tool | `crates/bisa-store/src/catalog.rs` tests, `tests/it/catalog.rs` |
| a mobile run stays under the checkout and belongs to one; a refusal is the node's own sentence, whatever its status | `desktop/src-tauri/src/terminal.rs` tests |
| a mobile run tab carries its device, dedupes on it, says *flutter*, survives a restore and is found by workstream and device; the devices an app is live on, whichever checkout runs it | `desktop/src/shell/terminalsModel.test.mjs` |
| the list is followed while someone reads it and read when someone starts; a read asked for during a read is read again; *off* and a failure are told apart from a list and asked again; one device takes one act at a time, an act answers after the list, and one that failed frees the device and reads again | `desktop/src/shell/devicesStoreModel.test.mjs` |
| a device tab round-trips and is stored like a document; `openTabBeside` splits a single pane and puts the document in the new half; a device tab is saved with the layout | `desktop/src/views/_workbench/workbenchModel.test.mjs`, `ideLayoutModel.test.mjs` |
| a tab stands for its device across a boot; every state and kind the wire has is a person's word; the main click shows, runs, waits, boots or opens the setup; the caret lists each device's verbs by state and platform; a held item says why — an act under way, an emulator not answering, a platform or a list that could not be read; what an act did, what failed and what is already under way | `desktop/src/views/_workbench/devicesModel.test.mjs` |
| the mirror polls while up and awake — behind another window too — and backs off after an error; the picture on screen is the last frame that arrived, a missed one takes nothing off it and no frame is fetched twice; its one line about itself, written once; a drag maps to device pixels and a click is no rectangle; the boot door's words, with no boot for a device on its way up or not answering | `desktop/src/views/_workbench/deviceMirrorModel.test.mjs` |
| a capture is added with its picture and its path and removed with no id reused; a second mark waits for the first; the chips carry the picture and the mark; the same spot twice is one chip; what the tray asks for is the draft's and outlives the rows; a change words the app's source and never *the file*, a review edits nothing and says so; each request's message, tooltip, toast and leading agent are one value; the designer's id is the catalog file's slug; the note's question and the empty tray's sentence follow the request; a mark is its picture's shares, and none before the picture is measured | `desktop/src/views/_workbench/captureModel.test.mjs`, `contextChips.test.mjs` |
| a request leads with the person's pick, then its own agent where the workspace has it enabled and a checkout can address it, then the project's default; an annotated page's request is the edit it always was, byte for byte | `desktop/src/views/_workbench/editorAgentModel.test.mjs` |
| a capture as a harness reads it: the engine's own first line, held to `framing.rs` and `message.rs`, the picture's path — its name where no path was answered —, the note; the person's words lead, a change is kept or undone by hand, a review asks for no edit, the design brief is short and names what to judge, and the block ends the words | `desktop/src/views/_workbench/harnessHandoffModel.test.mjs` |
| the setup rows say what was found and the official way in — Xcode's the first launch, not the Command Line Tools — and hold a side that is off; the platforms control holds iOS off macOS; the devices' verbs follow kind and state, none for one on its way up or not answering, *Shut down* held under a running app, the busy row said, each button named with its device | `desktop/src/views/_settings/mobileDevelopmentSettingsModel.test.mjs` |
| the device document carries its marker, hook and tray, follows its device across a boot and says *off* as off; the Devices button follows the Browser one; the mirror reads its cadence and never pauses on the focus; one list, one busy device and one door for a device's acts across the three surfaces; *Copy the screen* goes through the clipboard door; the words are the feature's own; the page never reads the run line; a device tab is saved; Settings lists the panel; a capture is one chip kind across the wire, drawn as a chip of its own; the doors under a device's captures — what is asked is the draft's and worded by the model, the shared tray posts what it is handed, a pick is kept per request, the secondary doors fold only on the doors' own line, the message and the note keep a floor, a capture keeps its path, the note box asks the tray's question, a chip and a tray line wear the picture and open it, a picture not here is said, and a terminal is typed into only when a row is chosen | `desktop/src/scenarios/mobileDevelopment.test.mjs`, `harnessHandoff.test.mjs` |
| a body a tray posts is three named keys built by a model, listed with where it is built | `desktop/src/scenarios/bodiesFitTheSchema.test.mjs` |
