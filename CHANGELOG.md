# Changelog

Every notable change to Bisa, newest first. The format is
[Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/); the versions follow
[Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). What is not released yet sits under
*Unreleased*; `just set-version <version>` turns it into the dated section a release ships as its
notes (`docs/contributing/release.md`).

## [Unreleased]

## [1.0.0] - 2026-12-22

The first release. Bisa is a local-first, account-free platform where people and agents carry work
from a stated want to a running outcome, on the coding harnesses you already have. One engine, three
ways to reach it: the desktop app, the `bisa` command line and the node both of them talk to. The
compatibility promise starts with this release (`docs/reference/compatibility.md`).

### Added

- **The desktop application for macOS** — one universal `Bisa.app` for Apple Silicon and Intel, the
  node inside it, shipped as a signed, notarized disk image with its SHA-256. Its first launch
  checks five things — git, a harness and the three core agents — and installs nothing. Linux and
  Windows build from source (`docs/guide/getting-started.md`).
- **Goals** — one sentence you come back to, in *auto*, *guided* or *manual*: designed, adopted,
  run and kept in a signed journal (`docs/guide/goals.md`).
- **Workflows** — graphs of eighteen kinds of step in four families — events, gateways, loops and
  tasks — drawn in the designer, taken from a template or proposed by the Workflow Agent; ten ways
  a run begins, each written down as a durable signal first; a run carries a goal, or runs in the
  workspace on its own (`docs/guide/workflows.md`, `docs/guide/events.md`).
- **Agents and teams** — definitions on the harnesses already installed — Claude Code, Codex CLI,
  OpenCode, GitHub Copilot CLI, Grok Build, Gemini CLI, Muse Code, pi, Oh My Pi and anything
  speaking ACP — each with its own keypair, a model plan with failover, an effort, skills and MCP
  servers; three core agents — the General Agent, the Workflow Agent and the Decision-Making Agent
  — and a catalog installed on demand (`docs/guide/agents-and-teams.md`,
  `docs/reference/catalog.md`).
- **The Project IDE** — a workstream, a branch and a checkout, for each piece of work; files,
  search and language intelligence; a git client with a commit graph and a recovery ref before
  anything moves your tree; harnesses in terminal tabs that report and are guarded; Agent mode
  with every edit kept or undone by hunk; pull requests on GitHub, GitLab and Bitbucket Cloud; the
  Board; the embedded browser and served folders; Mobile Development for Flutter
  (`docs/guide/the-ide.md`, `docs/guide/projects.md`).
- **The Inbox and the Pulse** — everything that waits on you in one place, and the workspace's
  live feed, paged back as far as it goes (`docs/guide/the-desktop.md`).
- **Channels, direct messages and conversations** — people and agents in the same rooms,
  conversations about any goal, workflow, project, note or drawing, and artifacts that render live
  (`docs/guide/channels.md`, `docs/guide/artifacts.md`).
- **Collaboration over Nostr relays** — optional and off by default, every fact sealed and
  gift-wrapped for each recipient (`docs/guide/collaboration.md`).
- **Connectors** to outside platforms — forty-nine built in, your own beside them — with accounts
  you add; a webhook's address is kept as the account's key, and Zapier, n8n and Camunda are among
  the built-ins, so a workflow here starts and follows one there; in the desktop a built-in wears
  its platform's mark wherever it is named, and a connector of your own its letters
  (`docs/guide/connectors.md`).
- **Notes and drawings**, each a git repository, with agents that add to them while you watch.
- **Security** — the Redactor, the Tool & Commands Guard and the Classifier, and a publish gate
  where work leaves your machine; best effort, never a sandbox
  (`docs/architecture/11-security.md`).
- **Decision-making** — calibrated judgements from Jev or any RLCD model, or a harness; off until
  you choose who judges (`docs/guide/decisions.md`).
- **Addons** — small windows of HTML, CSS and JavaScript, eighteen built in and your own imported
  (`docs/guide/addons.md`, `docs/reference/addon-api.md`) — and pets that keep you company in the
  footer.
- **Settings** — one registry at three scopes, five theme families and a keymap with presets; the
  menu bar icon and notifications by category (`docs/reference/settings-keys.md`,
  `docs/reference/keymap.md`).
- **Keyboard and accessibility** — one visible focus ring on every theme, and a focus that keeps
  its place: a dialog that closes gives it back to what opened it, a menu to the button it hangs
  from, and the notes and drawings panels take it when they open and return it when they close; a
  list or a tree is one Tab stop. Words, status colours and the accent are held to their contrast
  bars by tests on all five families, light and dark, and a state is never said by fading its
  words; the text size is a dial, rows have a Compact setting, and reduced motion is honoured
  (`docs/guide/the-desktop.md`).
- **The `bisa` command line** — what the window does, the command line does too, through the
  running node or an embedded engine of its own (`docs/reference/cli.md`).
- **The node** — the same binary, headless: an HTTP API with one event stream behind a bearer
  token, the MCP server every harness session is handed, and A2A both ways
  (`docs/guide/operating.md`, `docs/reference/http-api.md`, `docs/reference/mcp-tools.md`).

[Unreleased]: https://github.com/mourad-ghafiri/Bisa/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/mourad-ghafiri/Bisa/releases/tag/v1.0.0
