/**
 * A team's roster, edited from more than one place.
 *
 * The Teams screen's pane used to keep a read of its own. An edit made in
 * the dialog left it behind, and *Remove* then wrote the roster the pane
 * still showed — the edit undone, by a button that said nothing of the
 * kind. These are the afternoons that went wrong, told through the rules
 * the screen now draws by (`rosterModel.mjs`, `heldAnswerModel.mjs`).
 *
 * Run with `npm test` from `desktop/`.
 */

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { t } from "../i18n/l10n.mjs";
import { asksDelete, definitionRemoved, shownTeam, storedMembers, teamMoved, withoutMember, KIND_TEAM } from "../views/rosterModel.mjs";
import { heldFor, holding } from "../views/_work/heldAnswerModel.mjs";

const core = [{ agent: "general-agent" }, { agent: "workflow-agent" }];
/** The node's list answer: the stored roster, then the two agents nobody stored. */
const listed = (name, stored) => ({ id: "crew", name, members: [...stored, ...core] });
/** The node's answer to a PATCH: the record as stored. */
const patched = (team, body) => ({ ...team, ...body, members: body.members ?? storedMembers(team) });

test("an edit, then a remove: the edit stays", () => {
  // The pane is open on the team as the list read it.
  let list = listed("Crew", [{ agent: "coder" }, { agent: "mapper" }]);
  let held = null;
  const drawn = () => shownTeam(list, heldFor(list, held));
  assert.equal(drawn().name, "Crew");

  // The dialog renames it and adds a reviewer; the list is read again on the team's frame.
  assert.equal(teamMoved({ scope: "crew", kind: KIND_TEAM, snapshot: true }), true);
  list = listed("Deck crew", [{ agent: "coder" }, { agent: "mapper" }, { agent: "reviewer" }]);
  assert.equal(drawn().name, "Deck crew", "the pane draws the list's fresh copy");

  // Remove the mapper: the roster written is the one on screen, less that one.
  const body = withoutMember(drawn(), { agent: "mapper" });
  assert.deepEqual(body, { members: [{ agent: "coder" }, { agent: "reviewer" }] }, "the reviewer the edit added is kept");
  held = holding(list, patched(drawn(), body));
  assert.equal(drawn().name, "Deck crew", "and so is the name");
  assert.deepEqual(storedMembers(drawn()), [{ agent: "coder" }, { agent: "reviewer" }]);
  assert.equal(drawn().members.length, 4, "the two core agents are still drawn, after the stored ones");
});

test("two removes in a row, the second before the list is read again: the first one stays removed", () => {
  const list = listed("Crew", [{ agent: "coder" }, { agent: "mapper" }, { human: "ab".repeat(32) }]);
  let held = null;
  const drawn = () => shownTeam(list, heldFor(list, held));

  const first = withoutMember(drawn(), { agent: "coder" });
  held = holding(list, patched(drawn(), first));
  // The list has not been read again — `list` is the same list — and the second remove is pressed.
  const second = withoutMember(drawn(), { agent: "mapper" });
  assert.deepEqual(second, { members: [{ human: "ab".repeat(32) }] }, "built from what the node answered: the coder is not put back");
  // From the list's own copy it would have been.
  assert.deepEqual(withoutMember(list, { agent: "mapper" }).members, [{ agent: "coder" }, { human: "ab".repeat(32) }]);

  // The list is read again: the read is the truth, and the held answer is nothing.
  held = holding(list, patched(drawn(), second));
  const reread = listed("Crew", [{ human: "ab".repeat(32) }]);
  assert.equal(heldFor(reread, held), null);
  assert.deepEqual(storedMembers(shownTeam(reread, heldFor(reread, held))), [{ human: "ab".repeat(32) }]);
});

test("a team removed elsewhere while its delete dialog stood open: the dialog goes with it, and the next team opens none", () => {
  // Delete was asked of the crew; at the prompt somebody removed it first.
  const asked = "crew";
  assert.equal(asksDelete(asked, { id: "crew" }), true);
  const frame = { scope: "crew", kind: KIND_TEAM, snapshot: true, removed: true };
  assert.equal(definitionRemoved(frame) && teamMoved(frame), true, "the list is read again and no longer holds it");
  assert.equal(asksDelete(asked, null), false, "no record in hand: no dialog");
  // The next team picked is not asked to be deleted by a yes left behind.
  assert.equal(asksDelete(asked, { id: "ops" }), false);
});

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("a team's page after the mediums: its placeholder promises only what the page shows, its members are doors, and its line about gates is true of the team in hand", () => {
  const teams = read("../views/Teams.tsx");
  // The page shows no goals of its own (`screenBar.test.mjs` holds that decision), so nothing says it will.
  assert.doesNotMatch(t("screens-teams-who-what-carrying-how-files-show", { TEAM_EFFECT: "" }), /carrying/i);
  // A member that is an agent leads to that agent; its line says what it is for, and only a person or a team wears a kind.
  assert.ok(teams.includes("const door = memberDoor(o);"));
  assert.ok(teams.includes('{o.kind !== "agent" && ('));
  assert.ok(read("../views/_work/AssigneePicker.tsx").includes("sub: agentOptionLine(a, agentPurpose(a, `${harnessLabels[a.harness] ?? a.harness} · ${planSummary(a.models)}`)),"));
  // "Its people can approve the gates" is not said beside "0 people".
  assert.ok(teams.includes("{teamEffectLine(stored)}"));
  // Members are added where they are removed: a door at the section's head, and none beside the empty state's own.
  assert.ok(teams.includes('action={stored.length > 0 ? ('));
  assert.ok(teams.includes('{tr("screens-teams-add-member")}'));
  // The open card and the pane, as on Agents: the kit's selected card, said to a screen reader; focus follows the pick.
  assert.ok(teams.includes("<Card selected={selected}>"));
  assert.ok(teams.includes('aria-current={selected ? "true" : undefined}'));
  assert.ok(!teams.includes("border-text/35"));
  assert.ok(teams.includes("const move = paneFocus(was, selectedId, document.activeElement === document.body);"));
  assert.ok(teams.includes('<h2 ref={heading} tabIndex={-1} className="truncate rounded-control text-lg font-semibold tracking-tight">{current.name}</h2>'));
  assert.ok(teams.includes('<div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">\n            {/* Takes focus when its card is picked'), "the name is whole before its chips");
  // Edit team wears its glyph, as Edit definition does.
  assert.ok(teams.includes('<ICON.edit size={12} aria-hidden />\n            {tr("screens-teams-edit-team")}'));
});

test("the team dialog asks in the order a team is made: its name, what it is for, who is on it — then how it files and its picture", () => {
  const teams = read("../views/Teams.tsx");
  const dialog = teams.slice(teams.indexOf("<Field label={tr(\"screens-channels-name\")}"), teams.indexOf("{/* Asked over the dialog"));
  const order = ['tr("screens-channels-name")', 'tr("screens-teams-purpose")', 'tr("screens-teams-members")', 'tr("screens-channels-tags")', 'tr("screens-teams-photo")'].map((label) => dialog.indexOf(label));
  assert.ok(order.every((at) => at >= 0), "every field is still there");
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  // An example reads as an example, never as a value already typed beside a held Create.
  assert.equal(t("screens-teams-delivery"), "e.g. Delivery");
  assert.match(t("screens-teams-ships-product-surface-builds-reviews-signs"), /^e\.g\. /);
});
