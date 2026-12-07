# Changelog

Every notable change to Bisa, newest first. The format is
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/); the versions follow
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). What is not released yet sits under
*Unreleased*; `just set-version <version>` turns it into the dated section a release ships as its
notes (`docs/contributing/release.md`).

## [Unreleased]

### Added

- **Hide a project or a group from the Project IDE's rail, and bring it back.** Point at a
  project — or at a group's, a goal's or a workflow's heading — and press the crossed eye that
  leads its buttons, or pick *Hide from the list* in its menu: it leaves the list at once and a
  note offers **Undo**. A quiet **Hidden** heading appears at the end of the tab with a count;
  open it and everything you hid is there, dimmed, each with an eye that puts it back where it
  was. Hiding is how the list looks on this machine (a new `rail.hidden` setting, beside
  `rail.order`) and nothing else: nothing is stopped or archived, a hidden project still opens
  from there, the heading wears the mark of every harness working in what it holds, following a
  link to a hidden project opens the heading, a renamed group stays hidden, and the order you
  gave the list is untouched. *Other projects* cannot be hidden; with every named group hidden it
  drops its header, as it does when nobody has made a group.
- **A toast can carry one button.** `ui/Toast`'s `info` / `ok` / `error` take an optional
  `{ action: { label, onClick } }` — the *Undo* above is the first. Every existing call is
  unchanged.

- **A device's captures can ask for a design review, not only a change.** The tray under a
  device's mirror offers two requests, both in sight before the message: **Change this** — the
  agent changes the app, kept or undone in the conversation — and **Review this screen** — a
  review of the screen as it is, which edits no file. A review **leads with the UI/UX Designer**
  when the workspace has it enabled, the project's default agent otherwise; the chip beside Send
  says who, and a pick is kept per request, so who was picked for a change says nothing of who
  reviews. The note box asks *what to look at*, the tooltip and the toast say the answer comes in
  the conversation, and what is asked stays with the device's captures for the session — it
  outlives a send. The annotation tray is unchanged: it asks for the edit it always did.
- **To a harness, for a device's captures.** The annotation tray's door, in the capture tray: the
  request typed into a harness of your own — a new terminal, or one that is open — and **only
  when you pick it**. A terminal reads a picture by its path, so each capture goes as the line an
  agent reads (`[capture] <name> · <device> · x 120, y 340 · 200×48`), `file:` and the path of
  the picture's named copy, then the note; your own words lead, and a short design brief follows
  (open each picture first; what leads the eye, spacing, text size and contrast, touch targets,
  safe areas, the words; light and dark, the largest text size). A change sent this way is kept
  or undone by hand, and the words say so.
- **A capture can be seen.** Its chip — above a composer and on a sent message — and its line in
  the tray wear the picture small and open it whole: the screen as it was when it was marked,
  the rectangle outlined where it was drawn, the note and where. The small picture is the shared
  thumbnail a photo uses; a picture this machine does not hold shows the device's glyph, and the
  popover says *The picture is not on this machine* instead of a broken image.
- **A device's look can be set: light or dark, and the size of its text.** A fifth mobile tool,
  `mobile_development_appearance`, and `POST /mobile-development/devices/{id}/look` set either
  part or both on a simulator or an emulator that is up — `scheme` is `light` or `dark`,
  `text_size` is `default`, `larger` or `largest` — so a screen can be looked at the way people
  with other settings see it. Each part is set by the command its platform's own tool documents
  (`simctl ui … appearance` and `content_size`; `cmd uimode night` and `settings put system
  font_scale` over `adb shell`), a part left out is left as the device has it, and nothing is
  read first or put back: the look stays until it is set again. A phone's look is never set from
  here, and a device that is not up is refused in words. The tool is on every agent's menu and
  held to the same word on who may ask as the other four. Additive: no existing route, tool or
  answer changes.
- **A device says which emulator image it runs.** `Device` gains `image`, the image's name: a
  shut-down emulator's id is that name and a running one's is its `adb` serial, and `image` is
  what says the two are one device. A simulator on its way up is `booting`. A setting for the
  Flutter or Android SDK path may be written with `~`, and one that names nothing is said by the
  examination (`unusable_hints`) instead of leaving a silent *not installed*. All additive.
- **A device list says what it could not ask.** `GET /mobile-development/devices` and the
  `mobile_development_devices` tool answer `problems` beside `devices` — the platform whose tool
  failed, its sentence and the message behind it — instead of leaving that platform out, and a
  device of that platform answers the failure rather than *no such device*. The examination
  names the questions a program did not answer (`toolchain.unanswered`, by command line), so a
  part absent because Flutter's doctor timed out is not read as *not installed*. Both additive.
- **The whole screen can be marked from the keyboard.** With the wand on, a strip under a
  device's mirror offers *Mark the whole screen* as a button, where a capture needed a pointer
  before; a rectangle is still drawn with one.
- **A menu item can carry a second line** (`MenuItem.hint`, the kit's `Menu`): what its label
  does not say, or why it is held — drawn at full strength while a held item's label fades. The
  Devices menu is its first user.
- **The mobile tools say what they promise.** `mobile_development_status` prints the iOS
  runtimes, CocoaPods, `adb`, the emulator and its images and Java — its description named them
  and its answer did not — with what was not answered and any setting that names nothing here;
  `mobile_development_boot` answers the run line with the Flutter found on this machine and the id
  the device runs as, or says that no Flutter was found, where it printed a bare `flutter run`.
- **Design reaches the device.** The catalog's **UI/UX Design** skill looked at pages only; a
  mobile app is now looked at where it runs. Its procedure has a device path beside the
  browser's — `mobile_development_devices`, `mobile_development_boot`, the app run as the Flutter
  skill says, then `mobile_development_appearance` for light, for dark and for the largest text
  with a `mobile_development_screenshot` after each, on each platform that is on — and *When a
  tool refuses* covers the mobile tools refusing, a phone whose look is its owner's, and a
  session with no platform tools at all. An eleventh reference section, **Native mobile**, is
  the floor for a mobile screen: the targets a finger finds, text that grows, safe areas and
  system bars, the navigation the platform owns, dark on a phone, what a screen reader hears,
  and what a screenshot cannot show — every number the platform's own, from Apple's Human
  Interface Guidelines, Android's developer documentation and Flutter's API reference, each
  page named beside it. It says what the tools do not do: they do not tap or type.
- **A catalog agent can come with a skill it does not carry.** An agent's catalog file may name
  `companions`: skills an install and *Update from the catalog* bring with the agent, which its
  record never holds — so they ride no prompt and count toward no cap. A catalog row's
  `requires` lists the carried skills and then the companions, so the install plan names both.
  The **Mobile Developer** comes with `ui-ux-design` this way and keeps its six skills; the
  catalog reference says *comes with* on its row. Additive: no wire shape changes.

### Changed

- **From a terminal, files open in the IDE and folders do not.** ⌘-click a folder a shell or a
  harness printed — one of the project or one anywhere on this machine — and its card now offers
  *Reveal in Finder* and *Copy the path*; *Open in the IDE* is offered for a file alone. A folder
  outside every project loses *Open in the IDE* on every surface, since it could never open, and
  a path that is not on this machine says *Not found on this machine* and offers the copy alone.
  Everywhere else a folder of a project still opens that project, and a file's card is unchanged.

- **A picture or a PDF from outside a project is drawn as itself.** A file opened by its path from
  anywhere on this machine — a screenshot a harness saved under `/tmp`, a PDF in Downloads;
  dropped, picked with `⌘O`, or *Open in the IDE* on a path a terminal printed — opened in the
  text editor as *binary* when it was not text. A picture, a PDF, a recording, a spreadsheet, a
  Word document and a deck now open as they do inside a project: the same viewer, the same
  toolbar, the same 256 MiB limit said with the file's size and *Reveal in Finder*. The desktop
  shell reads the bytes — the node still never learns a path outside its roots — and refuses past
  the limit before reading anything. Such a file is read when its tab is shown: nothing watches a
  file outside a project, so a read that failed offers *Retry*. The crumbs above a file from
  outside a project — in the editor too — now start at the root of the disk (`/ › opt › shots ›
  after.png`), so its path never reads as a folder of the project; its folders are plain text
  where they were buttons that did nothing. Additive: one shell command, no wire shape changes.

- **A dimmed row in the Project IDE's rail keeps its buttons at full strength.** An archived
  project's row, and one whose folder is missing, fade what they say — as before — and no longer
  fade the buttons that appear on them: a verb you reach for is never a faint one.

- **A tray of chips keeps its message readable in a narrow pane.** The message field under an
  annotated page and under a device's captures has a floor, and the doors wrap below it instead
  of squeezing it to a few letters; the agent chip and **Send** wrap as one, so Send is never
  parted from the agent it sends to. Where a tray offers two requests — a device's captures —
  what is asked and the message are one line and the doors the next, the same at every width.
- **A mark that waits for its note says so in words that fit either request**: *Add the note for
  the marked spot, or cancel it, before marking another.*
- **A workflow step nobody is assigned to is not one of the platform's own agents.** Under
  `mobile_development.agents = assigned` a session whose agent cannot be resolved was counted as
  the General Agent and admitted to the mobile tools; it is refused now, with the sentence that
  says to attach the skill or set the policy to *everyone*. Under *everyone*, the default, nothing
  changes.
- **Making a simulator of parts this machine does not list is the caller's mistake** — a 400
  said before `simctl` is asked, where `simctl`'s own refusal came back as a 502: a blank device
  type or runtime, an identifier the examination does not list, a runtime it lists as
  unavailable. A name (`iPhone 16`) is still `simctl`'s to read, and an examination that left a
  question unanswered holds nothing back.
- **A `mobile_development.*` setting written is announced** — `mobile_development_changed` with
  `what: toolchain` and with `what: devices` — so an open Settings panel and the Devices list
  read again without a reload.
- **A device's mirror keeps running while Bisa's window is behind another.** It paused whenever
  the window lost the focus — which is what happens the moment the app is touched in the
  Simulator's window, as the *Window* button tells you to — and showed a frozen picture as if it
  were live. It pauses now only when the window is hidden, and says one line under the picture
  whenever what is shown is not the device's screen: a frame that did not arrive, the window
  hidden, a device that stopped answering.
- **A device's bar is one row beside the code.** In a pane narrower than its words fit in — a
  device in half a window — the bar's buttons fold to their glyphs, each still named for the
  keyboard and on hover, and the title gives way before a button wraps: the OS is left out, then
  the name shortened. A wide pane reads as before.
- **The setup shows the command it copies.** A missing component's command is written out whole
  beside *Copy the command* — wrapped between its words only — so a line pasted into a terminal,
  Xcode's with `sudo`, is read first.
- **A device tab left open while Mobile Development is off says so**, with a door to Settings,
  and asks the node nothing — where it read *This device is not here: it was unplugged*.
- **The setup's command for Xcode is Xcode's first launch.** The row offered `xcode-select
  --install`, which installs the Command Line Tools package, not Xcode; it now gives the line
  Flutter's iOS setup and Apple's page on Xcode components give — select the installed Xcode,
  then `xcodebuild -runFirstLaunch`. The platforms' hints no longer speak of iPhones, which are
  not listed from here.
- **Under `mobile_development.agents = assigned`, the UI/UX Design skill admits an agent as the
  Flutter Development skill does** — the agent that judges a screen reads it on the device, as
  the one that builds it does. An installation that set *assigned* admits two more of the
  catalog's agents than before: the **UI/UX Designer** and the **Developer**, which both carry
  the design skill. The refusal names both skills now (*this agent carries neither the Flutter
  Development skill nor the UI/UX Design skill — attach one in Agents…*), and so do the
  setting's help and the Settings panel's sentence. Under *everyone*, the default, and under
  *nobody*, nothing changes.
- **The sentence that sends a session to the design skill names the device where the mobile
  tools would answer it** — *look at the result in the embedded browser — or on a device,
  through the mobile tools, when the work is a mobile app* — and the browser alone everywhere
  else: Mobile Development off, the policy against the agent, a node without the tools. The
  rule is the one the mobile note is said by, so a prompt never sends an agent to tools that
  would refuse it.
- **The catalog's words speak of devices.** The UI/UX Designer's description and prompt, the
  Design team's purpose, the Mobile Developer's prompt (light, dark and the largest text for a
  change a person sees) and the Flutter Development skill, which now sends its reader to the
  design skill for what a screen is judged by. An installed copy is yours and is not rewritten:
  *Update from the catalog* brings the new words, and the design skill with the Mobile Developer.
- **A resumed harness waits at its prompt.** A harness that continues its latest session in a
  terminal — the menu's *resume*, the rail's *Resume … here*, a second launch where it has run
  before — comes up with its conversation loaded and is left there: nothing is typed for you.
  Until now the tab typed *Continue where you left off.* as soon as the prompt was drawn, so a
  resumed harness set off on its own. The switch is the one that was already there,
  **Start a resumed harness** (`terminal.resume_start`, Settings › Project IDE › Terminal), and
  its default moves from on to **off**. A machine that set the switch keeps what it set; one
  that never did now waits, and turning the switch on brings the nudge back as it was — once
  the prompt is drawn, once, never after you typed. When the settings cannot be read the
  desktop starts nothing either. A request handed to a harness by *To a harness* is still
  typed: you pressed for that one.

### Fixed

- **⌘-click on a path in a terminal → *Open in the IDE* opens it.** *Reveal in Finder* worked
  where *Open in the IDE* did nothing useful, in four ways, each fixed. A long path a harness's
  frame broke onto the next row under a margin was read only to the end of its row — a folder, or
  nothing — so the editor was handed a folder; such a path is now read whole from the row it begins on, and
  the longest reading that **is a file** is the one the card names and opens (being there is the
  judge: a row that merely follows opens nothing it should not). The card offered *Open in the
  IDE* for any path outside the project without knowing what it was; the desktop shell now looks
  first — a file, a folder, nothing (`look_at_paths`: metadata only, a click's few paths) — and a
  card offers only what will work. A `~/…` path outside the project was never expanded, so it
  neither opened nor revealed; the shell reads the `~` and both acts take the absolute path. And
  the loose-file door set an address for a path its tab store had refused, leaving nothing drawn;
  it now opens what names a file and says what it left out. An ignored folder of the project
  named by its absolute path is said as a folder too, instead of opening as a document that
  cannot be read.

- **Sending a device's captures no longer tells the agent to edit "directly in the file".** A
  capture is a picture of a running app — there is no file it stands for — and the request was
  worded as an annotated page's. A change now asks for *the app's source* to be changed for the
  marked spots, as noted, kept or undone in the conversation; nothing else of the message moved.
- **The platforms setting no longer promises iPhones.** The help of
  `mobile_development.platforms` said *iOS: the simulators and iPhones alone*; an iPhone plugged
  in is not listed — iOS devices are the simulators, read from `simctl`. The sentence says so
  now, and the Mobile Development page has a **What is open** section that names this and the
  feature's other limits as they are: the tools do not tap or type, no tool reads a device's log,
  iOS off macOS is held by the control and not by the key, a Flutter app is recognised at the
  checkout's root only, and skills are native files on Claude Code alone.
- **The scenarios guide's two mobile rows say what happens.** *Ship an MVP from a design link*
  had a simulator's screen "read back" with no tool behind the words; the row names the two that
  do it — `mobile_development_appearance` for light, dark and the largest text,
  `mobile_development_screenshot` after each — the design skill's *Native mobile* floors, and
  that no tool taps. *Wipe and re-provision the test devices nightly* said wiping *a* simulator
  is a guard ask; the rule asks for wiping every simulator at once, and the row says so.
- **A harness with no platform tools is no longer told to look in the embedded browser.** Where
  the design skill is appended to a prompt — pi, omp, a custom harness — the sentence beside it
  said to *look at the result in the embedded browser the way it says*, a tool that session does
  not have. It says now that the session has none of the platform's tools, of the browser or of
  a device, and sends it to the skill's own word for that: judge from the source and say the
  rendered check did not run.
- **The design skill no longer says its sections are files beside it on Claude Code.** That is
  true only for an agent that carries the skill; a session sent to it by the workspace's word
  reads it with `skill_read` and has no such files. The body names the tool, and says a file
  names its own neighbours where the skill arrived as one.
- **The Flutter Development skill lists all five mobile tools.** Its table stopped at four and
  left `mobile_development_appearance` out, so its carrier was never told of the tool it has.
- **Copy the screen copies.** A device's *Copy the screen* wrote to the webview's own clipboard
  seconds after the click that asked, which the webview refuses; it goes through the shell's
  clipboard now, as a browser tab's shot does, and says so when the clipboard refuses.
- **A missed frame leaves the last one on screen.** A frame that did not arrive — a device that
  stopped answering, a node away for a moment — replaced the mirrored picture with a broken-image
  mark, though the mirror was said to keep it. The next frame loads out of sight now and takes
  the screen only once it is whole, so the picture is always the last frame that arrived; a
  mirror that opens in a hidden window asks for no frame at all.
- **An emulator keeps its tab and its run across a boot.** Booted from its own document, an
  emulator's id changed under the tab, which then read *This device is not here*; a tab is kept
  under the emulator's image now, the Devices button opens the device a boot answered, and the
  bar, the run terminal and the mirror follow the id it has once it is up.
- **The device list is the node's, on every surface.** A list refused while the feature was off
  was kept as if it had been read, so turning the switch on, or a platform, changed nothing until
  *Look again*; a read asked for while another was out was answered by that one — a list taken
  before the boot it followed; a failed act and a mirror that stopped never read again. The
  button, a device document and Settings share one list that is followed while anyone reads it,
  read again after a refusal, a failure and an act, and never answered from before the ask. A
  platform whose devices could not be listed, and a list that could not be read, are said where
  the devices are — in the menu, the document and Settings — instead of *no device here*.
- **One device does one thing at a time, wherever it was pressed.** *Boot* in Settings and *Boot*
  in the menu could both run on one device, and Settings greyed every row with nothing saying
  which was busy. The busy device is busy on all three surfaces, says what is under way, and a
  second press is answered with it.
- **An emulator that is not answering is not offered *Boot*** — in the menu, the document's door
  and Settings; it is said, with what to do. A device on its way up is waited for, not booted
  twice.
- **Settings does not shut a device down under a running app**, as the Devices menu never did;
  the button is held, with the reason.
- **Reload, Restart and Stop wait for the run's terminal.** Pressed in the moment between *Run*
  and the shell opening its terminal, each failed with *something unexpected stopped it*; they
  are held until the terminal takes keys, and a key that cannot be sent says so.
- **A second mark no longer replaces the one waiting for its note.** A rectangle drawn while the
  note box was open threw the first capture away without a word; the first stays, drawn where it
  was made with the number it will take, and the press leaves the keyboard in its note. The
  wand and a mark waiting for its note survive a tab switch, and the captures already made stay
  in reach when the device goes down.
- **A held verb says why.** The Devices menu's reasons — *plug it in, unlock it and trust this
  computer* for a phone, *stop the app first* for a shutdown — were written and never drawn;
  each is the item's second line. In a device's bar and in Settings a held button's reason is on
  an element the keyboard reaches, and each Settings button is named with its device.
- **The keyboard stays where the work is.** Booting from a device's door, adding or cancelling a
  note, sending or clearing the tray, and a Settings row whose buttons change after an act each
  dropped the focus on the page; it is put back in the document or on the row's next verb.
- **A device's state is said in words.** The bar showed the wire's `offline` and `booting`, and
  Settings its `physical` and `shutdown` beside translated ones; every state and kind is a
  message, and one this version does not know is said as that. A capture's label, a chip's
  detail, the platforms' note off macOS and the trays' names are whole messages rather than
  pieces joined in code; the panel's words are its own, not other panels'; a terminal's
  *exited* line is the window's language.
- **A run that cannot start says the node's reason.** A checkout the node did not know was
  reported as *mobile development is off, or this checkout has no Flutter app* — neither of
  which that answer means; the node's own sentence is shown, whatever the status.
- **The setup mends itself after a slow first read.** A first examination that outlasted the
  page's read deadline left *timed out* on the panel until *Check again*; the panel reads again
  when the node says the examination ended, and no longer re-attaches its focus listener on
  every render.
- **A device tab with no name yet is not *Device emulator*.** A short id is shown whole; only a
  simulator's long identifier is cut.
- **Booting a shut-down iOS simulator works.** The boot was refused — *is a simulator: it is not
  booted from here* — by a check written the wrong way round: only a simulator that was already
  up was booted. Every *Boot* button and the `mobile_development_boot` tool were affected.
- **Booting an Android emulator answers the emulator, not *no device*.** A stopped emulator is
  listed under its image's name and a running one under its `adb` serial; the boot looked for the
  old id afterwards and answered 404 while the emulator was up. A boot now answers the device
  under the id it runs as, and a shutdown under its image's name again.
- **An emulator that fails to start is said at once**, with its exit status, instead of after
  the whole two-minute boot budget; one that is there and not answering is no longer started a
  second time by its serial.
- **A shutdown that `adb` refused is a failure**, not a success, and a shutdown waits for the
  emulator to leave `adb`'s list before it answers.
- **A tool that fails while listing is said**, beside the other platform's devices, instead of
  being read as *no devices*; a platform that was not asked for is not asked, so `ios` alone
  never starts `adb`.
- **A time limit covers what a tool started too.** A tool past its budget is ended with its whole
  process group, a finished tool is never waited on while something it started still holds its
  output, what a tool writes is read up to a cap, and an emulator's process is reaped when it ends.
- **The Simulator's window**: a missing Simulator app is a failure, not a success.
- **Flutter's doctor is told the Android SDK** the examination found, so it no longer reports the
  SDK missing beside a status that shows it; the status shows the `adb` a listing would use.
- **A screenshot of a simulator that is not up is refused in words** before any tool is asked, as
  the documentation said; a capture larger than the cap is refused, never handed on clipped.
- **One odd entry in a simulator listing costs only itself**, not the whole list, and a category
  Flutter's doctor flags with a sign this reader does not know is kept.
- **A device id that cannot be quoted is refused** when the `flutter run` line is composed,
  never written bare.
- **A project's word on the mobile tools holds for a step running in it.** The agent's request
  was judged by the workspace's `mobile_development.agents` whenever the session was a workflow
  step, so a project set to *nobody* was passed over; the project a step is placed in binds it
  now, as it already did for a conversation about a checkout.
- **A session is told of the mobile tools only where they would answer it.** The prompt's note
  was given whenever the switch was on — to an agent the policy refuses, on a node started
  without the tools, to a harness that cannot call the platform's tools — and each then met a
  refusal. The Workflow Agent's `Mobile:` line names no tool where none would answer.
- **The machine is examined once, however many are reading.** Every reader with nothing cached
  started its own examination — Flutter's doctor, `simctl`, `adb`, each several times at once when
  a window opened; readers now share the one under way, each waits at most three minutes and is
  told the machine is still being examined while it goes on, and an examination that left a
  question unanswered is kept for half a minute instead of ten. One that fell over is said to
  whoever was waiting and is never joined by the next reader.
- **A mirrored screen no longer lists every device for every frame.** Each frame ran `simctl`
  and `adb` to find its device, twice a second; frames read the listing of the last two seconds,
  and the machine is asked again after a failure or a change. A machine that develops for one
  platform no longer starts the other's tool for a list.
- **Refusals and failures of the mobile tools are catalogue messages.** *It is not booted from
  here*, *nothing is on its screen*, *it answered nothing* and their kin were English sentences
  passed through a message that only repeated them; each is a message of its own with the
  device's name, kind and state as arguments. Two refusals an agent hears — *nobody* and *not
  assigned* — gained the catalogue twins the others had.
- **Nothing that waits on the machine runs on a request's thread**: a checkout's Flutter facts,
  the run line and a capture's hashing and writing moved to the blocking pool. A `pubspec.yaml`
  is read as a regular file and up to a megabyte, so a pipe under that name holds nothing up.
- **The guard's two mobile rules cover their own cases.** `fastlane ios release`, `fastlane mac
  release` and `fastlane run upload_to_testflight` are asked like `fastlane release`; so is every
  simulator erased through `xcrun --sdk <name> simctl erase all`, `simctl --set <path> delete
  all` or `simctl` by its path. Starting an Android app by its package — `adb shell am start -n
  com.android.chrome/…` — is no longer refused as *the machine's browser*.

## [0.9.0] - 2026-11-17

### Added

- **The connectors guide says what is open.** A closing *What is open* section names the three
  platforms left out and why (Salesforce, Dropbox, Shopify), the operations left out of a
  built-in, that a built-in reads one page and calls one hosted address, the two with no *Check*,
  that a parameter's text is trimmed at its ends, and that no built-in was called against a live
  account while it was written. The count in the guides is forty-five, the scheme count seven,
  and two scenario rows that named a custom connector now name a built-in.

- **Six more built-in connectors — commerce, support and messaging** (45 in the catalog), each
  pinned to its platform's own documentation, cited in the file, with reads and ordinary creates
  only — nothing deletes, and every write is marked as one:
  - **Stripe** — the balance, customers, invoices, charges, subscriptions and products read; a
    customer created or updated. **Nothing moves money.** The two writes are the first built-in
    form bodies and carry an `Idempotency-Key`, so a retried write happens once.
  - **Zendesk** — tickets listed, searched and read with their comments, a ticket opened, a
    comment added (an internal note unless made public), a status changed.
  - **Mailchimp** — audiences and members read, a member added, updated or noted, campaigns and
    their reports read. **No campaign is sent.**
  - **SendGrid** — one plain-text email to one address, statistics, bounces, templates and
    contact lists read, one marketing contact added or updated.
  - **Twilio** — one text message sent, messages, calls and phone numbers read.
  - **Box** — a folder listed, a file's details, search, a folder created, comments read and
    added, as an app's service account on the `client_credentials` scheme.

  **Shopify is not in this set**, as the plan allowed; Box takes its place. Shopify no longer lets
  a store owner create an app with a permanent token, and what replaced it signs in at an address
  on the shop's own domain and sends its token in a header of Shopify's own — two things no auth
  scheme here writes yet.

- **Six more built-in connectors — work tracking and support** (39 in the catalog), each pinned
  to its platform's own documentation, cited in the file, with reads and ordinary creates only —
  nothing deletes, and every write is marked as one:
  - **Airtable** — bases, tables and records listed and read, a record created, a record updated
    with a PATCH, so the fields not named stay.
  - **Asana** — workspaces, projects and a project's tasks, a task created, updated or completed,
    a comment added.
  - **ClickUp** — workspaces down to lists, a list's tasks, a task created or updated, comments
    read and added.
  - **monday.com** — boards and their items over GraphQL, an item created, a column set, an
    update posted; the API version is named on every call.
  - **Todoist** — projects and tasks, tasks by a Todoist filter, a task added, updated or
    completed, a comment added. Its reference page could not be read past its first sections, so
    the paths and field names are taken from the source of Doist's own two clients.
  - **Intercom** — contacts listed, found, created and updated, a note on a contact,
    conversations read. No reply in a conversation yet.

- **Six more built-in connectors — collaboration, sales and design** (33 in the catalog), each
  pinned to its platform's own documentation, cited in the file, with reads and ordinary creates
  only — nothing deletes, and every write is marked as one:
  - **Microsoft Teams** — the teams you are in, their channels and messages, a post to a channel,
    a reply in a thread, your chats read. Work or school accounts only.
  - **Zoom** — a user's scheduled meetings listed, one read, one scheduled. The first built-in on
    the `client_credentials` scheme: a Server-to-Server OAuth app, no browser.
  - **HubSpot** — contacts, deals and companies listed and read, one created, a contact updated.
  - **Pipedrive** — deals, people and organizations listed and searched, a deal added or updated,
    a person, an organization or a note added; calls go to the company's own domain.
  - **Calendly** — event types, scheduled events and their invitees, a single-use booking link.
  - **Figma** — a file, its nodes and its comments, nodes rendered as images, a comment posted.

  **Salesforce and Dropbox are not in this set**, as the plan allowed. Salesforce's documentation
  could not be read (its sites refuse automated reading), and nothing is written from memory.
  Dropbox's documentation takes a plain-`http` redirect only for "localhost URIs" and does not say
  that `127.0.0.1`, which this platform's redirect uses, is one. Calendly and Figma take their
  places.

- **Six more built-in connectors — documents, tasks, mail and files** (27 in the catalog), each
  pinned to its platform's own documentation, cited in the file, with reads and ordinary creates
  only — nothing deletes, and every write is marked as one:
  - **Google Sheets** — a spreadsheet's sheets, a range read, rows appended, a range written, a
    spreadsheet created. Values are read as if typed unless the step says `RAW`.
  - **Google Docs** — a document read, a blank one created by its title, text added at its end.
  - **Google Tasks** — task lists, a list's tasks, a task added, updated or completed.
  - **Outlook Mail** — a mailbox listed and filtered, one message read, a plain-text message sent
    to one address.
  - **Outlook Calendar** — the default calendar's events between two moments, one read, one
    created; nobody is invited.
  - **OneDrive** — folders listed, an item's details, a search, a folder created (a name already
    taken gets a new one). No upload and no download yet: Microsoft's reference does not say
    whether an upload replaces a file of the same name, and a download answers a redirect to a
    host the definition does not declare.

  The three Microsoft connectors sign in on the identity platform's `common` tenant with PKCE and
  `offline_access`; the guide says what to register. **Sheets and Docs name no *Check***: neither
  API has a read that takes no id, so connecting is the proof — the two are named in the tests
  that hold every other built-in to a check.

- **Six more built-in connectors — engineering and operations** (21 in the catalog), each pinned
  to its platform's own documentation, cited in the file, with reads and ordinary creates only —
  nothing deletes, merges or closes on its own, and every write is marked as one:
  - **GitHub** — issues and pull requests listed and searched, one read, an issue opened, a
    comment added; `X-GitHub-Api-Version: 2022-11-28` on every call.
  - **GitLab** (gitlab.com) — projects, issues, merge requests, an issue opened, a note on an
    issue or a merge request; a project by its id or its path.
  - **Bitbucket** (Cloud) — a workspace's repositories, pull requests, a comment on one; signed
    in with the account's email and an API token. No issue tracker: its operations are not in
    Atlassian's published API description.
  - **Sentry** (hosted) — projects, issues and their events, an issue resolved, reopened, ignored
    or assigned; the account names the region and the organization.
  - **PagerDuty** — incidents, on-calls, services, an incident opened, a note added; writes are
    made as the user the account names.
  - **Discord** — a bot's servers, channels and recent messages, a message posted.

- **Two more ways a connector signs in**, both additive — a definition written before them reads,
  writes and behaves as it did, and a node on an earlier release sets one that uses them aside as
  it does any field it does not know.
  - **More than one key.** An `api_key` scheme takes `extra_keys = [{ secret, label, place,
    prefix }]`: each further key is a secret field of the account (the new `app_key`, or `token`,
    `username`, `password`, `client_id`, `client_secret`), sent in a header or query pair of its
    own, required like the first, scrubbed like it from what the platform says back. An account
    with one key of two is not connected and nothing is sent.
  - **A client's own login.** The new scheme `client_credentials` (`token_url`, `scopes`,
    `scope_join`, `token_auth` — `form` or `basic` —, `grant_type`, `params` over the account's
    parameters): no browser — the token is asked for when a call needs one, kept with its expiry,
    asked for again when it lapses or on a 401, once between calls at the same moment. Setting the
    client's id or secret again, or editing the account's parameters, lets go of the token kept for
    the old ones.
  - The account's form asks for each field by the definition's own name for it, the rows say what
    is still wanted, and `bisa connector show` gains a `secrets` line naming what an account must
    hold. Still not expressible, and said so in the guide: a secret in the URL's path, a session
    login, a signed request (SigV4, HMAC) and OAuth 1.0a.

- **Settings › Connectors at forty-five.** The list is searched (name, id, description, tags,
  hosts), and a connector is one line until it is opened — its accounts read then, so a token
  refresh no longer re-reads every card. A card opens by itself where this machine holds an
  account. The Library says of each connector how it signs in and how many operations it has
  before it is installed, and its receipt has a door to *Add an account*.
- **`POST /connectors/{cid}/accounts/{aid}/oauth/cancel`** gives up a started connection: the flow
  is forgotten and the callback listener let go. `GET /catalog` rows of kind `connector` carry
  `connector: {auth, operations, writes}`.

- **`connectors.agents`** — who may read an outside platform through a connector on their own
  word (`call_connector`): *everyone* (the default, so nothing changes until it is set),
  *assigned* — agents carrying the new **Connectors** skill, and the platform's own — or *nobody*.
  A workspace's word, or a project's; refused in a sentence before anything is read. A workflow's
  connector step is not an agent's call and is not affected. The Connectors skill ships in the
  catalog (27 skills) and is carried by the Project Manager, the SRE and the Data Analyst.

- **`output.or_empty = true`** on a connector operation: a list the platform leaves out of an
  empty answer is read as an empty list instead of failing the step on a missing field. Off
  unless a definition says it; no built-in sets it.

- **Addon windows come forward, answer the keyboard, and are no trap for it.** Pressing a window —
  its bar or anything inside it — brings it in front of the others. With its grip focused the
  arrow keys move it, with its corner focused they resize it (`Shift` for a longer step). From
  inside an addon, `⌘K` opens the palette, `⌘⇧X` hides the layer and `Esc` hands the keyboard back
  — a chord the page did not use is passed to the app, which acts on those three and nothing else.
  The palette gains *Show / Hide addons*, *Put … away* / *Show …* for each running addon, and
  *Addons in Settings*. On a glass theme an addon window is now a frosted pane, where the app's
  text used to read through it.

- **A membership that is over can be forgotten**: left, removed from or refused, a workspace is
  taken off your list — Settings › People › *Forget…*, `bisa workspace forget <host>`,
  `POST /hosts/{host}/forget` — and what you held of it is moved whole to
  `hosts-forgotten/<host>.<secs>/`, where nothing reads it.

- **The owner's word on a join request, from the terminal**: `bisa workspace admit <id>` and
  `bisa workspace deny <id>` — *ask* mode could be answered from the desktop alone.
- **`POST /sync/relays`, `DELETE /sync/relays?url=` and `POST /sync/relays/reset`**: one relay added
  or removed on the list as it stands. `bisa relay list --json` carries `urls` whether a node runs
  or not.

- **A harness from the tab strip.** In the Project IDE, the centre strip's **+** keeps opening a
  shell in one click, and a caret beside it now lists what the header's Terminal caret lists: a
  shell, the project's run command, and every harness — *resume* when it has run in that place,
  *fresh session* beside it. The two carets are one list (`launchMenuModel`), so they cannot
  disagree.

- **`bisa note edit --body-file -`** reads the body from stdin (`note new` too). An edit that names
  no `--base-hash` still writes over the body as it stands, and now says what it replaced — the
  hash and how long ago it was written — on stderr and as `replaced` in `--json`. An edit made
  through a running node is announced (`announce` on `PATCH /notes/{id}`), so a note open in the
  desktop learns its text moved.

- **`record_unreadable`**: a record that is there and that this build cannot read answers 404 with
  this code, which a client tells from a record that is gone.

### Security

- **Two dependency advisories are accepted, by name and with their reason.** `chrono` and
  `chrono-tz` were declared unmaintained upstream (RUSTSEC-2026-0543, RUSTSEC-2026-0555); neither
  advisory reports a vulnerability and neither names a fixed version. Both are listed in
  `deny.toml` until the move to a maintained date library, which is its own change.
- **A connector call to this machine never goes through a proxy**, however the address is
  spelled. `localhost` and `127.0.0.1` already bypassed a proxy the person set; `0.0.0.0`, the
  rest of `127/8` and the IPv6 spellings did not, and with a proxy named only in the environment
  nothing did — the call, credential header and all, was handed to the proxy.

- **A connector's answer never carries the secret the call was made with.** A platform that
  echoes a token, a key or a password back has it replaced before the answer reaches a step's
  output, an agent or a log — in the client itself, whatever the redaction settings; error text
  is scrubbed of the percent- and form-encoded spellings too.

- **A drawing's links are ones a person may follow.** A link on an element is `http`, `https`,
  `mailto`, the app's own, or relative; `javascript:`, `data:`, `file:` and the rest are refused
  when the scene is saved and when an agent hands a skeleton, as is a link holding a control
  character. A scene saved before this still opens; it is its next save that is refused, with the
  element named.

- **Who may draw is the word of the project the drawing is filed under.** `draw.agents` set on a
  project was read from the project the asking conversation stood in, so an agent speaking
  elsewhere could draw into a project that lets none. The drawing's own project now speaks — for
  a drawing named, for the conversation's drawing, and for a new one filed under a project.

- **A drawing from another machine is checked before it is stored.** It must decode, be filed
  under its own id and be a scene a save here would accept, or nothing of it is kept; it used to
  be stored first and judged after.

- **An addon's files are read across origins by its own frame alone.** The route that serves a
  bundle answers without the token, and the node's open CORS let a page on any site that found the
  port read an active addon's files. It now answers `Access-Control-Allow-Origin` only to the
  sandboxed frame's opaque origin (`null`), and the player's page to no one; the rest of the API,
  which the token guards, is unchanged.

- **An addon's `media` hosts are held to the `network` rule.** A `media` permission may no longer
  name a host on a private or link-local network (`problem-addon-media-private-refused`): the node
  writes a granted media host into the frame's policy and the webview fetches it itself, past the
  broker. A permission names at most 32 hosts, each at most 253 bytes; a peer's addon record
  cannot take a built-in's id.

### Fixed

- **Connector accounts in Settings.** An account holding a parameter its definition no longer
  declares could not be saved at all; the form now asks only what is declared and says what a
  save lets go of. A required parameter is marked and holds *Save*; *Add account* waits for the
  definition; a form whose account was removed elsewhere closes with a word; *Check* is offered
  only where the connector names a check; an unconnected OAuth account no longer reads *token
  without an expiry*; and the row asks for what the scheme requires, in words — no client secret
  for a PKCE client.
- **Connecting an account.** The minutes left on a pasted code count down by themselves; each
  account has its own box, so a second connection no longer replaces the first; a connection
  that ran out of time is said and its box closed; *Cancel* tells the node; and coming back from
  the browser reads the account rows again, not only the list.
- **Check all** ends in one sentence naming every account that did not answer as connected,
  stops when the panel is left, says how far it is, and is no longer relabelled by a single
  row's check.
- **The definition editor** holds its text while the node reads it, drops a stale *Not JSON*
  with the next keystroke, asks before closing over unsaved text, and announces what it found.
- **The workflow designer's connector forms.** Connectors are grouped by whether an account is
  here and operations into reads and writes; a poll offers only what may be polled (no write, no
  `put`/`patch`/`delete`, no file parameter) and requires its key in words; *required* means
  required with no default; the poll's parameter rows are the step's; a step promises fields of
  its output only under an output schema; and a run's account input names an account this
  machine no longer has. A connector installed from the Library now reaches an open designer.

- **A node asked to stop while it starts stops well.** The node listened for `SIGTERM` and
  Ctrl-C only once it was serving, so a stop that arrived during the boot — or in the instant
  between its socket appearing and its first request — killed it outright: no goodbye, sessions
  and the socket left as they were. It now listens from its first moment; a stop asked for
  during the boot is kept, and answered in order as soon as the node serves.

- **A poll loses nothing.** An item a connector poll found and could not write down — the
  listener's backlog was full, the minute's budget spent — was remembered as seen and never fired.
  It is now remembered only once written down, so the next poll finds it again, in order; an
  occurrence already written down costs none of the budget when it is heard twice; and an item
  over 64 KiB fires with its key and `oversize_bytes` where it used to vanish. Polls run on a
  ticker of their own, four at a time: a platform that hangs no longer holds every schedule and
  check behind it.
- **A connector account has one writer at a time.** A person's edit that read the record before
  a token refresh and wrote after it took the refresh back — the account read *not connected*
  with its tokens in the keystore. An edit, a secret, the default mark and a token save now each
  read and write under one lock, and a save for an account that was removed no longer fails
  half-way.
- **A credential move stopped half-way is finished at the next start.** When a built-in's scheme
  moves between a bearer token and a key, the record now names both fields before the old value
  goes, and every start repairs an account whose record names a field its scheme does not read —
  which no edit could pass, so the account could not be saved again.
- Reading a connector account's secrets and saving its tokens run off the async threads: a slow
  keyring no longer stalls the engine.

- **A connector write is never sent twice by accident.** A keyed write inside a loop now carries a
  key of its own on every iteration and every revisit (the key was `bisa-<run>-<step>`, so a
  platform that honours keys took a whole loop for one write); a retry of the same visit keeps
  the key. A write with no key, and a token request, are no longer sent again on a `502` or a
  `504` — a gateway's error says nothing of whether the write landed. A write the platform took
  (`2xx`, or a `3xx`) whose answer could then not be used — the selected field missing, an answer
  too large, one that does not fit the step's output — **stops** the step for a person instead
  of failing it into its retries, which sent it again. A `put`, a `patch` or a `delete` is held to
  the same rules whatever its definition calls it, is refused to an agent's `call_connector`, and
  is never polled by a start.
- **A refresh outlives the call that asked for it.** A platform that rotates its refresh token
  spent the old one the moment it answered; a run stopped or a deadline passed in that moment
  dropped the answer, and the account had to be connected again. The exchange now runs to its
  end and is kept, and whoever asks next waits for it.
- **A pasted line end no longer pauses a platform for everyone.** A credential a header cannot
  carry read *could not connect* and counted against the host's circuit, for every account. It
  is now said as what it is, counts against nothing, and a secret is stored without the spaces
  and line ends a paste brings (a password keeps its own spaces).
- **Connector definitions**: a `?` or `#` in a path, a header name that is not a token, the
  scheme's own port in `base_url` (`:443`), a base-URL account parameter that is not required, a
  `page.cursor_param` no template carries, and an OAuth `extra` that restates what the connection
  writes (`state`, `redirect_uri`, `scope`, …) or a `token_auth` other than `basic` are refused
  when the definition is written — each was found out at the first call, or never. Stored
  definitions load as before.
- **Connector accounts**: a value is held to its parameter's kind (a number, `true`/`false`), and
  a required one may not be blank.
- **Paging** stops on an empty page and on a cursor it already followed, where a platform that
  repeats its cursor was read to the page limit. A signed (`jwt`) call signs each page with the
  time it is sent. A dated `Retry-After` before 1970 and an `expires_in` near the top of its type
  no longer overflow.
- **The OAuth callback listener** stays up as long as any connection waits for its browser; it
  used to stop a fixed time after the *first* one began, under a second account being connected.

- **Notes pulled from another machine appear.** A pull that moved now indexes what arrived, what
  was rewritten and what was deleted, and says each, so the list, `bisa note list` and an open
  note follow at once; they used to sit on disk unseen, through a restart.

- **A deleted note or drawing stays deleted.** A delete — one record's, or a goal's, project's,
  workflow's or channel's whole set — now waits its turn behind a write in flight; a save or an
  agent's append that had already read the record used to put it back.

- **A note or drawing nobody can read can be deleted.** A note whose file a merge or a hand left
  unreadable, a drawing whose snapshot is torn, and a list entry whose file is already gone are
  removed like any other; the desktop says *unreadable* where it used to say *gone*, and a delete
  no longer claims a success it did not have.

- **A note file with Windows line endings reads back as written** — it gained a blank line at each
  read — and a crafted front matter block no longer crashes the notes list. A byte-order mark is
  accepted. A title is one trimmed line everywhere (the answer, the list and the file used to
  disagree) of at most 200 characters; a longer one already on disk still reads.

- **The note editor no longer undoes a rename made elsewhere**, and *Keep mine* no longer comes
  back to the same conflict: a save sends only what changed, and *Keep mine* saves over what the
  refusal named. A title with a space at its end counts as saved. A note deleted elsewhere while
  open keeps its text on screen, said as gone, instead of dropping to the list with the text. A
  delete that fails keeps the draft; a save that failed is tried again when the node is back.

- **The notes list follows what happens around it**: a goal, project or workflow deleted, a note
  opened from a conversation while another tab is showing, an agent's append in the same second
  as a save. `Alt+N` opens Notes on a Mac, where Option+N types a dead key.

- **This machine's notes stay on it.** The notes repository leaves `node/` out, and a write a crash
  cut short. A machine note an earlier commit already tracks keeps travelling until it is
  untracked by hand (`git rm --cached`) — untracking it for you would delete it from your other
  machines at their next pull.

- **An agent's append with no text is refused** instead of adding a header with nothing under it.

- **A drawing is never saved as an empty canvas on the way out.** The save that flushes when the
  canvas closes ran after the canvas had unmounted, when it reads as empty — and an empty scene
  at the right hash is a save the store takes. A save now sends the scene the canvas last
  reported, and nothing is armed once the editor is gone.

- **A save conflict no longer loses strokes quietly.** After *Somebody drew here meanwhile*, the
  canvas counts as unsaved, so leaving or quitting asks; and beside *Take theirs* there is *Keep
  mine as a new drawing*, which files what is on the canvas as its own drawing. A reload a frame
  asked for no longer replaces a canvas drawn on while its read was out. A drawing deleted
  elsewhere while open says so and keeps its canvas, to be saved as a new drawing.

- **A save the node refuses is said once, not sent for ever.** A scene the store will not keep —
  too large, an element it refuses — was sent again at every tick for as long as the drawing was
  open; it is now said in the node's sentence and sent again only when the canvas changes. With
  the node away, saves wait longer each time, up to half a minute. The canvas no longer offers a
  web embed, which the store refuses, and a title past 120 characters cannot be typed.

- **The New drawing dialog keeps what you type.** It reset its title, template and place whenever
  a goal, project or channel moved; and a drawing that could not be made left the dialog closed
  with the title gone. A drawing that cannot be opened says so with a retry that opens it, and a
  canvas whose code failed to load is asked for again instead of failing for the session.

- **Agents' drawing requests are always answered, and never held by a hidden window.** With the
  window hidden to the tray or behind another, the desktop waited on a frame that never came and
  every agent's request queued behind it; work that threw was never answered at all. Each wait
  now ends on a clock, a failure is a refusal the agent reads, a request is answered within fifty
  seconds whatever the canvas does, an answer the node did not take is sent again, and a request
  the engine has stopped waiting for is not drawn late.

- **An agent drawing into a closed drawing keeps its background and grid**, which were reset to
  white and no grid at each such save — and a snapshot of it is taken on them. A Mermaid diagram
  that can only be shown as a picture (a pie, a gantt, a mindmap) is refused in a sentence that
  says which kinds draw, where it used to leave a broken image on the canvas. A save an agent's
  shapes lost on the open canvas takes them back off and tells the agent; it no longer replaces
  what the person was drawing.

- **Draw's shell.** With Draw turned off the footer has no switch for it, and nothing is served in
  the moment before the settings are read. The Draw dock starts beside the Notes dock, clear of
  both panels' corners, where it used to sit on them (a place you dragged it to is kept). Escape
  in the drawings search box only clears the search, and Escape on the canvas no longer also
  closes the Details pane. The shape library's labels are translated, each template preview has
  its own arrowhead, and the offscreen canvas is let go of after two idle minutes.

- **An agent's drawing request ends with the agent.** A request waiting on the canvas is withdrawn
  when the session that made it hangs up — an agent stopped mid-drawing used to leave it for the
  desktop to perform up to a minute later, for nobody. A request the canvas performs is sent
  once, on a connection of its own: an engine that went away mid-request no longer has it sent a
  second time, and the session's other tools are not held behind it.

- **What the canvas answers is held to what the store holds.** The reply an agent reads names the
  drawing it asked about, with the title, hash and element count the store has; a snapshot no
  longer announces a change that did not happen; a refusal from the canvas is cut to a size an
  agent can read. An answer that arrives after the wait ended is told nothing waits, as the route
  always documented.

- **A deleted drawing is said as deleted** (`removed` on `drawing_changed`), where it was
  announced like a change. A drawing's refusals say *drawing* — a stale save answered *the note
  changed since you read it*.

- **A drawing is saved once its record is.** A save whose export file could not be written
  answered as failed with the record already saved, leaving the canvas with a stale hash; it is
  now a saved drawing whose file the next write draws. The same scene with its keys in another
  order is no change. Two elements under one id, and a place or size no canvas can draw, are
  refused at the save.

- **Bug hunt: no panel over the app, and a hunt that can always be left.** The panel the app drew
  at the top centre while hunting is gone — the strip's *Work* switch and ✕ now stand first in the
  strip, where no short window scrolls them away. While hunting, the footer stays the app's, so its
  Addons control can put the scene away even if the addon's page stopped answering; a page that
  reloads mid-hunt is back at work. Three defects found on the way are fixed: the first click on
  the strip was lost (focus moving into the addon's frame was read as the pointer leaving), the
  scene kept the pointer after a hunt ended until the pointer crossed the strip again, and under a
  dark theme a see-through addon could paint an opaque white ground over the app.

- **The built-in addons share one chrome.** The ink, the dim, the accent, the key and the line in
  both schemes, the base type, the focus ring and the `hidden` fence are one block every built-in
  opens with, held equal by a test — where each used to restate them, with small differences
  (three line weights, three base sizes). Every built-in now paints its first frame in the
  machine's scheme (thirteen flashed light in a dark app until the app answered); no text is set
  under 11 px; the load read-outs keep their note line in view and Memory's figure fits; the unit
  converter's first menu no longer grows to fill the window; tic-tac-toe's tally and the weather's
  note take a second line instead of being cut; a switch keeps one name (*Mute*, *Glass marks*)
  and says whether it is on.

- **The built-in addons, one by one.** *Sticky note*: a pad whose store did not answer at start
  wrote a fresh index over the stored one and left every note unreachable — it now writes nothing
  until it has read, rebuilds a lost index from the notes themselves (bringing back notes that old
  fault orphaned), never saves over a note it could not read, keeps the last keystrokes when its
  window goes, and its toolbar fits the pad (the last paper sat past the edge). *Tetrominal,
  Linefeed, Linerun*: `?` pauses the run instead of leaving it running under the help; a paused or
  finished game asks for no frames; `Shift` no longer holds a piece (it is half of `?`); a focused
  button keeps `Enter` and `Space`. *Media player*: `Space` and the arrows no longer play, seek or
  change the volume in place of the button or slider that has the keyboard; a YouTube player the
  window was too small for appears when it grows; a source let go leaves the audio graph.
  *Weather*: the newest answer wins, a malformed answer is never drawn as *NaN°C, read at…*,
  showing the window again does not refetch, a failed refresh keeps the reading's age, and a
  failure is said in plain words. *Calculator*: `Enter` on a focused key presses it; an entry
  stops at fifteen digits; a digit after `%` starts a new number. *Clock*: the digital face with
  seconds fits its window. *Stopwatch*: no lap of a stopped watch. *Disk, GPU, Memory, CPU*: no
  `NaN`, no stale bar, long values cut with a tooltip. *Bug hunt*: its whine no longer runs
  silently for as long as the page lives. Across them, a value that ticks is no longer announced
  to a screen reader every second.

- **Addons: answers that stay true.** A link an addon asked to open timed out in the addon after
  ten seconds while the person was still reading the address — and opened anyway; the question
  now waits as long as the person takes. A slow `network.fetch` was reported as the platform's
  silence one moment before the broker's own answer. `clipboard.write` said *written* before
  writing; it now answers what the clipboard did. A page that reloaded could be handed the reply
  to a call its last self made, and its open-link question stayed on screen; both now go with the
  page that asked. Switching an addon off, or removing it, could be undone for a moment by a list
  read already on its way; a refused switch-on left a put-away window brought back. The footer
  said *No addons* before the list had been read; the Settings machine switch now re-reads the
  list itself and shows it is busy; a scene addon is refused `media.*` instead of being told a
  player was embedded; an addon asking for the size it already has no longer redraws every
  window.

- **Granting from the command line no longer undoes a grant made elsewhere.** `bisa addon grant`
  and `revoke` read the list, changed it and wrote it whole; a grant made in the desktop between
  the two was lost. They now send the words, added and taken where the record is written
  (`PATCH /addons/{id}` takes `grant` and `revoke` beside `granted`). An import from a folder inside
  the workspace is refused without a node as it was with one; `bisa addon list` says when addons
  are switched off for the whole machine; a bundle's file answers `HEAD` and a byte range, so media
  shipped in a bundle can be sought.

- **An addon can always be removed, and a write that landed says so.** A record cut short, or a
  folder left with no record, wedged its id for good: the list skipped it, an install was refused
  as "already installed; remove it first", and the removal answered not found. The folder is now
  what is removed, in one move. A switch or a grant that was written but whose old snapshot would
  not read was answered as an error and never announced, every time; the unreadable snapshot is
  moved aside instead. A built-in whose files are missing on this machine — a record a peer sent,
  a bundle folder lost — now gets them from the binary at any version, from the catalog's install
  and at the next open. Also: eight folders deep is allowed, as the limit always said (the walk
  stopped at seven); the same grants in another order are no change; a `.DS_Store` no longer
  refuses a folder; a stale staging folder is cleared at open; an addons folder that cannot be
  listed no longer stops the workspace from opening; a removal is said on the store's stream.

- **The people of a workspace have one writer.** `members.json` and `invites.json` were each read,
  changed and written with no lock. A member's profile arriving as the owner removed them brought
  the person back — removed, told so, and a member again; a role changed while somebody else was
  admitted lost one of the two; an invitation made while a claim landed wrote the claimed code back
  as pending, and it admitted a second person. Both files are written under one lock now, taken
  before the held list's and the roster's.

- **A code is claimed in one move.** The host marked a code used and admitted its claimer in a
  second step: a failure between the two left a used code and nobody admitted, answered with the
  store's own error — a path on the host's disk in it — and no way to try again. The code is spent
  and its claimer admitted whole, the code put back when the member cannot be written, and a
  failure is said in words. Somebody who is a member already claims nothing — an admin who pasted
  a guest's link became a guest — and is welcomed again; a second claim while the first waits on
  the owner is told *waiting*, where it was told *refused*.

- **A removal is whole, and there is one.** The owner's removal and a person's own leave were
  composed apart, in opposite orders: a step that failed kept a member who had left, and a removal
  run again never told them. One removal takes the row first, then what is held of theirs, then
  their places on rosters, each step safe to ask again. Removing somebody who is not here answers
  *not found* — `bisa workspace remove` and `DELETE /workspace/people/{pubkey}` (404) — where it
  answered *removed*.

- **An invitations file or a held list that does not read is moved aside at open**, as the member
  file is, and named in Settings › Node and by `bisa workspace check`. Left where it was, each
  failed for good: no invitation could be made and every claim was refused; no message from outside
  could be held, and nobody could leave or be removed.

- **Two workspaces that host each other keep their rooms apart.** A fact names the workspace it
  was said in, and nothing read that half of its address: what a person said in their own `general`
  landed in the `general` of a workspace that hosted them and whose owner they hosted — read by its
  classifier, heard by its agents, relayed to its people. A person's fact that names another
  workspace is refused; a room is addressed by its owner whoever wrote its record; and a person's
  seal carries that person's own fact alone. The direct link carries attachments only for now: its
  fact sync was this crossing.

- **What a person on another node may write is held to what the docs said.** A hosted person's
  decision kind carried any journal fact — a guest could write a note, a withdrawal or a detachment
  on any goal, and a folder was made for a goal that did not exist; it carries a decision now, on a
  goal or a run this node holds. A person's message is a post: a membership event, an agent's
  reasoning or the platform's own sentence under their key is refused. A guest assigned a goal
  decides none of its gates, and neither does an assignee who is no member (an assignment used to
  be enough).

- **A person's reaction or retraction is told as it lands** — relayed to the others at once and
  drawn in the owner's open thread, where the others heard it a round later and the owner at the
  next reload.

- **A burst of messages larger than the relay pool's buffer is no longer lost.** After a restart
  the pool reads everything the relays kept; unwrapped faster than a reader could apply, the
  oldest were dropped for that reader and — already noted as handed on — never brought again
  while the node ran. Handing on now waits for the reader, the live subscription asks only for
  the recent window so a reconnect no longer replays a relay's whole store, and the catch-up's
  cursor moves only when a relay actually answered.

- **A relay is one relay whatever its spelling.** `wss://Relay.Example.com` connected and read
  *never tried*; `wss://a.example` beside `wss://a.example/` was two rows over one connection, and
  removing one took the relay from under the other. `bisa relay add` and `remove` compare the same
  way.

- **An invitation link with something hung on it still works** — a `?query` or a `#fragment` a
  chat client or a browser added was read as part of the secret and refused as *not hex*; a host
  part that is no address is said in words, not as the decoder's error.

- **People, smaller.** The index's copy of the members is replaced whole at open — after a broken
  member file was moved aside it went on answering *a member* for the people that file had named;
  a label on an invitation, or typed under *Admit by key*, is cleaned as any other (64 characters,
  printable); a role or a profile set to what it already is writes nothing and tells nobody; one of
  the workspace's own agents cannot be admitted as a person; a guest is put on an invitation's
  channels without undoing a roster edit made at the same moment; a verdict on a held message
  never holds again one the owner already answered (`restate_held`, the store's half).
- **A guest's copy ends where the host's newest words say.** The host's words carried no time and
  a relay hands them back in any order — every one it kept, after a restart: an old welcome seated
  again somebody who had left or been removed, an old *waiting* unseated a member, an old role, list
  of rooms or directory came back. Each word is now weighed against when the newest of its kind was
  said (`heard.json` in the replica); a welcome applies part by part and never moves the day a
  person joined; a word stamped more than a day ahead is dropped.
- **A guest's message is not lost when no relay answers.** It was written into the copy, published
  once, and answered as an error — standing in the thread as sent, never sent again. It is now kept
  (`unsent.json`), answered with `queued`, shown as `unsent` (both new, optional fields), and sent
  in order when a relay answers.
- **A leave the host did not hear is said again** when the host next speaks to that membership (at
  most once a minute); a membership that was left applies nothing the host says after, and a
  request withdrawn while waiting is not seated by the welcome that follows.
- **A claim no relay took changes nothing.** *Waiting for the host* was written before the claim was
  sent, over what stood — the host's name with it — and stayed when nothing left. What stood is put
  back; a person's own workspace's invitation is refused before anything is written.
- **A guest's copy, smaller.** A fact the host relays is kept whoever wrote it — a newcomer never saw
  what a former member had written — and only when its coordinate names that host's workspace; a
  fact that arrives before its room is named waits for it (`waiting.jsonl`); a room deleted on the
  host and made again starts empty in the copy too, its old log moved aside; `host.json` or
  `read.json` that does not parse is moved aside so the workspace can be joined again; a torn line
  in a log costs one fact, not the next as well; a fact is seen and shown once across a restart; a
  face asked for and never sent is asked for again under the next directory.

- **A node that was off hears what its hosts said meanwhile.** At start the node's own host pump
  read everything the relays had kept before the guest sessions listened: a welcome, a removal and
  every message a host had said were handed to the wrong reader and never reached the guest's
  side. Every reader now listens before a relay is contacted — at start, and when the wire is
  turned on.
- **What a person is told is what stands.** The host's words were sent once: a welcome, a role, a
  list of rooms or a removal that no relay took was gone, and a change made while no pump ran — the
  wire off, a command with no node — was never said. The pump keeps what a relay last took for each
  person (`net_people.json`) and says what differs at start, on every change, and on every round
  until a relay takes it.
- **A member's old words change nothing.** A leave handed back by a relay after a restart removed
  somebody who had been invited again, and an old profile put a name back: the newest join or
  leave, and the newest profile, of each person now stand.
- **The history follows a person back.** The pump's ledger outlived what it recorded: somebody
  removed and invited again, or whose node lost its copy, was sent nothing of what had been
  *delivered* before. The ledger forgets them (a `-<member>` line an older build passes over).
- **The host's pump, smaller.** While no relay took it, a fact was queued once more for every
  person on every round — memory without bound, then published once per round that had passed —
  and now waits once; settings that will not read make a claim wait on the owner instead of
  admitting at once; `GET /sync` no longer waits behind a pump that is starting; a reader that fell
  behind the pool reads everything again instead of losing what it missed.
- **A held message is read by no agent.** The classifier's hold stopped the wake and nothing else:
  the next fresh session in the room was given the held message in its transcript. What an agent is
  shown of a room now leaves out every message that is held, and every one refused — for good
  (`held.json` keeps the refused ids). A person's message is held as it lands, before it is in the
  room.
- **The owner's word on a held message stands.** A verdict that landed after the owner refused a
  message held it again, and one that landed after a release held it again to be let through — and
  heard — twice. A refused message is never held again.
- **A release delivers its message, or says why it cannot.** A live session woken by a release was
  handed the newest message of the room instead of the one released; and a release for somebody who
  had left, or into a room that was gone, said *released* and delivered nothing — it now refuses
  the message and says why. What is held in a room that is deleted, or of a message its author
  takes back, is dropped and said.
- **Nothing is left *being read* for ever.** A message the classifier was reading when the node
  stopped was read by nothing at the next start; it is read then.
- **What leaves the machine is redacted, the context with the words**: a terminal's tail, a
  selection, a diff or an annotation attached to a message rode raw to a guest's copy.
- **`collab.default_role` is read.** The route, the verb and the dialog each said *guest* for
  themselves; an invitation with no role named is made at the workspace's default
  (`bisa workspace invite` no longer defaults `--role` on its own). An invitation's expiry is said
  (`invite.changed`) by the first read that finds it.
- **Two relays added at once both stand.** The list was read, changed and written back whole in
  three places — the relay verbs, a join adopting its invitation's relays, the desktop: the later
  write undid the earlier. One writer now edits it (`collab::edit_relays`).
- **Statuses that say what happened**: an unknown person, invitation or held message is 404 (was
  400), and a join request already settled is 409 — nothing waits on it — where it was a bad
  request.
- **The command line, smaller.** `bisa workspace leave` with no node dialled the configured relays
  with the wire off; `role` and `remove` refused a key typed in capitals that the node takes; the
  held list and a new invitation printed a unix time where a date belongs; a held message's reason
  and *the classifier is off* are the catalogue's words.
- **A name being typed in Settings › Identity is no longer wiped.** The form was seeded again by
  every reload of the workspace — a run starting was enough. It now follows the profile's value, and
  only while untouched.
- **A host's people stay current.** A hosted thread read the host's directory once: a person renamed
  there kept the old name until the screen was left, and a hosted direct row in the sidebar was named
  by keys always. The directory is read with the hosted sections and again when the host's side moves.
- **The invitation just made stays until *Done*.** Escape or a click outside closed the one dialog
  that ever shows the code; they now ask first.
- **People, smaller.** *Admit*, *Refuse*, *Withdraw* and *Let through* ask the node once however fast
  they are pressed; the held list follows a removal; a membership that is over offers *Forget…*
  where *Leave* stood; *Invite someone* opens on the workspace's default role; a message kept for a
  relay reads *Not sent yet*.
- **Relays & sync, smaller.** Adding, removing and resetting go through the node's one writer of the
  list (the panel wrote it back whole from its own copy); *Already configured* and a row's health
  know a relay whatever its spelling; a check's word is said with its age and dropped once the
  relay's state has moved.
- **The roles are said as they are.** The matrix, an admin's and a member's hints and the
  role-change confirmation promised what no client offers a person on another node — deciding
  gates, making channels, inviting and removing people. They now say what the role holds and that
  their node has no screen or command for it yet; the guide's roles table says the same.
- **Sentences, not fragments.** *You are a guest*, *Make Bob an admin?*, *Welcomed … as a member*
  and a join request's line were assembled by lowercasing a label — a guest's channel names with
  it. Each is one catalogue sentence; *Leave* and *Forget…* on a row name their workspace to a
  screen reader.
- **The rail says *resume* when it resumes.** A workstream's right-click menu read *New Claude Code
  here* over a click that continued the last session there, and offered no way to start without
  it. It now reads *Resume Claude Code here*, with *New Claude Code here* beside it; a harness that
  never ran there reads as before.
- **The window no longer scrolls under a goal or a workflow.** On a workflow's page a hidden line of
  the Properties form was placed against the whole window and made it taller than the screen, so a
  scroll over the header, the palette or the footer moved the entire app, footer included. On a
  goal's Conversation tab the thread took its full height instead of scrolling, so the composer sat
  out of sight and focusing it dragged the tab's header away. The window is now a fixed frame —
  nothing a screen does can scroll it — every screen region anchors what is placed inside it, and
  the goal's thread scrolls in its own box with the composer in view. *Go to your move* moves only
  as far as it must.

## [0.8.0] - 2026-11-13

### Security

- **The spreadsheet reader is SheetJS 0.20.3**, from the copy kept in `desktop/vendor/`. The `xlsx`
  package on the npm registry stopped at 0.18.5, which two published advisories name (prototype
  pollution, GHSA-4r6h-8v6p-xvw6; a slow regular expression, GHSA-5pgg-2g8v-p4x9); SheetJS
  publishes on its own site and recommends keeping the tarball beside the project. A `.xlsx`,
  `.xls` or `.ods` file opens as before, and the advisory check of the licence gate passes.

- **Two dependencies with published advisories are upgraded.** `hickory-proto` 0.26.3 (five
  RustSec advisories against 0.26.1: panics and a memory amplification in DNS parsing) and
  `rustix` 1.1.6 (RUSTSEC, an unsound `xattr` read). Patch releases: `Cargo.lock`, with the unification crate and the notices regenerated.

- **Two more dependencies with published advisories are upgraded.** `hickory-resolver` and
  `hickory-net` 0.26.3 (twelve RustSec advisories against 0.26.1, RUSTSEC-2026-0506 to -0520:
  DNSSEC validation that accepted what it should not, a recursor with no per-query budget,
  lookups aborted by spoofed datagrams). Patch releases: `Cargo.lock`, with the notices
  regenerated.

### Added

- **Delete… for a channel and a direct channel in the desktop** — on the Channels page, in a
  channel's header and in a direct channel's, never on `general`. The dialog says what still uses
  the room before it offers Delete, keeps a refusal in the node's words, and a room deleted in
  another window leaves this one's lists, its place and what its box held.

- **`bisa channels rm <id>`** deletes a channel or a direct channel from the command line, through
  the node when one runs: never `general`, refused while a workflow still names the room, and a
  channel made again under the name starts empty.

- **`GET /channels/{id}/live`** — the turns in flight in a channel or a direct channel, each
  agent's words and thinking so far, as a conversation's live read answers them: a window opened
  mid-reply shows the reply from its start. A channel's deletion is said on `GET /events` as its
  snapshot frame with `removed: true`, and a channel nobody can read is deleted by its id.

- **Disable an agent and stand a team down from the desktop.** *Disable* and *Enable* are in an
  agent's card menu and its pane — never on the General Agent or the Workflow Agent — and *Stand
  down* and *Bring back* in a team's. Each changes that one thing and nothing else of the record,
  and the state is said on the card, in the pane and in every picker. It was the command line's
  alone (`bisa agent edit --enabled`), and no verb stood a team down at all.
- **The agent editor and the team dialog ask before they drop what you typed.** Escape, a click
  outside, the ✕ and *Cancel* are one door: with edits it asks, and *Keep editing* loses nothing;
  while a save is out it stays shut and its fields are held.

- **The event stream says the Pulse's rows.** `GET /events` has a fourth stream, `pulse`: one frame
  per row of the activity feed as it lands — `{seq, at, concept, kind, source}` — for every row,
  whoever wrote it. What an agent wrote into a journal (a note, its progress, a claim, a turn's
  cost) and what another of your machines synced had no frame at all, so an open Pulse showed them
  only when something else moved; and a run of the workspace's step, filed under *Workflows*, was
  placed by its payload as a goal's. `{concept: null}` says the feed moved as no one row tells —
  the index was rebuilt, or the reader fell behind — and a reader reads again.
- **`bisa pulse` pages back.** `--before <seconds>` and `--before-seq <n>` read the rows before a
  moment — the `next` a page of `--json` names — and for a person a page that has more ends with
  the command that reads on. `--limit` says in `--help` what it does, as `bisa log`'s does.
- **A Pulse row says when it only repeats another.** `echo_of` on a row of `GET /pulse` is the
  `seq` of the journal row the engine's fact repeats (see *Changed*).

- **A skill can carry reference sections, read on demand.** A heading `## Reference: <Title>` in a
  skill's markdown opens a section; what comes before the first is the body every session of a
  carrier reads, and a section is read when the skill says to — with the new `skill_read` tool, which
  every harness that mounts the platform's servers holds (a skill by id, a section by slug or title;
  any agent may read any installed skill), or, on Claude Code in the platform's own folder, from the
  file written beside `SKILL.md`. A harness with no platform tools gets the whole text, as before. A
  skill may now be 64 KiB; a catalog skill's body stays under 32 KiB.
- **Settings › Capabilities › Design — who follows the UI/UX Design skill.** `design.agents`:
  *everyone* (the default) tells every session, in one sentence, to read the skill with `skill_read`
  before work that changes what a person sees or does on a screen — an agent that carries it has it as
  any skill; *assigned* keeps it to the agents that carry it; *nobody* leaves it out of every session.
  Nothing is said until the skill is installed.
- **The embedded browser shows a page the way a device does.** `browser_emulate` gives a tab kept
  out of sight a viewport of the agent's choosing — 390×844 for a phone, 1440×900 for a desktop, any
  whole size from 320 to 4096 — and any tab a colour scheme, light, dark or the window's own, which
  the page's `prefers-color-scheme` follows; the answer is the size the page measured and the scheme
  it is shown under. `browser_screenshot` takes the whole page of a tab kept out of sight with
  `full_page: true`, growing its box to the document (8192 px at most) for the shot and putting it
  back after. A shown tab's size stays the person's: a viewport or a full page asked of one is
  refused in a sentence. A tab out of sight is shot at its own width, so a phone's page is never
  upscaled to a desktop's. `browser_open` with `headless: true` on a tab the agent holds puts a seen
  tab out of sight, the reverse of `headless: false`.
- **The UI/UX Design skill.** The catalog ships `ui-ux-design`: a body that is the procedure — the
  task written down; one look at the real page in the embedded browser at a phone's width and a desk's, light
  and dark, full page; findings each with their evidence; the change; one confirming look, two rounds
  the ceiling; a report that closes with *ship*, *fix* or *needs the person* — and ten reference
  sections read on demand with `skill_read`: the craft floor, the modes, the review protocol, the
  accessibility checks tied to WCAG 2.2 by criterion, viewports, type, colour and space, motion,
  states and copy, the design record, the stacks. The UI/UX Designer carries it, the Developer too,
  and Settings › Capabilities › Design says who else follows it.
- **Update from the catalog.** An install still only ever creates; now, when you ask, one installed
  skill, agent or team is brought back to the catalog's definition — *Update from the catalog* on a
  Library row whose copy differs, `bisa catalog install <kind> <slug> --update`, or
  `POST /catalog/install` with `update: true`. A skill takes the catalog's name, description, tags
  and procedure; an agent its name, description, prompt, tags, respond policy and the catalog's
  skills (one you added stays), while its harness, model plan, MCP servers, switch, photo and key
  stay yours; a team its name, purpose, tags and agents, the people on it kept. What the entry needs
  and is missing is installed first; a channel, a workflow, a connector or an addon refuses the act
  by kind. The catalog listing says when a copy differs (`installed_differs`).
- **Two edits of a goal's record at once could lose one.** Every edit of the record — the
  statement, the title, the tags, the budget, the assignees — is now read and changed under the one
  writer, so a second writer's change never lands over a first's; the statement is trimmed on an edit
  as it is at capture.
- **A closed goal accepted writes.** Its record, its assignees, its documents and its notes now
  refuse every edit, in words; a sub-goal is made under an open parent only.
- **A goal could be superseded by itself, or by a goal that does not exist.** Both are refused
  before anything is cancelled.
- **A queued run a crash left out of its goal's record waited for ever.** It is adopted when the
  engine starts — recorded on the goal, indexed, named among the workspace's problems — and starts
  in its turn; one of a closed goal, or of a workflow the goal has since left, is ended.
- **An open goal could be deleted at the store's door.** Deleting takes the run writer and refuses an
  open goal: closing is the caller's, and it is what cancels the runs and ends the work.
- **Two documents added to a goal at once could take one name.** The name is picked and the fact
  written under the one writer.
- **A capture could refuse after creating the goal.** A workflow that is archived or another goal's
  design, and a document with no name, are refused before the first write whether or not the goal
  starts at once — before, a capture with `--no-start` on an archived workflow left a goal behind.
- **A redesign that dropped the event starts left the goal listening.** Every pointing of a goal at
  a workflow — by hand, by a design, by a proposal, by a restart — now goes through one door that
  stops the listening a workflow cannot keep, so the goal reads `draft` rather than `waiting` or
  `failed`.
- **The General Agent's `assign` announced nothing.** It goes through the same door as a person's
  edit now: every assignee checked, the goal's page and row told (`goal.updated`).
- **A blank statement handed to `revise_statement` was a vague failure.** It is refused in words,
  and a statement is trimmed as at capture.
- **A stop could start the run it meant to withdraw.** A run queued between a stop's withdrawal and
  its cancel was started by the cancel's settle. The goal is marked as being ended for the verb's
  whole span now — nothing of its queue advances — and the stop withdraws the queue again after the
  cancel.
- **A restart refused after its cancel stranded the queue.** What a start checks — the workflow
  archived or with problems, inputs that no longer bind, an ambiguous project — is asked before
  anything is cancelled and refused as a conflict in words; a refused restart moves the queue itself.
- **A restart raced a natural end.** A run that ended as the restart read it advanced the queue, and
  the restart cancelled the run the queue had started. The mark is taken before the read, the
  restart cancels only the run it read, and its new run starts ahead of the queue.
- **A goal's own record can be edited.** `PATCH /goals/{id}` (`{title?, statement?, tags?, budget?}`)
  and `bisa edit <goal>` change a goal's title, statement, tags and ceiling in one write, announced
  as `goal_updated`. A blank title clears it, tags replace the list, the statement is fixed while a
  run is live and leaves a note with the one it replaced; a closed goal takes no edit.
- **`bisa search --archived`** lists the goals put away.
- **The start door says what it made.** `POST /goals/{id}/run` and `…/restart` answer `kind`: `run`
  for a run, `listening` for a goal that was armed.
- **An `inbox` frame says whether its key has a row** (`listed`), and always carries the row's
  notice counts. A client that holds no row for a key with none has nothing to read again.
- **A row is read up to what was shown.** `POST /read` takes an optional `at` — the newest moment
  its reader drew, a row's `latest_at` — and what arrived after it stays unread. The answer carries
  `at`, the mark as it stands. A client that names no moment reads up to now, as before.
- **`bisa answer` and `bisa approve` take `--subject`**, the question by the subject `bisa inbox`
  prints when a goal or a run owes several; `bisa approve` takes a live gate's id through the node,
  as `bisa answer` does; `bisa read <scope> --at <seconds>` reads up to a moment, and `--json` says
  the mark as it stands.
- **A decide names its question.** `POST /goals/{id}/decide` and `POST /runs/{rid}/decide` take an
  optional `subject` — what every ask of `GET /inbox` carries. Exactly that question is decided,
  live or rebuilt after a restart, and never another the home owes; one already answered is `409`.

### Changed

- **`bisa pulse` with no node is the same feed.** It printed the open goals' journals alone,
  oldest first, with no message, no fact of the engine and no run of the workspace, ignored
  `--concept`, and answered `--json` in a shape of its own (`{rows: [{at, text}]}`). It reads the
  workspace's own index through the builder the node uses: the same rows, newest first, with
  their titles and concepts, and under `--json` the node's `{rows, next}`. A script that read the
  offline shape reads the node's now.
- **A word that is no concept is refused by `bisa pulse`** with a node or without one, before
  anything is read (exit 1). With no node it used to print a note and answer everything.

- **One happening is one row of the Pulse.** A run that started, a step that moved, a question, a
  decision, a document given: each is recorded twice — by the journal, which is signed and synced,
  and by the engine, which says it live — and was drawn twice. Both are still recorded and both are
  still returned by `GET /pulse`; the engine's row now carries `echo_of`, the journal row it
  repeats, so a reader of the feed draws the happening once.

- **Skills reach a harness by what it can do.** A harness that mounts the platform's MCP servers gets
  a skill's body and one line naming its reference sections; one that cannot gets the whole text. A
  skill file the platform writes for Claude Code carries its marker in the front matter's `metadata`
  (`bisa-skill`, `bisa-hash`): a stale copy of the platform's own is rewritten at the next launch, a
  file you wrote or edited is left alone and the skill rides the prompt instead; nothing under
  `.claude/skills` is ever deleted.
- **The UX Designer is the UI/UX Designer.** The same slug (`ux-designer`), a new description and a
  new prompt: the surface's mode first, evidence from the embedded browser behind every finding, the
  whole path designed — four states, the keyboard, the words — what the person asked for winning and refinement
  preserving, verification bounded. Its skills are UI/UX Design, Structured Brainstorming, the
  Embedded Browser and Drawing; the Developer gains UI/UX Design; the Design team's purpose says
  what was built is judged on the real page.
- **A catalog skill's shape refuses a key it does not name.** A reference section written as a TOML
  table of its own instead of a `## Reference:` heading inside `content` no longer parses to a skill
  with no sections; the bundle test names the key.
- **A stopped goal is held by you.** A goal whose last run was cancelled — stopped, restarted,
  withdrawn, retired — read `draft` but was filed under *Finished*; an open goal that does not listen
  now reads *held by you* after a cancel, a draft again with its workflow chosen. Done and failed
  runs keep *finished*.
- **A retirement records `retired`.** Archiving or deleting a goal cancels its runs as *retired* —
  the journal and the Runs list say a retirement ended them — and closes the goal as abandoned with
  that word as its reason; before, a retired run read as a person's close with no reason.
- **`post_message` with no scope to post to is a refusal.** A session whose run cannot be read was
  answered a sentence as a result; it is told *Not done* now, like every other refusal.
- **`bisa close --json` carries `ended` on both paths**, `null` when an engine of the command's own
  closed the goal.
- **A project and its primary workstream are one Inbox row.** They share an id, so two rows could
  carry one key, one read mark and one selection. What happens in the primary checkout — a script,
  a pull request, a committer wanted — is on the project's row, and a frame for that key says
  `project`.
- **A decision dates its row.** A row whose ask was decided is dated by the decision, so one taken
  by somebody else while you were away is news; your own decision and your own post leave the row
  read.
- **A person who left keeps their Inbox row** while a notice still concerns them, as the route
  always said.

### Fixed

- **Copy link on a message opens that message.** The link carried the message under a word no
  screen read, so it opened the thread at its bottom; a thread opened by one is now put at the
  message it names. A page of older messages that lands while a reply arrives no longer throws
  the reader back, and reading waits a full beat after each message that lands.

- **Sending in a channel no longer disables the send for a second.** The slot waited, shaped as
  *Stop*, for a session to stop — where no Stop is ever drawn — and swallowed an Enter typed in
  that time; a send the node refused is no longer logged as an error nobody handled.

- **One name for a direct channel on every surface** — the sidebar, the Messages page, its header
  and the palette, which now lists them as the lists do — and never its stored name of key
  prefixes; an agent that is switched off says so in its direct channel's header. A message's
  buttons name whose message they act on, a retraction quotes what it takes back, a role and a
  harness are said by their names, and *1 agents* is *1 agent*.

- **A hosted thread shows what its host says as it arrives.** A host's message reaches a guest's
  window as a `hosted_changed` fact and the open thread followed conversation frames alone: it
  was never drawn, and a beat later it was marked read. The thread now reads again on that fact.

- **A hosted room and this workspace's room of the same id no longer share a draft, an addressee,
  a reading place or a working mark.** What a window keeps by a scope is kept with its host for
  a hosted one — a line half-typed in your own `general` no longer sat in a host's `general`,
  one Enter from being said in another organisation — and the address tray, this workspace's
  agents' live rows and their working line are not drawn there.

- **Reactions in a hosted channel are drawn, and yours can be taken back.** The rows carried the
  message's id under a name the timeline did not read; pressing one again is the same reaction,
  as on the host. A hosted composer offers no file door, where a file was uploaded and then
  dropped at the send.

- **The guest's copy keeps the rules its host keeps.** A read mark never moves back; unread counts
  the messages the thread shows — not a join, a leave or a post taken back; a message past the
  256 KiB bound is refused before it is kept; its files are written whole, each write under a
  temporary of its own; and a hosted page's `limit` is held from 1.

- **Editing a channel in the desktop writes what you changed.** The dialog sent the topic, the
  roster and the tags on every save, from a record the page had read once: a topic edit undid a
  roster change made in another window, and one name on the roster that no agent answered to made
  every save fail with no way to take it off. The page now draws the list's copy of the channel,
  the dialog names only the fields it changed, an emptied topic clears, `general` is offered no
  roster the node would throw away, and an unresolved name is listed with a way to remove it.

- **A message being sent no longer takes what you type next with it, or comes back as a draft.**
  The box was emptied whole when the send settled, and the stored draft was cleared only then —
  so sending and leaving the room at once left the sent message in its box, one Enter from being
  said twice. What was sent is cleared and nothing typed since; the draft goes at the press and
  is put back if the node refuses.

- **A direct channel offers its participants.** Its address tray and `@` offered every agent and
  team; naming one from outside is refused by the node. The tray no longer forgets every scope's
  addressees when the workspace loaded without its agents.

- **A reload of the lists no longer overwrites a message that landed meanwhile** — the unread
  badge and a row's last words dropped back to what the load had read; a channel opened while an
  agent is answering shows the reply from its start, and a live row of a room that is gone is
  cleared instead of streaming for ever; going from one channel to another no longer draws the
  first one's header over the second's messages while it is read; the two channel dialogs ask
  before dropping what was typed, stay shut while saving and lock their fields; and *@name
  reaches N agents* is the node's own count, a disabled agent marked.

- **`bisa channels edit` through a node sends what it named.** It sent the tags it had read on
  every edit — a topic alone among them — writing them back over what another window had changed
  since; with no node it edits the record as it stands.

- **`bisa msgs` on a page that shows nothing reads nothing.** A page cut before a room's first
  message, or a room misspelt, marked the whole room read: a mark with no moment is a mark up to
  now. A scope that is not here is refused by name, and `--limit` is held between 1 and 200.

- **What `bisa msg` and `bisa dm send` store with no node running is redacted** as the node's
  door redacts it, when the room is one a person on another node reads; and `dm send` holds the
  same check of who is addressed with a node and without one. A held message's id is checked
  before it goes into a route.

- **Two edits of one channel at once both stand, over HTTP too.** `PATCH /channels/{id}` read the
  record, merged the body and wrote it back whole: a topic edit beside a roster edit kept one of
  them. The handler now names what the body named and the store applies it on the record as it
  stands. An empty `topic` clears it — `null` reads as absent, so clearing a topic said *updated*
  and changed nothing.

- **The channel routes are a channel's.** `POST /channels/{id}/messages` posted into any scope —
  an archived conversation among them — and answered 400 for a channel that is gone where the
  page answers 404; a react and a retract of a message that is not here are 404, and an emoji has
  one bound, the store's 64 bytes.

- **The owner's window hears what a person on another node says, and a channel written there.**
  Neither made a frame on `GET /events`, so a guest's message showed at the next reload. A
  frame's `snippet` is the words of a post, where it was the stored JSON.

- **A message sent while an agent is answering no longer costs either reply.** The message handed
  to the live session bumped the turn counter at once: what the running turn had said so far was
  wiped, and the reply to the second message was taken for a repeat of the first and never
  posted. It now waits behind the turn in flight, which keeps its own words and its own end.

- **The idle clock no longer disposes a turn that is still running.** It was armed when the
  session launched and looked only at follow-ups, so a reply that took longer than five minutes
  was cut and its row read *parked*. It runs between turns now, and a turn that never ends is the
  wall clock's.

- **A harness that takes no follow-up answers one message at a time.** A second message during
  its turn launched a second session beside the first — which no stop could reach — and one of
  the two replies was never posted. The message now waits its turn, and a session that cannot
  take a message is let go of before another is launched in its place.

- **Deleting a channel stops the turn still launching and the message queued behind one**, not
  only the sessions already live; the turn in flight is aborted, not left to finish into a room
  that is gone.

- **An agent's reply in a direct channel wakes whom it names.** With two agents in one direct
  channel, each reply of one woke the other again though it named nobody.

- **A workflow no longer restarts itself through its own `notify` step.** A workflow that starts
  on what agents say, and whose step names an agent, heard that agent's answer as a new
  occurrence; the answer now carries the run's causal chain, as a worker's own post does.

- **What an agent says through `post_message` is redacted as its spoken reply is**, and the tool
  takes no more words into an archived conversation than a person's own door does.

- **A channel written on another node is checked before it is stored.** An admin's record, or one
  from this workspace on another machine, was written and indexed as it came: a room rostered
  *everyone* made the next rebuild — and so the next open — fail, a direct channel could be given
  another audience, `general` another shape. It is now read first: the shape this node would
  store, under the id it names, its kind, audience and origin unchanged, and from a person on
  another node a standing channel only, never `general`. A refusal is final.

- **A person hears the rooms they reach when one is deleted or written from another node**, and a
  list the host could not read is never sent as an empty one — a person's copy dropped every room
  it held. A received message of nothing, or past its bounds, is refused for good instead of
  being offered again at every catch-up, and a direct channel takes words from its participants
  alone.

- **A channel has one writer.** Creating, editing, opening a direct channel and deleting take the
  lock an agent's and a team's record are written under. Before, two edits at once kept the later
  one alone — a roster change made by an invite's admission was undone by an edit of the topic —
  an edit that lost to a delete made the room again, and two channels made under one name at once
  were one, the second written over the first. A direct channel asked for by two at once is one.

- **A deleted channel is forgotten, and a channel made again under its name starts empty.** The
  delete removes the room's messages, read mark and searchable words from the index and moves its
  log aside (`conversation/<id>.<secs>.deleted`); before, the deleted room still showed in unread
  counts, mentions and search, and a new channel of the same name inherited its history. The
  delete now takes what others read first and the record after, is finished when asked again
  after a stop midway, deletes a record nobody can read by its id, and says so on the store's bus.

- **One channel file the disk will not give costs its row, not every list.** A read error on one
  record failed the channel list, and with it the Inbox and a rebuild; a record the index refuses
  no longer stops a rebuild, and so no longer stops the workspace opening.

- **A roster edit asks about the names it adds.** One name gone stale on a roster made every later
  edit of that channel fail — an invite's admission (the person was added, then told refused) and
  a person's leave among them.

- **A post is in its log or nowhere.** A line the log would not take left its row in the index,
  shown until a rebuild lost it; and a post that stood was answered as a failure when the
  seen-list could not be written, so a retry said it twice.

- **A direct channel is between its participants.** A mention there names somebody who is in it
  and is refused in words otherwise, its handle is the participants' agents, and a reaction is a
  participant's alone. Named from outside, an agent was woken on the conversation and its answer
  refused. The conversation with somebody who has since left is found again instead of refused.

- **A channel this build cannot read keeps its name.** It read as a free name: making a channel of
  that name, or installing one from the catalog, wrote over it.

- **A reply to a reaction is refused in words**, where it was the index's own error; a `general`
  of the wrong shape is made again at the next open, its topic kept.

- **Saving the agent editor or the team dialog no longer writes back what it only read.** A save
  named every field of the record as the dialog had read it when it opened, so an editor left
  open undid a skill attached meanwhile. A save names the fields that changed.
- **A model the chosen harness does not list is marked in the plan.** Changing an agent's harness
  kept the other harness's models with nothing said.
- **The roster says people's words**: a harness by its name on cards and in pickers, a member's
  role as *Owner* or *Member*, the permanent agents by their names where their ids were spelled,
  *Settings › Capabilities › Skills* where a *Skills tab* was named, and each per-row *Remove*,
  *Detach* and *Abort* names whom it is for to a screen reader.
- **Removing a member from a team no longer undoes an edit.** The team open beside the list kept a
  read of its own, which an edit left behind: the pane showed the old roster, and *Remove* wrote
  it back. The pane draws the list's own copy, and a removal is made from the record the node
  last answered — two in a row keep the first.
- **Two skills attached quickly are both kept**, and the same for an agent's servers and a goal's
  assignees: a second change made before the first one's re-read landed was built from the old
  list and dropped the first.
- **An agent, a team or a skill removed elsewhere leaves every open list at once**, and a delete
  dialog that stood open on it closes with it instead of reopening on the next one picked. A
  delete the node refuses is said in the dialog — which no longer goes on saying *this will go
  through* — with who now holds the record.
- **A team's, a goal's and a project's pickers no longer offer the General Agent or the Workflow
  Agent** — the store kept neither — and offer a disabled agent marked *disabled*.
- **A team's card and its pane count who was put on it.** *Not staffed* stood beside *2 agents*,
  the two nobody stored. A member whose agent is gone is named one way everywhere.
- **Abort cannot be asked twice**, and its confirmation says which session. **Answer** on a
  session that asked with no gate opens where it asked, not an Inbox with nothing picked.
- **A server made in Settings is offered to an agent at once**: an open Agents screen read the MCP
  registry once. The catalog's *installed* marks follow what is made or removed anywhere, a row
  being installed keeps its own mark, and a failed install reads the list again.
- **A conversation lets go of an addressee that was disabled or removed since you chose it**, so
  the next message is not refused for a chip left in the tray.
- **`bisa agent edit` no longer undoes what another window changed.** Through a node the command
  read the agent's record itself and sent all of it back — the switch included — so a rename could
  put back an agent somebody had just stood down. It sends the words it was given and nothing
  else. `bisa team add-member` and `remove-member` send the roster alone, and with no node change
  the record as it stands.
- **`bisa sessions abort` says what it ended.** It printed *aborted* whatever the node answered;
  it now says a harness that had to be terminated or a session that would not end, as `bisa stop`
  does, and `--json` carries `ended` beside `aborted`. An id that is no session id is refused as
  that, before any node is asked.
- **The roster's verbs speak from the catalogue.** Words printed bare — *(off)*, *(orphan)*,
  *(unresolved)*, a team's member rows, what a catalog entry installed, the two halves of
  *N things point at …* — are catalogue messages; `usage` words a holder and its way out from
  the holder's kind. English output is unchanged.
- **Help said what was no longer so**: `agent rm` names both permanent agents, `catalog` every
  kind it lists, `sessions` its five kinds.
- **What an agent did is never signed by you.** A step whose agent's key or record could not be
  read — a locked keyring, a key file moved — ran all the same, and its progress, its notes and
  its result were journaled under the owner's key. The step now fails before any session starts,
  in words that name the agent, and an agent's tool call for its own work is refused the same
  way; once the key answers, the step runs. What the platform itself says about the work is
  unchanged.
- **Removing an agent ends the turn it is running in a conversation.** Its key and its working
  folder were removed under a session that went on. The turn is ended first — after the store
  agreed nothing points at the agent — and a direct channel with it stays as history.
- **A session its harness aborted leaves the roster.** A row the harness's own last word marked
  *aborted* — nobody pressed stop — had no clock to leave by and stayed listed for good.
- **An edit of an agent or a team changes the fields it names.** The engine applies an edit to
  the record as it stands, so an edit beside a disable keeps the disable, and the room is told of
  a flip once, from the record before and after the write.
- **An agent named *State* could take every agent's snapshot with it.** Its id was `state`, the
  name of the folder the agents' snapshots are kept in, so deleting it deleted that folder. The id
  is reserved — an agent named *State* gets another — and an agent a workspace already calls
  `state` keeps working: removing it takes its scratch and its recall, never the folder.
- **Two edits of one agent or one team no longer lose one another.** The roster has one writer:
  creating, editing, enabling, attaching, detaching and removing an agent or a team run one after
  the other, each edit made on the record as it stands. Two skills attached at the same moment
  both stay; an edit that meets a removal finds the record gone instead of writing it back
  without its key.
- **A removal is finished, or it can be asked again.** Removing an agent took its key first and
  its record after: stopped midway, it left an agent with no key, or a snapshot that kept syncing
  a record that was gone. The index row and the snapshot go first, then the record, then the key
  and the folder — stopped before the record the agent is whole, stopped after it the next
  removal finishes it. An agent or a team whose record will not parse can be removed by its id.
- **A removed agent, team or skill is said.** The store says the removal once
  (`DefinitionRemoved`), and a refused one says nothing; the node carries it on `GET /events` as
  the snapshot frame of the record's kind and id with `removed: true`, so an open window drops
  the record instead of keeping a ghost until it reloads.
- **Two PATCHes of one agent or one team both stand.** `PATCH /agents/{id}` and
  `PATCH /teams/{id}` read the record, merged the body and wrote the whole record back: a rename
  sent beside a disable could undo it. The fields a body names are now changed on the record as
  it stands, in one write.
- **`POST /teams` takes a team with no members named**, as its reference always said; the body
  required `members`.
- **`GET /teams/{id}` no longer answers a failed read of the team's goals as *carrying
  nothing*.**
- **The route reference says what the roster's routes do**: five kinds of session (`ask` was
  missing), both core agents permanent, everything that holds an agent or a team against a
  removal, the `id` a new skill needs.
- **A mention by key gets the check a name gets.** A 64-hex key was taken as a mention unchecked:
  a disabled agent's key — or a stranger's — made the message *addressed*, so nobody answered and
  triage stayed out. A key is now the owner's, a member's or an enabled agent's, or the post is
  refused in words.
- **Another node's agent no longer takes this node's row.** Two nodes of one workspace that each
  made an agent under one id have two keys; the other's snapshot rewrote the row that says whose
  key is whose, and facts were attributed to nobody until a rebuild. A record this node holds
  keeps its own row; a team's the same.
- **An agent or a team whose record cannot be read is said so, at every door.** A channel's roster
  and a work item's or a project's assignees called it *unknown* — a typo to go looking for. One
  check answers all five doors, and the unreadable record is named by its file.
- **One unreadable agent file no longer fails every list.** A record the disk would not give
  failed the whole list of agents, teams or skills — and with it every dispatch, every picker and
  a rebuild. It costs that one record, named among the workspace's problems; two files that carry
  one key are named by the rebuild instead of stopping it.
- **An agent needs a prompt wherever it is made.** The node refused a blank prompt on create;
  the command line with no node did not, and an edit could blank one anywhere. The store refuses
  both. An agent made before the rule, with no prompt, is listed and edited as before.
- **The desktop's generated types had fallen behind the API schema.** `types.gen.ts` is regenerated
  from the schema, and the replace answer's schema now says `applied` as the literal each arm carries
  (`false` for a preview, `true` for an apply) instead of a `boolean` on both, so the generated types
  tell the two apart and the hand-written mirror is gone. The wire is unchanged.
- **The Library's note on skills said *at most five*.** The bundled agents carry at most six — four of
  their own and the two platform skills, Embedded Browser and Drawing — and the note now says so.
- **An agent's role prompt never reached its work items.** The system prompt opened conversations
  and guided wakes alone; a workflow step's first prompt was the step's instructions and nothing of
  who the agent is, although the architecture notes promised it always rides along. Every work
  item's first prompt now opens with the agent's role, then the step.
- **An edited skill loaded twice on Claude Code.** The platform mistook its own stale skill file for
  yours, left it in place and appended the new text to the prompt, so the harness read the old file
  natively and the new one appended. The marker tells the two apart now.
- **`browser_console` lost what a page logged before its load event** — a resource that failed to
  load, a script's first line — because the page's program forgot its lines at `load`; it keeps them
  for the life of the document now.
- **A ref changed numbers between snapshots**: a `browser_snapshot` of one element numbered from
  `e0` again, so an older ref could point at another element while the tool promised refs hold until
  the page loads again. An element numbered once keeps its number in every later snapshot of the same
  document.
- **`browser_open` on a tab the agent already held ignored `headless`**: `headless: false` never
  showed a hidden tab although the tool said it asks either way. It shows the tab now; for a tab
  already open only the agent's own word counts, never the policy's.
- **`bisa search <query>` listed archived goals.** With a query or without, the list is the goals in
  use; `--archived` asks for the others.
- **`bisa inbox` printed a command that could not work under a workspace run's row.** The hint
  names the run the decision is filed on, not the row's workflow.
- **A goal's run that cannot be read posed as missing under the goal's path.** `GET
  /goals/{id}/runs/{rid}` answers the store's error, as `/runs/{rid}` does; only a run that is not
  there is a 404.
- **The MCP reference said `expects` defaults to `decision`** and that every proposal opens the
  Adopt gate; it says `answer`, and by mode, as the tools do.
- **Two dependencies with published advisories are upgraded.** `rusqlite` 0.41 brings the bundled
  SQLite past RUSTSEC-2026-0459, and `rmcp` 3.9 is past RUSTSEC-2026-0457 and RUSTSEC-2026-0461;
  the licence gate is clean on both workspaces.
- **The desktop's packages with published advisories are upgraded.** `dompurify` and
  `source-map-js` are raised, `lodash-es` and `nanoid` are pinned to fixed versions under the
  packages that nested old ones, and `happy-dom`, a test dependency, moves to 21.
- **`scripts/coverage/measure shell` works with nextest installed.** The shell's own workspace has
  its `.config/nextest.toml` now, with the `coverage` profile the measurer asks for.
- **Words typed at a decision gate approved it.** `bisa answer <goal> "no, use postgres"` on an
  adoption adopted the workflow and started its run, and on an `approval` step approved it — the
  text was dropped; `bisa step answer` and `step done` did the same, and released a held `wait`
  step. A decision takes a verdict: a typed answer on one is refused over HTTP and on the command
  line, naming `bisa approve [--no] [--rationale]`, and nothing is decided.
- **Marking a row unread collapsed its count to one.** Putting a scope back moved its read
  watermark to now, so three unread messages became one and every notice on the row counted as
  unread. The watermark stays where it was: what was unread still is, and a row with nothing new
  counts one.
- **A read mark could move backwards.** A later mark that named an earlier moment, or a clock
  stepped back, replaced the newer watermark and unread what had been read. The mark moves forward
  only, and a moment in the future is taken as now.
- **A read mark was kept for any string.** `POST /read` and `POST /unread` took a scope no row
  could be keyed by and kept a marker for it. Such a string is a `400` in words now; the id of a
  thing that is gone is still taken, so a row deleted under its reader never turns a read into an
  error.
- **The Inbox's keys fought the person.** `j` from a row a filter had hidden landed on the second
  row; `Esc` cleared a selection that was picked again at once; `u` was undone a moment later by
  the row reading itself; an ask's card took the keyboard on every selection, so the next `j` was
  typed into an answer; `e`, `u`, `o` and `Enter` acted on the selected row while focus stood on
  another. Each is the model's rule now, with its test, and `Esc` inside an ask goes back to its
  row.
- **An ask on a workflow's or a project's row was not drawn.** The pane showed what happened and
  no card: a run's approval could be seen in the list and answered only on the run's page. Every
  row draws its asks.
- **The Inbox missed a rename and a deletion.** A goal renamed, archived or deleted, a workflow
  deleted, a project archived or deleted moved the sidebar's badge and not the open list.
- **Mark all read and a join's Admit could be pressed twice**, and the rows waited for the node to
  look read. One press sends, and the rows read at once.
- **A link to an Inbox row could open another.** The rows the window kept were judged before the
  node answered, so a row new since then lost to the first of the kept ones.
- **Two doors to one terminal.** A session row's header and its card both said *Open the terminal*
  and only the card brought the harness's tab to the front. They are one door.
- **`bisa inbox` with no node showed other rows.** It printed a goal's name with no ask, no notice
  and no read state, called every other row a channel, and failed whole on one unreadable run. It
  is built by the node's own builder now: the same rows in the same order, minus what only a
  running engine has.
- **The command under an inbox ask did not always work.** A held `wait` was printed as
  `bisa approve … [--no]`, which refuses it; several waiting steps were printed without `--step`,
  which is refused; an amendment was offered `--input`; an answered question read "escalation
  approved". Each line is the command that settles its ask, and a handled question reads as
  answered.
- **`bisa --json approve` with no node printed two JSON documents** when the approval moved the run
  on. It prints one: the decision, with where the run settled as `followed`.
- **A gate's id given with no node** was refused as naming "no goal and no run". The refusal says a
  gate's id is a running node's to know and what to pass.
- **A rebuilt card could decide another question.** A card rebuilt after a restart has no gate id,
  so approving a held amendment while one approval step waited decided the step. The card's
  `subject` on the decide names its own question.
- **One unreadable workstream record failed every list that named it.** The store has a tolerant
  list beside the strict one (`list_workstreams_readable`): the readable records, and why each of
  the others could not be read.
- **Two agents' questions in one run hid each other.** After a restart the Inbox rebuilt only the
  newest question of a run, and once that one was answered an older one still open never showed —
  though the command line could still answer it. Each open question is its own card now, with its
  work item, read by the same per-subject rule the decide uses; a goal's run shows its work items'
  questions the same way.
- **Approving a rebuilt card could decide something else.** A card rebuilt after a restart has no
  gate to name, so approving a held amendment while one `approval` step waited approved the step.
  The engine can decide a question by its subject (`Engine::decide_subject`); the route and the
  clients name it in the phases that follow.
- **The "not sure" budget began again at every restart**, and never ran out for `bisa answer
  --unsure` with no node. It is counted from the journal.
- **A worker's question outlived the worker.** A question an agent asked while working a step
  (`ask_human`) stayed in the Inbox after its session was stopped, its step cancelled or the node
  restarted — answerable, and heard by nobody. Its gate is bound to the session that asked and goes
  with it, with a `withdrawn` fact and a note; a restart withdraws a work item's question the same
  way and keeps the goal's own.
- **A question asked twice was two cards.** A retried `ask_human` opened a second gate, and two
  open gates on one goal made an unnamed decision refuse. The same question again answers the gate
  already open; a reworded one replaces it.
- **Decided gates were kept for the life of the process**, and every Inbox read walked them all. A
  decided gate is kept one hour — for its asker to read the answer — then forgotten; the journal
  holds the decision.
- **A live `inbox` frame could disagree with the list.** The frame was a second copy of the row's
  arithmetic: it dated a row from nothing where the list dates it from the thing's creation, judged
  `read` without the row's notices on a message's frame, and had no people at all — so a people
  row's notices were cleared by every frame. A frame is a projection of the row now, built by the
  function the list uses.
- **One unreadable record cost the whole Inbox, answered as *not found*.** A workstream record or
  a member file this node cannot read costs its own rows, said in the log; a read that fails is a
  500 in words.
- **A run's ask vanished with its workflow's file.** The workflow's row stays, titled by the name
  the run carries.
- **Your own post made a row unread.** A row is unread for what somebody else brought.
- **Two rows of one second could trade places between reads.** The order ends in the key.
- **Every Inbox read opened every goal's journal**, and verified each event's signature. A journal
  is read only for a goal that ever journaled a question and is still open.

- **A goal synced from another of your machines repeated its history in the Pulse.** Every newer
  snapshot of a goal indexed the goal's whole journal again, so each sync added every fact to the
  feed, and every decision to the decisions, once more. A fact is indexed once — by the snapshot
  that brings its goal, or as it arrives — and a later snapshot only repairs what could not be
  derived at the time (a project that arrived after its attachment, a document after its fact).
  Rows already repeated stay until `bisa workspace reindex`.
- **A retracted message's text stayed in the Pulse**, and came back after a rebuild. The row
  leaves the feed when its message is taken back, and a rebuild takes it back again.
- **A retraction that arrived before its message was lost.** A peer's retraction of a message this
  node did not hold yet was taken as done, and the message then stood. It is refused, like a
  reaction to nothing, and takes the message back when it is offered again; a rebuild applies every
  retraction after every message, whatever the order of the file.
- **A message indexed twice was two rows and two messages.** A log that carried a line twice gave
  the Pulse the row twice and the conversation a count of two. A message is counted by the call
  that put it in the index.
- **One concept's Pulse page, and the Inbox's notices, read more as a workspace aged.** A page of
  one concept walked every concept's rows to find its own, and the Inbox sorted every notice ever
  recorded to keep the newest. Each read now follows its own index in order.

- **The guard's decisions and the redactor's work never reached the Pulse.** A command a rule or the
  classifier refused, allowed or asked about, and a secret taken out of a prompt, were said on the
  live stream alone: nothing kept them, the Pulse did not show them after the moment, and the
  Inbox's *command refused* notice could never appear. Both are rows of the feed now, kept across a
  restart, and a refusal is a notice on its goal's row — or its workflow's, for a run of the
  workspace. The guard's decisions are read in a window of their own, so the many it lets through
  never push a failed run out of the Inbox.
- **A held message let through or refused opened the wrong place.** Its row was filed as a
  conversation though it was sent to a channel, so it had no title and its door led nowhere.

- **A command beside a running node could cost the index a row.** Two processes write one index —
  the node, and any `bisa` command opened next to it. A step of the index that read and then wrote
  was refused at once (*database is locked*, with no wait) whenever the other process had written
  in between, and the row it was writing — a run's, most often — was left out until the next
  rebuild. Every such step now takes its turn from its start, and the other waits.

- **`bisa pulse` printed a bare tag for most of what the engine records.** With a node, a project
  made, a workstream opened or committed, a goal archived, a setting changed and some forty other
  facts read as their type — `project created` — and `bisa run --watch` through a node printed
  nothing for them, because a second renderer over the wire's shape knew twenty-two facts where the
  in-process one knows them all. There is one renderer: what arrives as JSON is read back and
  worded as the live timeline words it.
- **A run of the workspace wrote on a goal's timeline.** `bisa run <goal>` through a node kept
  every frame that named no goal — and a run of the workspace names none. Only a frame about
  nothing in particular (the node paused, a setting changed) is everybody's.
- **A page of the feed that held no row was taken for the end.** `bisa pulse` said *nothing has
  happened yet* when every record of a page was one this version cannot type; it reads on.
- **The live stream ending was silent.** A follower whose stream ended went on polling and printed
  no more lines without a word; it says once that the lines stopped.

- **The Pulse missed what had no frame of its own.** The *Workflows* tab did not move for a run of
  the workspace, and no tab moved for what an agent wrote into a journal or for what another of
  your machines synced, until something else did. The screen follows the feed's own stream.
- **The Pulse could keep a hole.** A page the node shortened — it leaves out a row it cannot type —
  was taken for the whole feed and joined to rows it did not reach; an older page that landed
  after the feed had started over was appended below a tail that had moved; and a first page of
  rows nobody could draw read *Nothing has happened yet* for good. A page is the whole feed when
  the node says so, a late page is let go, and an empty page with more behind it reads on.
- **Retry on the Pulse read the wrong page.** After an older page failed, *Retry* read the head
  and the page was never asked for again; a later page that succeeded left the error standing.
- **A message taken back stayed on an open Pulse**, and a fact a peer synced late never appeared in
  a feed loaded past it.
- **A row about a deleted goal opened a page that could only say not found**, and an agent's row
  opened the list of agents. A row about a thing that is gone opens nothing; an agent's opens the
  agent.
- **An unknown fact of a run read as *cancelled*** on the Pulse, a claim with no work item read
  `efined`, and a turn with no counts read *NaN tokens*. Each reads as what it is.

## [0.7.0] - 2026-11-06

### Security

- **The A2A door checks each call before it reads it.** A call carrying an `Origin` header — a
  browser's, from whatever page found the loopback port — is refused, only `application/json` is
  read, and with `token` set in `a2a.toml` every call needs `Authorization: Bearer <token>` (the
  agent card advertises the scheme; a door exposed with none is said once in the log). `tasks/get`,
  `tasks/cancel` and a continuation reach only the goals A2A made, which wear the tag `a2a`. A
  task's goal begins — its run, or the Workflow Agent's design — only once the content screen
  passed the task's words or a person let the held signal through; until then it stands a manual
  draft, `input-required` or `submitted` to its caller.
- **`?token=` opens only what a browser loads without a header**: the event streams and the routes
  an `<img>` or a download link fetches (`/events`, `/ide/search/{scope}/{id}`,
  `/pets/{id}/sprite`, `/mobile-development/devices/{id}/frame`, `/attachments/{sha256}`,
  `/work-items/{item}/result`); elsewhere the query is ignored and the request is a 401, since a
  token in a URL lands in a history, a copy and a proxy's log. The token's exemptions are each a
  path's exact shape — nothing under `/hooks/` or `/a2a/` is open by prefix.
- **The public hook door spends its rate limit after the secret is checked**: an authenticated
  call spends the listener's own bucket, a refused one a bucket of its own under the same requested
  name, so a flood of wrong secrets never mutes a real listener's deliveries. The last 512 bodies
  the node took are remembered by listener and digest, and the same body again — a redelivery under
  a new id, a captured request replayed — answers `202` with the signal it already made and enqueues
  nothing.
- **A terminal session's doors answer one 401** for a wrong secret and an unknown session alike (an
  unknown session is compared against a decoy), so the doors enumerate nothing; the secret is read
  from the `Authorization` header alone.
- **A 4xx never carries the value that did not fit**: serde's quoted value in a reader's reason is
  replaced by `"…"` in the body and in the debug log a crash report keeps; the field's name stays.
- **Every answer of the node carries `X-Content-Type-Options: nosniff`, `Referrer-Policy:
  no-referrer` and `Cache-Control: no-store`** unless the route set its own.
- **What the store writes is the owner's alone.** The data root is `0700`, and the files that carry
  a secret — the settings layers (a proxy login), the MCP registry (a server's environment and
  headers), a code host's token — are created `0600` from their first byte and replaced whole; a
  root or a file written wider before is tightened at the next open. A key replaced — a refreshed
  OAuth token, a rotated hook secret — reaches its name by one rename, never through a moment
  with no key under it.
- **A proxy login is masked on every surface**: `GET /settings/{scope}`, `GET /settings/resolved`,
  a write's echo and `bisa settings` show `network.proxy.http`/`.https` with the password
  replaced, as `GET /network` did; a masked value written back keeps the value stored, so a panel
  that reads a layer and writes it back changes nothing.
- **The node's token reaches no child.** Every process the platform starts — a `check` step's or
  start's `sh`, a workstream script, `git` (and so a repository's hooks), a language server, an
  MCP server at its probe, `gh` and `glab`, `ssh`, the mobile tools, an adapter's probes — has
  `BISA_API_TOKEN` scrubbed from its environment, as harness children and the desktop's terminals
  already had; a workspace test holds every `Command::new` in the spawning crates to it.
- **The guard reads a command through its wrappers, a path and a line break.** A rule anchored at
  a command's start now reads it through `sudo`, `doas`, `env`, `command`, `exec`, `nohup`, `nice`,
  `time`, `timeout` and their kin, through a path to the program (`/bin/rm`) and after a line break
  — `cd x⏎sudo …` is `sudo` at a start, where it used to read as the middle of one. A command
  handed to a shell inline — `sh -c 'rm -rf ~'`, `bash -lc "…"`, through a wrapper or a path,
  nested — is read through the shell as a command of its own, so the rule that refuses `rm -rf ~`
  refuses it there too, a path inside it meets the path rules, and `sh -c 'npm test'` stays the
  everyday command it is (what a `check` runs when its template hands an input a whole command
  line); code handed to another interpreter inline — `eval`, `python -c`, `perl -e`, `ruby -e`,
  `node -e`, `php -r` — goes to the classifier (`inline_code`); a script by file is an everyday
  command. A substitution — `$(…)`, backticks — is read by the unanchored rules alone, which is
  the gap that stays.
- **New built-in guard rules.** `git_internals` refuses a repository's own `.git/config` and hooks
  (the platform's git honours them; the hint names git's own read verbs); `login_items` refuses
  `~/Library/LaunchAgents`, `~/.config/autostart` and the user's systemd units; `shell_startup`
  grows `.bash_login`, `.bash_logout`, `.zlogin`, `.zlogout` and fish's file; `harness_config`
  **asks** before a harness's own launch files (`.claude/settings*.json`, `.claude/hooks/`,
  `.mcp.json`, `.muse/hooks.json`, `.gemini/settings.json`, `.codex/config.toml`, `~/.copilot/`).
  The workspace's own truth — `run/` (the token, the socket), `identity/`, `mcp/`, `machine.json`,
  `settings.json`, `members.json`, `governance.json`, `a2a.toml` — is refused by rules generated
  from the data root at every policy load (`workspace_truth_*`), so an agent's `cat ~/.bisa/run/token`
  hands it nothing; a workstream's checkout under `projects/` is untouched.
- **Engine-driven Claude Code loads the person's settings alone.** A session the platform drives
  is started with `--setting-sources user --strict-mcp-config`: a checkout's `.claude/settings.json`,
  its local file, its hooks and its `.mcp.json` — whose allow-lists, hooks and servers would act
  before the guard sees a call — are not read, and the engine's servers are the only ones mounted.
  `security.guard.harness_project_settings` (machine, `off`) turns a checkout's back on. A harness
  opened in a terminal is unchanged.
- **The collaboration classifier reads the whole message**, its context chips included — a
  selection, a diff, a terminal's tail — bounded by the content screen's 16 KiB; a message past
  the bound is held as no verdict with the reason, and nobody is asked.
- **This machine is read as an address, not a string.** `is_loopback` now reads `localhost` (a
  trailing dot tolerated) and `*.localhost`, the whole of `127/8`, `::1`, the unspecified
  addresses (`0.0.0.0`, `::`) and an IPv4-mapped IPv6 form of any of them, so an alias no longer
  slips past where a name was refused; the addon broker also refuses private and link-local
  addresses — a LAN, a VPN's range, a cloud's metadata service — by address.
- **A relay URL is `wss://` anywhere, or `ws://` on this machine alone**: a plaintext relay
  elsewhere is refused where it is written and not adopted from an invite, as the setting's help
  always said.
- **The A2A client takes a card's endpoint only under the configured base**: a card pointing at
  another host, port or scheme is refused by name, so a remote agent cannot redirect a session's
  prompts.
- **Update links are held to the repository**: a release page elsewhere becomes the tag's own
  page, an asset elsewhere is left out.
- The download-to-shell rule now reads a shell at the end of a quoted pipeline (`bash -c "curl …
  | sh"`), which slipped past its anchor before.
- **The desktop's window carries a Content-Security-Policy.** No inline script and no eval run in
  the app's own page — a slip past a sanitizer is markup, not a program with the app's reach —
  and the page loads only from itself, the node, Tauri's IPC and (for images) `https:`; a refused
  load is one warning in the log with the directive, what was blocked and where from. The pages an
  agent wrote are no longer `srcdoc` frames, which would inherit that policy and go blank: the
  desktop stages a page with the shell, which serves it from memory under its own `bisa-page:`
  scheme to the main window alone, with the page's own policy as a header, no IPC and an opaque
  origin, released when the frame goes.
- ***Open with the default app* opens only what the default application can only show** —
  pictures, sound and video, a PDF, a sheet, a document, a deck, Markdown, text and data; a page, a
  figure, a code file or an unknown extension (`.command`, `.webloc`, `.pkg`…) is held in the
  desktop with the reason on the button and refused again by the shell by extension.
- **A release build of the desktop runs only the node it shipped**, or the one `BISA_BIN` names —
  never a `bisa` found on the PATH nor a `target/debug/bisa` above the folder it was opened from.
- **A production build of the desktop inlines no `BISA_*` variable**: a token set on the machine
  that built a release never ships inside the bundle.
- **Addons**: a notice is shown under the addon's own name, never as *Bisa — …*; a page that
  reloads itself keeps its rate clocks, so a reload is not a way around the pace of notices; a
  clipboard write is paced to one every two seconds; `storage.set` answers whether this machine's
  storage took the write instead of promising it did; a scene's install review says it draws over
  the whole app.
- A Markdown link whose target is protocol-relative (`//host/x`) is no longer vouched for as a
  path; pdf.js is kept off eval.
- **Published advisories are checked, and the ones found are fixed.** `cargo deny check` now runs
  every check it has — advisories against the RustSec database, bans, licences, sources — on both
  workspaces in CI and in `just licence-gate`, where only licences were checked before; the first
  run found and this release fixes, by their patch upgrades, `rustls` (RUSTSEC-2026-0285, -0346,
  -0348, -0349), `rustls-webpki` (RUSTSEC-2026-0382), `webpki-roots` and `webpki-root-certs`
  (RUSTSEC-2026-0381, -0383), `negentropy` (RUSTSEC-2026-0365), `ctutils` (RUSTSEC-2026-0385) and
  `tokio` (RUSTSEC-2026-0386), and moves off the yanked versions the check named. An unmaintained crate fails the
  check when we depend on it directly; the one that does, the collaboration tests' scripted relay
  (`nostr-relay-builder`, a dev-dependency), is ignored by id with its reason until a maintained
  test relay replaces it. The desktop's packages are audited too (`npm audit`: what ships at
  `high`, everything that builds it at `critical`), the CI workflow's token can read the checkout
  and write nothing (`permissions: contents: read`), and the type generator is pinned to one
  version (`json-schema-to-typescript@15.0.4`) rather than a major.

### Added

- `security.guard.harness_project_settings` (machine scope, `off` · `on`).
- `token` in `a2a.toml`: a bearer of the A2A door's own, advertised on the agent card.
- `get_workflow` takes `workflow` optionally: left out in a conversation about a workflow, it
  reads that workflow with its validation problems. The intake's `get_workflow` op carries the
  session's `scope` for it, as `save_workflow` does.
- A conversation's or a goal thread's turn that could not run says why there, as the agent's own
  note (a channel's failed wake stays a line in the log and settles the bus):
  `engine-conversation-turn-not-launched`, `-prompt-refused`, `-no-checkout`,
  `-ended-without-reply`, `-past-wall-clock`; the plan-mode refusal is `engine-conversation-plan-unguarded`,
  and `engine-conversation-no-platform-tools` is the Workflow Agent's note when it runs on a harness
  that takes no MCP servers.
- `SessionSpec.scratch_cwd` (optional, `false` when absent): the session's folder is the platform's
  own scratch — an agent's, a goal's, the ask's — and never a checkout.

### Changed

- `?token=` on a route other than the event streams and the image and download routes is a 401.
- The session doors answer 401 where an unknown session answered 404.
- The data root is made `0700` at the next open; another account on the machine loses traversal.
- An engine-driven Claude Code session no longer loads a checkout's settings or `.mcp.json` by
  default; an agent that needs a checkout's MCP server installs it in the registry.
- *Open with the default app* is held for a page, a figure, a code file and every unknown
  extension; `open_artifact` refuses those names.
- A release build of the desktop no longer falls back to a `bisa` on the PATH or a repository's
  debug build; a development build still does.
- An addon's `storage.set` answers `{stored: false}` when the browser's storage refused the
  write; `clipboard.write` can answer `rate_limited`; a notice's title is prefixed with the
  addon's name.
- `just licence-gate` and CI's `licences` job fail on a published RustSec advisory, an unmaintained
  direct dependency, a banned or unknown source, and on an npm advisory at the two thresholds —
  not on licences alone. cargo-deny's advisory database is cloned under `target/advisory-db`.
- `bisa_store::KeyStore::replace` has no default body: every store writes its own (the file store
  by one rename), so no implementation replaces a key through a moment with none under its name.
- A conversation about a workflow is the Workflow Agent's own: a message that names nobody
  reaches it, whatever `agents.default` says, and the Decision-Making Agent's triage is not asked
  there. The designer's Agent pane says so in its hint, its composer's pill names it, and `@`
  finds it by name there alone.
- `validate_workflow`'s *valid* answer names the next step of its scope: propose on a goal, save
  in a conversation about a workflow. The Workflow Agent's instructions say the same.
- A turn that completes with no words, and one a person stopped, still end on the bus
  (`agent_replied` with nothing posted), once; a turn past the wall clock lands the words it
  said so far before the note that says it was stopped.
- A harness that refused a conversation's first turn leaves no running row: the turn's row ends
  as failed.
- A Claude Code session the platform drives ends, failed and naming the reason, when its init
  says the platform's MCP server failed to connect, needs authentication, is disabled, was skipped
  by config validation or is not listed — where the CLI's own rule is to go on without the
  server's tools (code.claude.com/docs/en/mcp, read 2026-11-06). A `pending` server and a status
  word nobody knows yet go on with a warning; a revived session is not checked.
- A core agent on a harness that takes no MCP servers — pi, Oh My Pi — is unready in the setup
  gate, with the sentence and only capable harnesses as fixes; a design wake on such a harness is
  refused before any launch and recorded failed; the Workflow Agent in a conversation about a
  workflow says so in a note instead of running toolless. Another agent named there keeps the
  frame that says what it cannot do.
- In the platform's own scratch folders an engine-driven Claude Code session leaves its setting
  sources whole, so the skill files written there load (a project skill loads only with the
  `project` source, code.claude.com/docs/en/skills, read 2026-11-06); a checkout's session stays
  on the person's settings alone, and `--strict-mcp-config` holds everywhere. Skills ride the
  prompt in every checkout, adopted or cloned by the platform; skill files are written only in
  the platform's own folders.
- The core agents' description, prompt and respond policy are restated to the shipped definition
  at every workspace open; the harness, model plan, decision-making switch, key and attestation
  a workspace has are kept, and a truth file that does not parse is left alone. The profile
  snapshot gains a revision when the words changed.
- The design wake's session runs at `exec`, the ceiling its answers were already judged at (its
  spec said `read`, which no adapter applied).

### Fixed

- **The designer's Agent pane reached the General Agent.** An unaddressed message in a
  conversation about a workflow went to `agents.default` — the General Agent, which holds none of
  the workflow tools — so the pane answered "I have no access to tools", or described a change it
  never made, and the `@`-picker never offered the Workflow Agent (core agents are hidden). The
  Workflow Agent is now that conversation's own answerer, in the engine and on the desktop.
- **The Workflow Agent could not read the workflow it was asked about.** The frame told it to leave
  `workflow` out of every call while `get_workflow` required one and named the workflow by name
  only; `validate_workflow` answered *it can be proposed* where nothing can be proposed. The frame
  names the id, `get_workflow` with no argument reads the conversation's workflow, and every
  sentence of the contract says *save* in a conversation and *propose* on a goal.
- **A conversation turn that failed said nothing.** A harness that would not launch, one that
  refused its first turn, a checkout gone from disk, a session that ended failed before a word
  and a turn past the wall clock were a line in the log and a working dot that never rested; each
  is now a note of the agent's in the conversation or the goal's thread, and the turn settles; in a
  channel, where an unaddressed message wakes the default agent as best effort, the failure stays
  in the log and the turn settles all the same.
- The designer's hint and the guide spoke of the workflow's "runs" where they meant its flows, and
  the designer's own comments of two panes where there are three.
- **A Claude Code session could run with no hands.** When the platform's MCP server failed its
  first connection — the mount's `bisa` binary gone, a socket not yet listening — the CLI went on
  without its tools and the agent said it had none, now and then. The init event is read, and such
  a session ends with the reason, said where the person asked.
- **A core agent on a harness without MCP servers passed the setup gate and ran toolless**, ending
  stalled on a goal or describing, in a conversation, a change it never made.
- **A skilled agent's conversation turn wrote skill files into an adopted checkout.** A
  conversation's launch delivered skills as native files wherever it ran, so a Claude Code agent
  with a skill left `.claude/skills/` in a repository the platform did not create. A checkout's
  turn now carries its skills in the prompt, as a work item's does — and in the platform's own
  folders the files it writes are loaded, where the person's-settings-only start had silently
  left them unread.
- **An older workspace kept an older Workflow Agent.** The core agents were created once and
  their prompt was fixed thereafter, so a release that improved the method never reached a
  workspace that already had one.

## [0.6.0] - 2026-10-28

### Added

- **Replace across files from the Files tab.** *Replace* beside the search box's Contents toggles
  opens a row under it: *Preview* draws every line that would change under its file, *Replace all*
  — or a file row's own *Replace* — writes what the preview shows by the hashes it carried, so a
  file an agent edited in between is skipped and said so; the preview is dropped the moment the
  question moves. `POST /ide/replace` answers typed records (`IdeReplacePreview`,
  `IdeReplaceOutcome`) in the same shape as before.
- **A document's diff against `HEAD`.** *HEAD* beside Blame on the editor's bar diffs the buffer as
  typed — unsaved changes included — against the text `HEAD` holds, on the tab's own model so
  typing in it is typing in the buffer; a file `HEAD` lacks diffs against nothing, a side that is
  not text says so and draws none.
- **Open in terminal here.** A folder of the Files tree opens a shell in that folder — a name
  relative to the placement, which the desktop shell holds under it (no absolute path, no `..`,
  no symlink out) — kept on the tab so a restart opens there again; the tab's title names the
  folder.
- **A Problems list.** Under Files, beside the search: every diagnostic the root's language servers
  published, a file row per path and its problems under it errors first, a row opening the document
  at its line; the tree's button wears the counts in its tone and the Files tab's rail icon a mark
  while an error stands. A server's word goes when it stops; the list goes when the node was away.
- **A synced workstream script reads as a diff against the text you approved.** Approving keeps
  the text it was of on this machine (`workstreams.script.approved`); a script whose text moved
  since answers `approved_text`, and About › Settings › Workstream scripts draws the two as an
  inline diff under the field before you approve again.
- **Two settings read at last.** `editor.theme` may name one of Monaco's own themes (`vs`,
  `vs-dark`, `hc-light`, `hc-black`) in place of the app's; `terminal.shell` may name the shell
  every tab and harness opens in — by absolute path or by its bare name on the login `PATH`,
  checked by the desktop shell, the login shell when it does not check out.
- **Completion from the language server.** `textDocument/completion` joins the proxy's allow-list;
  the editor asks as you type and on its trigger characters, after the pending edit has reached
  the server, and draws the server's list over the word under the caret — never a snippet. The
  editor's own word-based suggestions go quiet while a running server follows the document.
  `lsp.completion` (machine or workspace, on by default) spares a slow server this one request.
- **A question or a sign-in from a conversation outside a goal is asked in the conversation.** A
  turn about a workflow, the workspace, the node or a checkout parks its question and its sign-in
  on the asks desk a checkout's tool calls already use: the card offers the choices the agent gave
  and takes anything typed, or declines with a note; a sign-in is *Signed in* or *Not now*. The
  desk refuses the other pairing — words to a tool call, an allow to a question — and the ask
  stays waiting. A conversation about a goal keeps its Inbox gates.
- **`bisa identity export | import`.** The owner key as a NIP-49 `ncryptsec`, out of a workspace
  and into one, without opening it: the passphrase is stdin's first line when piped, asked
  without echo otherwise; an export goes to stdout or to a private file; an import into a fresh
  folder lands the key before `init` would mint one, needs `--replace` over a key that is there,
  and is refused while a node holds the workspace.
- **`bisa note list | show | new | edit | rm`.** Notes from the terminal, through the node when one
  runs and an engine of the process's own otherwise, the rows the wire's; an edit of the body
  carries the hash it read, and a body that moved since is refused rather than written over.
- **A pet rests on its pack's row.** A pack whose `defaultAnimation` names one of the nine states
  rests there when nothing is happening, instead of on `idle`.
- **A `check` step names where it runs.** `project` on a command check — an id, or an input of kind
  project, held as an agent step's is — runs it in that project: the checkout of the run's latest
  agent step that worked there, else the project's root; a project the goal is not attached to
  fails the step with the attach remedy. A check that names none runs where the run's work landed,
  as before. The designer's check form offers the project; the Workflow Agent's brief says so.
- **A connector parameter may carry a `default`.** A value of the parameter's own kind — refused
  at the definition's door when it is not; an account's parameter takes none — sent when the step
  leaves it unset: a required one with a default need not be set, an emptied field reads as unset.
  The designer shows it as the field's placeholder with a quiet chip, `bisa connector show` prints
  it, and the Workflow Agent's roster names it.
- **The designer offers what the definition already knew.** The `platform` topic field offers the
  engine's topics as you type (held to `events::TOPICS` by a test); a boundary's post takes its
  place and its author as a `notify` step does; a `notify` step's place may be a goal's or a
  workstream's conversation, not only a channel's; a goal's Progress row shows its step's
  transcript inline, live while the step runs; the library's workflows are a section of ⌘K.
- **A goal's own ceiling, at capture.** `bisa new --budget-tokens … --budget-usd-cents …
  --budget-secs …` and `budget` on `POST /goals` name the goal's own budget, kept as given — a zero
  lifts that ceiling, every flag at zero (`{}`) is no ceiling at all; none named takes
  `budget.default.*`, as before. The engine enforced a goal's budget all along; nothing could set
  one. The three flags are one set (`budget.rs`), shared with `bisa workflow on`.
- **`bisa stop <goal> --listening`** stops the listening alone — the goal page's *Stop listening*
  and `DELETE /goals/{id}/listening`, from the terminal: a live run goes on and the queue stays;
  a goal that was not listening is told so. The answer keeps the stop's five keys.
- **`bisa signal list --goal <id>` and `--workflow <id>`** list the signals written for one
  host's listeners, as `GET /signals?host=` does.
- **`bisa project edit <project> [--name] [--publish auto|gated|manual]`** changes a project's
  name or its publishing policy after creation — `PATCH /projects/{pid}` through the node — a flag
  left out keeping what the record says.
- **A held message can be let through or refused.** The classifier's hold on a message from a
  person on another node had a release route and nothing that called it, and no refusal at all —
  a message judged harmful stayed in `held.json` for good. Settings › People now lists every held
  message (who, where, since when, the classifier's standing and reason) with *Let through* and
  *Refuse*; `bisa workspace held`, `bisa workspace release <id>` and `bisa workspace refuse <id>`
  are the same from the terminal; `POST /messages/{id}/refuse` drops the row, wakes nobody and
  says `message.refused` on the bus (the message stays in its channel's log). A release wakes the
  agents the message addresses, so the verb needs a running node; a refusal does not.
- **A body or a query the node cannot read is a coded 400.** `code` is `body_unreadable` (JSON of
  another shape, a key the type lacks, no JSON at all) or `query_unreadable` (a number that is no
  number), with the reader's own sentence as `detail.reason`, so a client tells the body it sent
  from a refusal of what it asked; the 413 and the 415 stand alone and carry no code.
- **More of what happens can begin a workflow, or hold one.** Three start events and catches
  beside the ten: a **goal**'s move (`created` · `updated` · `closed` · `archived` · `restored` ·
  `deleted` · `attached` · `detached` · `proposed` · `asked` · `decided`, one goal or a list or
  any), a **workflow** definition's move in the library (`saved` · `proposed` · `archived` ·
  `restored` · `deleted`) and an **agent**'s move (a harness session `started` · `waiting` on a
  person · `replied` · `done` · `failed` · `aborted`, by agent, project and harness). The `run`
  event hears the run's lifecycle — `change` is `queued` · `started` · `ended` · `step`, `ended`
  when nothing is said, which is what it always meant — narrowed by `outcome` for an end, by
  `step` and `state` for a step's move, by `goal`. A `project` event hears three more changes:
  `branch` (a branch made or deleted), `pull` (a local branch caught up with its remote) and
  `workstream` (a checkout opened or moved). A `message` event hears `people` (any person) and
  `anyone`, and narrows by the place's `kind` (`channel` · `direct` · `goal` · `workstream` ·
  `conversation`). A goal's or a workflow's move is the workspace's news about it — every host
  hears it, narrowed by the filter — so a goal may depend on another goal; a goal or a workflow is
  named by its id's syntax, never by whether it is still there, so a start on `closed` or
  `deleted` hears it. An auto goal arms a goal's, a workflow's or an agent's start alone, as it
  does a schedule's or a message's. The desktop's forms, the command line's words and the Workflow
  Agent's catalog follow in their own entries.
- **One value or a list, on every filter field that names a thing** — `project = ["api",
  "web"]`, `change = ["commit", "push"]`, a message's `in`, `from` and `mentions`, a run's
  `workflow`, `outcome`, `step`, `state` and `goal`, a platform start's `topic`, a goal's `goal`
  and `change`, an agent's `agent`, `project` and `harness` — heard as any of the list, each entry
  matched exactly as a single value is (`OneOrMany<T>`). A single value reads and writes as it
  always did, so every definition from before reads and re-saves as it was; an empty list is
  refused by name on a required field and reads as absent on an optional one. A `project` start
  naming several projects keeps one memory per project (`ListenerRuntime.projects`, read both
  ways beside the flat fields), so one project's refs never stand in for another's; a step or a
  state on a `run` filter that hears no step's move is a problem of the definition
  (`idle_filter_field`), a goal literal that is no goal id too (`bad_goal_ref`). The index's
  signals table lists the source words, so its schema version moves to 27: the next open rebuilds
  the index from the records, as every schema bump does.

- **Muse Code** is a harness. Meta's terminal coding agent (`muse`) is found by its own version,
  installed and signed in as its page says (`curl -fsSL https://dev.meta.ai/install.sh | sh`; run
  `muse` to sign in, or `muse auth set`), and driven over the Muse Session Protocol — its host
  `muse serve`, started trusted in the workstream's checkout and handed the platform's tools: the
  session is started on its model, checked against the host's own list first so a model your plan
  lacks is passed over for the plan's next; the effort rides every turn, held to the levels the
  model's row lists; every tool the host asks about is judged by the guard and answered with its
  *once* choice, never a standing grant; a follow-up waits for the turn's end (the host takes a
  steer mid-turn, which the platform does not yet send); token usage and the account's windows — the one the host names and the week, with the
  plan's tier — reach the footer from what a session hears or from the host asked. It wears Meta's
  mark, and opens in a terminal as the bare `muse`, resumed with `resume --last` — a plain terminal,
  like Grok Build's. A custom harness descriptor named `muse-code` is refused from now on, as every
  built-in id is.
- A goal's own record changed — its statement, title, assignees, tags or budget, by a person's
  edit or an agent's `revise_statement` — is a frame on the bus from now on, `goal.updated`
  (`EnginePayload::GoalUpdated { goal }`, scoped to the goal): the goal page open on it reads it
  again, the Goals list refreshes its card, the Pulse and the activity feed file it under the goal.
  Before, a `bisa assign` left the open page stale until something else moved. A client that does
  not know the topic ignores it.
- A goal spawned by a `spawn` step names that step in its origin
  (`GoalOrigin::Spawned { parent, step }`, `step` optional and absent for a sub-goal an agent
  captured): a restart pairs each waiting `spawn` step with its own child rather than every child
  with the first waiting step. The field is additive; a record without it reads as before.
- **The designer draws every event's lists.** A start's or a wait's filter takes one value or a
  list wherever the engine does: a closed set — a project's changes, a run's, a goal's, a
  workflow's, an agent's, the sender words, the kinds of place — as checkboxes any of which
  matches, free words — branches, globs, topics, step ids, states, goal ids — as chips with a
  line to add the next, projects and workflows as chips added from a picker, named senders and
  mentions through the assignee picker beside the words. The three new events have forms of
  their own. One value is written bare, so a saved design's digest moves only when its words do.
- **Bug hunt's fun pass.** A blow — hit or miss — frightens the insects near it for a moment, a
  cockroach darting; a streak reached says *Combo!* at three and *On a roll!* at five with a flash
  and a chime, and a best moved past rises from the kill as *New best n* with a fanfare, at most
  once in ten seconds; now and then a golden insect comes through alone — never an ant, never a
  mosquito, never two at once — faster and more skittish than its kind, worth ten times its
  points, gone sooner, glowing gold with a ting on arrival.

### Changed

- **An addon patch that changed nothing announces nothing**, and each change a patch made is said
  in order — the switch, then the grants; `addons_changed` frames keep their shape. The addon
  API reference now says what `visibility` fires for: a window under a browser tab the layer
  cannot cut around; put away, the layer off and the switch off unload the page, and *Show* is a
  fresh one.
- Two harness capability flags nothing read are gone from `HarnessCaps` — `FORK` (no operation ever
  branched a session) and `STRUCTURED_OUTPUT` (no adapter declared it); their bits are holes,
  never reused. The flags were internal: no record, route or manifest named them. The engine's
  registry registers a live session only if its id is absent — the compare-and-swap arm that
  replaced a parked ref went with the revival door, which nothing called.
- **The Workflow Agent knows the whole event vocabulary.** Its method names every start
  event and every catch with their fields and change words, the lists a field takes, and when
  to reach for a goal's, a run's, a workflow's or an agent's move; its brief lists each of the
  goal's projects with its id, so a `project` start can name it; the `propose_workflow` tool
  says the same. A guard holds the prose and the tool to the core's enums.
- The workflow panel — the designer's Properties pane and the goal's Workflow tab column — is one
  component over one model (`desktop/src/views/_workflow/inspectorModel.mjs`): the workflow's own
  view (Identity · Runs · Inputs · Problems), a step's page (*This run* while a run is shown — its
  state, holder, time, error, answer, output folded, the verbs it admits —, Identity, the kind's own
  form under the kind's name, *Flow and failure* as a kit fold, its own problems under the forms,
  *Remove step* with *Undo brings it back*), a flow's page (its two steps as doors, its word, its
  branch to rename, *Remove flow*) and a word on several picked; a ghost *Workflow* door back
  instead of a close glyph; every read-only state says why — a closed goal, a run going, running in
  *n* goals, a finished run, a proposal not adopted, a design saved for the goal, a library workflow
  — with the door that answers it (*Edit the steps*, *Open in the designer*); **the goal screen has
  one right pane**: the Workflow tab's inspector is the Details pane's *Properties* tab — Details ·
  Work · Projects · Files · Properties, every tab with a glyph it folds to from the edge in — filled
  by the tab through a slot the panel publishes, a pick on the canvas showing it and opening the
  pane if it was closed, Escape on the canvas clearing the pick first and closing the pane second,
  a picked step kept in view when the canvas's room changes (the pane opening on the pick), the
  empty Properties page offering *Draw the steps* on a manual goal, each step's page keeping its
  own scroll; the kit gained `Note`, `Labelled`'s `error` and `useCommitOnUnmount`; a group of
  controls is `Labelled`, never a `<label>`; *Id* reads *Step id*, *on fail* reads *on failure*, a
  condition group's member is *Condition n*, the JSON field says once when it applies, the human
  step's two icon buttons are named; field pairs go two columns from `@sm` everywhere.
- Bug hunt's whip cracks on the press, where you click, and its tip is the pointer: the lash lies
  back along the way the pointer came and the hand rides at its far end, 128px behind, turned so
  the leather leaves the eye toward the tip — so the tip, not the grip, lands on the spot. The tip
  bites 14px around the pointer and along 56px of the lash behind it (`TOOLS.whip.shape`, a `lash`
  of tip, width and reach — the segment rule and its 24px minimum stroke are gone); the lash
  straightens from the tip back to the hand and rides the pointer for a beat before it curls on
  from where it lay, a streak of light runs the leather from the hand to the tip, sparks, a flash
  and a shockwave ring spread from the tip with a sharper snap, the grip jerks back along the
  lash, a hit's splat and droplets are thrown the way the lash flew, a miss scratches from the tip
  back with the chips at the tip; the squeegee is the one tool that drags, and the strip's tooltip
  says *the tip is your pointer; click to crack it there*.
- Bug hunt's glass marks are a switch, **off by default**: a swatter's, a slipper's or a newspaper's
  miss cracked the glass and a whip's scratched it, for up to twenty seconds, and nothing turned
  that off. The strip's *Glass marks* button (`M`) turns it on; off, a miss is a puff of air on
  the pane and nothing stays, and turning it off lets the standing cracks and scratches go while
  what the insects left stays. The choice is kept with the best and the pace.

### Fixed

- **An addon switched on no longer loads a blank window.** The switch read on at once and the
  window mounted before the node had the record, so its frame asked for files the node would not
  serve yet, got a bare 404 and — its key unmoved — never asked again. The window now waits for
  the node's word (the row says *starting* meanwhile), and a refused switch puts the object held
  before back and asks the node what stands.
- **An addon's record is written by one writer at a time, and a patch is judged whole.** Two
  switches or grants at once could leave a record file rewritten with a stale-snapshot refusal
  answered and nothing announced, and a grant the manifest never declared left the switch beside
  it flipped. The store takes a write lock like every other record kind, `update_addon` refuses
  before writing and writes once, and `PATCH /addons/{id}` and the CLI's offline verbs go through
  it.
- **A peer's addon record no longer overwrites this machine's.** A record ingested from another
  node replaced the local switch and grants wholesale — an addon could go on, or wider, by
  someone else's record. A local record wins; the next local write republishes past the peer's
  revision.
- **One addon that throws costs that addon alone.** Every window and scene stands in a boundary
  of its own and is put away with a toast naming it; the list's sync lives outside the layer's
  boundary, so the footer and Settings › Addons keep reading; switching the layer off and on
  revives a layer that fell.
- **The media player comes back after a put-away.** Its opens and closes run in order per key
  across the window's instances (a put-away → show, a grant change, off → on), the key is closed
  before it is opened, and a refused open is tried again — the addon no longer hears `unavailable`
  from a shell that saw the key still open.
- **A page that never says hello is said.** The library repeats its hello at growing waits until
  it is heard; past the last, calls waiting fail `unavailable` while `ready()` keeps waiting. A
  window whose page said nothing in eight seconds shows the kit's failure note with Retry (a scene
  toasts), and the bridge's session starts over with every frame and every hello, so a page's own
  reload carries nothing over.
- **A built-in refreshed at open reloads its window.** The manifest's version is part of what
  makes a record the same and of the frame's key.
- **A scene's hunt has a way out on screen.** A pill at the scene's top edge names who has the
  pointer and offers *Leave* beside `Esc`.
- **Smaller leaks around addons.** A link an addon asked for that could not be opened and the
  player's event door are said in the log rather than left as unhandled rejections; the folder
  picker's refusal is said like the node's; an addon removed is gone from the list before the
  DELETE, so no window writes its forgotten storage back; the bridge's session and storage bag
  are made once per window, not on every render; the open-link ask leaves with its addon.
- **Three built-ins.** Bug hunt no longer takes a zero-sized frame as its bounds; pomodoro clamps
  the lengths it stored; weather accepts a stored spot only with a name and finite coordinates.
- **The three hand-written reference pages are held to the code.** `docs/reference/gep.md`'s two
  tables are the kind registry both ways, with the retired holes, the counts, the next free number
  and the ephemeral kind; `docs/reference/workspace-layout.md`'s tree names every path the store
  builds and draws nothing the store does not, the paths other crates own named by their source;
  `docs/reference/cli.md` names every verb at every depth — `agent skill add`, `connector account
  add`, `git profile add` — and no verb the binary lacks. The layout page now draws the checkout
  conversation's change ledger (`ide/changes/<ConversationId>/`), the session record's folder and
  the pet's manifest, and names the agent's `recall_index.json` by its real name.
- **Connectors, the leaf crate.** A request the platform took and never answered — the
  connection closed before a response — read as *could not connect*, and a step's own `retries`
  sent the write again: a possible double post. It is a transport failure now
  (`TransportError::Lost`), never retried for a write, and the step stops with *the platform may
  have received it*. The operation's deadline restarted per page, per 401 resend and per token
  refresh; it is one for the whole call, each getting what is left, and a timeout names the
  operation's own deadline. A 403 read as *refused (401)*; it keeps its status. Two calls meeting
  a 401 at once refreshed the token twice; the second takes the one the first stored. A loopback
  client that failed to build fell back silently to a default client that follows redirects; the
  strict client stands in, said in the log (`crates/bisa-connectors/src/http.rs`, `client.rs`,
  `oauth.rs`, `outcome.rs`, `retry.rs`).
- **Connectors, the engine.** A health check's verdict landing after the account's secrets were set
  again, or after the account was forgotten, was kept as the account's health — a verdict about a
  way in that was no more; it answers its caller and is not kept. A check on an account that holds
  no secret for its scheme reported *refused (401)*, a status the platform never gave; it is
  *refused* with no status and says which field is missing, and a 403 keeps its own status. An
  agent's `call_connector` read had no bound around its wait for a permit: behind a full pool it
  waited until the pool freed; it is refused in the operation's time plus the engine's overhead,
  like a poll. A run that ends while a connector call is in flight aborts the call — pinned now,
  as the CHANGELOG had claimed. The connector journey's load flake had a cause: its stub recorded
  a poll's request before reading the list it answered, and the journey added incidents the
  moment the request was recorded — inside the first poll's answer, where they were learnt as what
  was there and never fired; the stub reads first, the journey waits for the poll's completion
  through the listener's `next_due`, and the doubled patience is gone
  (`crates/bisa-engine/src/connector_health.rs`, `connectors.rs`, `intake.rs`,
  `crates/bisa-cli/tests/it/e2e/a_platform_reached_through_a_connector.rs`).
- **Connectors: the store, the catalog, the node, the command line.** A blank or stray secret on
  a new account was refused after the account — and the good secrets beside it — were already
  written, leaving an account with no record of what it held; the secrets are judged whole before
  anything is written (`validate_connector_secrets`), on a new account and on an edit alike. Five
  built-ins (Gmail, Google Calendar, Google Drive, YouTube, Trello) named no `revision`, so no
  change to them could ever reach an installed copy; every built-in names one now, and the pin
  test hashes each file so a change without a bump fails in CI. A declined consent left the
  callback listener bound for the flow's whole lifetime, and a flow pending on an account that was
  then forgotten kept it up too; the declined flow is abandoned and the listener goes at once. A
  platform refusing the exchange — a used code — read as *stale link*; the page says the
  platform refused, in its words. Connector errors carried no `code`, so a client could not tell
  the platform's 401 from the node's own token refused; every connector error is coded
  (`connector_not_authenticated`, `connector_refused`, `connector_unreachable`, …), statuses
  unchanged. `bisa connector connect` blocked on stdin until end-of-file even once the browser had
  landed; it ends on the pasted line, or on the landing, whichever comes first. `bisa connector
  account add` printed two row shapes, one through the daemon and one without; both print the
  node's row. `bisa connector new` through the daemon printed the id in quotes. The roster the
  Workflow Agent and `list_connectors` read promised to say whether an account is connected and
  never did; it says *not connected* beside an account missing its secret (`crates/bisa-store/src/connectors.rs`,
  `catalog.rs`, `crates/bisa-engine/src/connectors.rs`, `crates/bisa-node/src/connectors.rs`,
  `lib.rs`, `dto.rs`, `crates/bisa-cli/src/connector.rs`, `library/catalog/connectors/*.toml`).
- **Settings › Connectors.** *Connect again* on an account that already held a token closed its
  paste box the moment it opened, since the box read the token as the landing; a connection now
  remembers the row as it stood and reads the landing as a change to it — a token now held, tokens
  issued anew, the health the reconnect forgot. The toast said the browser was opening before it
  had; a browser that cannot open leaves the consent link on the row to copy, and the box says
  how long a pasted code is still taken and when the connection expired. Enter could send a code
  twice; one send at a time. *Check all* could be pressed again while it read the connectors, and
  a connector it could not read was skipped in silence; the button is held from the first read and
  the count of unread connectors is said. Editing a label or a parameter toasted *Nothing changed.*;
  it says *saved*, with the secrets typed. *Valid.* stayed over a definition edited since the node
  read it, and a renamed id was refused only after the round trip; the word goes with the first
  character typed and the rename is said at once. *Edit* pressed while the definition's read failed
  armed a dialog that popped on a later reload; it waits for the definition. A failed refresh was
  invisible while rows stood; it is said over them, and *Read again* is held while a read is on its
  way. The account dialog read the definition a second time; it takes the card's. The secret
  input's noun was a lowercased label; each field has its own. A health with no check word read as
  one the desktop does not know (`desktop/src/views/_settings/ConnectorsPanel.tsx`,
  `connectorsModel.mjs`, `connectorHealthModel.mjs`, `desktop/src/views/_workflow/useConnectors.ts`).
- **The designer's connector pickers and the hooks.** Every account check anywhere reloaded the
  connectors list and every mounted detail, whatever connector it was about — *Check all* over
  many accounts was as many reads of everything; a check reloads only the detail of its own
  connector, and the list only on a change. The designer's problems list was judged on an edit
  alone, so a forgotten account or a removed connector was flagged only at the next keystroke; it
  follows the connectors. An account a step named that this machine no longer has, an input gone,
  or an input moved to another connector read as *the connector's default*; the picker names it.
  A list or a definition that could not be read read as *nothing installed* or *no account*; the
  read's failure is said. A poll's parameters were rewritten on every keystroke — a space typed
  before a word vanished — and its stray parameters were never shown; the step form's blur-committed
  field serves both, and strays are listed to remove. A new account input guessed the first
  connector of a list that may not have been read; it names none until one is picked
  (`desktop/src/views/_workflow/useConnectors.ts`, `useLiveValidation.ts`,
  `forms/ConnectorStepForm.tsx`, `forms/StartStepForm.tsx`, `forms/TemplateField.tsx`,
  `forms/connectorStepModel.mjs`, `InputsForm.tsx`, `workflowForm.mjs`, `forms/InputDefsEditor.tsx`).
- **To a harness, into a live terminal.** The annotation tray's third door wrote the request into
  a live harness terminal at the click, whatever the harness was doing — Claude Code mid-turn
  swallowed it and nothing arrived, while the door's own words promised a wait. A live tab now
  takes the words the way a new one does: they ride the tab, the tab is shown, and the mount
  types them once the harness listens by the roster's word (idle, nothing on its row waiting) and
  its output has been quiet for a beat — held, with no tick running, while it works; the toast
  says so (*handed … typed once its turn ends*), the latest request wins, and the words are typed
  through the PTY as before. A sub-agent's dialog holds the row like the session's own; the
  emulator's focus report on showing the tab no longer counts as the person typing (which dropped
  start words); a terminal that already was the active one is brought back to the centre; a
  second request to the same tab arms anew (`desktop/src/shell/terminalsModel.mjs`
  `handToTerminal`/`listensNow`/`noteListening`/`showTerminal`, `useTerminals.ts`
  `handToTerminalTab`/`watchListening`, `sessionsStore.ts` `onSessionsChange`,
  `desktop/src/terminal/resumeStartModel.mjs` `armedDrawn`/`isTyping`, `Terminal.tsx`).
- **Renaming an input follows it into a filter's lists.** The designer's rename rewrote one
  reference per filter field; a sender, a mention, an agent or a project named through an input
  inside a list kept the old name and became an unknown input. Every reference in a list is
  renamed now, its shape kept.
- The workflow designer and the goal's Workflow tab, at their edges: a blur-committed field —
  a step's id, a branch name, a JSON schema — committed on its way out the body it had been
  rendered with, so a step deleted meanwhile, or another writer's copy just taken, was written
  over by the old body; a form's patch and a rename land on the body as it stands now, and a step
  gone by then stays gone. Undo and redo wrote back a session or drawing read at render time,
  which a save settling in between made stale (the designer could stay *saving* for good); both
  move the state as it stands when the key lands. *Save changes* on the tab could be pressed twice
  and sent twice, dropped what was drawn during the save, and offered itself over a body the node
  had not judged; it sends once, keeps what was drawn meanwhile, and waits for the judgement. A
  designer a goal runs kept its save timer and forgot its unsaved edit; it saves nothing while
  frozen and still counts the edit as unsaved. The *changed elsewhere* word was said on every
  frame that carried it; once per revision now. A drawing dropped when the goal started a run was
  dropped without a word; the tab says so. Leaving a library designer in conflict by in-app
  navigation lost the person's edits; they are parked for the window's life and come back as a
  conflict to settle on the next visit. The goal page read itself again on every tick of the
  Workflow Agent's work; only a change of the design's standing moves it now
  (`goalPageModel.wantsReload`).
- An ask card and a step's verbs could send twice — a second click landing before the row went
  decided the gate again (a 409 live, a double decision after a restart); each sends once. The
  goal card's act popover acted on the run it last showed until its new read landed; opened again
  it reads afresh. Two quick picks in the workflow picker raced on the goal's record; one pick is
  in flight at a time.
- A `notify` step that read both its place and its voice from the run's inputs was judged on the
  place alone: with a scope set, an author bound to an input naming a person or a team passed the
  bound-input check and failed at the step. Both are judged now, each on its own.
- A library workflow that is there and cannot be read — a file another shape of the code wrote —
  took the whole library with it: `GET /workflows`, the Workflows screen and every picker failed on
  the one file, where the goals list skips such a goal. The library's lists skip it now, said at
  `error` as a goal's is, and keep the rest. The same workflow was answered as *workflow not found*
  by every route that names one, sending a person after a typo; it is the store's own refusal by its
  file now, as every other record's is. A goal pointed
  at such a workflow is still a row, its strip drawn without the definition and the file said at
  `error`; a goal's journal this node cannot read leaves the Workflow Agent's standing unknown on
  the page and drops the durable asks the Inbox alone could rebuild, said at `error` — the live
  gates, the page and the Inbox still answer. `bisa search` lists a goal whose current run cannot
  be read without it (`run_unreadable: true` on the row, the reason on stderr) rather than losing
  the whole list to one file, as the node does.
- A listener a problem had kept from arming — a workflow saved with a flow to nowhere, an input
  that no longer bound — went on saying *not armed* on its record after the save that mended it:
  the registry armed it again but only a run it started or a poll that worked cleared the word, so
  a hook listener mended by hand looked broken until its next call. The build that arms a listener
  again now takes back the arming trouble alone; what a dispatch or a poll said still stands until
  that works again.
- A loop of instant steps — a `for_each` over a `notify` body, an `emit`, a `check` that could not
  render — ran each step's settlement inside the effect before it, so the engine's stack grew with
  the iterations: a loop of a thousand overflowed it and took the node down. A batch of effects
  produced while one runs waits its turn on the outermost call's queue now — one loop, never a
  stack — and every batch still runs in the order it was produced.
- After a restart every child a goal had spawned was paired with the first `spawn` step still
  waiting on the parent's run: two spawn steps waiting side by side on two children — a `parallel`
  gateway's — ended with one step completed by the wrong child's outcome and the other waiting for
  ever. A spawned child's origin names the step that spawned it now (`step`, an additive field — a
  record from before reads with none and is paired as it always was), and the restart pairs each
  child with its own. A crash between the run's snapshot that entered a `spawn` and the effect that
  makes its child left the step waiting on nobody; the restart spawns the child now. And the pairing
  is armed before the child begins, so a child that ends before its parent's step was told of it is
  not waited for after.
- A spawned child whose start was refused — its agent step with nowhere unambiguous to run among its
  parent's projects — failed the step that spawned it and was left a draft nobody would run. It is
  closed with the reason now.
- An auto goal's proposal whose agent step had nowhere unambiguous to run — the goal has several
  projects attached and the step names none — failed the Workflow Agent's tool call after the design
  was pointed at and noted, with no gate and no run; a guided goal's adoption approved on such a
  design recorded the decision, resolved the gate, then refused the start. The placement is checked
  where the adoption's inputs are now: an auto goal opens the Adopt gate saying why, and a guided
  approval is refused with the gate kept and nothing recorded.
- A run that finished while a `check` was still at its command, or a `connector` step still calling
  — an `end` on another branch, a failure that ended the run, a divert of the step — left the shell
  command running to its timeout and let the call go out for a run that was over; only a stop took
  them with it. A cancelled step's task and call are aborted now, and a run that ends takes the rest
  with it.
- An occurrence of a listening goal that arrived while a restart waited for the goal's sessions to
  end started a run on the goal the cancel had just left idle, and the restart's own run queued
  behind it — the contract says the restart's run starts at once. The goal's occurrences are held
  from the cancel to the new run's start now, and go on the next tick, behind it.
- A person's release of a waiting `spawn` let the step go but kept waiting on the child: the child's
  end was refused on a step no longer waiting, and said in the log. The release forgets the child
  now; and the docs say what the run has always taken — a person may release any `wait` and a
  waiting `spawn`, not only a wait on a release.
- The goal's snapshot was a latest-wins write with writers outside the lock the run's writers
  take: a failed run pausing the goal's listening at the moment a person closed it could write the
  pause over the closure and reopen the goal, two edits at once were refused as stale or lost one
  another, and a workflow could be archived or deleted while a run of it was starting under the
  lock, leaving a live run under an archived workflow. Every goal writer takes the one writer now
  and the write is a compare-and-swap on the revision, the archive and the delete look for live
  runs under the same lock, and a timer's due time is written on its step's row alone — it used to
  rewrite every row of the run from a read of its own, and the run's next event cleared it.
- A capture refused for a budget or a mode this node could not read, or for a document it could not
  take, left a goal behind — the goal was written before those were read. Everything a capture
  needs is read before its first write now; and a settings layer this node cannot open refuses the
  capture rather than reading as *auto*, the one mode that runs unattended, or as *no ceiling*;
  a sub-goal takes no mode from a parent nobody could read; a run the goal names that cannot be
  read counts as a failure for the auto repair limit; and the statement of a goal whose run cannot
  be read stays as it is.
- A wait's event was taken out of the ticker before it was recorded: a run snapshot unreadable for
  a moment lost the timer, or the signal heard, until a restart. The wait stays armed until its
  event lands now.
- A signal a stopped worker was holding was put back on the queue on every sweep for ever. One
  claimed five times and never settled is failed now, with the count on it.
- Stopping or restarting every run of a workflow stopped at the first run that refused, and ending
  a run of the workspace stopped at the first goal born of it that could not be closed: every run,
  and every child, is reached now, and the first refusal is the answer after.
- A question taken back by a person's own act — a proposal edited on the Workflow tab, another
  workflow chosen, the goal started by hand, a newer proposal, a step cancelled — was withdrawn in
  memory alone, so the journal still ended in the question: the Inbox rebuilt *Adopt this
  workflow?* for a design its person had since edited or chosen past (at once, or once the run
  finished, or after a restart), and a decision sent to the goal with nothing live — `bisa approve`,
  the card after a restart — adopted the stale design and started a run nobody asked for, or
  recorded a stray decision on a step's question answered long ago and resumed the Workflow Agent.
  Every withdrawal is a `Withdrawn` fact on the journal now, and the durable decide takes the newest
  open question of the goal's own — an adoption, a held amendment, the designer's — refuses when
  there is none (`bisa answer` on a done goal says *no pending gate* where it once said *answered*),
  and tells a second decision on one decided already that it was (409).
- A durable decision — a gate rebuilt from the journal after a restart — could be taken twice: two
  hands reaching for one adoption together both journaled a decision and both began the goal, and
  the second run queued behind the first. One durable decision at a time per goal or run now; the
  other hand is told the gate was decided.
- An answer sent with no live gate — `bisa step answer` offline, a step's verbs after a restart —
  went straight onto the run, and *I am not sure* marked the step done with no decision journaled
  and no re-ask. It goes through the durable mirror now: a signed decision, the clarify rounds, the
  re-ask, and past the budget the step fails with the person's words.
- The Inbox listed a goal's live questions *or* the ones rebuilt from the run and the journal, never
  both: after a restart one new live gate — a re-ask, an agent's question — hid every other waiting
  step's question on the row and on the goal page. They are merged now, one row per question.
- The clarify budget of a human step was counted per goal: two human steps waiting side by side spent
  each other's rounds, and the first *not sure* on the second failed it. The budget is the
  question's own now.
- A stop that failed half-way — its run's snapshot unreadable when the stop reached for it — left the
  goal marked as being ended for the process's life, and every later wake of the Workflow Agent was
  refused without a word. The mark goes with the failure now.
- Closing a goal twice entered its sessions in the ending ledger before the second close was
  refused, and refused it as a bad request; it is a conflict now, met before anything is entered,
  as a stop's is.
- A step's change could be announced twice on the bus: the run-event funnel read the run before the
  store's lock and diffed against that read, so a change another writer landed between was in both
  diffs. The writer hands back the steps the event was applied to now.
- A `HEAD` git could not read — a ref file holding garbage, a lock another process held, a child
  past its budget — was taken for a repository with no commits yet, so every diff built on it read
  as *everything added*, and an unstage, which restores the index from `HEAD`, restored it from the
  empty tree and staged the file's deletion with no consent and no recovery ref; initialising a
  repository over such a folder could have committed over history it did not make. The vcs crate
  now says `NoCommits` for an unborn branch alone and hands any other failure on; the node answers
  it as git's own word.
- After a commit, the rows git could not read were answered as an empty list and nothing said so,
  and the Changes tree showed a tree with an untracked file as clean until the next read; the
  answer now carries `files_error` with git's reason beside the list and the panel reloads, and
  `GET /workstreams/{wid}` and its `/diff` say `changes_error` the same way beside an empty
  summary. Both fields are additive.
- A commit message holding a NUL byte read as *git is not available on this machine* (a 503),
  because the OS refused the spawn; it is an invalid argument now (a 400).
- Staging some lines of a hunk whose tail changed the file's last newline was refused by git: the
  picked-lines patch dropped the `\ No newline at end of file` marker after an unpicked deletion,
  so the patch claimed a newline the file lacked. The marker now travels with the line before it,
  whatever that line became.
- *Mark resolved* could save a conflicted file with Windows line endings while a marker still stood
  in a hand-edited result: the marker check never matched a line ending in `\r`.
- The changed-files cache let go of the checkouts read first rather than the ones left last past
  its cap of eight, so a checkout visited early and often was the first to forget its rows.
- A forced push with a lease skipped its *never the default branch* check when git could not name
  the default — a primary left detached with no `origin/HEAD` recorded — so the one forced push there
  is could reach the branch every workstream branches from. The project record's default is refused
  now as git's is.
- A push, a leased push, a remote branch delete or a pull request approved at the Publish gate went
  out even when the workstream had been closed while the question stood; the record is read again
  once the person answers, and a closed one publishes nothing, said on its home.
- A credential helper that never answered — a keychain prompt nobody saw, a browser flow — held a
  connection check for git's whole thirty-second local budget; the fill has a budget of its own,
  five seconds.
- *Replace across files* in literal mode expanded a `$` in the replacement as a regex group — `$5`
  wrote nothing — and a *word* search's preview dropped a file the search had listed when the term
  ended in punctuation, since the preview bounded the word with `\b` where the searcher uses a
  half boundary. The replacement is now the text as typed, and the preview bounds a word as the
  search does.
- A save through the editor left the Git tab's status cached as clean for up to two seconds when
  no watch was live; the save invalidates it as the watcher's flush does.
- A named pipe in the tree hung the read that opened it — the editor's, the renderer's — for good;
  what is not a regular file is refused by name before the open.
- Two saves of one base hash arriving together could both land, the second written over the first
  with no conflict said; the compare and the swap are one step now.
- A `.gitignore` written under a live watch did not change what its frames said: the rules were read
  once when the watch began. They are read again when it changes.
- A split restored from a saved layout minted the restored pane's id again on the next split, so two
  panes answered to one id; the pane counter now starts past every saved id, and a saved tree naming
  one id twice keeps the first.
- A file renamed outside the app onto a path already open — `mv a.ts b.ts` with both open — left
  two tabs with one id and wrote the moved buffer over the other's unsaved text; the moved tab
  closes, and the open one meets the disk through the watcher.
- A keystroke while a save was out dropped the *saving* word, so a second save could start on the
  same base and the watcher's frame for the save's own write raised a conflict that the save's
  answer then cleared; the word stays until the answer lands.
- The find widget opened after a picture's source was shown, and a symbol's line from the palette,
  waited on a timer that guessed the editor's mount; both wait for the editor as a search hit's line
  does.
- A folder served from a workstream outlived the workstream: closed, its listener kept serving a tree
  that was gone and the Browser menu kept offering it. A close now stops every server of its folders
  and tells the menu.
- The Git views' connection dot went dark when the connection could not be read, so a push could go
  out past a caution nobody could see; the dot now says the connection could not be read.
- A keymap override naming no command — a typo, a command another build had — was ignored in
  silence; the Keymap panel says so now.
- The header's *Hide the project rail* and *Hide the right panel* titles glued an English *Hide* to
  a translated noun; the word is the catalog's now, as *Show* was.
- The designer's panel remounted a step's identity form on every render — two siblings under one
  key — so typing lost focus and drafts, and a step's problems reflowed above the fields it was
  typed in; a rename jumped the panel to the top; a flow clicked, a box dragged or Escape on the
  canvas never reached the panel; deleting a flow cleared the step's selection; undoing a delete
  brought the step back unselected and undoing an add left a dangling pick; every keystroke was its
  own undo; a JSON body, a number, a template, an id, a branch name, an input's name or default typed
  and left without a blur was lost; `⌘⇧D` duplicated the step while the chord showed Properties; the
  panel's resize handle dragged from the stored width, not the drawn one; an edit in the panel
  skipped the derived positions and could reflow the picture; a frozen designer dropped edits
  without a word; the goal tab drew Problems twice, a run's actions and raw output above the
  step's own heading, and *This step is yours* on an agent step whose only act is a door to its
  work item; the tab's banners pointed at the wrong place and the docs described an *Agent mode*
  the tab does not have; and the goal screen stacked two right columns — the tab's own beside the
  Details pane — which never budgeted together, so at a 1024px window with the pane open the canvas
  kept about 176px, half a card.
- Bug hunt's whip did nothing on a click: it struck only on a drag of 24px or more, along the drag
  while the picture drew the snap at the press point 90ms later — behind the hand by then; a drag
  that left the glass toward the strip cracked at the edge; and a hit's splat, its droplets and a
  struck insect's knock went toward the hand instead of the way the lash flew.

## [0.5.0] - 2026-10-19

### Added

- The code host's word moves the record: a pull request merged on the code host — on the web, by
  somebody else — is *merged* on the next read (the panel's poll, the window coming to the front,
  *Refresh*), the card, the Board and the Inbox follow, and Clean up is the act; one closed there
  without merging ends the lifecycle with *Close this workstream…*. The pull request carries
  `merged_at`, `merge_commit` and `merge_state` (GitHub's `mergeStateStatus` / `mergeable_state`,
  GitLab's `detailed_merge_status`), the fake code host takes `set_checks`, and the scripted-gh
  journey has `failing`, `nochecks-real` and `merged-elsewhere` moods.
- **To a harness** — the annotation tray's third door: the request an agent would get (the lead,
  the target, the edit contract kept or undone by hand) and every annotation as the engine itself
  frames a chip, typed into a harness of the person's own — a **new terminal** per harness the
  node can run, which types the request once its harness has drawn its prompt (start words on the
  tab, never persisted, dropped and said so if the person types first), or a **live harness
  terminal** of the workstream, typed into now and shown; a tab working takes it with a word, one
  waiting on the person is held with the reason; as a bracketed paste when the program asked, one
  line otherwise, Enter a beat later; through the PTY and never as keystrokes; the tray keeps its
  rows until Clear; never a session the engine runs (`desktop/src/views/_workbench/HarnessHandoffMenu.tsx`,
  `harnessHandoffModel.mjs`, `desktop/src/terminal/typedWordsModel.mjs`, `modes.ts`,
  `desktop/src/shell/terminalsModel.mjs`, `useTerminals.ts`, `Terminal.tsx`).

- A **Bug hunt** built-in addon: a see-through scene over the whole desktop app on which
  spiders, cockroaches, beetles, ants, flies, mosquitoes and crickets walk, dart, fly and hop
  while the app keeps working underneath — the more things are running, the more that crawl. A
  strip at the right holds the tools (whip, flyswatter, slipper, newspaper, spray, squeegee), the
  score and streak, the Hunt/Work switch, the difficulty, a mute switch and the exit; while hunting
  the tool is in your hand — it follows the pointer, swings and lands with a shock ring, the
  insect's droplets flung along the swing, glass dust on a miss and the points earned rising; the
  whip's lash trails the hand and cracks on release, the squeegee drags a wet band; a hit splats,
  a miss cracks or scratches the glass, the squeegee wipes, `Esc` hands the app the pointer back
  (`library/addons/bug-hunt/`). It rides on one addition to the addon contract: a third window
  kind, `frame: "scene"` — the whole desktop under the chrome, click-through in work mode but for
  the regions the page calls solid, the pointer's in hunt mode, never dragged, resized or cut as a
  whole from the browser layer — with three bridge methods (`scene.mode`, `scene.solid`,
  `scene.release`) and one event (`scene`) (`crates/bisa-core/src/addon.rs`,
  `desktop/src/addons/AddonScene.tsx`, `addonSceneModel.mjs`, `addons/sdk/`).
- Three **terminal games** as built-in addons, each a terminal session in the built-ins' chrome —
  the prompt types `bisa play …`, a monospace screen of character cells, a status row that speaks
  like a shell and the workspace's line (how many sessions run, how many need you, in the accent)
  so the player knows when to leave; keyboard first (arrows or `hjkl`, `p`, `r`, `m`, `?`), the
  best kept in each addon's store, the type growing with the window, sound behind a mute:
  **Tetrominal** (`library/addons/tetrominal/`) — falling blocks in a well drawn like an editor,
  the seven pieces in syntax colours, a gutter of line numbers that warns when the stack is high,
  hold and three next, a compile log for every clear, the seed on the prompt so a build replays;
  **Linefeed** (`library/addons/linefeed/`) — a worm that is the code it eats, every token its
  neck, streaks by class, a balanced bracket and a banked statement that pay; **Linerun**
  (`library/addons/linerun/`) — a λ running three lines of a file that scrolls ever faster, bugs
  and `NaN`s to hop, `TODO:`s and comment walls to dodge, tokens and near misses that pay, a bang
  that doubles, every run seeded and the best marked in the file. Each game's rules are a pure
  `logic.js` run alone by `desktop/src/scenarios/addonsLogic.test.mjs` (the same seed and keys
  replay the same game; every runner chunk is proved runnable by the game's own rules); the three
  share one terminal kit, copied word for word and held equal by `desktop/src/scenarios/addons.test.mjs`.
- A **Media player** built-in addon: drop or open an audio or video file, paste an `https://`
  link, or paste a YouTube URL — sound as a scrolling spectrogram with a level meter, video on the
  stage, YouTube through YouTube's own player beside the window, the last twenty sources one pick
  away, keyboard throughout (`library/addons/media-player/`). It rides on one addition to the addon
  contract: a `media` permission (`{media: {hosts, youtube?}}`) that widens that addon's
  `media-src` to the hosts it names and nothing else, three bridge methods (`media.embed`,
  `media.box`, `media.remove`) and one event (`media`), a token-less node page that hosts the
  official IFrame Player API (`GET /addons/{id}/player/youtube/{video}`), and a shell view that
  stands above the browser layer, loaded under the app's own base URL so YouTube sees the app
  named in the Referer. YouTube's rules are kept by construction — its own controls, nothing drawn
  over it, no playback the page starts, no key or sign-in — and the addon shows a notice with
  YouTube's Terms of Service and Google's Privacy Policy once before the first play
  (`crates/bisa-core/src/addon.rs`, `crates/bisa-node/src/addons.rs`, `desktop/src/addons/`,
  `desktop/src-tauri/src/browser.rs`, `addons/sdk/`).
- The mock harness translates a pulled report's `events` as the session events they serialise to,
  so a test's own event server can say anything the roster's fold understands
  (`crates/bisa-harness/src/mock.rs`); the scripted language server takes more moods by the file
  opened on it (`crates/bisa-lsp/tests/scripted_lsp.rs`).
- The mock harness takes two more knobs for the engine's own tests: an event stream that panics
  on a word (`panic_in_stream_on`), the shape of a reader unwinding mid-turn, and follow-ups
  answered in the open turn with no new turn marker (`answers_follow_ups`)
  (`crates/bisa-harness/src/mock.rs`).
- OpenCode 2 (`@opencode/cli`, released 2026-09-11) is supported: the adapter reads the version
  its probe answers and drives OpenCode 2 through its ACP server (`opencode acp` — its session's
  directory and MCP servers in `session/new`, the model and the effort as session config options,
  a private server of its own), while OpenCode 1 keeps the run-mode wire word for word; a terminal
  tab on OpenCode 2 opens as a plain terminal (its TUI attaches to the shared background service
  and names no port); the install hint names OpenCode 2's installer, tap and package
  (`crates/bisa-adapters/src/opencode.rs`, `crates/bisa-harness/src/install.rs`; the journey
  `opencode_two_through_the_acp_door.rs`).

### Changed

- The engine's unused `projects::placement` door — a work item's directory read for nobody, every
  caller having gone through the store's own placement — is removed (`crates/bisa-engine/src/projects.rs`).

### Fixed

- ⌘Z and ⌘⇧Z undo and redo in the Project IDE's editor on macOS: the Edit menu's predefined Undo
  and Redo claimed the keys and sent `undo:` to the webview, which answered with Monaco's hidden
  textarea's native history rather than the model's, so nothing happened. The two are now the
  shell's own items like Cut, Copy, Paste and Select All — the native verb still runs for every
  field, and the webview hands the verb to the Monaco editor whose text area holds the focus and
  replays the chord elsewhere, so the workflow designer's canvas hears it too
  (`desktop/src-tauri/src/edit_menu.rs`, `desktop/src/shell/editMenu.ts`).
- The editor's undo history survived nothing — a tab switch, Rendered → Source, the review lens, a
  format on save and a silent reload each started it empty, since every mount made its own Monaco
  model and every value pushed in went through `setValue`. The model is now the tab's, kept across
  unmounts and disposed when the tab closes, and a pushed value — a format on save, a reload, an
  agent's write, *Take theirs*, a replace from a rendering — is one undoable step with the caret and
  the scroll kept (`desktop/src/ui/monacoModels.ts`).
- Checks with problems are detected: a run that errored or failed at startup read as passed (gh's
  `state` was passed through unknown); conclusions are now gh's own `bucket`'s, GitHub's commit
  statuses join the check runs, a run in a state nobody knows is a warn rather than a pass, a GitLab
  job allowed to fail is neutral and a manual one skipped unless it blocks the pipeline, `gh pr
  checks` on a branch with no checks is *no checks* rather than *reading the code host…* forever, and
  a read that failed is said on the row with Retry.
- The merge is blocked by what the code host itself cannot merge: with the host's own word on the
  merge, a failing check nothing requires no longer blocks the in-app merge (a caution instead), a
  draft or conflicts the host names block, a GitLab merge request held by a rule no longer reads as
  *conflicts with main*, and a merge asked on a pull request already merged elsewhere answers merged
  instead of the host's *not open* refusal.
- The clean-up after a merge never skips silently: a pull that failed is reported and the delete and
  the return still run (only the return after a conflict is skipped, where *Resolve the conflicts* is
  the return); Clean up wins the act even with commits made after the merge, which are its caution;
  and with both after-merge policies off the dialog still opens on a click, nothing ticked, instead
  of an empty one.
- A node that started while wraps waited for it on a relay never heard them: the pool marked a
  wrap as seen when it arrived before anything on the node had subscribed, and every later
  catch-up passed it over. The pool now forgets a wrap nobody listened to, so the next catch-up
  hands it to the reader that came late (`crates/bisa-collab/src/relays.rs`).
- A fact published while every relay was down was recorded as sent and never sent again: the
  relay layer answers a publish with the relays that took it and the ones that did not, and the
  pool read any answer as success. A publish no relay took is now an error in words, so the host's
  outbox keeps the fact for the next flush and a relay that comes back takes it
  (`crates/bisa-collab/src/relays.rs`, `crates/bisa-net/tests/it/host_edges.rs`).

- A search-and-replace in a goal's or a run's folder never wrote: the preview read the folder
  whole while the apply resolved every path under the scope's writable root (its `scratch/`), so
  each file was reported as changed since the preview, including the ones under `scratch/`
  itself. The preview now offers only what can be written, the apply writes those where they
  are, and a file outside the writable root is failed as read-only
  (`crates/bisa-engine/src/ide/search.rs`).
- A file renamed and removed within one watcher window was reported as renamed into being: the
  OS tells both in one breath, in no order, and the later flag won. What the disk says at the
  flush now outranks the order — a path that is gone is reported gone
  (`crates/bisa-engine/src/ide/watch.rs`).
- Renaming a workstream's own branch from the IDE renamed it in git and then failed: the record
  that names the branch was written through the person's edit door, which refuses any change to
  a workstream's kind, so the route answered 400 over a branch already renamed and the rail kept
  the old name. The record now follows git's rename through the store's record writer, which
  keeps the kind's word and the state fixed and lets the branch move
  (`crates/bisa-engine/src/ide/interactive.rs`).
- A merge foreseen against a revision git cannot merge — a branch that is not there, a blob —
  read as a conflicting merge with no paths, since `merge-tree` exits 1 for both; a preview that
  wrote no tree is now git's own refusal, naming the revision (`crates/bisa-vcs/src/git.rs`).
- A live gate whose goal the index no longer listed — a record removed behind the engine's back,
  or one the index lost — was dropped from the Inbox, although the Inbox's own rule keeps such a
  gate on a row of its own so the decision it waits for is not lost: the row was built only for
  the goals the index returned. The leftover gates are now folded into the rows, keyed and
  titled by the goal's id (`crates/bisa-node/src/inbox.rs`).
- A follow-up handed to a warm chat session in the same second as its turn began lost its reply:
  the pump told a new turn from the old one by a clock in whole seconds, so the words that
  answered the second message were folded into the first turn and swallowed as already said.
  The pump now counts follow-ups, not seconds (`crates/bisa-engine/src/conversation.rs`).
- A goal closed or retired with a worker at work could say it stopped no session: the close's
  record half cancels the run first, the cancel's effects end the rows through their drivers, and
  a row ended before the close's own pass was entered in the ledger by nobody — not waited for,
  not counted, and had its harness ignored the abort, nobody's to terminate at the deadline. A
  close now enters every live session of the goal in the ledger before the record half, as a
  stop already did, and counts what it ended whichever way the two interleave
  (`crates/bisa-engine/src/ops.rs`).
- A settlement committed from the committer desk — who commits set after a refusal — while the
  run's end was closing the workstream's record made its commit and then reported a failure: the
  record, read open and closed meanwhile, refused to move, the journal said *left uncommitted* and
  nothing announced the commit that stood on the branch. A commit made is a commit: a record the
  run's end closed under it keeps its state, and the commit is journalled and announced
  (`crates/bisa-engine/src/projects.rs`).
- A memory an agent could not store because its session had no identity — or because the store
  refused — was told to it as *NOT stored — changed since you read it … merge and retry*, with
  nothing to merge: a refusal of `recall_store` that is no conflict is now the tool error it is,
  in the engine's words; a conflict still names the hash and the value that stand
  (`crates/bisa-mcp/src/client.rs`, `server.rs`).
- A remote A2A agent's session answered a question or a sign-in by whatever request id it was
  handed: an answer to a request that was not the one waiting took the waiting one with it, and
  the right answer that followed was refused as *no input request is waiting*. The request
  waiting is taken by its own id only (`crates/bisa-adapters/src/a2a.rs`).
- A harness whose installer puts its folder on the `PATH` in the interactive shell's file
  (OpenCode's `~/.opencode/bin` in `.zshrc`) read as *not installed* in the bundled app while
  it answered in every terminal: the desktop now asks an interactive login shell for its `PATH`,
  reads the answer by a marker rather than by position, asks the login shell alone when the
  interactive form says nothing usable, appends the folders installers use when they exist, and
  hands the same `PATH` to every terminal tab (`desktop/src-tauri/src/login_env.rs`,
  `desktop/src-tauri/src/terminal.rs`).
- A harness's version probe is bounded — stdin closed, five seconds, the child ended with the
  future — so a `--version` that hangs past the catalog's budget never leaves a process behind
  (`crates/bisa-adapters/src/util.rs`).
- A platform's refusal that carried a blank sentence (`"message": ""`) was explained as that
  blank, quoted, instead of the next thing the answer said (`error`, `detail`, …); the connector
  client now passes a blank over like an object or a list (`crates/bisa-connectors/src/outcome.rs`
  `an_explanation_is_the_first_candidate_that_reads_as_words`).

## [0.4.0] - 2026-10-09

### Changed

- `just set-version` moves every crate's requirement on the workspace-hack crate (`bisa-deps = {
  version = "<major.minor>", … }`, the line cargo-hakari writes) with the version's minor; a bump
  that left it behind resolved nothing (`scripts/release/releaseModel.mjs` `bumpHakariRequirement`).

### Added

- A line-coverage gate over every tree (`docs/contributing/coverage.md` § Line coverage): `just
  coverage` measures the Rust workspace with its feature-gated suites merged in, the Tauri shell and
  the desktop's models (`cargo-llvm-cov` in the tree — `just install-llvm-cov` — and Node's own
  coverage) and holds each crate and each desktop directory to `scripts/coverage/baseline.json`, a
  ratchet that only rises (`just coverage-write`); `just coverage-crate <crate>` is the loop, with
  the file list and the bare lines; `scripts/coverage/exclusions.json` names the few files that
  cannot run without this machine's OS surface, each with a reason, held by a test; CI measures in
  a `coverage` job after `rust`. The four generator binaries beside the node and the i18n ratchet
  command run under tests of their own (`crates/bisa-node/tests/it/reference.rs`).
- Every built-in connector cites the platform documentation it was checked against (`# Reference:`
  lines in its file) and carries a `revision`; the engine refreshes an installed copy at start when
  the bundle's revision is higher — its accounts, secrets and steps kept, a credential moved to the
  field a changed scheme reads — so a fix to a built-in reaches a workspace without a reinstall.
- An account's **health** in Settings › Connectors: every account row wears a chip saying what its
  last check found and when, the platform's own reason under a failing row, *Check* per row and
  *Check all* over every connector a few at a time, refreshed in every window through the bus
  (`connectors.checked`); `GET /connectors/{cid}` and `GET …/accounts` carry `health` on each row,
  `POST …/check` takes `{timeout_secs}` (1–60; 20 unsaid) and joins a check already running;
  `bisa connector accounts` shows the health as a glyph beside a running node and
  `bisa connector account check --timeout-secs`.
- A connector operation may say what a good answer looks like — `output.expect = { path, equals |
  absent, reason }` — for a platform that answers a failure with a 200: Slack's `ok`, a GraphQL
  answer's `errors`, Obsidian's `authenticated`; read before `select`, a miss is a refusal in the
  platform's words.
- A connector parameter of kind `path`: a slash-separated path on the platform whose slashes a URL
  path keeps, each segment encoded on its own — Obsidian's notes and folders.
- An OAuth2 scheme may spell a platform's dialect: `client_id_param` (TikTok's `client_key`),
  `scope_join = "comma"` and `code_challenge = "hex"`; the RFCs' words when unsaid.
- Confluence's `spaces` operation (a space key's numeric id, which v2 wants) and Obsidian's
  `list_folder` (a folder listed under its trailing slash).
- `bisa workspace check` reads every file of the workspace as the next open would, without opening
  it, without the engine lock and without the index — the owner key, `members.json`,
  `governance.json`, every settings layer, every snapshot, every journal tail, and what earlier
  opens moved under `quarantine/` — one line a finding, `--json` the list, exit 1 while anything is
  found; `bisa doctor` points at it in one line when the files have problems.
- `GET /workspace` answers `problems`: what the last open and index rebuild found wrong and worked
  around — a file quarantined or recreated, a settings layer unreadable, a record the rebuild
  skipped, an orphan run ended, a stale row repaired, two runs on one signal — each with its path,
  its sentence and where the file went. Settings › Node gains a *Workspace* section listing them,
  shown only when there is something; the footer's node overlay counts them.
- `quarantine/<stamp>/` under the workspace: where a file an open could not read is moved aside
  whole, with its relative path, never deleted.
- `bisa paths --json` names `engine_holder` — the pid and start of the process holding the
  workspace's engine, or null — without opening anything.
- `bisa node` stops when its stdin closes under `BISA_STOP_ON_STDIN_CLOSE=1`, as gracefully as on
  `SIGTERM`, and under `--json` says each phase of its boot as a line before the socket line.
- `bisa workspace reindex` prints each stage as it passes and every record it skipped.
- The desktop's node overlay and the sidebar's footer say what the node is doing while it boots —
  *Opening the workspace…*, *Rebuilding the index — 25 of 300 goals…*, *Starting the engine…* —
  and, when it will not start, why and when the next try comes, with *Restart now*, *Reveal the
  log*, *Open the data folder* and *Quit Bisa* beside the line.
- A guard rule says where it applies. `GuardRule.applies_to` — unset for everywhere, `platform` for
  the sessions the platform drives, `terminal` for a person's own harness in a terminal — is read
  against where a call comes from; `GET /security/status` carries it, Settings › Security shows it
  on the built-ins' lines and offers it on your own rules, and a rule stored before the field reads
  as everywhere. A tool rule now reads the harness's own tool name and its harness-neutral one, so
  `fetch` names Claude Code's `WebFetch` and `web_search` its `WebSearch`.
- Every verb that ends work says what it ended. A goal's stop, restart, close, archive and
  delete, a run's stop and restart, a workflow's *Stop every run* and *Restart every run*, and a
  session's Abort answer an `ended` block — the sessions told to stop, the harnesses that ignored
  it and were terminated at the deadline, the sessions that could not be ended, the spawned goals
  ended with the thing — and the desktop's toast words it after its own sentence: *Stopped. — 2
  sessions stopped and 1 harness did not answer and was terminated*. `bisa stop` says the same.
- Stop is offered on a goal whose Workflow Agent is designing it or whose thread has a turn going,
  with no run at all; the confirm says how many sessions and spawned goals end with it, and the
  close dialog says what it closes beside the run.
- The goal page's work item panel reads its item again on the frames that move it, and draws a
  cancelled item as such.
- Every session says where it comes from. A roster row (`GET /sessions`) now carries its
  `origin` — a run's step by id and name, and whether the session resumed an item a restart cut
  short; the Workflow Agent's phase, *design* or *repair*; a conversation turn's scope and the
  person on another node who woke it; a terminal; a one-shot ask's purpose — and its `cwd`, the
  folder the harness runs in. The desktop reads one model of it everywhere a session is named:
  the footer's harness rows say who, what for (*step Build of a run on Ship the cart*, *the
  Workflow Agent designing Ship the cart*, *a turn in #general — woken by Ada*, *the classifier
  reading a command for Ship the cart*), where and since when, and open where the session comes
  from — its goal, its run, its thread, its channel; the Agents screen's *Running* tab lists what
  is live first and what settled under its own heading, each with a link to its origin; the rail
  row's tooltip, the Inbox's waiting card (its goal, else its project), the pet, a notification
  and a transcript's title say the same.
- One-shot asks are sessions of the roster. The classifier reading a command, the
  Decision-Making Agent judging a point, a commit or a pull-request message being suggested each
  run as a row of kind `ask` with their purpose, harness, model and pid while they run, leave
  after the retention, and can be stopped from the row like any other session — a stopped ask
  answers *no verdict*, *no judgement* or a failed suggestion, never a guess. They are never
  written to the sessions index.
- `goals.auto.ceiling`, under Settings › Automation › Goals as *A step's ceiling in an auto goal*:
  where a step's ceiling is in a goal that runs unattended. *Runs commands* (`exec`, the default) —
  a step that may change files may also run commands and the MCP tools that act; *The step's own*
  (`step`) — every step keeps the ceiling its design gives it, and what is above it is
  `goals.auto.permissions`'s to settle, as before. A `read` step stays read-only either way, and a
  guided or manual goal keeps its step's ceiling.

### Changed

- The coverage judge leaves a Rust source's `#[cfg(test)]` items and the lines that hold nothing but
  the closing of a `?` (the early-return edge llvm-cov counts on its own line — `)?;`, and `)?)`
  inside a call — `crates/bisa-net`'s row lowered by a tenth on that widening, the one sanctioned way
  down) out of its measured lines and honours `LCOV_EXCL_LINE` / `LCOV_EXCL_START…STOP` markers, each with a reason of at least three
  words — a marker without one refuses the run, and `target/coverage/summary.json` lists every
  excused line with its reason; `scripts/coverage/baseline.json` was rewritten from that definition,
  the one sanctioned way down (`docs/contributing/coverage.md` § Line coverage).
- `i18n-ratchet`'s body is `bisa_i18n::ratchet::run` — a function over the flags, the workspace root
  and the baseline file — so its three forms run under unit tests over a folder of their own; what
  the command does and prints is unchanged.
- Eight functions nothing called are gone: `ActivitySource::workspace`, `AddonManifest::declares`,
  `ArtifactKind::looks_like_an_image`, `AskOption::detail`, `DeletableChannel::into_inner`,
  `kind::is_audience_scoped`, `Locale::id` and the log handle's `version`.
- `just verify` runs every suite once, measured, under `coverage` — in place of `test-rust` and
  `desktop-coverage`, which stay as the plain inner-loop recipes; without the tree's
  `cargo-llvm-cov` the Rust half runs plain and is said to be unjudged.
- A built-in connector installed from the catalog is no longer frozen at install: the engine brings
  it to the bundle's `revision` at start (a catalog definition was never a person's to edit, so
  nothing of theirs is overwritten). A peer on an earlier release sets a refreshed connector's
  snapshot aside, as mixed releases already do. Linear's stored `token` moves to `api_key` with its
  scheme; Obsidian's `list_vault` lists the root alone (a folder is `list_folder`); Confluence's
  `create_page` takes a `space_id` (the `spaces` operation answers it for a key) and Jira's `search`
  answers ids alone unless `fields` says what to return, as the enhanced search does.
- A goal's stop or restart stops the goals it spawned, and a close, an archive or a deletion
  closes them — recursively, each told why; a run of the workspace stopped stops the goals born of
  it. A `spawn` step's boundary divert alone still leaves the child going.
- Every harness the platform spawns runs in a process group of its own, and a stop is two-phased
  everywhere: the cancel the harness understands, then `SIGTERM` to the whole group, three seconds
  to leave, then `SIGKILL` — so the commands a tool was running, the injected MCP server and a dev
  server go with the harness; a let-go gives EOF five seconds, then the same. ACP harnesses
  (Gemini CLI, Grok Build, GitHub Copilot CLI, Goose and the others), pi and omp are ended on a
  stop, not only asked; a cancelled ACP turn ends the session for good.
- A verb that stops sessions answers only once their processes are gone — or were terminated by
  the engine at a five-second deadline, and said; a close waits too. A stopped conversation turn is
  aborted where it stands, not let finish. `Engine::stop` ends every session it drives the same
  way — a terminal's excepted, whose process is the desktop's and goes on in its tab, left alone
  by the node's stop and by the next boot — so a node that stops leaves no harness of its own behind.
- The footer counts *live harnesses* — every harness process the engine drives: the checkout's
  rows as before, and the ones no checkout holds, the Workflow Agent's design wake and the one-shot
  asks, so the footer, the node overlay and the resources overlay agree on what is running. An
  idle harness reads dim. The tray's and the pet's working count no longer counts a conversation
  turn twice — once by its row and again by its scope's hint.
- A conversation turn has the workers' wall clock (`default_wall_clock_secs`): a harness that
  never answers is aborted at the bound and the row says *wall clock exceeded*, with one note on
  the conversation. The idle time to live between turns is unchanged, and a delivered follow-up
  re-arms it.
- A step a restart cut short three times fails on the fourth — *interrupted too often* — instead
  of resuming on every boot; the step's record counts its interruptions.
- An auto goal no longer asks about ordinary commands. Every `agent` step defaults to a `write`
  ceiling, so on an auto goal every shell command — `cargo test`, `npm install` — was above it and
  went to the classifier, and any no-verdict (a slow or absent classifier, one switched off) landed
  in the Inbox as *Allow `Bash`?*. Now a `write` step on an auto goal runs commands on its own
  (`goals.auto.ceiling`). The guard's rules still come first — a `deny` refuses, an `ask` asks, a
  `classify` rule still reads the classifier — a `read` step still has the classifier read above
  it, a harmful verdict still reaches you, and a `human`, `approval` or release step still waits.
  A workspace that wants every command above a `write` ceiling read by the classifier, or asked
  (`goals.auto.permissions = ask`), sets `goals.auto.ceiling` to `step`. The Workflow Agent's
  auto-mode brief says so too.

### Fixed

- A `check` step's evidence and a `check` start event's `output` never carried what the command
  said: the grouped command runner left the child's streams on the node's own stdout and stderr,
  so `wait_with_output` collected nothing and the command's words went to the node's log instead of
  the run. The runner now pipes both streams and closes the child's stdin; a failing check's
  evidence carries the tail of its stderr as documented, and a `check` start's sample `output` is
  what the command printed (`crates/bisa-harness/src/proc.rs`
  `a_grouped_commands_streams_and_status_are_collected`, `crates/bisa-engine/tests/it/effects_edges.rs`
  `a_failing_check_keeps_what_the_command_said`).
- An `approval` step whose prompt could not be rendered — a field a released wait's payload did
  not carry — held its run forever: the engine failed the step with the reason, but the run
  machine refused a `StepFailed` on an approval, so no gate opened, no error was written and the
  run stayed *waiting* with nothing to wait for. The run machine now takes an approval's failure
  as it takes a human step's; the step fails with the reason and `on_fail` decides
  (`crates/bisa-core/src/run.rs` `an_approval_whose_prompt_cannot_be_asked_fails`,
  `crates/bisa-engine/tests/it/effects_edges.rs`
  `a_prompt_that_cannot_render_fails_the_step_instead_of_asking`).
- `error-core-run-no-start` in the English catalog said what the refusal no longer does; the
  sentence now matches the error — *the run has no way in: its start is gone, or the workflow has no
  start by hand* — and a test holds the English of every core refusal to its catalog message
  (`crates/bisa-core/src/error_text.rs`).
- Six built-in connectors pointed at APIs that are gone, moved or mis-called, checked against the
  platforms' own documentation: Jira searched through `/rest/api/3/search`, which Atlassian removed
  (now `/search/jql`); Confluence read and created pages through v1 endpoints that are gone (now
  v2); Facebook Pages and Instagram called Graph API v19.0, expired in May 2026 (now v26.0); X
  called `api.twitter.com` (now `api.x.com` and `x.com`); TikTok sent `client_id`, space-joined
  scopes and a base64url challenge where TikTok reads `client_key`, a comma and hex, and asked for
  counts its scopes did not cover; Linear sent a personal API key as `Bearer`, which Linear
  documents for OAuth tokens alone.
- Every OAuth2 connection — Google, X, TikTok — was refused at the consent page unless the person
  allow-listed the consent and token hosts by hand: those hosts are the scheme's own now, declared
  by its URLs, the deny list still read first.
- A Slack or Obsidian check passed with a bad token: Slack answers every failure as a 200 with
  `ok: false`, Obsidian's status page answers without a key — both are read through `expect` now.
- An optional parameter left empty — a calendar event's description, an Instagram caption, a Notion
  search's query, a Linear issue's description — failed the whole call as unresolved; it is left out
  of the JSON body now, as an empty query pair always was.
- Obsidian's three vault operations could not work: a note's path lost its slashes, a folder was
  asked for without the trailing slash the plugin needs, and the root listing was unresolved.
- A host's circuit stayed refused for the engine's lifetime when the probe call let through after
  the pause was dropped before it answered — a stopped run, a deadline above the call; the probe is
  abandoned now and the next call probes. The same shape in the MCP probe: a probe whose request was
  dropped mid-flight pinned the server to *dropped* until something edited it.
- A dated `Retry-After` on a 429 was read against zero and became a wait of decades; a 3xx — a
  wrong URL in a definition — was taken for a platform failure and stopped an un-keyed write.
- An account check waited for a concurrency permit and the operation's whole deadline with no budget
  of its own; it answers *unreachable* within twenty seconds now.
- The connectors guide's custom-connector examples wrote a body without its `kind`, which no
  definition accepts.
- A stop entered a session in its ledger only after the run's cancel, which ends the rows through
  their drivers; a row ended first was never waited for, and a harness that ignored its abort was
  left running until the next start found it. Every live session of the goal or run is entered
  before the cancel now, so the deadline terminates what lingers whichever way the two interleave,
  and the stop's answer counts every session it told.
- A stopped harness was sent `SIGTERM` before it had read the end of its input, so an agent that
  leaves cleanly on EOF — and records its own end — was cut off mid-word. An abort now closes the
  harness's stdin first and gives it half the grace to leave, then `SIGTERM`, then `SIGKILL`; one
  that ignores both is ended within the same grace as before.
- A crash in the desktop's own tree — a hook of the shell's, a provider, the toast rail — stranded
  the window: the card had no doors that worked without the node and had taken the close and quit
  listeners down with the tree, so the red button did nothing, ⌘Q and the Dock's Quit hung, and only
  a Force Quit ended Bisa. The ways out now stand above the boundary for the life of the page, the
  card offers *Try again*, *Reload*, *Restart the node*, *Reveal the log*, *Open the data folder*
  and *Quit Bisa* — none needing the node — moving to another screen clears it, and a close or quit
  the page does not acknowledge within five seconds stands anyway, the window's place kept and the
  node stopped.
- A Force Quit of the desktop left its node alive holding the workspace's engine lock, so every
  later launch was refused at the door — *an engine already holds this workspace* — until the
  machine was restarted or the folder deleted. The node now lives and dies with the desktop that
  spawned it (its stdin is a pipe the shell holds), a stray node the desktop itself left behind is
  stopped before a new one starts, and a node a person runs themselves is named in the footer and
  never signalled.
- The desktop killed a node that had not answered `/health` within twenty seconds and tried again
  for ever, so a rebuild of the index after an upgrade — or any boot longer than that — never
  finished, and every killed boot interrupted the running steps again until they failed as
  *interrupted too often*. The shell now waits as long as the node reports progress, stops a node
  gracefully before it kills one, and says a failed restart to the window instead of retrying in
  silence.
- One file a crash tore stopped the workspace from opening: a torn `members.json`,
  `governance.json`, settings layer or `general` channel snapshot, a constraint error while
  reconciling the index, or one unreadable record met by the index rebuild — and the refusal
  told the person to move the workspace aside and start fresh. The owner key alone refuses an
  open now; every other torn file is quarantined or skipped and named, governance is read as the
  owner's alone until written again, a settings layer costs its values until a setting is saved
  there, and `index.sqlite` is never trusted stamped and empty after a rebuild cut short.
- A journal tail a crash tore swallowed the next fact written after it; the next write now starts
  a new line.
- A crash between a run's snapshot and its goal's left an orphan run that no sweep visited, whose
  signal was dispatched again, and whose duplicate `dispatched` row failed every later index
  rebuild — a workspace that never booted again. The goal's snapshot is written before either is
  indexed, an orphan is ended when the engine next starts, two runs on one signal are both indexed, and a
  finished run whose index row still said *running* is brought back in step.
- A Claude Code or GitHub Copilot CLI session opened in the IDE's terminal was refused the
  machine's browser, a headless one and a project's test runner with a hint about `browser_*` tools
  it does not have — nothing of the platform's is injected into a terminal harness. The four guard
  rules that steer an agent to the platform's own tools now apply to the platform's sessions alone,
  and a terminal harness keeps the machine's browser and its own prompt; what protects the machine
  still reads its calls as anyone's.
- The two built-in asks on a harness's own page fetch and web search never fired for Claude Code:
  the rules read the raw tool names, `WebFetch` and `WebSearch`, and were written in the neutral
  ones. They ask now, as the docs promised, in every session the platform drives.
- A row read *aborted* beside a harness still at work, and every stop, close, restart and
  deletion answered at once whatever the harness did: the stop ended the row before the harness
  and the wait watched the rows alone. The engine now keeps every stopped session in a ledger
  until its driver has torn the session down, waits on that, and terminates what is left.
- Only the harness's own pid was ever signalled, so the commands its tools ran, the injected MCP
  server and any server it started outlived the stop; ACP, pi and omp sessions were never signalled
  at all; a `check` command ran to its timeout after its run was stopped; a cancelled work item did
  not stop the mark before dropping it.
- A session still starting when the stop landed ran on: a worker's row stood only after its
  launch, a design wake checked its reason only before launching, a turn's session was inserted
  after its row, an ask's stop began after its launch. Every driver's row now stands before the
  launch, and the launch and the first prompt are raced against the stop; an item cancelled while
  its harness started aborts the session rather than leaving the row guard to end the row.
- A stopped goal could be woken again by the stop itself — the aborted wake's task re-scheduled
  the Workflow Agent and drained the thread's queued message; a closed goal's thread could still
  wake a turn; a restart stopped nothing when the last run was not live and never aborted connector
  calls; a retirement stopped sessions before cancelling the run; a run's settle removed a copy
  workstream's tree under a live harness; `delete_goal` hid survivors from the roster.
- A terminal tab's harness survived a lost frame: the roster re-read now announces the rows it
  moved. The goal page showed a stopped item *in progress* until reopened. The retirement toast
  promised counts the node never confirmed.
- Stopping a session that was waiting on you now stops it. *Terminate* on the roster, `bisa
  sessions abort`, a goal's stop, a retirement or a cancelled step left a worker blocked at a
  permission or a question with its row reading *aborted*, its harness still running and its
  question still in the Inbox. The question is now withdrawn, the harness answered a refusal and
  aborted, and the withdrawal is never remembered as your *no*.
- Closing a goal stopped nothing: its design wake and the turns in its thread ran on. They are
  stopped first now.
- A worker's harness process was unknown to its row and its record whenever the adapter announced
  it before the engine listened — which Claude Code and Codex always do — so the resources
  overlay could not attribute it and a restart could not terminate it; the broadcaster now
  replays the announcement, and a chat turn's and a design wake's process are recorded too.
- A session whose launch was refused, whose prompt failed or whose driver panicked could leave a
  row stuck in *starting* and a live record on disk; every driver now ends its row and its record
  on the way out. A parked session kept a stale pid and stayed on the roster; it now leaves after
  the retention like an ended one. A goal's `active_items` never shrank on a normal settle.
- The *agent writing* dot stayed on after one lost `agent_replied` frame until the window was
  reloaded; it is now cleared by the roster too — a row that ended, parked or went idle, and the
  roster read whole.
- Settings › Automation › Goals drew *Above a step's ceiling in an auto goal* twice — as the
  panel's switch and again as a registry row under it; the row is gone.

## [0.3.0] - 2026-10-06

### Added

- **Update**, in the You menu before *About Bisa*: a dialog that asks GitHub for the latest
  release — only when opened, never on its own — and sets it against the version this desktop
  was built as: *This is the latest release*, *Bisa 0.3.0 is out — this desktop is 0.2.0* with
  the release page on GitHub (the disk image and its checksum) as the one primary, *What changed*
  opening the changelog at that release's tag, and the release's own notes reading inline under
  *What's new*; a build from the source says it is ahead; no release yet, GitHub unreachable or
  rate-limiting, and the node not answering each say so in a sentence, with *Check again*. The
  node reads it (`GET /updates`, facts and never a comparison, through its one outbound client
  and the `network.*` policy) and holds the answer for `cache.updates.ttl_ms` (an hour); an
  engine nobody configured asks nobody, and `BISA_RELEASES_API` points a rehearsal at a stub.
- `POST /ide/files/{scope}/{id}/delete` removes several entries as one act: every entry is checked
  before anything goes — a refused one refuses the whole batch untouched — then the list goes to
  the OS Trash as one move, or is unlinked in order; the answer lists every path that went and,
  when it halted, the first that did not. The desktop's deletes send it, one entry or many;
  `DELETE …?path=` stays the one-entry form the CLI uses.
- A Markdown file in the Project IDE renders its raw HTML as GitHub renders it: a `<details>`, a
  row of badges in `<p align="center">`, a `<br>`, a `<kbd>` draw, through DOMPurify's prose
  profile — nothing that runs, styles, frames, submits, plays, pops over or hides is kept, and no
  `data-*` attribute a README could use to pose as the app's own marks. Messages and notes keep
  their HTML as text, so `Vec<T>` in an agent's prose keeps its brackets.
- `Ctrl+Q` quits on Linux and Windows, through the same question-then-save flow as the menu bar
  icon's *Quit Bisa* — a keymap command, `quit`, rebindable under Settings › Keymap, taken from a
  composer and a focused shell alike; on a Mac the application menu's `⌘Q` is the way out.
- Bisa runs once. Launching the app while it is open — from a terminal, with `open -n`, from a
  second copy of the app, or from a `bisa://join/…` link on Windows and Linux — opens no second
  Bisa: the launch hands what it was asked to the running app, which brings its window back, and
  ends before it has a node. The app's Dock icon now shows as soon as the app is launched, the
  window following once its node answers.
- An agent asked to change a note can now rewrite it: `note_write` replaces the body at the hash
  `note_read` answered, and a note that moved since is refused with its current hash, so the agent
  reads again and writes once. `note_append` still adds under the agent's name. A rewrite never
  empties a note and never writes over a body holding a secret the platform redacted. In the notes
  panel an agent's rewrite over a clean editor is taken with **Restore my version** one click away.
- A file copied in Finder and pasted into a terminal with ⌘V — or dragged onto it, one or several —
  is typed as its path, quoted as Terminal.app quotes it, in a shell and in a harness alike: Claude
  Code takes an image's path as the image. A screenshot on the clipboard is saved to a file in the
  machine's temporary folder, and that path is typed. Plain text pastes as before.
- A Mac terminal's text editing, in a shell and in a harness's prompt: ⌘← and ⌘→ go to the start and
  the end of the line, ⌥← and ⌥→ move a word, ⌘⌫ deletes to the start of the line and ⌥⌦ the next
  word. Each is a terminal command in Settings › Keymap, rebindable and unbindable.
- The New Goal dialog asks, optionally, **who carries it**: pick agents and teams, and the Workflow
  Agent designs and repairs the goal's workflow with them alone — a team whole, or one of its
  members. Pick nobody and it chooses from every enabled agent and team, as before. The picks are
  the goal's assignees, shown and changed on its Details.
- A project group's heading in the Project IDE's rail shows who is working under it: before its
  count, the mark of each harness open in one of its projects — Claude Code's, Codex's — and, on
  hover, which project and workstream each one is in and what it is doing. A finished or failed
  harness, or a plain shell, shows nothing; a folded group still says it.
- **Gemini CLI** is a harness. Google's agent CLI is found by its own version, installed and signed
  in as its page says (`npm install -g @google/gemini-cli` or Homebrew; *Login with Google* or
  `GEMINI_API_KEY`), and driven over the Agent Client Protocol with the platform's tools: the model
  is set on the session before the first word — `auto`, the CLI's own default, or one of the models
  its page names — a model your sign-in lacks is passed over for the plan's next, and every tool is
  asked before it runs, so the guard answers. It has no effort control, so none is sent, and no
  account-usage source, so the footer says so. It wears its own mark, and opens in a terminal as the
  bare `gemini`, resumed with `--resume latest` — a plain terminal, like Grok Build's. For every ACP
  agent, a permission is now answered with its *once* option whatever order the agent lists them, so
  one allow never becomes a standing grant.

### Changed

- On a Mac, focus moves between split terminal panes with ⌘⌥+arrows — as in VS Code — so that ⌥← and
  ⌥→ move a word. Windows and Linux keep Alt+arrows, and a chord you set yourself is kept.
- A goal's agent and team assignees now scope the Workflow Agent: its designs, repairs and
  amendments name only them (or a member of a named team), and a goal that names none inherits its
  nearest ancestor's. This includes goals that already name agents or teams; a goal naming nobody,
  or only people, keeps the whole enabled staff. `list_staff` and `validate_workflow` answer for the
  goal in its design session, and the intake ops take an optional `goal`.

### Fixed

- A whole-app audit of the desktop's screens, dialogs and overlays, with its findings fixed. Names
  and keyboard: the Notes and Drawings panels' row menus and the repository strip's *More* were
  buttons inside buttons — invalid HTML React reported on every screen while a panel was open, two
  controls where a screen reader expects one — so a menu or a popover handed a button now makes it
  the trigger itself; every popover's panel carries its trigger's name instead of reading as a
  nameless dialog; every right-click menu carries a name; a keyboard-focused flow on the workflow
  canvas is drawn as a selected one, where it showed nothing; the canvas's dotted ground and
  arrowhead definitions are hidden from assistive technology; a Settings tile's preview is hidden
  too, so a theme tile is read by its name and not by the words of the window in miniature inside
  it; the Keymap panel's group headings follow the panel's title without a level skipped; the mode
  switch's track wears the kit's ring; an artifact card's live preview is a button with a name; one
  tooltip provider at the root lets a second tip skip its delay; the motion library follows the
  OS's reduced-motion setting at the root. Fit: the Project IDE's columns count their resize
  handles, so the occupant rail no longer ends six pixels past the window, and Agent Mode's centre
  yields its width like Project Mode's, where it had pushed the row past the window whenever a menu
  or dialog opened over it; the New agent dialog's Skills and Servers boxes no longer run past the
  dialog's edge at 1024 wide, where a picker row's one-line name had held each column at its full
  width; the right panel's Git header wraps at its narrowest, where *Diff against base* ran past
  the panel's edge; a channel header's topic and roster end in an ellipsis instead of running past
  the edge; a thread's sticky day divider sits at the true top of its scrollport, where the
  thread's head padding had held it eight pixels short with a strip of the scrolled words showing
  above it, and on Glass it no longer lets those words ghost through its rule. Words and states: a
  destructive confirm the kit's `ConfirmDialog` cannot draw (retiring a goal, deleting a branch,
  deleting a library ref) fills solid danger like every other; *Retire* no longer offers a bare "…"
  while it reads, and says "projects made for it" only when there are some; the Settings rail
  reveals the current panel's row when its kept scroll place hid it; the Inbox's key legend shows
  only while there are rows; Settings › Addons' empty *Installed* list is an open empty state with
  its Import door; two held primaries say why; with the node away, an error note says *node
  unreachable* in the app's own words where it had shown the engine's "Failed to fetch", and the
  Projects rail and the IDE's landing say the projects could not be read, with Retry, instead of
  *No projects yet*. Theme: the Board card in flight wears the family's floating shadow; a terminal
  find's matches wear the app's amber wash from the theme's roles. Every section header in a panel wraps its actions at the panel's
  narrowest, where the remotes' *Fetch* and *Add remote…* were cut at the edge.
- The Notes and Drawings panels, the companion and the addon layer load behind the first paint as
  chunks of their own.
- Deleting a folder's untracked files from Git › Changes, every untracked file from the toolbar,
  a selection of several rows in the explorer, or the files an agent's turn made when the turn is
  undone moved them to the Trash one by one, and macOS played its trash sound once for each.
  They go as one move now — one sound, one *Put Back* in the Finder — and a batch the node cannot
  take whole is refused before anything goes.
- Find in a rendered Markdown file shows its matches again: every match is marked in amber, the one
  you are on darker and underlined and brought into view inside the rendering, and closing the bar
  leaves it selected. The highlights were drawn over text nodes the page had just replaced — React
  sets a rendering's HTML again on every re-render unless the HTML object is the same one — so the
  bar counted matches nobody could see. The walk is also redone when the rendering changes under
  it, so a diagram or a Word document that arrives late is searchable, a diagram's own stylesheet
  no longer counts as matches, and ⌘F reopens the bar after Escape closed it.
- A rendered Markdown file no longer shows its HTML comments — a pull request template's
  `<!-- … -->` — or its YAML front matter as text.
- `⌘Q`, the application menu's *Quit*, the Dock's *Quit* and a logout now ask first while *Confirm
  before quitting* is on, and save what is unsaved — they used to end Bisa at once, the switch
  notwithstanding, because the runtime never held the quit. The window comes forward for the
  question, a logout waits for the answer, and *Cancel* leaves everything as it was.
- A second `bisa node` on a workspace a node already holds is refused at the door — before it
  opens the workspace — in its own words: which pid holds it and where the node answers. It used
  to open the workspace first and then say a daemon had been slow to answer.
- The desktop no longer waits twenty seconds on a node that ended at once — refused its workspace,
  or unable to load: the reason, with the node's last words, is in the footer within a second, and
  the app's own node starts as soon as the other one stops.
- An agent's drawing no longer vanishes or reports done with nothing on the canvas. The canvas
  registered itself before Excalidraw had loaded the scene, so every non-empty drawing read as
  changed and autosaved its old elements — which could overwrite shapes an agent had just drawn
  offscreen. The canvas is now live from its first change, an offscreen save never moves an open
  canvas's record, a conflicting save re-reads the scene instead of resending stale shapes, a
  reload the canvas could not perform yet is done once it loads, a frame heard before the editor
  mounted is judged on the mount, and closing a drawing no longer forgets a canvas reopened on it.
- A save the canvas finished after the engine stopped waiting is announced, and so is a peer's
  drawing arriving by sync, so an open canvas and the list learn what the store holds.
- An agent's note append lands under the text you are typing, live, with no banner; before, a dirty
  editor hid it behind a conflict whose merge repeated text you had already saved. A draft restored
  from a closed window now carries the hash it was typed against: over a note an agent wrote to
  since, it is offered as *Take theirs · Keep mine* instead of silently saving over the agent's
  block. A conflict flag that a landed save never cleared, which made every later save fail without
  a word, is cleared; a slow list read no longer rolls the editor back to an older text; switching
  notes no longer parks one note's draft under the other's key; a title that changed alone is taken.
- A harness handed no MCP server — pi, Oh My Pi, a custom harness — is told in a note's or a
  drawing's conversation that it has no tools for the document, instead of being asked to use tools
  it has not got and describing a change it never made. Every agent is told to say what it did only
  after the tool answered, and to say the refusal if it refused.
- Notes and drawings are written under one writer's lock each, so two writes at once never lose a
  block, and a drawing save that changes nothing writes nothing.
- A harness's raised hand in the Project IDE drops the moment you answer its dialog in the terminal
  — Enter, Escape, a number — rather than when the approved tool finishes or the next prompt comes.
  No hook of Claude Code's, Codex's or Copilot CLI's says how a dialog was answered, only that it
  showed; the tab that showed it now tells the node, once per wait, through the session's own
  `answered` door. A declined call closes at once (Claude Code's `PermissionDenied`).
- A dialog a sub-agent raises is the sub-agent's hand, nested under its harness, which keeps reading
  *running sub-agent*; the Inbox row says whose it is (*↳ explore · permission: Bash*) and its own
  tool running clears it. Before, the parent read *waiting* for the sub-agent's whole run.
- Waits are told apart: two dialogs are two waits, and a tool starting or finishing ends only the
  wait on that tool — never another's — so with parallel tools the hand no longer vanishes while a
  dialog is still on screen. Every tool call carries its id, so two calls of one name close by their
  own ids, a refused call never reads *running* whichever hook landed first, and a repeated progress
  update is one tool, not a stack of them.
- Codex's permission wait is filed after its `PreToolUse`, as Codex fires them; a Claude Code
  compaction mid-turn no longer makes the row *idle*; a sub-agent whose announcement was lost is a
  sub-agent, never mistaken for the session itself; a late word from a finished sub-agent makes no
  ghost row.
- Every session frame carries a `revision`, so two reports landing together in the other order never
  leave a row reading an older word, and a roster read lands beside the frames by the newer of each.
- One settled roster: a tab that exited settles its mark, pill, footer row, tray and pet count alike
  — before, a mark and its pill could disagree for a moment. The pet's and an addon's *waiting*
  count is the Inbox's alone; a harness at its prompt was counted twice.
- A session's mark dwells 300 ms on a working word, so a harness flipping between *thinking* and
  *running* on quick tool calls no longer flickers between the sparkle and the loader; the subject a
  pulse line or the pet follows no longer swaps between two working sessions on every token.
- The floating Notes and Drawings buttons wear a count of their own: every note and every drawing
  there is, shown from launch without opening a panel, kept live while the panel is closed — a note
  an agent writes into, one made from a conversation, a drawing deleted, a project gone with its
  notes — and still there when the button is hidden from the footer and shown again. The number
  was the open panel's list, one tab's and alive only while the panel was open, so it was missing
  after a launch and froze while the panel was closed.
- Staging, committing, amending, unstaging, discarding and stashing no longer fail when a file in
  the Changes list was deleted after the list was read — an agent's temporary file, typically. The
  file that is gone is left out and the rest go through; a discard with nothing left says *nothing
  to discard*. A failed git command's error now names its first arguments and counts the rest, so
  git's own reason stays readable.
- The screen no longer goes blurry while a shell or a harness prints: the Project IDE's centre —
  an open file, the empty landing — and any other screen under where the terminals were last
  drawn. The hidden terminal layer's scrollbar showed through it, and the glass frost came back
  with it; a hidden layer now paints nothing, frost included, and no small grey bar shows at the
  centre's edge.
- A relative path printed in a terminal or a harness session now opens with ⌘-click, and reveals:
  it is read from where the shell stands — `src/lib.rs:42` after a `cd` into a crate is that
  crate's file, `../README.md` climbs, `../../lib/a.ts` as far as it says — then from the
  checkout's root, then by its tail across the checkouts. A path into an ignored or hidden folder
  (`target/out.log`, `.github/workflows/ci.yml`), or a file made since the Files index was read, is
  confirmed with the node and opens too; a word that merely looks like a path still says *Not
  found*. A path under a goal's or a project's root can now be revealed in the file manager.
- Find works in a rendered file in the Project IDE: ⌘F opens the bar right after the file is
  opened, after switching to *Rendered*, after scrolling, and from the file's own bar — a rendered
  file now has the keyboard as soon as it is shown (never taken from a field you are typing in, a
  shell, or the Files tree), and gets it back when the bar closes. Switching between *Rendered* and
  *Split* with the bar open no longer loses the highlights, nor does a replace that keeps the
  text's length, nor another open document.
- A table of contents in a rendered Markdown file works: `[Build and upload](#10-build-and-upload)`
  scrolls to that heading. Headings now carry the anchors GitHub gives them, and a same-document
  link is followed in the rendering — the window never navigates.
- The footer's harness usage shows up when the app opens, and comes back on its own. Four things
  conspired against it: the node's `PATH` came from the login shell under a two-second budget that
  a cold start missed, leaving every harness "not installed" until a restart — the shell now gets
  four seconds, its `PATH` is remembered between launches and used when it is late, and a slow
  shell is named in the log; a version probe that timed out was held as "not installed" for half a
  minute while the installed-harness list was read once per window — the node no longer keeps such
  a listing, and the desktop reads the list again when the node comes back, on a short backoff while
  it names nothing launchable, and whenever *Refresh* is pressed; a usage read that failed waited
  minutes for the poll — it is asked again at 15 s, 30 s and 60 s, and every shown line is read
  again when the node comes back; and a stale Claude Code credential file shadowed the fresh
  sign-in in the Keychain, whose lookup could hang — the file's own expiry is honoured and the
  Keychain is asked under a five-second budget.
- A terminal in a background tab or pane no longer shows its scrollbar over the one in front.
- Editor and terminal scrollbars fade out again instead of vanishing at once.
- The code editor's suggestions keep their row layout: long labels are cut inside the row.
- The drawing canvas's chart dialog lays its choices out at their own width.

## [0.2.0] - 2026-10-03

### Added

- The website, `website/`: a tour of the app in its own order, built from the repository's own
  facts by `scripts/website/build.mjs` and held by its tests (`just website`, `just website-check`).
- Contribution guides and templates: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `GOVERNANCE.md`,
  `SUPPORT.md`, `AGENTS.md`; issue forms, the pull request template and `CODEOWNERS` under `.github/`;
  under `docs/contributing/`, how to contribute, the review process and its checklists, triage, the
  maintainers' settings, keeping compatibility, migrations, and a guide for every area.
- `docs/reference/compatibility.md`: what every release promises about what an earlier one left behind.
- **Suggest** in the pull request dialog: the General Agent drafts the title and the body from the
  branch's commits and its diff against the base, as the commit box drafts a message. The draft
  lands in the fields to be read and edited; a field you typed in while it was asked keeps your
  words, *Undo* puts back what was there, and closing the dialog drops the ask. Read-only: nothing
  is pushed or opened until you open the pull request. On the wire, `POST
  /workstreams/{wid}/pr/suggest`, always `200` with `{suggested, title, body, agent, error}`.
- A note or a drawing is deleted straight from its list: a trash on each row, shown on hover or
  focus, asks first in the same words as the open note's or drawing's *Delete*.
- **Catalog** in the top bar of Agents and Teams, beside *New agent* and *New team*: the catalog's
  agents or teams, ready to install (Settings › Library).


### Changed

- The desktop app's look, refined across every screen without changing what any screen does. The
  accent now means one thing, as the theme's colour rules always said: something is waiting on you.
  "Your move", a question, a gate, a join request, a held ask and the Inbox's counts wear it; the row,
  tab, filter or node you are on wears a neutral selection (`--color-selected`), and dividers inside a
  surface are hairlines (`--color-hairline`), both mixed from each theme's own roles. "Agents working"
  is neutral, so it never reads as your move. One primary button per region; section and sidebar
  labels in sentence case; open empty states instead of dashed boxes; quieter tags, chips and
  explanatory prose; themed text selection and caret. The notes and draw buttons keep the content
  clear of them: a list's last row scrolls above them and a composer's Send moves aside, only while
  one stands there (`desktop/src/ui/dockClearance.ts`).
- A run's canvas is a live map: the flow the run came along moves toward the step it stands on, a
  running step breathes, a step waiting on you calls once, and a step's ring changes colour instead
  of snapping; the path already taken is drawn firm and neutral. Nothing moves under reduced motion.
- Each step family — events, gateways, loops, tasks — wears its own quiet ink on its glyph, on the
  canvas, in the palette, in thumbnails and in a run's steps (`--color-step-*`).
- Reading: Markdown, chat and documents are set at the 14px body, running text holds a measure of
  about 70 characters (`max-w-measure`), document headings sit a clear step over it, and readable text
  keeps a 12px floor. Inter's tabular numerals work again where columns line up.
- Layout: list-and-detail screens, the designer's inspector forms and Settings › Appearance split by
  the room they have rather than the window's width, so an open pane or a narrow window no longer
  squeezes them. The Inbox count arrives once when something new waits on you; clearing the last
  item says so in the empty state.
- Compatibility is a promise from 0.1.0: inside 0.x a minor or a patch release never breaks the
  workspace, the wire, the HTTP API, the CLI, MCP, the settings or the addon API; a change that cannot
  be made by addition waits for 1.0.0 and its migration. `SECURITY.md` and the release process follow it.
- Every index screen — Inbox, Agents, Teams, Workflows, Goals, Pulse, Channels, Messages — opens with
  the same band: its tabs, then search and filters, then the count and the screen's one *New…*
  button, always last. Tag filters show the six most used and *N more*; the workflow library adds
  columns from the room it has (three beside a 1024px window, four at 1440, six at 1920).
- Side panes give way before the work does: the Details pane always leaves the screen beside it at
  least 420px, the workflow designer's and a goal's Workflow tab's step palette folds to its icons
  on a narrow window, and on Agents and Teams the detail stays in view while the list scrolls.
- The footer's read-outs are icons with their counts — terminals, harnesses, ports, browser tabs —
  and the network shows *VPN* only while a tunnel is up.
- The Browser button and annotating a page for an agent are the Project IDE's alone; beside any
  other screen the embedded browser opens with `⌘⇧L` or *Browser* in the search. The note box an
  annotated page shows matches the app.
- Import a project offers *Link it in place* first, and chooses it: the folder stays where it is and
  nothing is written into it. *Copy it in* is the second choice.
- The Teams page no longer offers *New goal for this team*, nor the *Carrying* section under a team;
  a goal is made from Goals or the New goal dialog.
- Quieter and easier to read: a step not yet reached says *pending* in dim words instead of a chip;
  avatar initials read at 4.5:1 in every colour; Pulse names what changed (*a workspace note
  changed*) and no longer repeats an id under the heading that already names it; an empty state's
  button is always drawn as a button. The Notes and Draw panels stand side by side when both are open.

### Fixed

- Channels and Direct messages said *No channels yet* or *No direct messages* before the workspace
  had been read, and when reading it failed; they now show the list's outline while it loads and the
  reason with *Retry* when it fails. The sidebar no longer offers to create one in the meantime.
- On a 1024px window a goal's steps lost their names beside the Details pane, channel names were cut
  to their first letters, and the workflow canvas was squeezed to a sliver.
- Dialogs and panes were see-through on the Glass themes, and truncated text wrapped instead of
  ending in an ellipsis across the app.
- A failure is said in words — what failed and why, or that the diagnostic log has the detail —
  never as a raw error.

## [0.1.0] - 2026-10-01

The first release: the platform as one application a person can download.

### Added

- The desktop application for macOS — one universal `Bisa.app` for Apple Silicon and Intel from
  macOS 11, the node inside it — shipped as a signed, notarized disk image with its SHA-256
  (`scripts/release-macos.sh`), published on GitHub with these notes (`scripts/publish-release.sh`).
- Goals in three modes — auto, guided, manual — designed by the Workflow Agent, run as workflows of
  eighteen step kinds, with events and gateways, boundaries, approvals, budgets and runs in the
  workspace; the Decision-Making Agent as the third core agent, off by default.
- Agents and teams on the coding harnesses already installed — Claude Code, Codex CLI, OpenCode,
  GitHub Copilot CLI, Grok Build, pi, oh-my-pi and any ACP agent — each with a model plan and an
  effort; skills, MCP servers and a catalog of templates, agents, teams, channels, connectors,
  addons and pets.
- The Project IDE: projects and workstreams, files, search, git with safety refs, terminals that
  report and are guarded, agents in conversations with reviewing of their changes, language
  intelligence, the embedded browser, served folders, mobile development, pull requests on GitHub,
  GitLab and Bitbucket.
- Channels, direct messages, conversations and artifacts; notes and drawings; the Inbox and the
  Pulse; collaboration over relays with roles and a held queue; system notifications and the menu
  bar icon; settings at three scopes with a security model of asks, rules and a classifier; a
  diagnostic log; every sentence a person reads in a translation catalog.
- The `bisa` command line and the node's HTTP API, the MCP server with the platform's tools, and
  the A2A door.

### Changed

- The macOS bundle identifier is `dev.bisa.bisa`. A build under the earlier identifier kept its
  window state and the shell's own fallback log under `~/Library/Application Support/dev.bisa.desktop/` and
  `~/Library/Logs/dev.bisa.desktop/`; this release writes under `dev.bisa.bisa` and reads nothing
  from the old folders. The earlier build keeps the `bisa://` link claim until it is moved away
  (`docs/contributing/recipes.md`).
- `scripts/bundle-macos.sh` builds the app for this Mac alone (signed ad hoc) and nothing else;
  the release is `scripts/release-macos.sh`.

### Removed

- `BISA_SIGN`, `just bundle-macos-adhoc` and the shareable zip of the bundle script: a copy to
  give to someone is the release's disk image.

[Unreleased]: https://github.com/mourad-ghafiri/Bisa/compare/v0.9.0...HEAD
[0.9.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/mourad-ghafiri/Bisa/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/mourad-ghafiri/Bisa/releases/tag/v0.1.0
