/**
 * Marking a device's screen for an agent (ide/19). Run with
 * `node --test desktop/src/views/_workbench/captureModel.test.mjs`.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { readFileSync } from "node:fs";

import {
  CAPTURE_MODES,
  EMPTY_CAPTURE_DRAFT,
  UI_UX_DESIGNER,
  addCapture,
  beginRefusal,
  captureAsk,
  captureChips,
  captureEmptyWords,
  markWandName,
  captureLabel,
  captureQuestion,
  captureRequest,
  capturesContent,
  capturesKey,
  capturesTarget,
  clearedDraft,
  modeLabel,
  modeOf,
  markBox,
  markWords,
  pendingKey,
  removeCapture,
  setCaptureMode,
  setCaptureMessage,
} from "./captureModel.mjs";
import { chipLabel, fitsBudget, sameChip } from "./contextChips.mjs";
import { sentWords } from "./editorAgentModel.mjs";

const shot = (n) => ({ sha256: String(n).repeat(64).slice(0, 64), name: `mobile-A-${n}.png`, mime: "image/png", size: 1000 });

test("a capture is added with the next id and its picture, removed with no id reused, and a note with no words adds nothing", () => {
  let draft = addCapture(EMPTY_CAPTURE_DRAFT, { shot: shot(1), path: "/p/1.png", mark: { x: 120, y: 340, width: 200, height: 48 }, label: "iPhone 16", width: 1170, height: 2532 }, " make the button blue ");
  assert.equal(draft.captures.length, 1);
  assert.equal(draft.captures[0].id, 1);
  assert.equal(draft.captures[0].note, "make the button blue", "trimmed");
  assert.equal(draft.seq, 2);
  assert.equal(addCapture(draft, { shot: shot(2), path: "/p/2.png", mark: null, label: "iPhone 16" }, "   "), draft, "no words, nothing added");
  draft = addCapture(draft, { shot: shot(2), path: "/p/2.png", mark: null, label: "iPhone 16" }, "too dark");
  assert.equal(draft.captures[1].mark, null, "the whole screen");
  assert.equal(draft.captures[1].width, null);
  const fewer = removeCapture(draft, 1);
  assert.deepEqual(fewer.captures.map((c) => c.id), [2]);
  assert.equal(fewer.seq, 3, "an id is never reused — the numbers shown follow the list");
  assert.equal(removeCapture(draft, 99), draft);
  assert.equal(setCaptureMessage(draft, "please").message, "please");
});

test("the captures become one chip each carrying the picture and the mark, the same spot twice is one chip, and the request is an edit about the marked screen", () => {
  let draft = addCapture(EMPTY_CAPTURE_DRAFT, { shot: shot(1), path: "/p/1.png", mark: { x: 120, y: 340, width: 200, height: 48 }, label: "iPhone 16" }, "blue");
  draft = addCapture(draft, { shot: shot(2), path: "/p/2.png", mark: null, label: "iPhone 16" }, "too dark");
  const chips = captureChips("AAAA-1", "iPhone 16", draft.captures);
  assert.equal(chips.length, 2);
  assert.equal(chips[0].kind, "capture");
  assert.equal(chips[0].device, "AAAA-1");
  assert.deepEqual(chips[0].mark, { x: 120, y: 340, width: 200, height: 48 });
  assert.equal(chips[0].shot.sha256, shot(1).sha256);
  assert.equal(chips[1].mark, null);
  assert.ok(fitsBudget(chips), "a capture is a reference, never bytes");
  assert.equal(chipLabel(chips[0]), "iPhone 16 · 200×48");
  assert.equal(chipLabel(chips[1]), "iPhone 16 · screen");
  assert.ok(sameChip(chips[0], { ...chips[0], note: "green" }), "the same spot of the same picture is one chip, its note the newer");
  assert.ok(!sameChip(chips[0], chips[1]));
  assert.equal(capturesTarget(1, "iPhone 16"), "the marked spot on the iPhone 16 screen");
  assert.equal(capturesTarget(2, "iPhone 16"), "the 2 marked spots on the iPhone 16 screen");
  assert.ok(capturesContent("", 1).startsWith("The captured screen is attached as a chip"));
  assert.ok(capturesContent("please", 2).startsWith("please\n\nEach of the 2 captured screens"));
  assert.ok(capturesContent("", 1).includes("Hot reload"));
  assert.equal(capturesKey("workstream:w1", "AAAA-1"), "workstream:w1|captures|AAAA-1");
  assert.equal(pendingKey("workstream:w1", "AAAA-1"), "workstream:w1|capture-pending|AAAA-1", "the mark waiting for its note is the session's too");
});

test("a new mark waits for the one before it: a second drag never replaces a capture that has no note yet", () => {
  const ready = { up: true, taking: false, pending: false };
  assert.equal(beginRefusal(ready), null);
  assert.equal(beginRefusal({ ...ready, pending: true }), "pending", "the first mark keeps its picture until it is noted or cancelled");
  assert.equal(beginRefusal({ ...ready, taking: true, pending: true }), "taking", "a picture being taken is what is happening");
  assert.equal(beginRefusal({ up: false, taking: true, pending: true }), "down", "a device that went down has no screen to mark");
});

test("a mark's words name the whole screen or the rectangle", () => {
  assert.equal(markWords(null), "the whole screen");
  assert.equal(markWords({ x: 120, y: 340, width: 200, height: 48 }), "x 120, y 340 · 200×48");
  assert.equal(captureLabel(2, { id: 2, mark: null, note: "too dark", shot: shot(1), label: "iPhone 16", width: null, height: null }), "2 · the whole screen — too dark");
});

test("a capture keeps the path of its picture — what a harness in a terminal opens", () => {
  const draft = addCapture(EMPTY_CAPTURE_DRAFT, { shot: shot(1), path: "/ws/attachments/named/mobile-A-1.png", mark: null, label: "iPhone 16" }, "too dark");
  assert.equal(draft.captures[0].path, "/ws/attachments/named/mobile-A-1.png");
});

test("what the tray asks for is the draft's: a change until a review is chosen, kept through a new capture and when the rows leave", () => {
  assert.deepEqual([...CAPTURE_MODES], ["change", "review"]);
  assert.equal(modeOf(EMPTY_CAPTURE_DRAFT), "change");
  assert.equal(modeOf({ seq: 1, captures: [], message: "" }), "change", "a draft with no word for it asks for a change");
  assert.equal(modeOf({ ...EMPTY_CAPTURE_DRAFT, mode: "rewrite" }), "change", "a word that is no mode is the default");
  let draft = setCaptureMode(EMPTY_CAPTURE_DRAFT, "review");
  assert.equal(modeOf(draft), "review");
  assert.equal(setCaptureMode(draft, "review"), draft, "the same mode is the same draft");
  draft = setCaptureMessage(draft, "before the release");
  draft = addCapture(draft, { shot: shot(1), path: "/p/1.png", mark: null, label: "iPhone 16" }, "the header");
  assert.equal(modeOf(draft), "review", "a capture added changes nothing of what is asked");
  assert.equal(draft.message, "before the release");
  assert.equal(modeOf(removeCapture(draft, 1)), "review");
  const cleared = clearedDraft(draft);
  assert.deepEqual(cleared, { seq: 1, captures: [], message: "", mode: "review" }, "the rows and the words leave; what the person was asking for stays");
  assert.equal(modeOf(clearedDraft(EMPTY_CAPTURE_DRAFT)), "change");
  assert.equal(modeOf(setCaptureMode(draft, "change")), "change");
});

test("a change asks for the app's source to change — a screen is never edited as a file — and a review asks for a design review and no edit", () => {
  const change = captureRequest("change", " keep the tab bar ", 2, "iPhone 16");
  assert.equal(
    change,
    "keep the tab bar\n\nEach of the 2 captured screens is attached as a chip: the device, the picture to open, the rectangle marked on it in device pixels, and the change wanted there. Hot reload when the changes are made and read the screen again.\n\nChange the app's source for the 2 marked spots on the iPhone 16 screen, as noted. Do not commit or push — I will keep or undo the change in this conversation.",
  );
  assert.ok(!change.includes("directly in the file"), "the audit's D23: a marked spot is no file");
  assert.ok(captureRequest("change", "", 1, "iPhone 16").startsWith(capturesContent("", 1)), "what the chips are, as before");
  const review = captureRequest("review", "", 1, "Pixel 8");
  assert.equal(
    review,
    "The captured screen is attached as a chip: the device, the picture to open, the rectangle marked on it in device pixels, and what to look at there.\n\nReview the marked spot on the Pixel 8 screen as a designer and answer here: what works, what does not and why, and what you would change, most important first. Do not edit any file — this is a review, not a change.",
  );
  assert.ok(!review.includes("Hot reload") && !review.includes("keep or undo"), "nothing of the edit contract");
  assert.ok(captureRequest("review", "before the release", 3, "Pixel 8").startsWith("before the release\n\nEach of the 3 captured screens is attached as a chip"), "the person's words lead, and three are three");
  assert.equal(captureRequest("anything else", "", 1, "Pixel 8"), captureRequest("change", "", 1, "Pixel 8"), "a word that is no mode asks for a change");
});

test("what Send asks: the message whole with one chip per capture, the agent addressed, the words around it, and who a review leads with", () => {
  let draft = addCapture(EMPTY_CAPTURE_DRAFT, { shot: shot(1), path: "/p/1.png", mark: { x: 120, y: 340, width: 200, height: 48 }, label: "iPhone 16" }, "blue");
  const chips = captureChips("AAAA-1", "iPhone 16", draft.captures);
  const change = captureAsk({ mode: "change", message: "", count: 1, label: "iPhone 16", noun: "captures" });
  assert.equal(change.kind, "change");
  assert.deepEqual(change.body("developer", chips), { content: captureRequest("change", "", 1, "iPhone 16"), mentions: ["developer"], context: chips });
  assert.equal(change.prefers, null, "a change leads with the project's default agent, as before");
  assert.equal(change.hint("General Agent"), "Send the captures to General Agent — it edits the app on iPhone 16, and you keep or undo the change in the conversation");
  assert.equal(change.sent("General Agent"), sentWords("edit", "General Agent"));
  const review = captureAsk({ mode: "review", message: "before the release", count: 1, label: "iPhone 16", noun: "captures" });
  assert.equal(review.kind, "review", "a person's pick of an agent is kept per kind");
  assert.deepEqual(review.body("ux-designer", chips), { content: captureRequest("review", "before the release", 1, "iPhone 16"), mentions: ["ux-designer"], context: chips });
  assert.notEqual(review.body("ux-designer", chips).context, chips, "a copy: the tray's chips are not the message's to change");
  assert.equal(review.prefers, UI_UX_DESIGNER);
  assert.equal(review.hint("UI/UX Designer"), "Send the captures to UI/UX Designer for a design review of the app on iPhone 16 — it answers in the conversation and is asked to change nothing");
  assert.equal(review.sent("UI/UX Designer"), "Asked UI/UX Designer for a review — the answer comes in the conversation.");
});

test("the agent a review leads with is the catalog's UI/UX Designer: an installed entry's id is its slug", () => {
  assert.equal(UI_UX_DESIGNER, "ux-designer");
  const entry = readFileSync(new URL("../../../../library/catalog/agents/ux-designer.toml", import.meta.url), "utf8");
  assert.ok(entry.includes('name = "UI/UX Designer"'), "the entry under that slug is the designer");
  const store = readFileSync(new URL("../../../../crates/bisa-store/src/catalog.rs", import.meta.url), "utf8");
  assert.ok(store.includes("AgentId::new(slug)"), "and the store installs an agent under its slug");
});

test("the tray's words follow what is asked: the segment, the note's question, and the sentence of an empty tray", () => {
  assert.equal(modeLabel("change"), "Change this");
  assert.equal(modeLabel("review"), "Review this screen");
  assert.deepEqual(captureQuestion("change"), { label: "What should change here", placeholder: "What should change here?" });
  assert.deepEqual(captureQuestion("review"), { label: "What to look at here", placeholder: "What to look at here?" });
  assert.ok(captureEmptyWords("change").includes("say what should change"));
  assert.ok(captureEmptyWords("review").includes("say what to look at"));
  assert.ok(captureEmptyWords("review").includes("numbered badge on the mirror"), "the same tray, the same marks");
});

test("a mark is drawn over its picture as a share of the picture's own size, and a picture not measured yet draws none", () => {
  assert.deepEqual(markBox({ x: 117, y: 0, width: 585, height: 633 }, { width: 1170, height: 2532 }), { left: 10, top: 0, width: 50, height: 25 });
  assert.equal(markBox(null, { width: 1170, height: 2532 }), null, "the whole screen has no rectangle");
  assert.equal(markBox({ x: 1, y: 1, width: 10, height: 10 }, null), null);
  assert.equal(markBox({ x: 1, y: 1, width: 10, height: 10 }, { width: 0, height: 0 }), null);
  assert.deepEqual(markBox({ x: 1000, y: 2000, width: 600, height: 900 }, { width: 1170, height: 2532 }).width <= 100 - (1000 / 1170) * 100 + 1e-9, true, "a mark is never drawn past the picture's edge");
});

test("the device wand's name carries how many captures wait, in words a screen reader hears", () => {
  assert.equal(markWandName(0), "Mark the screen for an agent");
  assert.equal(markWandName(1), "Mark the screen for an agent, 1 capture waiting");
  assert.equal(markWandName(5), "Mark the screen for an agent, 5 captures waiting");
});
